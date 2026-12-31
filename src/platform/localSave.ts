/* Lapisan save lokal Lost Fish (versi publik GitHub/APK).

   Menggantikan server actions versi Muse dengan penyimpanan
   lokal perangkat (localStorage browser / WebView Android),
   dengan kontrak yang setara:

   - Slot 1 = save utama, dengan nomor revisi. Setiap penulisan
     berhasil menaikkan revisi; penulis wajib mengirim revisi
     dasar yang ia muat. Save berbasis revisi lama ditolak
     tanpa mengubah apa pun, jadi tab/sesi lama tidak bisa
     menimpa progres yang lebih baru dari tab lain.
   - Slot 2 = cadangan lama (kelas legacy), tidak pernah ditimpa.
   - Slot 3,4,5 = cadangan bergilir (berkala, prestige,
     Pelayaran, auto-prestige, migrasi, pengaman sebelum
     pulihkan). Hanya berputar di kelasnya sendiri.
   - Slot 6 = karantina salinan save rusak.
   - Slot 7,8,9 = cadangan terlindungi sebelum reset/impor.
     Hanya reset/impor berikutnya yang berputar di sini.
   - Slot 10 = Slot Cadangan manual pemain (satu-satunya slot
     yang ditampilkan di Pengaturan): disimpan/dimuat/dihapus
     sendiri oleh pemain, tidak pernah ditimpa cadangan
     otomatis kelas lain. Reset/impor ikut menulis save lama
     ke sini supaya bisa dimuat lagi dari slot itu.

   Perbedaan dengan versi Muse: cadangan di sini tinggal di
   perangkat yang sama dengan save utama, bukan di server.
   Menghapus data situs/aplikasi menghapus semuanya; ekspor
   save berkala adalah cadangan yang benar-benar terpisah.

   Penulisan antar-tab diserialkan dengan Web Locks API bila
   tersedia; tanpa itu, baca-cek-tulis localStorage berjalan
   sinkron dalam satu giliran JS sehingga tetap atomik
   terhadap tab lain di titik cek revisi. */

export type BackupKind = "legacy" | "rotating" | "protected" | "quarantine" | "manual";

export type BackupReason =
  | "sebelum-reset" | "sebelum-impor" | "sebelum-pulihkan"
  | "prestige" | "pelayaran" | "auto-prestige" | "berkala"
  | "migrasi" | "save-rusak" | "manual";

export type SaveResponse = {
  state: string | null;
  updatedAt: string | null;
  revision: number;
  kind: BackupKind | null;
  reason: string | null;
};

export type WriteResult = {
  ok: boolean;
  conflict: boolean;
  revision: number;
  updatedAt: string | null;
  message: string | null;
};

export type DeleteBackupResult = {
  ok: boolean;
  conflict: boolean;
  revision: number;
  reason: "sesi-basi" | "slot-berganti" | "slot-kosong" | null;
  message: string | null;
};

export type BackupSlotMeta = {
  slot: number;
  kind: BackupKind;
  reason: string | null;
  revision: number;
  updatedAt: string | null;
};

const MAIN_SLOT = 1;
const LEGACY_SLOT = 2;
const ROTATING_SLOTS = [3, 4, 5] as const;
const QUARANTINE_SLOT = 6;
const PROTECTED_SLOTS = [7, 8, 9] as const;
const MANUAL_SLOT = 10;
export const BACKUP_SLOTS = [
  LEGACY_SLOT, ...ROTATING_SLOTS, QUARANTINE_SLOT, ...PROTECTED_SLOTS,
  MANUAL_SLOT,
] as const;

/* Kunci penyimpanan. Awalan berversi supaya format masa depan
   bisa migrasi tanpa menabrak data lama. */
export const STORAGE_PREFIX = "galatamax-abyss:v1:";
export const slotKey = (slot: number): string =>
  `${STORAGE_PREFIX}slot-${slot}`;

const ROTATING_REASONS: readonly BackupReason[] = [
  "sebelum-pulihkan", "prestige", "pelayaran", "auto-prestige",
  "berkala", "migrasi",
];
const PROTECTED_REASONS: readonly BackupReason[] = [
  "sebelum-reset", "sebelum-impor",
];

function slotKind(slot: number): BackupKind {
  if (slot === LEGACY_SLOT) return "legacy";
  if (slot === MANUAL_SLOT) return "manual";
  if (slot === QUARANTINE_SLOT) return "quarantine";
  if ((PROTECTED_SLOTS as readonly number[]).includes(slot)) return "protected";
  return "rotating";
}

function kindReasonAllowed(kind: BackupKind, reason: BackupReason): boolean {
  if (kind === "rotating") return ROTATING_REASONS.includes(reason);
  if (kind === "protected") return PROTECTED_REASONS.includes(reason);
  if (kind === "quarantine") return reason === "save-rusak";
  if (kind === "manual") return reason === "manual";
  return false;
}

type StoredRecord = {
  state: string;
  updatedAtMs: number;
  revision: number;
  kind: BackupKind | null;
  reason: string | null;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const CONFLICT_MESSAGE =
  "Progres yang lebih baru sudah tersimpan dari tab/sesi lain. " +
  "Penyimpanan sesi ini dihentikan supaya progres itu tidak tertimpa.";

function conflictResult(revision: number): WriteResult {
  return {
    ok: false, conflict: true, revision,
    updatedAt: null, message: CONFLICT_MESSAGE,
  };
}

export function createLocalSaveApi(storage: StorageLike) {
  const readRecord = (slot: number): StoredRecord | null => {
    let raw: string | null = null;
    try {
      raw = storage.getItem(slotKey(slot));
    } catch {
      return null;
    }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredRecord>;
      if (typeof parsed.state !== "string" ||
          typeof parsed.updatedAtMs !== "number" ||
          typeof parsed.revision !== "number") {
        /* Rekaman slot tidak terbaca: perlakukan sebagai save
           rusak apa adanya supaya layar pemulihan bisa
           menawarkannya untuk diunduh/dikarantina, bukan
           diam-diam menghilangkannya. */
        return {
          state: raw, updatedAtMs: 0, revision: 0,
          kind: slot === MAIN_SLOT ? null : slotKind(slot), reason: null,
        };
      }
      return {
        state: parsed.state,
        updatedAtMs: parsed.updatedAtMs,
        revision: parsed.revision,
        kind: (parsed.kind as BackupKind | null) ?? null,
        reason: parsed.reason ?? null,
      };
    } catch {
      return {
        state: raw, updatedAtMs: 0, revision: 0,
        kind: slot === MAIN_SLOT ? null : slotKind(slot), reason: null,
      };
    }
  };

  const writeRecord = (slot: number, record: StoredRecord): void => {
    storage.setItem(slotKey(slot), JSON.stringify(record));
  };

  const readSlot = (slot: number): SaveResponse => {
    const row = readRecord(slot);
    if (!row) {
      return {
        state: null, updatedAt: null, revision: 0,
        kind: slot === MAIN_SLOT ? null : slotKind(slot), reason: null,
      };
    }
    return {
      state: row.state,
      updatedAt: row.updatedAtMs > 0
        ? new Date(row.updatedAtMs).toISOString() : null,
      revision: row.revision,
      kind: slot === MAIN_SLOT ? null : (row.kind ?? slotKind(slot)),
      reason: row.reason,
    };
  };

  const currentMainRevision = (): number | null => {
    const row = readRecord(MAIN_SLOT);
    return row ? row.revision : null;
  };

  /* Serialkan penulisan antar-tab. Web Locks tersedia di
     Chrome/Android WebView modern; fallback-nya menjalankan
     fungsi sinkron langsung (baca-cek-tulis localStorage
     tidak bisa disela tab lain di tengah satu giliran JS). */
  const withLock = async <T,>(fn: () => T): Promise<T> => {
    const locks = typeof navigator !== "undefined"
      ? (navigator as Navigator & {
          locks?: { request(name: string, cb: () => Promise<T>): Promise<T> };
        }).locks
      : undefined;
    if (locks) {
      return locks.request("galatamax-abyss-save", async () => fn());
    }
    return fn();
  };

  const writeMain = (
    state: string, baseRevision: number | undefined,
  ): WriteResult => {
    const nowMs = Date.now();
    const current = readRecord(MAIN_SLOT);
    if (current) {
      if (baseRevision === undefined || baseRevision !== current.revision) {
        return conflictResult(current.revision);
      }
      const next: StoredRecord = {
        state, updatedAtMs: nowMs, revision: baseRevision + 1,
        kind: null, reason: null,
      };
      writeRecord(MAIN_SLOT, next);
      return {
        ok: true, conflict: false, revision: next.revision,
        updatedAt: new Date(nowMs).toISOString(), message: null,
      };
    }
    /* Slot utama kosong: hanya sesi yang memang mulai dari
       kosong (revisi dasar 0 / belum ada) yang boleh membuat
       save pertama. */
    if (baseRevision !== undefined && baseRevision !== 0) {
      return conflictResult(0);
    }
    const first: StoredRecord = {
      state, updatedAtMs: nowMs, revision: 1, kind: null, reason: null,
    };
    writeRecord(MAIN_SLOT, first);
    return {
      ok: true, conflict: false, revision: 1,
      updatedAt: new Date(nowMs).toISOString(), message: null,
    };
  };

  const writeBackup = (args: {
    slot: number; state: string;
    baseRevision?: number | undefined;
    kind?: BackupKind | undefined;
    reason?: BackupReason | undefined;
  }): WriteResult => {
    const expectedKind = slotKind(args.slot);
    const kind = args.kind ?? expectedKind;
    const reason = args.reason ??
      (expectedKind === "quarantine" ? "save-rusak"
        : expectedKind === "manual" ? "manual" : "berkala");
    if (kind !== expectedKind || !kindReasonAllowed(kind, reason)) {
      return {
        ok: false, conflict: false,
        revision: currentMainRevision() ?? 0,
        updatedAt: null,
        message: "Cadangan ini tidak boleh ditulis ke kelas slot tersebut.",
      };
    }
    const mainRevision = currentMainRevision();
    const baseRevision = args.baseRevision ?? 0;
    const baseMatches = mainRevision === null
      ? baseRevision === 0
      : args.baseRevision !== undefined && mainRevision === baseRevision;
    if (!baseMatches) {
      return conflictResult(mainRevision ?? 0);
    }
    const nowMs = Date.now();
    writeRecord(args.slot, {
      state: args.state, updatedAtMs: nowMs, revision: baseRevision,
      kind, reason,
    });
    return {
      ok: true, conflict: false,
      revision: mainRevision ?? baseRevision,
      updatedAt: new Date(nowMs).toISOString(), message: null,
    };
  };

  const deleteBackup = (args: {
    slot: number; baseRevision: number;
    expectedUpdatedAt: string; expectedRevision: number;
    expectedKind: BackupKind; expectedReason: string | null;
  }): DeleteBackupResult => {
    const mainRevision = currentMainRevision();
    if (!(BACKUP_SLOTS as readonly number[]).includes(args.slot)) {
      return {
        ok: false, conflict: false, revision: mainRevision ?? 0,
        reason: "slot-berganti",
        message: "Slot itu bukan slot cadangan, jadi tidak ada yang dihapus.",
      };
    }
    const expectedMs = Date.parse(args.expectedUpdatedAt);
    if (!Number.isFinite(expectedMs)) {
      return {
        ok: false, conflict: false, revision: mainRevision ?? 0,
        reason: "slot-berganti",
        message: "Waktu cadangan tidak terbaca. Daftar cadangan dimuat ulang, coba lagi.",
      };
    }
    const mainMatches = mainRevision === null
      ? args.baseRevision === 0
      : mainRevision === args.baseRevision;
    if (!mainMatches) {
      return {
        ok: false, conflict: true, revision: mainRevision ?? 0,
        reason: "sesi-basi",
        message: "Cadangan tidak dihapus karena progres yang lebih baru " +
          "sudah tersimpan dari tab/sesi lain. Muat ulang untuk melanjutkan.",
      };
    }
    const row = readRecord(args.slot);
    if (!row || row.updatedAtMs === 0) {
      return {
        ok: false, conflict: false, revision: mainRevision ?? 0,
        reason: "slot-kosong",
        message: "Cadangan itu sudah tidak ada. Daftar cadangan dimuat ulang.",
      };
    }
    const identityMatches =
      row.updatedAtMs === expectedMs &&
      row.revision === args.expectedRevision &&
      (row.kind ?? slotKind(args.slot)) === args.expectedKind &&
      row.reason === args.expectedReason;
    if (!identityMatches) {
      return {
        ok: false, conflict: false, revision: mainRevision ?? 0,
        reason: "slot-berganti",
        message: "Isi cadangan itu sudah berganti sejak daftar dimuat, " +
          "jadi tidak dihapus. Daftar cadangan dimuat ulang; " +
          "periksa lagi sebelum menghapus.",
      };
    }
    storage.removeItem(slotKey(args.slot));
    return {
      ok: true, conflict: false,
      revision: mainRevision ?? args.baseRevision,
      reason: null,
      message: `Cadangan slot ${args.slot} berhasil dihapus.`,
    };
  };

  return {
    /* Versi publik tidak punya server waktu: jam perangkat
       dipakai apa adanya dan UI menyatakannya jujur. */
    async serverNow(_args?: Record<string, never>): Promise<{ nowMs: number }> {
      return { nowMs: Date.now() };
    },

    async loadGame(_args?: Record<string, never>): Promise<SaveResponse> {
      return readSlot(MAIN_SLOT);
    },

    async saveGame(args: {
      state: string; baseRevision?: number | undefined;
    }): Promise<WriteResult> {
      return withLock(() => writeMain(args.state, args.baseRevision));
    },

    async listBackupSlots(_args?: Record<string, never>): Promise<{ slots: BackupSlotMeta[] }> {
      return {
        slots: BACKUP_SLOTS.map((slot) => {
          const row = readRecord(slot);
          return {
            slot,
            kind: row?.kind ?? slotKind(slot),
            reason: row?.reason ?? null,
            revision: row?.revision ?? 0,
            updatedAt: row && row.updatedAtMs > 0
              ? new Date(row.updatedAtMs).toISOString() : null,
          };
        }),
      };
    },

    async loadBackupSlot(args: { slot: number }): Promise<SaveResponse> {
      return readSlot(args.slot);
    },

    async saveBackupSlot(args: {
      slot: number; state: string;
      baseRevision?: number | undefined;
      kind?: BackupKind | undefined;
      reason?: BackupReason | undefined;
    }): Promise<WriteResult> {
      return withLock(() => writeBackup(args));
    },

    async deleteBackupSlot(args: {
      slot: number; baseRevision: number;
      expectedUpdatedAt: string; expectedRevision: number;
      expectedKind: BackupKind; expectedReason: string | null;
    }): Promise<DeleteBackupResult> {
      return withLock(() => deleteBackup(args));
    },

    async resetGame(args: {
      state?: string | undefined;
      baseRevision?: number | undefined;
    }): Promise<WriteResult> {
      return withLock(() => {
        if (!args.state) {
          const revision = currentMainRevision();
          if (revision !== null) return conflictResult(revision);
          return {
            ok: true, conflict: false, revision: 0,
            updatedAt: null, message: null,
          };
        }
        return writeMain(args.state, args.baseRevision);
      });
    },
  };
}

export type LocalSaveApi = ReturnType<typeof createLocalSaveApi>;

let defaultApi: LocalSaveApi | null = null;

/* API bawaan untuk browser/Android: localStorage perangkat.
   Bila localStorage tidak tersedia (mode privat ketat),
   penyimpanan memori dipakai supaya game tetap jalan sesi
   itu, dan indikator simpan akan menunjukkan gagal saat
   penulisan ditolak browser. */
export function getLocalSaveApi(): LocalSaveApi {
  if (defaultApi) return defaultApi;
  let storage: StorageLike;
  try {
    const probe = `${STORAGE_PREFIX}probe`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    storage = window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    storage = {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => { memory.set(k, v); },
      removeItem: (k) => { memory.delete(k); },
    };
  }
  defaultApi = createLocalSaveApi(storage);
  return defaultApi;
}
