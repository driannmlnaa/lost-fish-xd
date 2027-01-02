import {
  G8, GF, GH, LIVE, aquariumSlotsFor, isBaitId,
} from "../data/balance";
import {
  EXPEDITION_FISH, EXPEDITION_ROUTES, EXPEDITION_SUPPLIES,
} from "../data/expedition";
import {
  FISH_IDS, GENERATORS, LEGACY_RARITY_COUNT, LEGACY_ZONE_COUNT, MUTATIONS,
  RARITIES, UPGRADES, ZONES, legacyFishId, type MutationId, type RarityId,
} from "../data/gameData";
import {
  AQUARIUM_DECOR, AQUARIUM_DECOR_MAX, AQUARIUM_THEMES, PETS, RECIPES,
} from "../data/systems";
import { MUSIM_SKILL_IDS, PELAYARAN_SKILL_IDS } from "../data/skills";
import { GEAR_SLOTS, gearById, starterGearId } from "../data/gear";
import { EVENT_DEFS, MISSION_TEMPLATES } from "../data/world";
import { REDEEM_CODES } from "../data/redeem";
import {
  SAVE_VERSION, defaultAutomation, defaultBoss, defaultEvent,
  defaultExpedition, defaultMechanic, defaultMissions, defaultSecret,
  defaultSkillStats, defaultSystems,
  type AquariumLane, type AquariumThemeId,
  type AutoBuyMode, type BasketMode, type BuffCategory,
  type ExpeditionRouteId, type ExpeditionSupplyId, type FishRecord,
  type GameState, type PetRoleId, type SeasonStyleId,
  type Specimen,
} from "./types";

export const defaultGear = (): GameState["gear"] => ({
  equipped: Object.fromEntries(
    GEAR_SLOTS.map((slot) => [slot.id, starterGearId(slot.id)]),
  ) as GameState["gear"]["equipped"],
  owned: GEAR_SLOTS.map((slot) => starterGearId(slot.id)),
});

/* Save berversi + migrasi (Giliran 3).
   Format yang diterima:
   - save mentah lama sebelum Giliran 2 (tanpa statistik reel),
   - save mentah akhir Giliran 2 (zone/unlocked indeks, kunci
     koleksi "zona-rarity"),
   - save fresh hasil reset (format lama maupun baru),
   - save versi 3 (akhir Giliran 4) -> field Giliran 5 default aman,
   - save versi 4 (akhir Giliran 5) -> field Giliran 6 default aman
     (rekor kosong, tidak dikarang dari koleksi lama),
   - save versi 5 (akhir Giliran 6) -> field Giliran 7 default aman
     (peralatan starter, event/bos/misi kosong, cerita belum
     dibaca; koleksi/rekor/misi terklaim lama utuh),
   - save versi 6 (akhir Giliran 7) -> field Giliran 8 default aman
     (keranjang kosong, belum ada pet/fasilitas; spesimen tidak
     dikarang dari koleksi lama),
   - kode ekspor lama (amplop version 1) dan ekspor baru (version 7),
   - save cadangan server lama (isi sama seperti save mentah lama).
   Semuanya dimigrasi ke SAVE_VERSION dengan ID ikan/zona tetap,
   tanpa mengubah nilai koin, permata, koleksi, misi terklaim,
   pembantu, upgrade, statistik, atau pengaturan suara.
   Save hanya ditolak kalau bentuknya benar-benar salah; field yang
   hilang diisi nilai awal, field yang ada tapi salah tipe/nilai
   membuat save ditolak sebagai rusak (tidak diam-diam diganti). */

export function freshState(nowMs: number = Date.now()): GameState {
  return {
    version: SAVE_VERSION,
    coins: 0, gems: 0, runEarned: 0, lifetimeEarned: 0,
    catches: 0, casts: 0, crits: 0, goldenCaught: 0,
    reelWins: 0, reelFails: 0, reelSkips: 0,
    zoneId: ZONES[0]!.id,
    unlockedZoneIds: [ZONES[0]!.id],
    prestigeCount: 0,
    generators: {}, upgrades: {}, collection: {}, indexTesterBackup: null,
    claimed: [], redeemedCodes: [],
    sound: true,
    fxQuality: "sedang",
    language: "en",
    fxReducedMotion: false,
    fxVibrate: true,
    sfxVolume: 0.8,
    musicVolume: 0.35,
    notation: "suffix",
    pearls: 0, pearlsTotal: 0, pelayaranCount: 0,
    musimSkills: [], pelayaranSkills: [],
    seasonStyle: "seimbang",
    automation: defaultAutomation(),
    autoCasts: 0, autoBuys: 0, autoPrestiges: 0, lastAutoBuy: "",
    records: {}, mutationPity: 0,
    mutationsCaught: 0, ilahiCaught: 0, kosmikCaught: 0, perfectReels: 0,
    mechanic: defaultMechanic(),
    gear: defaultGear(),
    event: defaultEvent(),
    boss: defaultBoss(),
    missions: defaultMissions(),
    expedition: defaultExpedition(),
    secret: defaultSecret(),
    storyRead: [],
    systems: defaultSystems(),
    clockMs: nowMs,
    highestZoneEver: 1,
    generatorsBought: 0,
    eventChoices: 0,
    dailyMissionsClaimed: 0,
    weeklyMissionsClaimed: 0,
    /* Pemain baru/reset tidak perlu pengumuman arti singkatan;
       pengumuman hanya untuk save lama hasil migrasi. */
    notationNoticeSeen: true,
    whatsNewSeenVersion: "",
    offlineBox: null,
    tutorialStep: 0,
    baitId: "dasar",
    perfectStreak: 0,
    skillStats: defaultSkillStats(),
    lastSeen: nowMs, startedAt: nowMs,
  };
}

export type SaveValidation =
  | { ok: true; state: GameState; migrated: boolean; sourceVersion: number }
  | { ok: false; error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

export function migrateSave(raw: unknown, nowMs: number = Date.now()): SaveValidation {
  if (!isRecord(raw)) {
    return { ok: false, error: "The save contents are not recognized game data." };
  }
  const o = raw;
  const corePresent = ["coins", "catches", "lifetimeEarned"].some((k) => k in o);
  if (!corePresent) return { ok: false, error: "This is not a Lost Fish save." };

  let sourceVersion = 1;
  if ("version" in o) {
    if (typeof o.version !== "number" || !Number.isInteger(o.version) || o.version < 1) {
      return { ok: false, error: 'The "version" field in the save is invalid.' };
    }
    if (o.version > SAVE_VERSION) {
      return { ok: false, error: "This save is from a newer game version." };
    }
    sourceVersion = o.version;
  }
  const isCurrent = sourceVersion === SAVE_VERSION;

  const s = freshState(nowMs);
  const numFields = [
    "coins", "gems", "runEarned", "lifetimeEarned", "catches", "casts",
    "crits", "goldenCaught", "reelWins", "reelFails", "reelSkips", "prestigeCount",
    "pearls", "pearlsTotal", "pelayaranCount",
    "autoCasts", "autoBuys", "autoPrestiges",
    "mutationPity", "mutationsCaught", "ilahiCaught", "kosmikCaught",
    "perfectReels",
    "clockMs", "highestZoneEver", "generatorsBought", "eventChoices",
    "dailyMissionsClaimed", "weeklyMissionsClaimed",
  ] as const;
  for (const field of numFields) {
    if (!(field in o)) continue;
    const v = o[field];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
      return { ok: false, error: `The "${field}" field in the save is invalid.` };
    }
    s[field] = v;
  }

  /* Zona: format baru ID tetap; format lama indeks zone/unlocked. */
  if (isCurrent || "zoneId" in o || "unlockedZoneIds" in o) {
    if ("unlockedZoneIds" in o) {
      const v = o.unlockedZoneIds;
      if (!Array.isArray(v) || v.length === 0 ||
          v.some((x) => typeof x !== "string" || !ZONES.some((z) => z.id === x))) {
        return { ok: false, error: 'The "unlockedZoneIds" field in the save is invalid.' };
      }
      s.unlockedZoneIds = [...new Set(v as string[])];
    }
    if ("zoneId" in o) {
      const v = o.zoneId;
      if (typeof v !== "string" || !ZONES.some((z) => z.id === v)) {
        return { ok: false, error: 'The "zoneId" field in the save is invalid.' };
      }
      s.zoneId = v;
    }
    if (!s.unlockedZoneIds.includes(ZONES[0]!.id)) {
      s.unlockedZoneIds = [ZONES[0]!.id, ...s.unlockedZoneIds];
    }
    if (!s.unlockedZoneIds.includes(s.zoneId)) {
      s.zoneId = s.unlockedZoneIds[s.unlockedZoneIds.length - 1] ?? ZONES[0]!.id;
    }
  } else {
    let zoneIndex = 0;
    let unlocked = 1;
    if ("zone" in o) {
      const v = o.zone;
      if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= LEGACY_ZONE_COUNT) {
        return { ok: false, error: 'The "zone" field in the save is invalid.' };
      }
      zoneIndex = v;
    }
    if ("unlocked" in o) {
      const v = o.unlocked;
      if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > LEGACY_ZONE_COUNT) {
        return { ok: false, error: 'The "unlocked" field in the save is invalid.' };
      }
      unlocked = v;
    }
    if (zoneIndex >= unlocked) zoneIndex = unlocked - 1;
    s.unlockedZoneIds = ZONES.slice(0, unlocked).map((z) => z.id);
    s.zoneId = ZONES[zoneIndex]?.id ?? ZONES[0]!.id;
  }

  const record = (
    field: "generators" | "upgrades",
    keep: (key: string) => boolean,
  ): string | null => {
    if (!(field in o)) return null;
    const v = o[field];
    if (!isRecord(v)) return `The "${field}" field in the save is invalid.`;
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(v)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        return `The "${field}" field in the save is invalid.`;
      }
      /* Mentok 500: save lama di atas 500 dipotong ke 500. */
      if (keep(key)) out[key] = Math.min(LIVE.levelCap, Math.floor(value));
    }
    s[field] = out;
    return null;
  };
  const genIds = new Set<string>(GENERATORS.map((g) => g.id));
  const upIds = new Set<string>(UPGRADES.map((u) => u.id));
  const recordError =
    record("generators", (k) => genIds.has(k)) ??
    record("upgrades", (k) => upIds.has(k));
  if (recordError) return { ok: false, error: recordError };

  /* Koleksi: kunci lama "indeksZona-indeksRarity" dipetakan ke ID
     ikan tetap; kunci ID ikan yang sudah baru diterima apa adanya.
     Jumlah per ikan dijumlahkan kalau dua kunci menunjuk ikan sama,
     jadi tidak ada koleksi yang hilang. */
  if ("collection" in o) {
    const v = o.collection;
    if (!isRecord(v)) return { ok: false, error: 'The "collection" field in the save is invalid.' };
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(v)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        return { ok: false, error: 'The "collection" field in the save is invalid.' };
      }
      let fishId: string | null = null;
      if (FISH_IDS.has(key)) {
        fishId = key;
      } else {
        const m = /^(\d+)-(\d+)$/.exec(key);
        if (m && Number(m[1]) < LEGACY_ZONE_COUNT && Number(m[2]) < LEGACY_RARITY_COUNT) {
          fishId = legacyFishId(Number(m[1]), Number(m[2]));
        }
      }
      if (fishId) out[fishId] = (out[fishId] ?? 0) + Math.floor(value);
    }
    s.collection = out;
  }

  /* Cadangan index tester: save lama tidak punya (default
     null dari freshState). Null berarti tidak ada cadangan;
     record berarti jumlah tangkapan sebelum index
     dikosongkan code tester. ID ikan tak dikenal dan nilai
     nol dibuang; nilai rusak menolak save seperti koleksi,
     supaya cadangan progres tidak diam-diam berubah. */
  if ("indexTesterBackup" in o) {
    const v = o.indexTesterBackup;
    if (v === null) {
      s.indexTesterBackup = null;
    } else {
      if (!isRecord(v)) {
        return { ok: false, error: 'The "indexTesterBackup" field in the save is invalid.' };
      }
      const out: Record<string, number> = {};
      for (const [key, value] of Object.entries(v)) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          return { ok: false, error: 'The "indexTesterBackup" field in the save is invalid.' };
        }
        const count = Math.floor(value);
        if (FISH_IDS.has(key) && count > 0) out[key] = count;
      }
      s.indexTesterBackup = out;
    }
  }

  if ("claimed" in o) {
    if (!Array.isArray(o.claimed)) {
      return { ok: false, error: 'The "claimed" field in the save is invalid.' };
    }
    s.claimed = [...new Set(o.claimed.filter((x): x is string => typeof x === "string"))];
  }
  if (typeof o.sound === "boolean") s.sound = o.sound;
  /* Field presentasi Giliran 9: save lama tidak punya (default
     freshState); nilai rusak di-clamp/diabaikan, bukan menolak
     save, karena ini hanya pengaturan tampilan/suara. */
  if (o.fxQuality === "rendah" || o.fxQuality === "sedang" || o.fxQuality === "tinggi") {
    s.fxQuality = o.fxQuality;
  }
  /* The game is English-only now: old Indonesian saves migrate to English. */
  s.language = "en";
  if (typeof o.fxReducedMotion === "boolean") s.fxReducedMotion = o.fxReducedMotion;
  if (typeof o.fxVibrate === "boolean") s.fxVibrate = o.fxVibrate;
  const clamp01 = (v: unknown, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.min(1, Math.max(0, v)) : fallback;
  s.sfxVolume = clamp01(o.sfxVolume, s.sfxVolume);
  s.musicVolume = clamp01(o.musicVolume, s.musicVolume);
  if ("notation" in o) {
    if (o.notation !== "suffix" && o.notation !== "scientific") {
      return { ok: false, error: 'The "notation" field in the save is invalid.' };
    }
    /* Format angka dihapus dari Pengaturan: selalu
       singkatan, save ilmiah lama kembali ke singkatan. */
    s.notation = "suffix";
  }
  if (typeof o.notationNoticeSeen === "boolean") {
    s.notationNoticeSeen = o.notationNoticeSeen;
  } else if (!isCurrent) {
    /* Save lama yang sudah punya progres: tampilkan pengumuman arti
       singkatan baru sekali. Save lama yang masih kosong (fresh hasil
       reset format lama) tidak perlu pengumuman. */
    const hasProgress =
      s.coins > 0 || s.gems > 0 || s.catches > 0 || s.lifetimeEarned > 0 ||
      Object.keys(s.collection).length > 0 || s.claimed.length > 0 ||
      s.unlockedZoneIds.length > 1 || s.prestigeCount > 0;
    s.notationNoticeSeen = !hasProgress;
  }
  /* Banner pembaruan: versi yang sudah ditutup disimpan apa
     adanya; save lama/rusak tanpa field ini dianggap belum
     pernah melihat, jadi banner tampil sekali. */
  if (typeof o.whatsNewSeenVersion === "string") {
    s.whatsNewSeenVersion = o.whatsNewSeenVersion.slice(0, 32);
  }
  /* Box freezer offline: hanya isi berangka wajar yang
     diterima; rusak/kosong = tidak ada box, bukan menolak
     save. Koin di dalamnya belum masuk dompet. */
  if (isRecord(o.offlineBox)) {
    const b = o.offlineBox;
    const num = (v: unknown): number =>
      typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
    const coins = num(b.coins);
    if (coins > 0) {
      s.offlineBox = {
        coins,
        petGain: Math.min(coins, num(b.petGain)),
        elapsedSec: num(b.elapsedSec),
        capSec: num(b.capSec),
        ratePct: Math.min(100, num(b.ratePct)),
      };
    }
  }
  /* Tutorial Giliran 10: nilai tersimpan yang valid dipakai apa
     adanya; save lama tanpa field ini dianggap sudah selesai
     bila ada progres (pemain lama tidak dipaksa tutorial),
     dan mulai dari awal bila save masih kosong. Nilai rusak
     diabaikan, bukan menolak save. */
  if (typeof o.tutorialStep === "number" && Number.isFinite(o.tutorialStep)) {
    const step = Math.floor(o.tutorialStep);
    s.tutorialStep = step >= 99 ? 99 : Math.min(4, Math.max(0, step));
  } else {
    const hasProgress =
      s.casts > 0 || s.catches > 0 || s.coins > 0 || s.gems > 0 ||
      s.lifetimeEarned > 0 || Object.keys(s.collection).length > 0 ||
      s.claimed.length > 0 || s.unlockedZoneIds.length > 1 ||
      s.prestigeCount > 0;
    s.tutorialStep = hasProgress ? 99 : 0;
  }
  /* Field Giliran F: save lama tidak punya (umpan dasar,
     rentetan 0, statistik kosong). Nilai rusak diabaikan/
     di-clamp, bukan menolak save: ini pilihan + statistik
     keahlian, bukan progres ekonomi inti. Rentetan di-clamp
     ke cap supaya save hasil edit tidak memberi bonus lewat cap. */
  if (isBaitId(o.baitId)) s.baitId = o.baitId;
  if (typeof o.perfectStreak === "number" && Number.isFinite(o.perfectStreak)) {
    s.perfectStreak = Math.min(
      GF.bite.streakCap, Math.max(0, Math.floor(o.perfectStreak)));
  }
  if (isRecord(o.skillStats)) {
    const stats = defaultSkillStats();
    for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
      const v = o.skillStats[key];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        stats[key] = Math.floor(v);
      }
    }
    stats.bestStreak = Math.min(GF.bite.streakCap, stats.bestStreak);
    s.skillStats = stats;
  }
  /* Field Giliran 5: save lama tidak punya, default aman dari
     freshState. Save baru yang field-nya salah tipe ditolak;
     ID skill tak dikenal dibuang (bukan merusak save). */
  const skillList = (
    field: "musimSkills" | "pelayaranSkills", known: ReadonlySet<string>,
  ): string | null => {
    if (!(field in o)) return null;
    const v = o[field];
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) {
      return `The "${field}" field in the save is invalid.`;
    }
    s[field] = [...new Set((v as string[]).filter((x) => known.has(x)))];
    return null;
  };
  const skillError =
    skillList("musimSkills", MUSIM_SKILL_IDS) ??
    skillList("pelayaranSkills", PELAYARAN_SKILL_IDS);
  if (skillError) return { ok: false, error: skillError };
  /* Total mutiara tidak boleh lebih kecil dari saldo. */
  if (s.pearlsTotal < s.pearls) s.pearlsTotal = s.pearls;
  if ("seasonStyle" in o) {
    const v = o.seasonStyle;
    if (v !== "seimbang" && v !== "pemburu" && v !== "nelayan" && v !== "kolektor") {
      return { ok: false, error: 'The "seasonStyle" field in the save is invalid.' };
    }
    s.seasonStyle = v as SeasonStyleId;
  }
  if ("automation" in o) {
    const v = o.automation;
    if (!isRecord(v)) return { ok: false, error: 'The "automation" field in the save is invalid.' };
    const auto = defaultAutomation();
    if ("autoCast" in v) {
      if (typeof v.autoCast !== "boolean") return { ok: false, error: 'The "automation.autoCast" field in the save is invalid.' };
      auto.autoCast = v.autoCast;
    }
    if ("autoBuyMode" in v) {
      if (v.autoBuyMode !== "off" && v.autoBuyMode !== "termurah" && v.autoBuyMode !== "payback") {
        return { ok: false, error: 'The "automation.autoBuyMode" field in the save is invalid.' };
      }
      auto.autoBuyMode = v.autoBuyMode as AutoBuyMode;
    }
    if ("autoBuyReservePct" in v) {
      if (typeof v.autoBuyReservePct !== "number" ||
        ![0, 10, 25, 50].includes(v.autoBuyReservePct)) {
        return { ok: false, error: 'The "automation.autoBuyReservePct" field in the save is invalid.' };
      }
      auto.autoBuyReservePct = v.autoBuyReservePct;
    }
    if ("autoPrestige" in v) {
      if (typeof v.autoPrestige !== "boolean") return { ok: false, error: 'The "automation.autoPrestige" field in the save is invalid.' };
      auto.autoPrestige = v.autoPrestige;
    }
    if ("autoPrestigeMinGems" in v) {
      if (typeof v.autoPrestigeMinGems !== "number" ||
        !Number.isFinite(v.autoPrestigeMinGems) || v.autoPrestigeMinGems < 1) {
        return { ok: false, error: 'The "automation.autoPrestigeMinGems" field in the save is invalid.' };
      }
      auto.autoPrestigeMinGems = Math.floor(v.autoPrestigeMinGems);
    }
    if ("lastAutoPrestigeAt" in v) {
      if (typeof v.lastAutoPrestigeAt !== "number" ||
        !Number.isFinite(v.lastAutoPrestigeAt) || v.lastAutoPrestigeAt < 0) {
        return { ok: false, error: 'The "automation.lastAutoPrestigeAt" field in the save is invalid.' };
      }
      auto.lastAutoPrestigeAt = v.lastAutoPrestigeAt;
    }
    s.automation = auto;
  }
  if ("lastAutoBuy" in o) {
    if (typeof o.lastAutoBuy !== "string") {
      return { ok: false, error: 'The "lastAutoBuy" field in the save is invalid.' };
    }
    s.lastAutoBuy = o.lastAutoBuy.slice(0, 200);
  }
  /* Field Giliran 6: rekor per spesies + penghitung mekanik zona.
     Save lama tidak punya, default kosong/nol dari freshState —
     rekor tidak dikarang dari jumlah koleksi lama. ID ikan atau
     mutasi tak dikenal dibuang; nilai salah tipe menolak save. */
  if ("records" in o) {
    const v = o.records;
    if (!isRecord(v)) return { ok: false, error: 'The "records" field in the save is invalid.' };
    const mutationIds = new Set<string>(MUTATIONS.map((m) => m.id));
    const out: Record<string, FishRecord> = {};
    for (const [fishId, raw] of Object.entries(v)) {
      if (!isRecord(raw)) {
        return { ok: false, error: 'The "records" field in the save is invalid.' };
      }
      const num = (field: string): number | null => {
        const value = raw[field];
        if (value === undefined) return 0;
        return typeof value === "number" && Number.isFinite(value) && value >= 0
          ? value
          : null;
      };
      const bestWeightKg = num("bestWeightKg");
      const bestLengthCm = num("bestLengthCm");
      if (bestWeightKg === null || bestLengthCm === null) {
        return { ok: false, error: 'The "records" field in the save is invalid.' };
      }
      let bestMutationId: MutationId | null = null;
      if (raw.bestMutationId !== undefined && raw.bestMutationId !== null) {
        if (typeof raw.bestMutationId !== "string" ||
            !mutationIds.has(raw.bestMutationId)) {
          return { ok: false, error: 'The "records" field in the save is invalid.' };
        }
        bestMutationId = raw.bestMutationId as MutationId;
      }
      const mutations: Partial<Record<MutationId, number>> = {};
      if (raw.mutations !== undefined) {
        if (!isRecord(raw.mutations)) {
          return { ok: false, error: 'The "records" field in the save is invalid.' };
        }
        for (const [mutationId, count] of Object.entries(raw.mutations)) {
          if (typeof count !== "number" || !Number.isFinite(count) || count < 0) {
            return { ok: false, error: 'The "records" field in the save is invalid.' };
          }
          if (mutationIds.has(mutationId)) {
            mutations[mutationId as MutationId] = Math.floor(count);
          }
        }
      }
      if (FISH_IDS.has(fishId)) {
        out[fishId] = { bestWeightKg, bestLengthCm, bestMutationId, mutations };
      }
    }
    s.records = out;
  }
  if ("mechanic" in o) {
    const v = o.mechanic;
    if (!isRecord(v)) return { ok: false, error: 'The "mechanic" field in the save is invalid.' };
    const mechanic = defaultMechanic();
    for (const field of ["gema", "pantulan", "awan", "jejak", "surya", "gerbang", "inti"] as const) {
      if (!(field in v)) continue;
      const value = v[field];
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        return { ok: false, error: `The "mechanic.${field}" field in the save is invalid.` };
      }
      mechanic[field] = Math.floor(value);
    }
    /* Penghitung dibatasi cap mekaniknya supaya save rusak/aneh
       tidak memberi bonus di luar desain. */
    mechanic.gema = Math.min(10, mechanic.gema);
    mechanic.pantulan = mechanic.pantulan % 5;
    mechanic.awan = mechanic.awan % 8;
    mechanic.jejak = Math.min(20, mechanic.jejak);
    mechanic.surya = Math.min(8, mechanic.surya);
    mechanic.gerbang = mechanic.gerbang % 6;
    mechanic.inti = Math.min(5, mechanic.inti);
    if ("cermin" in v) {
      if (typeof v.cermin !== "string") {
        return { ok: false, error: 'The "mechanic.cermin" field in the save is invalid.' };
      }
      mechanic.cermin = MUTATIONS.some((m) => m.id === v.cermin) ? v.cermin : "";
    }
    s.mechanic = mechanic;
  }

  /* Field Giliran 7: peralatan, event, bos, misi harian/mingguan,
     ikan rahasia, cerita terbaca. Save lama tidak punya, default
     aman dari freshState. ID tak dikenal dibuang; nilai salah
     tipe menolak save. */
  if ("gear" in o) {
    const v = o.gear;
    if (!isRecord(v) || !isRecord(v.equipped) || !Array.isArray(v.owned)) {
      return { ok: false, error: 'The "gear" field in the save is invalid.' };
    }
    const gear = defaultGear();
    const owned = new Set(gear.owned);
    for (const id of v.owned) {
      if (typeof id !== "string") {
        return { ok: false, error: 'The "gear.owned" field in the save is invalid.' };
      }
      if (gearById(id)) owned.add(id);
    }
    gear.owned = [...owned];
    for (const slot of GEAR_SLOTS) {
      const equippedId = v.equipped[slot.id];
      if (equippedId === undefined) continue;
      if (typeof equippedId !== "string") {
        return { ok: false, error: 'The "gear.equipped" field in the save is invalid.' };
      }
      const option = gearById(equippedId);
      if (option && option.slot === slot.id && owned.has(option.id)) {
        gear.equipped[slot.id] = option.id;
      }
    }
    s.gear = gear;
  }
  if ("event" in o) {
    const v = o.event;
    if (!isRecord(v)) return { ok: false, error: 'The "event" field in the save is invalid.' };
    const event = defaultEvent();
    const eventIds = new Set(EVENT_DEFS.map((e) => e.id));
    for (const field of ["offerId", "activeId", "activeChoiceId"] as const) {
      if (!(field in v)) continue;
      if (typeof v[field] !== "string") {
        return { ok: false, error: `The "event.${field}" field in the save is invalid.` };
      }
      event[field] = v[field] as string;
    }
    for (const field of ["offerExpiresAt", "activeUntil", "cooldownUntil", "lastOfferSlot"] as const) {
      if (!(field in v)) continue;
      if (typeof v[field] !== "number" || !Number.isFinite(v[field])) {
        return { ok: false, error: `The "event.${field}" field in the save is invalid.` };
      }
      event[field] = v[field] as number;
    }
    if (event.offerId && !eventIds.has(event.offerId)) event.offerId = "";
    if (event.activeId && !eventIds.has(event.activeId)) {
      event.activeId = ""; event.activeChoiceId = ""; event.activeUntil = 0;
    }
    s.event = event;
  }
  if ("boss" in o) {
    const v = o.boss;
    if (!isRecord(v)) return { ok: false, error: 'The "boss" field in the save is invalid.' };
    const boss = defaultBoss();
    const zoneIds = new Set(ZONES.map((z) => z.id));
    const numRecord = (field: "wins" | "cooldownUntil"): string | null => {
      if (!(field in v)) return null;
      const raw = v[field];
      if (!isRecord(raw)) return `The "boss.${field}" field in the save is invalid.`;
      for (const [zoneId, value] of Object.entries(raw)) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          return `The "boss.${field}" field in the save is invalid.`;
        }
        if (zoneIds.has(zoneId)) boss[field][zoneId] = Math.floor(value);
      }
      return null;
    };
    const bossError = numRecord("wins") ?? numRecord("cooldownUntil");
    if (bossError) return { ok: false, error: bossError };
    if ("lastWinDay" in v) {
      if (!isRecord(v.lastWinDay)) {
        return { ok: false, error: 'The "boss.lastWinDay" field in the save is invalid.' };
      }
      for (const [zoneId, value] of Object.entries(v.lastWinDay)) {
        if (typeof value !== "string") {
          return { ok: false, error: 'The "boss.lastWinDay" field in the save is invalid.' };
        }
        if (zoneIds.has(zoneId)) boss.lastWinDay[zoneId] = value.slice(0, 10);
      }
    }
    for (const field of ["attempts", "perfectWins"] as const) {
      if (!(field in v)) continue;
      if (typeof v[field] !== "number" || !Number.isFinite(v[field]) || (v[field] as number) < 0) {
        return { ok: false, error: `The "boss.${field}" field in the save is invalid.` };
      }
      boss[field] = Math.floor(v[field] as number);
    }
    s.boss = boss;
  }
  if ("missions" in o) {
    const v = o.missions;
    if (!isRecord(v)) return { ok: false, error: 'The "missions" field in the save is invalid.' };
    const missions = defaultMissions();
    for (const field of ["dailyKey", "weeklyKey"] as const) {
      if (!(field in v)) continue;
      if (typeof v[field] !== "string") {
        return { ok: false, error: `The "missions.${field}" field in the save is invalid.` };
      }
      missions[field] = (v[field] as string).slice(0, 10);
    }
    const templateIds = new Set(MISSION_TEMPLATES.map((m) => m.id));
    for (const field of ["daily", "weekly"] as const) {
      if (!(field in v)) continue;
      const raw = v[field];
      if (!Array.isArray(raw)) {
        return { ok: false, error: `The "missions.${field}" field in the save is invalid.` };
      }
      for (const entry of raw) {
        if (!isRecord(entry) || typeof entry.templateId !== "string" ||
            typeof entry.target !== "number" || !Number.isFinite(entry.target) ||
            typeof entry.baseline !== "number" || !Number.isFinite(entry.baseline) ||
            typeof entry.rewardCoins !== "number" || !Number.isFinite(entry.rewardCoins) ||
            typeof entry.claimed !== "boolean") {
          return { ok: false, error: `The "missions.${field}" field in the save is invalid.` };
        }
        if (templateIds.has(entry.templateId)) {
          missions[field].push({
            templateId: entry.templateId,
            target: Math.max(1, Math.floor(entry.target)),
            baseline: Math.max(0, entry.baseline),
            rewardCoins: Math.max(0, entry.rewardCoins),
            claimed: entry.claimed,
          });
        }
      }
    }
    if ("carryover" in v) {
      const raw = v.carryover;
      if (!Array.isArray(raw)) {
        return { ok: false, error: 'The "missions.carryover" field in the save is invalid.' };
      }
      for (const entry of raw) {
        if (!isRecord(entry) || typeof entry.templateId !== "string" ||
            typeof entry.target !== "number" || !Number.isFinite(entry.target) ||
            typeof entry.baseline !== "number" || !Number.isFinite(entry.baseline) ||
            typeof entry.rewardCoins !== "number" || !Number.isFinite(entry.rewardCoins) ||
            typeof entry.claimed !== "boolean" ||
            (entry.period !== "daily" && entry.period !== "weekly") ||
            typeof entry.periodKey !== "string") {
          return { ok: false, error: 'The "missions.carryover" field in the save is invalid.' };
        }
        if (templateIds.has(entry.templateId) && !entry.claimed) {
          missions.carryover.push({
            templateId: entry.templateId,
            target: Math.max(1, Math.floor(entry.target)),
            baseline: Math.max(0, entry.baseline),
            rewardCoins: Math.max(0, entry.rewardCoins),
            claimed: false,
            period: entry.period,
            periodKey: entry.periodKey.slice(0, 10),
          });
        }
      }
    }
    s.missions = missions;
  }

  /* Field Giliran H: ekspedisi + jurnal ikan khas. Save lama
     tidak punya, default belum pernah ekspedisi. ID tak dikenal
     dibuang; angka di-clamp ke desain (hasil perjalanan aktif
     tidak bisa melebihi cap-nya); tipe salah menolak save. */
  if ("expedition" in o) {
    const v = o.expedition;
    if (!isRecord(v)) {
      return { ok: false, error: 'The "expedition" field in the save is invalid.' };
    }
    const expedition = defaultExpedition();
    const badExp = (field: string) => ({
      ok: false as const,
      error: `The "expedition.${field}" field in the save is invalid.`,
    });
    const nonNegExp = (value: unknown): number | null =>
      typeof value === "number" && Number.isFinite(value) && value >= 0
        ? value : null;
    for (const field of [
      "totalRuns", "completedRuns", "failedRuns", "runsToday",
    ] as const) {
      if (!(field in v)) continue;
      const value = nonNegExp(v[field]);
      if (value === null) return badExp(field);
      expedition[field] = Math.floor(value);
    }
    if ("runsDayKey" in v) {
      if (typeof v.runsDayKey !== "string") return badExp("runsDayKey");
      expedition.runsDayKey = v.runsDayKey.slice(0, 10);
    }
    if ("lastResult" in v) {
      if (typeof v.lastResult !== "string") return badExp("lastResult");
      expedition.lastResult = v.lastResult.slice(0, 400);
    }
    if ("fish" in v) {
      if (!isRecord(v.fish)) return badExp("fish");
      const fishIds = new Set(EXPEDITION_FISH.map((f) => f.id));
      for (const [id, raw] of Object.entries(v.fish)) {
        if (!isRecord(raw)) return badExp("fish");
        const count = nonNegExp(raw.count);
        const bestWeightKg = nonNegExp(raw.bestWeightKg);
        if (count === null || bestWeightKg === null) return badExp("fish");
        if (fishIds.has(id) && count > 0) {
          expedition.fish[id] = {
            count: Math.floor(count), bestWeightKg,
          };
        }
      }
    }
    if ("active" in v && v.active !== null) {
      const a = v.active;
      if (!isRecord(a)) return badExp("active");
      const routeIds = new Set<string>(EXPEDITION_ROUTES.map((r) => r.id));
      const supplyIds = new Set<string>(
        EXPEDITION_SUPPLIES.map((x) => x.id));
      const fishIds = new Set(EXPEDITION_FISH.map((f) => f.id));
      const seed = nonNegExp(a.seed);
      const step = nonNegExp(a.step);
      const bekal = nonNegExp(a.bekal);
      const haulCoins = nonNegExp(a.haulCoins);
      const capCoins = nonNegExp(a.capCoins);
      const dayFactor = nonNegExp(a.dayFactor);
      const startedAt = nonNegExp(a.startedAt);
      if (seed === null || step === null || bekal === null ||
          haulCoins === null || capCoins === null ||
          dayFactor === null || startedAt === null ||
          typeof a.routeId !== "string" || !isBaitId(a.baitId) ||
          !Array.isArray(a.supplies) ||
          a.supplies.some((x) => typeof x !== "string") ||
          !Array.isArray(a.fishCaught) ||
          a.fishCaught.some((x) => typeof x !== "string") ||
          !Array.isArray(a.log) ||
          a.log.some((x) => typeof x !== "string")) {
        return badExp("active");
      }
      /* Rute tak dikenal: perjalanan aktif dibuang, jurnal dan
         statistik ekspedisi tetap utuh. */
      if (routeIds.has(a.routeId)) {
        const cap = Math.min(
          capCoins,
          GH.expedition.capFracLifetime * Math.max(s.lifetimeEarned, 1),
        );
        expedition.active = {
          seed: Math.floor(seed),
          routeId: a.routeId as ExpeditionRouteId,
          baitId: a.baitId,
          supplies: [...new Set(a.supplies as string[])]
            .filter((id) => supplyIds.has(id))
            .slice(0, GH.expedition.supplyPicks) as ExpeditionSupplyId[],
          step: Math.min(GH.expedition.steps, Math.floor(step)),
          bekal: Math.min(20, Math.floor(bekal)),
          haulCoins: Math.min(haulCoins, cap),
          capCoins: cap,
          dayFactor: Math.min(1, dayFactor),
          fishCaught: (a.fishCaught as string[])
            .filter((id) => fishIds.has(id)).slice(0, 12),
          log: (a.log as string[]).map((x) => x.slice(0, 300)).slice(-6),
          startedAt,
        };
      }
    }
    s.expedition = expedition;
  }
  if ("secret" in o) {
    const v = o.secret;
    if (!isRecord(v)) return { ok: false, error: 'The "secret" field in the save is invalid.' };
    const secret = defaultSecret();
    if ("auroraEpic" in v) {
      if (typeof v.auroraEpic !== "number" || !Number.isFinite(v.auroraEpic) || v.auroraEpic < 0) {
        return { ok: false, error: 'The "secret.auroraEpic" field in the save is invalid.' };
      }
      secret.auroraEpic = Math.floor(v.auroraEpic);
    }
    if ("ready" in v) {
      if (!Array.isArray(v.ready) || v.ready.some((x) => typeof x !== "string")) {
        return { ok: false, error: 'The "secret.ready" field in the save is invalid.' };
      }
      secret.ready = [...new Set((v.ready as string[]).filter((id) => FISH_IDS.has(id)))];
    }
    /* Misi Forgotten: save lama tidak punya field ini
       (default kosong); nilai rusak dibuang per field,
       bukan menggagalkan seluruh save. */
    if ("forgotten" in v && isRecord(v.forgotten)) {
      const f = v.forgotten;
      const questIds = new Set([
        "forgotten-1", "forgotten-2", "forgotten-3", "forgotten-4",
      ]);
      if (Array.isArray(f.completed)) {
        secret.forgotten.completed = [...new Set(
          f.completed.filter(
            (x): x is string => typeof x === "string" && questIds.has(x)))];
      }
      secret.forgotten.baitQuestId =
        typeof f.baitQuestId === "string" && questIds.has(f.baitQuestId)
          ? f.baitQuestId : null;
      if (isRecord(f.counters)) {
        for (const [key, value] of Object.entries(f.counters)) {
          if (/^forgotten-[1-4]:[a-zA-Z]+$/.test(key) &&
              typeof value === "number" && Number.isFinite(value) &&
              value >= 0) {
            secret.forgotten.counters[key] = Math.floor(value);
          }
        }
      }
    }
    s.secret = secret;
  }
  if ("storyRead" in o) {
    if (!Array.isArray(o.storyRead) ||
        o.storyRead.some((x) => typeof x !== "string")) {
      return { ok: false, error: 'The "storyRead" field in the save is invalid.' };
    }
    const zoneIds = new Set(ZONES.map((z) => z.id));
    s.storyRead = [...new Set((o.storyRead as string[]).filter((id) => zoneIds.has(id)))];
  }
  /* Jejak code redeem terklaim: save lama tidak punya
     (default kosong dari freshState); ID tak dikenal dibuang
     supaya code yang dihapus dari daftar tidak mengunci apa
     pun, duplikat disatukan. Code tester berulang tidak
     pernah dicatat di sini, jadi hash-nya ikut dibuang bila
     somehow ada di save. */
  if ("redeemedCodes" in o) {
    if (!Array.isArray(o.redeemedCodes) ||
        o.redeemedCodes.some((x) => typeof x !== "string")) {
      return { ok: false, error: 'The "redeemedCodes" field in the save is invalid.' };
    }
    const known = new Set(
      REDEEM_CODES.filter((c) => !c.repeatable).map((c) => c.hash));
    s.redeemedCodes = [...new Set(
      (o.redeemedCodes as string[]).filter((hash) => known.has(hash)))];
  }
  /* Field Giliran 8: pet/akuarium/masak/pasar/keranjang. Save
     versi 6 ke bawah tidak punya, default aman dari freshState —
     spesimen tidak dikarang dari koleksi lama. ID tak dikenal
     dibuang; angka negatif/NaN menolak save; level dan cap
     dibatasi desain supaya save aneh tidak memberi bonus tak
     terbatas. */
  if ("systems" in o) {
    const v = o.systems;
    if (!isRecord(v)) return { ok: false, error: 'The "systems" field in the save is invalid.' };
    const systems = defaultSystems();
    const bad = (field: string) => ({
      ok: false as const,
      error: `The "systems.${field}" field in the save is invalid.`,
    });
    const nonNeg = (value: unknown): number | null =>
      typeof value === "number" && Number.isFinite(value) && value >= 0
        ? value : null;

    if ("basketMode" in v) {
      if (v.basketMode !== "jual" && v.basketMode !== "umum" &&
          v.basketMode !== "pilihan" && v.basketMode !== "semua") {
        return bad("basketMode");
      }
      systems.basketMode = v.basketMode as BasketMode;
    }
    if ("basketAutoStore" in v) {
      if (typeof v.basketAutoStore !== "boolean") return bad("basketAutoStore");
      systems.basketAutoStore = v.basketAutoStore;
    }

    const rarityIds = new Set<string>(RARITIES.map((r) => r.id));
    const mutationIds = new Set<string>(MUTATIONS.map((m) => m.id));
    const zoneIds = new Set(ZONES.map((z) => z.id));
    const seenUids = new Set<string>();
    const parseSpecimens = (
      raw: unknown, field: string, cap: number,
    ): Specimen[] | null => {
      if (!Array.isArray(raw)) return null;
      const out: Specimen[] = [];
      for (const entry of raw) {
        if (!isRecord(entry) ||
            typeof entry.uid !== "string" || entry.uid.length === 0 ||
            typeof entry.fishId !== "string" ||
            typeof entry.rarityId !== "string" ||
            typeof entry.zoneId !== "string") return null;
        const weightKg = nonNeg(entry.weightKg);
        const lengthCm = nonNeg(entry.lengthCm);
        const baseValue = nonNeg(entry.baseValue);
        const caughtAt = nonNeg(entry.caughtAt);
        if (weightKg === null || lengthCm === null ||
            baseValue === null || caughtAt === null) return null;
        if (entry.mutationId !== null && entry.mutationId !== undefined &&
            (typeof entry.mutationId !== "string" ||
             !mutationIds.has(entry.mutationId))) return null;
        if (typeof entry.favorite !== "boolean" ||
            typeof entry.record !== "boolean") return null;
        if (!FISH_IDS.has(entry.fishId) || !rarityIds.has(entry.rarityId) ||
            !zoneIds.has(entry.zoneId)) continue;
        if (seenUids.has(entry.uid)) continue;
        seenUids.add(entry.uid);
        out.push({
          uid: entry.uid.slice(0, 80),
          fishId: entry.fishId,
          rarityId: entry.rarityId as RarityId,
          mutationId: (entry.mutationId ?? null) as MutationId | null,
          zoneId: entry.zoneId,
          weightKg, lengthCm, baseValue, caughtAt,
          favorite: entry.favorite,
          record: entry.record,
          source: typeof entry.source === "string"
            ? entry.source.slice(0, 20) : "manual",
        });
        if (out.length >= cap) break;
      }
      void field;
      return out;
    };

    if ("inventory" in v) {
      const parsed = parseSpecimens(
        v.inventory, "inventory", G8.basketCap + 40);
      if (!parsed) return bad("inventory");
      systems.inventory = parsed;
    }

    if ("pet" in v) {
      if (!isRecord(v.pet)) return bad("pet");
      const petIds = new Set<string>(PETS.map((p) => p.id));
      if ("owned" in v.pet) {
        if (!isRecord(v.pet.owned)) return bad("pet.owned");
        for (const [id, raw] of Object.entries(v.pet.owned)) {
          if (!isRecord(raw)) return bad("pet.owned");
          const level = nonNeg(raw.level);
          const xp = nonNeg(raw.xp);
          const catches = nonNeg(raw.catches);
          const goldenHelps = nonNeg(raw.goldenHelps);
          if (level === null || xp === null ||
              catches === null || goldenHelps === null) {
            return bad("pet.owned");
          }
          if (petIds.has(id)) {
            systems.pet.owned[id as PetRoleId] = {
              level: Math.min(G8.pet.maxLevel, Math.max(1, Math.floor(level))),
              xp: Math.floor(xp),
              catches: Math.floor(catches),
              goldenHelps: Math.floor(goldenHelps),
            };
          }
        }
      }
      if ("activeId" in v.pet) {
        if (v.pet.activeId !== null &&
            (typeof v.pet.activeId !== "string" ||
             !petIds.has(v.pet.activeId))) return bad("pet.activeId");
        systems.pet.activeId = v.pet.activeId as PetRoleId | null;
      }
      if (systems.pet.activeId &&
          !systems.pet.owned[systems.pet.activeId]) {
        systems.pet.activeId = null;
      }
      if ("nextCatchAt" in v.pet) {
        const next = nonNeg(v.pet.nextCatchAt);
        if (next === null) return bad("pet.nextCatchAt");
        systems.pet.nextCatchAt = next;
      }
      if ("lastCatchText" in v.pet) {
        if (typeof v.pet.lastCatchText !== "string") return bad("pet.lastCatchText");
        systems.pet.lastCatchText = v.pet.lastCatchText.slice(0, 200);
      }
    }

    const facilityLevel = (
      raw: unknown, maxLevel: number, field: string,
    ): number | null => {
      if (!isRecord(raw)) return null;
      const level = nonNeg(raw.level);
      if (level === null) return null;
      void field;
      return Math.min(maxLevel, Math.floor(level));
    };

    if ("aquarium" in v) {
      const level = facilityLevel(v.aquarium, G8.aquarium.maxLevel, "aquarium");
      if (level === null || !isRecord(v.aquarium)) return bad("aquarium");
      systems.aquarium.level = level;
      if ("displays" in v.aquarium) {
        const parsed = parseSpecimens(
          v.aquarium.displays, "aquarium.displays",
          Math.max(0, aquariumSlotsFor(level)));
        if (!parsed) return bad("aquarium.displays");
        systems.aquarium.displays = parsed;
      }
      /* Tata akuarium (Giliran G): save lama tidak punya
         theme/decor/layout — default aman dari defaultSystems,
         urutan pajangan lama dipertahankan apa adanya. ID tak
         dikenal dibuang, layout hanya untuk uid yang benar-benar
         dipajang (tidak menggandakan spesimen), nilai di luar
         rentang di-clamp. */
      const aq = v.aquarium;
      if ("theme" in aq) {
        if (typeof aq.theme !== "string") return bad("aquarium.theme");
        if (AQUARIUM_THEMES.some((t) => t.id === aq.theme)) {
          systems.aquarium.theme = aq.theme as AquariumThemeId;
        }
      }
      if ("decor" in aq) {
        if (!Array.isArray(aq.decor) ||
            aq.decor.some((x) => typeof x !== "string")) {
          return bad("aquarium.decor");
        }
        const known = new Set(AQUARIUM_DECOR.map((d) => d.id));
        systems.aquarium.decor = [...new Set(
          (aq.decor as string[]).filter((id) => known.has(id)),
        )].slice(0, AQUARIUM_DECOR_MAX);
      }
      if ("layout" in aq) {
        if (!isRecord(aq.layout)) return bad("aquarium.layout");
        const displayUids = new Set(
          systems.aquarium.displays.map((d) => d.uid));
        for (const [uid, raw] of Object.entries(aq.layout)) {
          if (!displayUids.has(uid)) continue;
          if (!isRecord(raw)) return bad("aquarium.layout");
          const lane: AquariumLane =
            raw.lane === "atas" || raw.lane === "bawah" ? raw.lane
            : raw.lane === "tengah" ? "tengah" : "tengah";
          if ("lane" in raw && raw.lane !== "atas" &&
              raw.lane !== "tengah" && raw.lane !== "bawah") {
            return bad("aquarium.layout");
          }
          const sizeRaw = raw.size === undefined ? 2 : nonNeg(raw.size);
          if (sizeRaw === null) return bad("aquarium.layout");
          if ("flip" in raw && typeof raw.flip !== "boolean") {
            return bad("aquarium.layout");
          }
          systems.aquarium.layout[uid] = {
            lane,
            size: (Math.min(3, Math.max(1, Math.floor(sizeRaw))) as 1 | 2 | 3),
            flip: raw.flip === true,
          };
        }
      }
    }

    const recipeIds = new Set(RECIPES.map((r) => r.id));
    if ("cooking" in v) {
      const level = facilityLevel(v.cooking, G8.cooking.maxLevel, "cooking");
      if (level === null || !isRecord(v.cooking)) return bad("cooking");
      const cooking = systems.cooking;
      cooking.level = level;
      const raw = v.cooking;
      if ("queue" in raw && raw.queue !== null) {
        if (!isRecord(raw.queue) ||
            typeof raw.queue.recipeId !== "string") return bad("cooking.queue");
        const startedAt = nonNeg(raw.queue.startedAt);
        const readyAt = nonNeg(raw.queue.readyAt);
        if (startedAt === null || readyAt === null) return bad("cooking.queue");
        if (recipeIds.has(raw.queue.recipeId)) {
          cooking.queue = {
            recipeId: raw.queue.recipeId, startedAt, readyAt,
          };
        }
      }
      if ("dishes" in raw) {
        if (!isRecord(raw.dishes)) return bad("cooking.dishes");
        let total = 0;
        for (const [id, count] of Object.entries(raw.dishes)) {
          const value = nonNeg(count);
          if (value === null) return bad("cooking.dishes");
          if (recipeIds.has(id) && total < G8.cooking.dishCap) {
            const kept = Math.min(
              Math.floor(value), G8.cooking.dishCap - total);
            if (kept > 0) cooking.dishes[id] = kept;
            total += kept;
          }
        }
      }
      if ("buffs" in raw) {
        if (!Array.isArray(raw.buffs)) return bad("cooking.buffs");
        const categories = new Set(["semua", "manual", "mutasi", "bos"]);
        const seenCategories = new Set<string>();
        for (const entry of raw.buffs) {
          if (!isRecord(entry) ||
              typeof entry.recipeId !== "string" ||
              typeof entry.category !== "string" ||
              !categories.has(entry.category)) return bad("cooking.buffs");
          const magnitude = nonNeg(entry.magnitude);
          const until = nonNeg(entry.until);
          if (magnitude === null || until === null) return bad("cooking.buffs");
          if (!recipeIds.has(entry.recipeId)) continue;
          if (seenCategories.has(entry.category)) continue;
          seenCategories.add(entry.category);
          cooking.buffs.push({
            recipeId: entry.recipeId,
            category: entry.category as BuffCategory,
            /* Cap besar buff: level dapur maks x faktor resep maks. */
            magnitude: Math.min(
              magnitude,
              G8.cooking.buffPerLevel * G8.cooking.maxLevel * 1.6),
            until,
          });
        }
      }
      for (const field of ["cookDayKey", "useDayKey"] as const) {
        if (!(field in raw)) continue;
        if (typeof raw[field] !== "string") return bad(`cooking.${field}`);
        cooking[field] = (raw[field] as string).slice(0, 10);
      }
      for (const field of [
        "cookedToday", "usedToday", "totalCooked", "totalUsed",
      ] as const) {
        if (!(field in raw)) continue;
        const value = nonNeg(raw[field]);
        if (value === null) return bad(`cooking.${field}`);
        cooking[field] = Math.floor(value);
      }
      cooking.cookedToday = Math.min(
        cooking.cookedToday, G8.cooking.maxCookPerDay);
      cooking.usedToday = Math.min(
        cooking.usedToday, G8.cooking.maxUsePerDay);
    }

    if ("market" in v) {
      const level = facilityLevel(v.market, G8.market.maxLevel, "market");
      if (level === null || !isRecord(v.market)) return bad("market");
      const market = systems.market;
      market.level = level;
      const raw = v.market;
      for (const field of [
        "units", "costBasis", "turnoverUsed", "lastTradeAt", "totalTrades",
      ] as const) {
        if (!(field in raw)) continue;
        const value = nonNeg(raw[field]);
        if (value === null) return bad(`market.${field}`);
        market[field] = field === "totalTrades" ? Math.floor(value) : value;
      }
      if ("totalProfit" in raw) {
        if (typeof raw.totalProfit !== "number" ||
            !Number.isFinite(raw.totalProfit)) return bad("market.totalProfit");
        market.totalProfit = raw.totalProfit;
      }
      if ("turnoverDayKey" in raw) {
        if (typeof raw.turnoverDayKey !== "string") {
          return bad("market.turnoverDayKey");
        }
        market.turnoverDayKey = raw.turnoverDayKey.slice(0, 10);
      }
    }

    if ("stats" in v) {
      if (!isRecord(v.stats)) return bad("stats");
      for (const field of [
        "stored", "displayed", "petCatches",
        "specimensSold", "specimensCooked",
      ] as const) {
        if (!(field in v.stats)) continue;
        const value = nonNeg(v.stats[field]);
        if (value === null) return bad(`stats.${field}`);
        systems.stats[field] = Math.floor(value);
      }
    }

    s.systems = systems;
  }

  /* Zona tertinggi pernah terbuka tidak boleh lebih kecil dari
     yang sedang terbuka (retroaktif untuk save lama). */
  s.highestZoneEver = Math.max(
    s.highestZoneEver, s.unlockedZoneIds.length, 1);
  if (s.clockMs <= 0) s.clockMs = nowMs;
  if (typeof o.lastSeen === "number" && Number.isFinite(o.lastSeen) && o.lastSeen > 0) {
    s.lastSeen = o.lastSeen;
  }
  if (typeof o.startedAt === "number" && Number.isFinite(o.startedAt) && o.startedAt > 0) {
    s.startedAt = o.startedAt;
  }
  /* Transient log lines written by older Indonesian builds are
     cleared so no Indonesian text survives the migration. */
  const looksIndonesian = (text: string): boolean =>
    /\b(ikan|koin|bekal|keranjang|dermaga|zona|hasil|pulang|berangkat|ekspedisi|tangkapan|membawa|menangkap|bergabung|diadopsi|terakhir|pembelian|langkah|perjalanan|mundur|selesai|habis|kamu|yang|dan|dari|untuk|dengan|tidak|sudah|belum)\b/i.test(text);
  if (looksIndonesian(s.expedition.lastResult)) s.expedition.lastResult = "";
  if (s.expedition.active) {
    s.expedition.active = {
      ...s.expedition.active,
      log: s.expedition.active.log.filter((line) => !looksIndonesian(line)),
    };
  }
  if (looksIndonesian(s.systems.pet.lastCatchText)) {
    s.systems.pet.lastCatchText = "";
  }
  if (looksIndonesian(s.lastAutoBuy)) s.lastAutoBuy = "";
  return { ok: true, state: s, migrated: !isCurrent, sourceVersion };
}

/* Menerima kode ekspor (amplop {app, version, state}) maupun JSON
   state mentah, format lama maupun baru. */
export function parseSaveText(text: string, nowMs: number = Date.now()): SaveValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "The save code cannot be read (not complete JSON). Check your copy again." };
  }
  if (isRecord(parsed) && ("app" in parsed || "state" in parsed)) {
    if (parsed.app !== "game-incremental-memancing") {
      return { ok: false, error: "This code is not a Lost Fish export." };
    }
    if (typeof parsed.version === "number" && parsed.version > SAVE_VERSION) {
      return { ok: false, error: "This export code is from a newer game version." };
    }
    return migrateSave(parsed.state, nowMs);
  }
  return migrateSave(parsed, nowMs);
}

/* Teks save utama/cadangan yang ditulis ke server: state berversi
   apa adanya (bukan amplop), lastSeen dimajukan ke sekarang. */
export const serializeSave = (s: GameState, nowMs: number = Date.now()): string =>
  JSON.stringify({ ...s, version: SAVE_VERSION, lastSeen: nowMs });

/* Kode ekspor baru: amplop berversi eksplisit. */
export const makeExportText = (s: GameState, nowMs: number = Date.now()): string =>
  JSON.stringify({
    app: "game-incremental-memancing",
    version: SAVE_VERSION,
    exportedAt: new Date(nowMs).toISOString(),
    state: { ...s, version: SAVE_VERSION, lastSeen: nowMs },
  });
