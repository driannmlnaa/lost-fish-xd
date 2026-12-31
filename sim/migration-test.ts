/* Tes migrasi save Giliran 3. Jalankan: bun sim/migration-test.ts
   Fixture realistis: save sebelum Giliran 2 (tanpa statistik reel),
   save akhir Giliran 2, save fresh hasil reset format lama, kode
   ekspor lama (amplop version 1), ekspor baru (version 3), dan
   save rusak. Nilai sebelum vs sesudah migrasi harus sama; kunci
   koleksi indeks dan zone/unlocked indeks menjadi ID tetap. */
import {
  freshState, makeExportText, migrateSave, parseSaveText, serializeSave,
} from "../src/engine/save";
import { SAVE_VERSION, type GameState } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail = "") {
  if (condition) passed++;
  else { failed++; console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`); }
}
function eq(label: string, actual: unknown, expected: unknown) {
  check(label, JSON.stringify(actual) === JSON.stringify(expected),
    `dapat ${JSON.stringify(actual)}, harusnya ${JSON.stringify(expected)}`);
}

const NOW = 1798656000000;

/* --- Fixture A: save sebelum Giliran 2 (tanpa reelWins/dll) --- */
const preG2 = {
  coins: 123456789.5, gems: 37, runEarned: 987654321, lifetimeEarned: 555000111222,
  catches: 4321, casts: 5000, crits: 210, goldenCaught: 9,
  zone: 2, unlocked: 3, prestigeCount: 1,
  generators: { kucing: 25, teman: 12, perahu: 3 },
  upgrades: { joran: 7, umpan: 4, tas: 2 },
  collection: { "0-0": 900, "0-4": 3, "1-2": 17, "2-3": 2, "2-4": 1 },
  claimed: ["catch10", "catch100", "earn10k", "zone3", "mythic1"],
  sound: false, lastSeen: NOW - 3600000, startedAt: NOW - 86400000 * 10,
};

/* --- Fixture B: save akhir Giliran 2 (ada statistik reel) --- */
const endG2 = {
  ...preG2,
  coins: 42000000000, gems: 64, catches: 9001,
  reelWins: 41, reelFails: 12, reelSkips: 7,
  zone: 4, unlocked: 5,
  collection: { "0-4": 5, "3-4": 2, "4-2": 9, "7-0": 0 },
  claimed: [...preG2.claimed, "catch1000", "gen50", "prestige1"],
  sound: true,
};

function assertPreserved(label: string, before: typeof preG2, after: GameState) {
  eq(`${label} version`, after.version, SAVE_VERSION);
  eq(`${label} koin`, after.coins, before.coins);
  eq(`${label} permata`, after.gems, before.gems);
  eq(`${label} runEarned`, after.runEarned, before.runEarned);
  eq(`${label} lifetimeEarned`, after.lifetimeEarned, before.lifetimeEarned);
  eq(`${label} catches`, after.catches, before.catches);
  eq(`${label} casts`, after.casts, before.casts);
  eq(`${label} crits`, after.crits, before.crits);
  eq(`${label} goldenCaught`, after.goldenCaught, before.goldenCaught);
  eq(`${label} prestigeCount`, after.prestigeCount, before.prestigeCount);
  eq(`${label} generators`, after.generators, before.generators);
  eq(`${label} upgrades`, after.upgrades, before.upgrades);
  eq(`${label} claimed`, after.claimed, before.claimed);
  eq(`${label} sound`, after.sound, before.sound);
  eq(`${label} lastSeen`, after.lastSeen, before.lastSeen);
  eq(`${label} startedAt`, after.startedAt, before.startedAt);
  const beforeTotal = Object.values(before.collection).reduce((a, b) => a + b, 0);
  const afterTotal = Object.values(after.collection).reduce((a, b) => a + b, 0);
  eq(`${label} total koleksi`, afterTotal, beforeTotal);
  eq(`${label} jumlah jenis koleksi`, Object.keys(after.collection).length,
    Object.keys(before.collection).length);
}

const a = migrateSave(preG2, NOW);
check("A diterima", a.ok);
if (a.ok) {
  check("A terdeteksi migrasi", a.migrated && a.sourceVersion === 1);
  assertPreserved("A", preG2, a.state);
  eq("A reelWins default 0", a.state.reelWins, 0);
  eq("A reelFails default 0", a.state.reelFails, 0);
  eq("A reelSkips default 0", a.state.reelSkips, 0);
  eq("A zoneId", a.state.zoneId, "danau-kabut");
  eq("A unlockedZoneIds", a.state.unlockedZoneIds,
    ["kolam-desa", "sungai-jernih", "danau-kabut"]);
  eq("A koleksi 0-0 -> lele-kampung", a.state.collection["lele-kampung"], 900);
  eq("A koleksi 0-4 -> naga-kolam", a.state.collection["naga-kolam"], 3);
  eq("A koleksi 1-2 -> baung-perak", a.state.collection["baung-perak"], 17);
  eq("A koleksi 2-3 -> koi-kabut-abadi", a.state.collection["koi-kabut-abadi"], 2);
  eq("A koleksi 2-4 -> hantu-danau", a.state.collection["hantu-danau"], 1);
  eq("A notation default suffix", a.state.notation, "suffix");
  eq("A pengumuman singkatan belum dilihat", a.state.notationNoticeSeen, false);
}

const b = migrateSave(endG2, NOW);
check("B diterima", b.ok);
if (b.ok) {
  check("B terdeteksi migrasi", b.migrated);
  assertPreserved("B", endG2, b.state);
  eq("B reelWins", b.state.reelWins, 41);
  eq("B reelFails", b.state.reelFails, 12);
  eq("B reelSkips", b.state.reelSkips, 7);
  eq("B zoneId", b.state.zoneId, "pantai-karang");
  eq("B unlockedZoneIds", b.state.unlockedZoneIds,
    ["kolam-desa", "sungai-jernih", "danau-kabut", "rawa-bakau", "pantai-karang"]);
  eq("B koleksi 3-4 -> ratu-rawa", b.state.collection["ratu-rawa"], 2);
  eq("B koleksi 4-2 -> tuna-karang", b.state.collection["tuna-karang"], 9);
  eq("B koleksi 7-0 -> ikan-nebula (0 tetap)", b.state.collection["ikan-nebula"], 0);
}

/* --- Fixture C: save fresh hasil reset format lama --- */
const freshLegacy = {
  coins: 0, gems: 0, runEarned: 0, lifetimeEarned: 0, catches: 0, casts: 0,
  crits: 0, goldenCaught: 0, reelWins: 0, reelFails: 0, reelSkips: 0,
  zone: 0, unlocked: 1, prestigeCount: 0,
  generators: {}, upgrades: {}, collection: {}, claimed: [],
  sound: true, lastSeen: NOW, startedAt: NOW,
};
const c = migrateSave(freshLegacy, NOW);
check("C diterima", c.ok);
if (c.ok) {
  eq("C zoneId", c.state.zoneId, "kolam-desa");
  eq("C unlockedZoneIds", c.state.unlockedZoneIds, ["kolam-desa"]);
  eq("C tanpa pengumuman singkatan", c.state.notationNoticeSeen, true);
  eq("C koin 0", c.state.coins, 0);
}

/* --- Kode ekspor lama (amplop version 1) tetap diterima --- */
const legacyExport = JSON.stringify({
  app: "game-incremental-memancing", version: 1,
  exportedAt: new Date(NOW).toISOString(), state: endG2,
});
const d = parseSaveText(legacyExport, NOW);
check("D ekspor lama diterima", d.ok);
if (d.ok && b.ok) eq("D sama dengan migrasi B", d.state, b.state);

/* --- Save cadangan server lama = save mentah lama --- */
const e = parseSaveText(JSON.stringify(preG2), NOW);
check("E cadangan lama diterima", e.ok);
if (e.ok && a.ok) eq("E sama dengan migrasi A", e.state, a.state);

/* --- Ekspor baru berversi + roundtrip --- */
if (b.ok) {
  const exported = makeExportText(b.state, NOW);
  const envelope = JSON.parse(exported) as { version: number; state: { version: number } };
  eq("F amplop ekspor version", envelope.version, SAVE_VERSION);
  eq("F state ekspor version", envelope.state.version, SAVE_VERSION);
  const roundtrip = parseSaveText(exported, NOW);
  check("F ekspor baru diterima", roundtrip.ok);
  if (roundtrip.ok) {
    check("F bukan migrasi", !roundtrip.migrated);
    eq("F roundtrip sama", roundtrip.state, { ...b.state, lastSeen: NOW });
  }
  const serialized = parseSaveText(serializeSave(b.state, NOW), NOW);
  check("F serializeSave diterima", serialized.ok);
  if (serialized.ok) eq("F serialize roundtrip sama", serialized.state, { ...b.state, lastSeen: NOW });
}

/* --- State fresh baru roundtrip --- */
const fresh = freshState(NOW);
const freshRoundtrip = parseSaveText(serializeSave(fresh, NOW), NOW);
check("G fresh baru diterima", freshRoundtrip.ok);
if (freshRoundtrip.ok) eq("G fresh sama", freshRoundtrip.state, fresh);

/* --- Kunci koleksi campuran lama+baru dijumlahkan --- */
const mixed = migrateSave(
  { ...preG2, collection: { "0-4": 3, "naga-kolam": 2 } }, NOW);
check("H campuran diterima", mixed.ok);
if (mixed.ok) eq("H naga-kolam terjumlah", mixed.state.collection["naga-kolam"], 5);

/* --- Save rusak ditolak, bukan diganti diam-diam --- */
const corruptCases: [string, unknown][] = [
  ["bukan objek", 42],
  ["bukan save game", { hello: "world" }],
  ["koin string", { ...preG2, coins: "banyak" }],
  ["koin negatif", { ...preG2, coins: -5 }],
  ["zone di luar rentang", { ...preG2, zone: 9 }],
  ["unlocked 0", { ...preG2, unlocked: 0 }],
  ["koleksi negatif", { ...preG2, collection: { "0-0": -1 } }],
  ["claimed bukan array", { ...preG2, claimed: "catch10" }],
  ["version masa depan", { ...preG2, version: 99 }],
  ["zoneId tidak dikenal", { ...fresh, zoneId: "zona-gaib" }],
  ["notation tidak dikenal", { ...fresh, notation: "romawi" }],
];
for (const [label, raw] of corruptCases) {
  check(`rusak ditolak: ${label}`, !migrateSave(raw, NOW).ok);
}
check("rusak ditolak: JSON putus", !parseSaveText("{coins:", NOW).ok);
check("rusak ditolak: amplop app lain",
  !parseSaveText(JSON.stringify({ app: "game-lain", version: 1, state: preG2 }), NOW).ok);
check("rusak ditolak: amplop version masa depan",
  !parseSaveText(JSON.stringify({
    app: "game-incremental-memancing", version: 99, state: preG2,
  }), NOW).ok);

/* --- Fixture I: save versi 3 (akhir Giliran 4) -> v4 --- */
const v3Save = {
  version: 3,
  coins: 777000111, gems: 45, runEarned: 3e10, lifetimeEarned: 6e11,
  catches: 5000, casts: 6000, crits: 200, goldenCaught: 8,
  reelWins: 30, reelFails: 9, reelSkips: 4,
  zoneId: "danau-kabut",
  unlockedZoneIds: ["kolam-desa", "sungai-jernih", "danau-kabut"],
  prestigeCount: 1,
  generators: { kucing: 40, teman: 25 },
  upgrades: { joran: 8, tas: 3 },
  collection: { "lele-kampung": 400, "hantu-danau": 1 },
  claimed: ["catch10", "prestige1"],
  sound: true, notation: "suffix", notationNoticeSeen: true,
  lastSeen: NOW - 7200000, startedAt: NOW - 86400000 * 5,
};
const i = migrateSave(v3Save, NOW);
check("I save v3 diterima", i.ok);
if (i.ok) {
  check("I terdeteksi migrasi dari v3", i.migrated && i.sourceVersion === 3);
  eq("I versi jadi SAVE_VERSION", i.state.version, SAVE_VERSION);
  eq("I koin tetap", i.state.coins, v3Save.coins);
  eq("I permata tetap", i.state.gems, v3Save.gems);
  eq("I koleksi tetap", i.state.collection, v3Save.collection);
  eq("I misi tetap", i.state.claimed, v3Save.claimed);
  eq("I statistik minigame tetap",
    [i.state.reelWins, i.state.reelFails, i.state.reelSkips], [30, 9, 4]);
  eq("I mutiara default", [i.state.pearls, i.state.pearlsTotal, i.state.pelayaranCount], [0, 0, 0]);
  eq("I skill default kosong", [i.state.musimSkills, i.state.pelayaranSkills], [[], []]);
  eq("I gaya default", i.state.seasonStyle, "seimbang");
  eq("I otomatisasi default mati",
    [i.state.automation.autoCast, i.state.automation.autoBuyMode, i.state.automation.autoPrestige],
    [false, "off", false]);
  eq("I tanpa pengumuman singkatan ulang", i.state.notationNoticeSeen, true);
}

/* --- Fixture J: save versi 4 (akhir Giliran 5) -> v5 --- */
const v4Save = {
  version: 4,
  coins: 4.5e20, gems: 210, runEarned: 8e20, lifetimeEarned: 3e22,
  catches: 30000, casts: 34000, crits: 1500, goldenCaught: 30,
  reelWins: 400, reelFails: 80, reelSkips: 60,
  zoneId: "samudra-bintang",
  unlockedZoneIds: [
    "kolam-desa", "sungai-jernih", "danau-kabut", "rawa-bakau",
    "pantai-karang", "laut-dalam", "palung-kristal", "samudra-bintang",
  ],
  prestigeCount: 5,
  generators: { kucing: 150, gerbang: 20 },
  upgrades: { joran: 25, umpan: 18, tas: 12 },
  collection: { "lele-kampung": 8000, "dewa-samudra": 4 },
  claimed: ["catch10", "zone8", "prestige3"],
  sound: false, notation: "scientific", notationNoticeSeen: true,
  pearls: 9, pearlsTotal: 31, pelayaranCount: 3,
  musimSkills: ["jadwal-dermaga", "lempar-otomatis"],
  pelayaranSkills: ["peta-lama", "mandor-abadi"],
  seasonStyle: "kolektor",
  automation: {
    autoCast: true, autoBuyMode: "payback", autoBuyReservePct: 10,
    autoPrestige: false, autoPrestigeMinGems: 50, lastAutoPrestigeAt: 0,
  },
  autoCasts: 500, autoBuys: 300, autoPrestiges: 1, lastAutoBuy: "Gerbang Bintang +1",
  lastSeen: NOW - 3600000, startedAt: NOW - 86400000 * 40,
};
const j = migrateSave(v4Save, NOW);
check("J save v4 diterima", j.ok);
if (j.ok) {
  check("J terdeteksi migrasi dari v4", j.migrated && j.sourceVersion === 4);
  eq("J versi jadi 7", j.state.version, 7);
  eq("J koin/permata/mutiara tetap",
    [j.state.coins, j.state.gems, j.state.pearls, j.state.pearlsTotal],
    [v4Save.coins, v4Save.gems, v4Save.pearls, v4Save.pearlsTotal]);
  eq("J koleksi 40 ikan lama tetap", j.state.collection, v4Save.collection);
  eq("J skill tetap", [j.state.musimSkills, j.state.pelayaranSkills],
    [v4Save.musimSkills, v4Save.pelayaranSkills]);
  eq("J gaya + otomatisasi tetap",
    [j.state.seasonStyle, j.state.automation.autoCast, j.state.automation.autoBuyMode],
    ["kolektor", true, "payback"]);
  eq("J rekor kosong, tidak dikarang", j.state.records, {});
  eq("J pity/statistik G6 default 0",
    [j.state.mutationPity, j.state.mutationsCaught, j.state.ilahiCaught,
     j.state.kosmikCaught, j.state.perfectReels],
    [0, 0, 0, 0, 0]);
  eq("J mekanik default nol", j.state.mechanic,
    { gema: 0, pantulan: 0, awan: 0, jejak: 0, surya: 0, cermin: "", gerbang: 0, inti: 0 });
  /* Ekspor v4 (amplop) tetap bisa diimpor. */
  const v4Export = parseSaveText(JSON.stringify({
    app: "game-incremental-memancing", version: 4, state: v4Save,
  }), NOW);
  check("J ekspor amplop v4 diterima", v4Export.ok);
  /* Ekspor baru v5 memuat rekor/mutasi dan roundtrip. */
  const withRecord = {
    ...j.state,
    records: {
      "ratu-sungai-gelap": {
        bestWeightKg: 42.5, bestLengthCm: 180,
        bestMutationId: "kristal" as const, mutations: { kristal: 2, albino: 1 },
      },
    },
    mutationPity: 37, mutationsCaught: 3,
    mechanic: { gema: 4, pantulan: 2, awan: 5, jejak: 9, surya: 0, cermin: "", gerbang: 0, inti: 0 },
    unlockedZoneIds: [...v4Save.unlockedZoneIds, "sungai-bawah-tanah"],
    zoneId: "sungai-bawah-tanah",
  };
  const exported5 = makeExportText(withRecord, NOW);
  const back5 = parseSaveText(exported5, NOW);
  check("J ekspor v5 diterima", back5.ok);
  if (back5.ok) {
    eq("J ekspor v5 roundtrip rekor/mekanik",
      [back5.state.records, back5.state.mechanic, back5.state.mutationPity],
      [withRecord.records, withRecord.mechanic, 37]);
  }
}
/* Save v5 rusak pada field G6 ditolak; ID tak dikenal dibuang. */
check("rusak ditolak: records bukan objek",
  !migrateSave({ ...v4Save, version: 5, records: "banyak" }, NOW).ok);
check("rusak ditolak: rekor berat negatif",
  !migrateSave({ ...v4Save, version: 5,
    records: { "lele-kampung": { bestWeightKg: -1 } } }, NOW).ok);
check("rusak ditolak: bestMutationId gaib",
  !migrateSave({ ...v4Save, version: 5,
    records: { "lele-kampung": { bestMutationId: "berlian" } } }, NOW).ok);
check("rusak ditolak: mechanic.gema string",
  !migrateSave({ ...v4Save, version: 5, mechanic: { gema: "penuh" } }, NOW).ok);
const unknownFish = migrateSave({ ...v4Save, version: 5,
  records: { "ikan-gaib": { bestWeightKg: 9 }, "lele-kampung": { bestWeightKg: 2 } } }, NOW);
check("rekor ikan tak dikenal dibuang",
  unknownFish.ok && Object.keys(unknownFish.state.records).length === 1);

console.log(`Migrasi save: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
