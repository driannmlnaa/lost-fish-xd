/* Tes lapisan save lokal versi publik (platform/localSave.ts).
   Jalankan: bun sim/local-save-test.ts
   Storage palsu di memori; tidak menyentuh save pemain. */
import {
  createLocalSaveApi, slotKey, type StorageLike,
} from "../src/platform/localSave";
import {
  freshState, makeExportText, parseSaveText, serializeSave,
} from "../src/engine/save";

let passed = 0;
let failed = 0;
function check(label: string, cond: boolean) {
  if (cond) passed++;
  else { failed++; console.log(`GAGAL ${label}`); }
}

function fakeStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

const storage = fakeStorage();
const api = createLocalSaveApi(storage);
const now = 1_800_000_000_000;

/* Mulai 0%: belum ada save lokal. */
const empty = await api.loadGame({});
check("mulai 0%: save utama kosong", empty.state === null && empty.revision === 0);
const emptySlots = await api.listBackupSlots({});
check("mulai 0%: 9 slot cadangan kosong (termasuk slot manual 10)",
  emptySlots.slots.length === 9 &&
  emptySlots.slots.every((s) => s.updatedAt === null));

/* Simpan pertama + revisi naik. */
const stateA = serializeSave(freshState(now), now);
const w1 = await api.saveGame({ state: stateA, baseRevision: 0 });
check("simpan pertama ok revisi 1", w1.ok && w1.revision === 1);
const loaded = await api.loadGame({});
check("muat kembali sama", loaded.state === stateA && loaded.revision === 1);

/* Sesi basi ditolak, isi tidak berubah. */
const stale = await api.saveGame({ state: "{}", baseRevision: 0 });
check("revisi basi ditolak konflik", !stale.ok && stale.conflict);
check("isi tidak tertimpa sesi basi",
  (await api.loadGame({})).state === stateA);
const w2 = await api.saveGame({ state: stateA, baseRevision: 1 });
check("simpan revisi terkini ok revisi 2", w2.ok && w2.revision === 2);

/* Cadangan per kelas: silang kelas ditolak. */
const prot = await api.saveBackupSlot({
  slot: 7, state: stateA, baseRevision: 2,
  kind: "protected", reason: "sebelum-reset",
});
check("cadangan terlindungi slot 7 ok", prot.ok);
const cross = await api.saveBackupSlot({
  slot: 3, state: stateA, baseRevision: 2,
  kind: "protected", reason: "sebelum-reset",
});
check("cadangan terlindungi ke slot bergilir ditolak", !cross.ok);
const cross2 = await api.saveBackupSlot({
  slot: 8, state: stateA, baseRevision: 2,
  kind: "rotating", reason: "berkala",
});
check("cadangan bergilir ke slot terlindungi ditolak", !cross2.ok);
const rot = await api.saveBackupSlot({
  slot: 3, state: stateA, baseRevision: 2,
  kind: "rotating", reason: "berkala",
});
check("cadangan bergilir slot 3 ok", rot.ok);
const staleBackup = await api.saveBackupSlot({
  slot: 4, state: stateA, baseRevision: 1,
  kind: "rotating", reason: "berkala",
});
check("cadangan dari sesi basi ditolak", !staleBackup.ok && staleBackup.conflict);

/* Daftar + muat cadangan. */
const slots = await api.listBackupSlots({});
const slot7 = slots.slots.find((s) => s.slot === 7);
check("daftar slot 7 terlindungi sebelum-reset",
  slot7?.kind === "protected" && slot7.reason === "sebelum-reset" &&
  slot7.updatedAt !== null);
check("muat slot 7 sama", (await api.loadBackupSlot({ slot: 7 })).state === stateA);

/* Hapus cadangan: identitas salah tidak menghapus, sesi basi
   ditolak, identitas persis terhapus, save utama utuh. */
const wrongIdentity = await api.deleteBackupSlot({
  slot: 7, baseRevision: 2,
  expectedUpdatedAt: slot7!.updatedAt!, expectedRevision: 999,
  expectedKind: "protected", expectedReason: "sebelum-reset",
});
check("hapus identitas salah ditolak",
  !wrongIdentity.ok && wrongIdentity.reason === "slot-berganti");
const staleDelete = await api.deleteBackupSlot({
  slot: 7, baseRevision: 1,
  expectedUpdatedAt: slot7!.updatedAt!, expectedRevision: slot7!.revision,
  expectedKind: "protected", expectedReason: "sebelum-reset",
});
check("hapus dari sesi basi ditolak konflik",
  !staleDelete.ok && staleDelete.conflict);
const deleted = await api.deleteBackupSlot({
  slot: 7, baseRevision: 2,
  expectedUpdatedAt: slot7!.updatedAt!, expectedRevision: slot7!.revision,
  expectedKind: "protected", expectedReason: "sebelum-reset",
});
check("hapus identitas persis ok", deleted.ok);
check("slot 7 kosong sesudah hapus",
  (await api.loadBackupSlot({ slot: 7 })).state === null);
check("save utama utuh sesudah hapus cadangan",
  (await api.loadGame({})).revision === 2);


/* Slot Cadangan manual (slot 10): tambah/simpan/muat/hapus,
   tidak ditimpa cadangan otomatis kelas lain, silang kelas
   ditolak. */
const manualSave = await api.saveBackupSlot({
  slot: 10, state: stateA, baseRevision: 2,
  kind: "manual", reason: "manual",
});
check("tambah Slot Cadangan manual ok", manualSave.ok);
const manualSlots = await api.listBackupSlots({});
const slot10 = manualSlots.slots.find((s) => s.slot === 10);
check("daftar slot 10 manual terisi",
  slot10?.kind === "manual" && slot10.reason === "manual" &&
  slot10.updatedAt !== null);
check("muat Slot Cadangan sama",
  (await api.loadBackupSlot({ slot: 10 })).state === stateA);
const manualCross = await api.saveBackupSlot({
  slot: 10, state: stateA, baseRevision: 2,
  kind: "rotating", reason: "berkala",
});
check("cadangan bergilir ke slot manual ditolak", !manualCross.ok);
const manualCross2 = await api.saveBackupSlot({
  slot: 3, state: stateA, baseRevision: 2,
  kind: "manual", reason: "manual",
});
check("cadangan manual ke slot bergilir ditolak", !manualCross2.ok);
const rotAfterManual = await api.saveBackupSlot({
  slot: 4, state: stateA, baseRevision: 2,
  kind: "rotating", reason: "berkala",
});
check("cadangan otomatis tidak menimpa slot manual",
  rotAfterManual.ok &&
  (await api.loadBackupSlot({ slot: 10 })).state === stateA);
const manualDelete = await api.deleteBackupSlot({
  slot: 10, baseRevision: 2,
  expectedUpdatedAt: slot10!.updatedAt!, expectedRevision: slot10!.revision,
  expectedKind: "manual", expectedReason: "manual",
});
check("hapus Slot Cadangan ok", manualDelete.ok);
check("slot manual kosong sesudah hapus, bisa ditambah lagi",
  (await api.loadBackupSlot({ slot: 10 })).state === null &&
  (await api.saveBackupSlot({
    slot: 10, state: stateA, baseRevision: 2,
    kind: "manual", reason: "manual",
  })).ok);

/* Reset berbasis revisi. */
const fresh = serializeSave(freshState(now + 1000), now + 1000);
const reset = await api.resetGame({ state: fresh, baseRevision: 2 });
check("reset ok revisi naik", reset.ok && reset.revision === 3);
const staleReset = await api.resetGame({ state: fresh, baseRevision: 2 });
check("reset basi ditolak", !staleReset.ok && staleReset.conflict);

/* Save rusak: rekaman tidak terbaca dikembalikan apa adanya
   untuk layar pemulihan, tidak dihilangkan diam-diam. */
storage.map.set(slotKey(1), "bukan-json{{{");
const corrupt = await api.loadGame({});
check("save rusak dikembalikan apa adanya",
  corrupt.state === "bukan-json{{{");
check("parse save rusak gagal jujur", !parseSaveText(corrupt.state!).ok);

/* Ekspor/impor kompatibel format Muse: ekspor dari state
   yang sama bisa diimpor kembali (parseSaveText). */
const rich = { ...freshState(now), coins: 123456, catches: 42 };
const exported = makeExportText(rich, now);
const imported = parseSaveText(exported);
check("ekspor -> impor kompatibel",
  imported.ok && imported.state.coins === 123456 &&
  imported.state.catches === 42);

console.log(`local-save-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
