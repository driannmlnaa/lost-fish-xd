/* Tes Giliran I — performa dan QA.
   Jalankan: bun sim/giliran-i-test.ts
   Fixture sandbox saja (pemain baru/tengah/akhir/migrasi lama);
   save live tidak disentuh. Membuktikan:
   1. empat tahap pemain bisa dimuat, dimainkan (tick/beli),
      diserialisasi di bawah batas server 200.000 karakter, dan
      roundtrip tanpa kehilangan progres;
   2. offline lama ber-cap persis, jam mundur tidak memberi
      gain negatif/tidak mengunci, jam maju setahun tidak
      melebihi cap, lastSeen rusak/masa depan aman, offline
      tidak dobel saat reload cepat;
   3. cap waktu save memakai jam terjangkar (statis di
      controller) + simpan ulang saat online/pagehide;
   4. beli maks vs satu-satu hasil dan harga sama;
   5. angka akhir (Dc ke atas) terbaca, tidak NaN/Infinity;
   6. selector jam terkuantisasi (statis) dan penjaga ketukan
      cepat tetap ada (statis); dua sesi/revisi dibuktikan
      sim/save-hotfix-test.ts + delete-backup-test.ts.
   FPS/frame HP asli: BELUM DITES (tidak ada alat ukur frame
   di lingkungan ini); biaya tick engine diukur terpisah dan
   dicatat di PROGRESS.md, bukan diklaim sebagai FPS. */
import { readFileSync } from "node:fs";
import { ALL_FISH, GENERATORS, UPGRADES, ZONES } from "../src/data/gameData";
import {
  applyOffline, applyTick, advanceClock, buyGenerator, ensureMissions,
} from "../src/engine/actions";
import { anchoredNow } from "../src/engine/clock";
import { cpsOf, offlineCapSec } from "../src/engine/economy";
import { fmt } from "../src/engine/format";
import {
  freshState, migrateSave, parseSaveText, serializeSave,
} from "../src/engine/save";
import type { GameState } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const read = (path: string) => readFileSync(path, "utf8");
const NOW = 1798701000000;
const DAY = 86400000;

/* ---------- Fixture empat tahap ---------- */
const baru = freshState(NOW);
const tengah: GameState = ensureMissions({
  ...freshState(NOW - 7 * DAY),
  coins: 4.2e9, gems: 180, runEarned: 9e9, lifetimeEarned: 3e10,
  catches: 5200, casts: 6100, prestigeCount: 2,
  unlockedZoneIds: ZONES.slice(0, 8).map((z) => z.id),
  zoneId: ZONES[7]!.id, highestZoneEver: 8,
  generators: Object.fromEntries(GENERATORS.slice(0, 10).map((g) => [g.id, 80])),
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 12])),
  collection: Object.fromEntries(ALL_FISH.slice(0, 55).map((f) => [f.id, 40])),
  clockMs: NOW, lastSeen: NOW,
});
const akhir: GameState = ensureMissions({
  ...freshState(NOW - 60 * DAY),
  coins: 5e33, gems: 5000, pearls: 900, runEarned: 1e34,
  lifetimeEarned: 2e34, catches: 1e6, casts: 1.1e6, prestigeCount: 40,
  pelayaranCount: 6,
  unlockedZoneIds: ZONES.map((z) => z.id),
  zoneId: ZONES[15]!.id, highestZoneEver: 16,
  generators: Object.fromEntries(GENERATORS.map((g) => [g.id, 300])),
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 50])),
  collection: Object.fromEntries(ALL_FISH.map((f) => [f.id, 999])),
  records: Object.fromEntries(ALL_FISH.map((f) => [f.id, {
    bestWeightKg: 12.3, bestLengthCm: 88, bestMutationId: "emas" as const,
    mutations: { emas: 3, pelangi: 1 },
  }])),
  clockMs: NOW, lastSeen: NOW,
});
/* Save lama pra-Giliran 2 (format indeks), seperti fixture
   migrasi lama: pemain lama harus tetap bisa masuk. */
const lamaMentah = {
  coins: 123456789.5, gems: 37, runEarned: 987654321,
  lifetimeEarned: 555000111222, catches: 4321, casts: 5000,
  crits: 210, goldenCaught: 9, zone: 2, unlocked: 3, prestigeCount: 1,
  generators: { kucing: 25, teman: 12, perahu: 3 },
  upgrades: { joran: 7, umpan: 4, tas: 2 },
  collection: { "0-0": 900, "0-4": 3, "1-2": 17 },
  claimed: ["catch10", "catch100"], sound: false,
  lastSeen: NOW - 3600000, startedAt: NOW - 10 * DAY,
};
const lama = migrateSave(lamaMentah, NOW);
check("fixture lama termigrasi", lama.ok && lama.migrated);

const stages: [string, GameState][] = [
  ["baru", baru], ["tengah", tengah], ["akhir", akhir],
  ...(lama.ok ? [["lama-migrasi", lama.state] as [string, GameState]] : []),
];
for (const [name, s] of stages) {
  const text = serializeSave(s, NOW);
  check(`${name}: save di bawah batas server 200.000`,
    text.length < 200000, `${text.length} karakter`);
  const back = parseSaveText(text, NOW);
  check(`${name}: roundtrip diterima`, back.ok);
  if (back.ok) {
    check(`${name}: koin utuh roundtrip`, back.state.coins === s.coins);
    check(`${name}: zona utuh roundtrip`,
      back.state.unlockedZoneIds.length === s.unlockedZoneIds.length);
    check(`${name}: koleksi utuh roundtrip`,
      Object.keys(back.state.collection).length ===
        Object.keys(s.collection).length);
  }
  /* Dimainkan: tick 1 jam waktu nyata tidak NaN dan tidak
     mengurangi koin; jam efektif maju monotonik. */
  let played = s;
  for (let i = 0; i < 360; i++) {
    played = advanceClock(applyTick(played, 10), NOW + (i + 1) * 10000);
  }
  check(`${name}: tick 1 jam koin tidak turun/NaN`,
    Number.isFinite(played.coins) && played.coins >= s.coins);
  check(`${name}: clockMs monotonik`, played.clockMs >= s.clockMs);
}
check("akhir: cps positif berhingga",
  Number.isFinite(cpsOf(akhir)) && cpsOf(akhir) > 0);

/* ---------- Offline lama + jam diganti ---------- */
{
  const cap = offlineCapSec(akhir);
  const hour = applyOffline({ ...akhir, lastSeen: NOW - 3600000 }, NOW);
  const month = applyOffline({ ...akhir, lastSeen: NOW - 30 * DAY }, NOW);
  const year = applyOffline({ ...akhir, lastSeen: NOW - 365 * DAY }, NOW);
  check("offline 1 jam memberi gain", hour.gain > 0);
  check("offline 30 hari = persis cap (sama dengan 1 tahun)",
    month.gain === year.gain && month.gain > hour.gain,
    `cap ${cap} dtk`);
  check("offline ber-cap tidak melebihi cap x cps",
    month.gain <= cap * cpsOf(akhir) * 1.0001 + 1);
  const back = applyOffline({ ...akhir, lastSeen: NOW + 365 * DAY }, NOW);
  check("lastSeen masa depan: gain 0, koin tidak berubah",
    back.gain === 0 && back.state.coins === akhir.coins);
  const fiveSec = applyOffline({ ...akhir, lastSeen: NOW - 5000 }, NOW);
  check("offline 5 detik gain kecil berhingga",
    Number.isFinite(fiveSec.gain) && fiveSec.gain >= 0);
  /* Reload cepat sesudah offline dibayar tidak dobel: lastSeen
     sudah dimajukan ke sekarang oleh pembayaran pertama. */
  const paid = applyOffline({ ...akhir, lastSeen: NOW - DAY }, NOW);
  const again = applyOffline(paid.state, NOW + 5000);
  check("offline tidak dobel saat reload cepat",
    paid.gain > 0 && again.gain < paid.gain * 0.01,
    `kedua ${again.gain} vs pertama ${paid.gain}`);
  /* Jam perangkat diganti di tengah sesi: jangkar server +
     elapsed monotonik tidak peduli jam perangkat. */
  const anchor = { serverMs: NOW, perfMs: 1000 };
  check("jam terjangkar kebal jam perangkat maju setahun",
    anchoredNow(anchor, 61000, NOW + 365 * DAY) === NOW + 60000);
  check("jam terjangkar kebal jam perangkat mundur setahun",
    anchoredNow(anchor, 61000, NOW - 365 * DAY) === NOW + 60000);
  check("tanpa jangkar fallback jam perangkat (jujur)",
    anchoredNow(null, 61000, NOW + 1234) === NOW + 1234);
  /* advanceClock tidak mundur walau nowMs mundur. */
  const adv = advanceClock(akhir, NOW - 365 * DAY);
  check("advanceClock high-water tidak mundur",
    adv.clockMs === akhir.clockMs);
}

/* ---------- Beli maks vs satu-satu ---------- */
{
  const rich: GameState = { ...tengah, coins: 1e12 };
  const gen = GENERATORS[3]!;
  const bulk = buyGenerator(rich, gen.id, "max");
  let single = rich;
  let singleCost = 0;
  for (let i = 0; i < bulk.amount; i++) {
    const r = buyGenerator(single, gen.id, 1);
    if (!r.afford) break;
    single = r.state;
    singleCost += r.cost;
  }
  check("beli maks membeli >1", bulk.amount > 1, `${bulk.amount}`);
  check("beli maks = satu-satu (jumlah)",
    (single.generators[gen.id] ?? 0) === (bulk.state.generators[gen.id] ?? 0));
  check("beli maks = satu-satu (harga total)",
    Math.abs(singleCost - bulk.cost) <= Math.max(1, bulk.cost * 1e-9),
    `${singleCost} vs ${bulk.cost}`);
  check("beli maks koin tidak negatif", bulk.state.coins >= 0);
  const broke = buyGenerator({ ...rich, coins: 0 }, gen.id, "max");
  check("beli maks tanpa koin tidak mengubah state",
    broke.amount === 0 && broke.state.coins === 0);
}

/* ---------- Angka akhir terbaca ---------- */
for (const n of [1e33, 5e33, 9.99e35, 1e36, 1e42, 1e45, 1e60, 1e100]) {
  const text = fmt(n);
  check(`fmt ${n.toExponential(0)} terbaca (${text})`,
    !text.includes("NaN") && !text.includes("∞") && text.length <= 10);
}
check("fmt Dc persis", fmt(5e33) === "5,00Dc", fmt(5e33));

/* ---------- Statis: jalur simpan + ketukan cepat + selector ---------- */
{
  const controller = read("src/hooks/useGameController.ts");
  check("serializeSave utama memakai jam terjangkar",
    controller.includes("serializeSave(s, systemNow())"));
  check("tidak ada serializeSave tanpa cap waktu terjangkar",
    !/serializeSave\((s|fresh)\)/.test(controller));
  check("ekspor memakai jam terjangkar",
    controller.includes("makeExportText(s, systemNow())"));
  check("impor lastSeen jam terjangkar",
    controller.includes("lastSeen: systemNow()"));
  check("simpan ulang saat online + pagehide",
    controller.includes('addEventListener("online"') &&
    controller.includes('addEventListener("pagehide"'));
  check("autosave berkala tetap ada (retry jaringan putus)",
    controller.includes("window.setInterval(save, 4000)"));
  check("antrean tulis tunggal tetap ada",
    controller.includes("writeChainRef"));
  check("sesi basi berhenti menyimpan",
    controller.includes("staleSessionRef.current) return"));
  const fishing = read("src/screens/FishingScreen.tsx");
  check("layar Mancing tidak memilih clockMs mentah",
    !fishing.includes("useGameSelector((s) => s.clockMs"));
  const world = read("src/components/WorldSections.tsx");
  check("strip cuaca/event terkuantisasi per menit",
    world.includes("Math.floor(s.clockMs / 60000)") &&
    world.includes("eventClockKey"));
  const app = read("src/App.tsx");
  check("catatan pengukuran lazy tercatat di App",
    app.includes("tidak memecah chunk"));
}

console.log(`\nGiliran I: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
