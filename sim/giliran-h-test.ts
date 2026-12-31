/* Tes Giliran H — alasan kembali dan endgame.
   Jalankan: bun sim/giliran-h-test.ts
   Membuktikan:
   1. kontrak mingguan: pergantian minggu memindahkan yang
      belum terklaim ke tertunda (progres+hadiah utuh, bisa
      diselesaikan dan diklaim), absen tidak menumpuk kontrak,
      cap tertunda membuang yang belum selesai tertua dan tidak
      pernah yang sudah selesai, target skala tahap + metrik
      keadaan tidak gratis/mustahil, sistem belum terbuka tidak
      dipaksa, hadiah ber-cap;
   2. jam server: jangkar monotonik kebal ganti jam perangkat,
      fallback perangkat jujur sebelum sinkron;
   3. ekspedisi: terkunci sebelum zona 16, keputusan rute/
      umpan/perlengkapan, cabang simpul deterministik, risiko
      lawan hadiah, gagal/mundur tidak menghapus progres utama,
      cap hadiah + menyusut harian, ikan khas tercatat jurnal,
      bisa diulang bervariasi, kondisi mingguan bergilir;
   4. migrasi save lama tanpa field H + roundtrip + clamp;
   5. pacing: target milestone santai hasil kalibrasi ulang ada
      di simulator (angka hasil dibuktikan bun sim/v1-sim.ts).
   HP asli/360px: BELUM DITES. */
import { readFileSync } from "node:fs";
import {
  GH, contractWeeklyScaleFor, expeditionDayFactorFor,
} from "../src/data/balance";
import {
  EXPEDITION_FISH, EXPEDITION_ROUTES, expeditionNodeOptions,
  expeditionWeeklyCondition,
} from "../src/data/expedition";
import { ALL_FISH, ZONES } from "../src/data/gameData";
import { GEAR_OPTIONS } from "../src/data/gear";
import { weeklyKeyAt } from "../src/data/world";
import {
  claimAllRewards, claimMission, ensureMissions, missionProgress,
} from "../src/engine/actions";
import { anchoredNow } from "../src/engine/clock";
import {
  abandonExpedition, chooseExpeditionNode, currentExpeditionOptions,
  expeditionUnlocked, startExpedition,
} from "../src/engine/expedition";
import { freshState, migrateSave, serializeSave } from "../src/engine/save";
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

/* Senin 2026-12-28 10:00 lokal sebagai titik awal kontrak. */
const MONDAY = new Date(2026, 11, 28, 10, 0, 0).getTime();
const WEEK = 7 * 86400000;

function stateAt(zones: number, patch: Partial<GameState> = {}): GameState {
  const base = freshState(MONDAY);
  return {
    ...base,
    clockMs: MONDAY,
    lifetimeEarned: 1e15,
    coins: 1e12,
    unlockedZoneIds: ZONES.slice(0, zones).map((z) => z.id),
    zoneId: ZONES[zones - 1]!.id,
    highestZoneEver: zones,
    ...patch,
  };
}

/* ---------- 1: kontrak mingguan ---------- */
{
  const s = ensureMissions(stateAt(4));
  check("2 kontrak mingguan dibuat", s.missions.weekly.length === 2);
  check("kunci mingguan Senin berjalan",
    s.missions.weeklyKey === weeklyKeyAt(MONDAY));
  check("target mingguan skala tahap awal (zona 4 = x0,5)",
    contractWeeklyScaleFor(4) === 0.5 &&
    contractWeeklyScaleFor(16) === 1.25);
  check("hadiah kontrak ber-cap fraksi lifetime",
    s.missions.weekly.every((e) =>
      e.rewardCoins <= 0.01 * s.lifetimeEarned * 1.0001 ||
      e.rewardCoins <= 50 * 200));
  /* Sistem belum terbuka tidak dipaksa: zona 4 belum ada
     masak (6)/pasar (7)/ilahi-kosmik (13). */
  check("kontrak tidak memaksa sistem belum terbuka",
    s.missions.weekly.every((e) =>
      !["masak", "pasar", "ilahi-kosmik", "musim"].includes(e.templateId)));

  /* Selesaikan satu kontrak, jangan klaim, lalu minggu berganti:
     harus pindah ke tertunda dan tetap bisa diklaim. */
  const entry = s.missions.weekly[0]!;
  const boosted: GameState = {
    ...s, catches: 1e7, crits: 1e6, mutationsCaught: 1e5,
    goldenCaught: 1e5, reelWins: 1e6, perfectReels: 1e5,
    generatorsBought: 1e6, prestigeCount: 100,
    boss: { ...s.boss, wins: { a: 99 } },
    systems: {
      ...s.systems,
      stats: { ...s.systems.stats, petCatches: 1e5, displayed: 1e5 },
    },
  };
  check("kontrak selesai sebelum minggu berganti",
    missionProgress(boosted, entry).done);
  const nextWeek = ensureMissions(
    { ...boosted, clockMs: MONDAY + WEEK });
  check("minggu berganti membuat kontrak baru",
    nextWeek.missions.weeklyKey !== s.missions.weeklyKey &&
    nextWeek.missions.weekly.length === 2);
  const carried = nextWeek.missions.carryover.find(
    (e) => e.templateId === entry.templateId && e.period === "weekly");
  check("yang selesai belum terklaim pindah ke tertunda",
    !!carried && carried.rewardCoins === entry.rewardCoins &&
    carried.periodKey === s.missions.weeklyKey);
  const claimed = claimMission(
    nextWeek, true, entry.templateId, s.missions.weeklyKey);
  check("kontrak tertunda tetap bisa diklaim sesudah minggu berganti",
    claimed.coins === entry.rewardCoins &&
    claimed.state.weeklyMissionsClaimed ===
      nextWeek.weeklyMissionsClaimed + 1);
  check("klaim tertunda dobel ditolak",
    claimMission(claimed.state, true, entry.templateId,
      s.missions.weeklyKey).coins === 0);

  /* Yang belum selesai juga tertunda dan progresnya lanjut. */
  const partial = ensureMissions(stateAt(4));
  const partialEntry = partial.missions.weekly[0]!;
  const moved = ensureMissions(
    { ...partial, clockMs: MONDAY + WEEK });
  const movedEntry = moved.missions.carryover.find(
    (e) => e.templateId === partialEntry.templateId);
  check("yang belum selesai tertunda dengan baseline sama",
    !!movedEntry && movedEntry.baseline === partialEntry.baseline &&
    movedEntry.target === partialEntry.target);

  /* Absen 8 minggu: kontrak baru hanya satu set, tertunda
     tidak menumpuk 8 minggu (cap), tidak ada hukuman. */
  const absent = ensureMissions(
    { ...partial, clockMs: MONDAY + 8 * WEEK });
  check("absen lama tidak menumpuk kontrak berminggu-minggu",
    absent.missions.weekly.length === 2 &&
    absent.missions.carryover.length <= GH.contracts.carryoverCap + 2);
  check("absen tidak mengurangi koin/progres",
    absent.coins === partial.coins &&
    absent.lifetimeEarned === partial.lifetimeEarned);

  /* Cap tertunda: yang selesai tidak dibuang, yang belum
     selesai tertua digantikan. */
  const manyCarry = ensureMissions({
    ...stateAt(4),
    clockMs: MONDAY + WEEK,
    missions: {
      dailyKey: "", weeklyKey: weeklyKeyAt(MONDAY),
      daily: [], weekly: [],
      carryover: Array.from({ length: 10 }, (_, i) => ({
        templateId: "tangkap",
        target: i === 0 ? 1 : 100000,
        baseline: 0,
        rewardCoins: 100 + i,
        claimed: false,
        period: "weekly" as const,
        periodKey: `2026-01-${String(i + 1).padStart(2, "0")}`,
      })),
    },
    catches: 5,
  });
  check("cap tertunda: selesai dipertahankan, belum selesai dipangkas",
    manyCarry.missions.carryover.length <= GH.contracts.carryoverCap &&
    manyCarry.missions.carryover.some((e) => e.rewardCoins === 100));

  /* Klaim semua ikut mengklaim tertunda yang selesai. */
  const claimAll = claimAllRewards(nextWeek);
  check("klaim semua mencakup kontrak tertunda",
    claimAll.coins >= entry.rewardCoins &&
    claimAll.state.missions.carryover.every(
      (e) => !missionProgress(claimAll.state, e).done));

  /* Metrik keadaan: target = sekarang + tambahan, bukan gratis. */
  let speciesChecked = false;
  for (let week = 0; week < 30 && !speciesChecked; week++) {
    const st = ensureMissions({
      ...stateAt(16),
      clockMs: MONDAY + week * WEEK,
      collection: Object.fromEntries(
        ALL_FISH.slice(0, 50).map((f) => [f.id, 1])),
    });
    const sp = [...st.missions.weekly, ...st.missions.daily]
      .find((e) => e.templateId === "spesies");
    if (sp) {
      speciesChecked = true;
      check("target spesies = koleksi sekarang + tambahan",
        sp.target > 50 && !missionProgress(st, sp).done,
        `target=${sp.target}`);
    }
  }
  check("template spesies muncul dalam 30 minggu sampel", speciesChecked);
  /* Koleksi/peralatan mentok: template tidak dipilih lagi. */
  const maxed = ensureMissions({
    ...stateAt(16),
    collection: Object.fromEntries(ALL_FISH.map((f) => [f.id, 1])),
    gear: {
      ...stateAt(16).gear,
      owned: GEAR_OPTIONS.map((g) => g.id),
    },
  });
  check("metrik mentok tidak dipilih (tidak mustahil)",
    [...maxed.missions.weekly, ...maxed.missions.daily].every(
      (e) => e.templateId !== "spesies" && e.templateId !== "peralatan"));
}

/* ---------- 2: jam server ---------- */
{
  const anchor = { serverMs: MONDAY, perfMs: 1000 };
  check("jangkar server + elapsed monotonik",
    anchoredNow(anchor, 61000, MONDAY - 999999999) === MONDAY + 60000);
  check("jam perangkat dimajukan seminggu tidak mengubah waktu game",
    anchoredNow(anchor, 61000, MONDAY + WEEK) === MONDAY + 60000);
  check("jam perangkat dimundurkan tidak mengubah waktu game",
    anchoredNow(anchor, 61000, MONDAY - WEEK) === MONDAY + 60000);
  check("fallback sebelum sinkron = jam perangkat (jujur)",
    anchoredNow(null, 61000, MONDAY) === MONDAY);
  const controller = read("src/hooks/useGameController.ts");
  check("controller memakai jangkar monotonik, bukan offset perangkat",
    controller.includes("anchoredNow") &&
    !controller.includes("clockOffsetRef"));
  check("UI menyebut fallback jam perangkat dengan jujur",
    read("src/screens/MissionsScreen.tsx")
      .includes("Jam server belum terjangkau"));
}

/* ---------- 3: ekspedisi ---------- */
{
  const locked = stateAt(15);
  check("ekspedisi terkunci sebelum zona 16",
    !expeditionUnlocked(locked) &&
    !startExpedition(locked, "karang", "dasar",
      ["lampu-palung", "senar-baja"]).ok);
  const endgame = stateAt(16, { lifetimeEarned: 1e33, coins: 1e30 });
  check("ekspedisi terbuka sesudah zona 16", expeditionUnlocked(endgame));
  /* Prestige tidak mengunci lagi: highestZoneEver tetap 16. */
  check("prestige tidak mengunci ekspedisi lagi",
    expeditionUnlocked({ ...endgame, unlockedZoneIds: [ZONES[0]!.id] }));

  const started = startExpedition(endgame, "karang", "aroma",
    ["umpan-wangi", "senar-baja"]);
  check("berangkat dengan rute+umpan+2 perlengkapan", started.ok);
  const active = started.state.expedition.active!;
  check("cap hadiah = fraksi lifetime",
    Math.abs(active.capCoins -
      GH.expedition.capFracLifetime * endgame.lifetimeEarned) < 1);
  check("tidak bisa berangkat dobel",
    !startExpedition(started.state, "tenang", "dasar", []).ok);
  const options = currentExpeditionOptions(started.state);
  check("dua simpul cabang berbeda tiap langkah",
    !!options && options[0].id !== options[1].id);
  check("simpul deterministik dari seed (reload tidak mengocok)",
    JSON.stringify(expeditionNodeOptions(active.seed, 0, 6)) ===
    JSON.stringify(options));

  /* Mainkan sampai selesai dengan rng aman (selalu besar =
     risiko tidak kena, ikan khas tidak kena kecuali peluang
     sangat tinggi). Keputusan selalu pilihan pertama. */
  let s = started.state;
  let guard = 0;
  while (s.expedition.active && guard++ < 20) {
    const result = chooseExpeditionNode(s, 0, 
      currentExpeditionOptions(s)![0].choices[0].id, () => 0.99);
    check(`langkah ${guard} valid`, result.ok, result.message);
    s = result.state;
  }
  check("perjalanan selesai dalam 6 langkah",
    !s.expedition.active && s.expedition.completedRuns === 1);
  check("hadiah selesai tidak melebihi cap",
    s.coins - endgame.coins <= active.capCoins * 1.0001 &&
    s.coins > endgame.coins,
    `gain=${s.coins - endgame.coins} cap=${active.capCoins}`);

  /* Gagal: bekal dikuras risiko terus (rng selalu 0 = risiko
     kena, pusaran gagal). Pilih simpul berisiko bila ada. */
  let risky = startExpedition(endgame, "palung", "kilat",
    ["lampu-palung", "umpan-wangi"]).state;
  const coinsBefore = risky.coins;
  guard = 0;
  while (risky.expedition.active && guard++ < 20) {
    const opts = currentExpeditionOptions(risky)!;
    const idx = opts.findIndex((n) =>
      ["pusaran", "arus", "mancing"].includes(n.id));
    const node = opts[idx >= 0 ? idx : 0]!;
    const choice = node.id === "pusaran" ? "masuk"
      : node.id === "arus" ? "terjang"
      : node.id === "mancing" ? "jauh"
      : node.choices[0].id;
    risky = chooseExpeditionNode(
      risky, idx >= 0 ? idx : 0, choice, () => 0).state;
  }
  check("gagal kehabisan bekal tercatat",
    risky.expedition.failedRuns === 1 && !risky.expedition.active);
  check("gagal tidak menghapus progres utama, hasil sebagian pulang",
    risky.coins >= coinsBefore &&
    risky.lifetimeEarned >= endgame.lifetimeEarned &&
    risky.highestZoneEver === 16);

  /* Mundur sukarela membawa pulang hasil terkumpul. */
  let retreat = startExpedition(endgame, "tenang", "tenang",
    ["kotak-bekal", "senar-baja"]).state;
  check("kotak bekal menambah bekal awal",
    retreat.expedition.active!.bekal ===
      GH.expedition.startBekal + 2);
  retreat = chooseExpeditionNode(retreat, 0,
    currentExpeditionOptions(retreat)![0].choices[0].id,
    () => 0.99).state;
  const haulBefore = retreat.expedition.active!.haulCoins;
  const abandoned = abandonExpedition(retreat);
  check("mundur membawa pulang hasil utuh",
    abandoned.ok && abandoned.coins === haulBefore &&
    !abandoned.state.expedition.active);

  /* Menyusut harian: perjalanan ke-3 hari yang sama faktor < 1. */
  check("faktor hari penuh lalu menyusut",
    expeditionDayFactorFor(0) === 1 &&
    expeditionDayFactorFor(1) === 1 &&
    expeditionDayFactorFor(2) === GH.expedition.diminishingPerExtraRun &&
    expeditionDayFactorFor(3) <
      expeditionDayFactorFor(2));
  let daily = endgame;
  for (let i = 0; i < 2; i++) {
    daily = startExpedition(daily, "tenang", "dasar",
      ["senar-baja", "kotak-bekal"]).state;
    daily = abandonExpedition(daily).state;
  }
  const third = startExpedition(daily, "tenang", "dasar",
    ["senar-baja", "kotak-bekal"]);
  check("perjalanan ke-3 hari sama cap menyusut",
    third.state.expedition.active!.dayFactor < 1 &&
    third.state.expedition.active!.capCoins <
      GH.expedition.capFracLifetime * daily.lifetimeEarned);

  /* Ikan khas: selam karang dengan rng 0 selalu dapat ikan
     rute itu, tercatat jurnal + rekor. */
  let fishRun = startExpedition(endgame, "karang", "aroma",
    ["umpan-wangi", "lampu-palung"]).state;
  /* Paksa simpul karang lewat seed yang memunculkannya. */
  let seedTries = 0;
  while (seedTries++ < 200) {
    const opts = currentExpeditionOptions(fishRun)!;
    if (opts.some((n) => n.id === "karang")) break;
    fishRun = {
      ...fishRun,
      expedition: {
        ...fishRun.expedition,
        active: {
          ...fishRun.expedition.active!,
          seed: fishRun.expedition.active!.seed + 1,
        },
      },
    };
  }
  const karangIdx = currentExpeditionOptions(fishRun)!
    .findIndex((n) => n.id === "karang");
  const fishResult = chooseExpeditionNode(
    fishRun, karangIdx, "selam", () => 0);
  check("selam karang memberi ikan khas rute",
    !!fishResult.fishId &&
    EXPEDITION_FISH.some((f) => f.id === fishResult.fishId &&
      f.routeId === "karang"));
  check("ikan khas tercatat jurnal dengan rekor",
    (fishResult.state.expedition.fish[fishResult.fishId!]?.count ?? 0) === 1 &&
    (fishResult.state.expedition.fish[fishResult.fishId!]
      ?.bestWeightKg ?? 0) > 0);
  check("6 ikan khas, 2 per rute, ID unik",
    EXPEDITION_FISH.length === 6 &&
    new Set(EXPEDITION_FISH.map((f) => f.id)).size === 6 &&
    EXPEDITION_ROUTES.every((r) =>
      EXPEDITION_FISH.filter((f) => f.routeId === r.id).length === 2));

  /* Ulang bervariasi: seed perjalanan berikutnya beda susunan. */
  const again = startExpedition(
    { ...endgame, clockMs: MONDAY + 3600000 },
    "karang", "dasar", ["senar-baja", "lampu-palung"]);
  check("perjalanan ulang seed berbeda",
    again.state.expedition.active!.seed !== active.seed);

  /* Kondisi mingguan deterministik dan bergilir antar minggu. */
  const conditions = new Set<string>();
  for (let w = 0; w < 12; w++) {
    conditions.add(expeditionWeeklyCondition(
      weeklyKeyAt(MONDAY + w * WEEK)).routeId);
  }
  check("kondisi mingguan bergilir rute", conditions.size >= 2,
    [...conditions].join(","));
  check("kondisi mingguan deterministik per minggu",
    expeditionWeeklyCondition(weeklyKeyAt(MONDAY)).name ===
    expeditionWeeklyCondition(weeklyKeyAt(MONDAY)).name);
}

/* ---------- 4: migrasi ---------- */
{
  const legacy = stateAt(16) as unknown as Record<string, unknown>;
  delete legacy.expedition;
  const missionsLegacy = {
    dailyKey: "2026-12-28", weeklyKey: "2026-12-28",
    daily: [], weekly: [],
  };
  const migrated = migrateSave(
    { ...legacy, missions: missionsLegacy }, MONDAY);
  check("save lama tanpa field H termigrasi default aman",
    migrated.ok && migrated.state.expedition.totalRuns === 0 &&
    migrated.state.missions.carryover.length === 0);

  const withRun = startExpedition(stateAt(16, {
    lifetimeEarned: 1e33,
  }), "palung", "aroma", ["umpan-wangi", "senar-baja"]).state;
  const roundtrip = migrateSave(
    JSON.parse(serializeSave(withRun, MONDAY)), MONDAY);
  check("roundtrip perjalanan aktif utuh",
    roundtrip.ok &&
    roundtrip.state.expedition.active?.routeId === "palung" &&
    roundtrip.state.expedition.active?.seed ===
      withRun.expedition.active!.seed);

  /* Save aneh: hasil aktif melebihi cap di-clamp, ID asing
     dibuang, tipe salah ditolak. */
  const tampered = JSON.parse(serializeSave(withRun, MONDAY)) as
    Record<string, unknown>;
  const exp = tampered.expedition as Record<string, unknown>;
  const act = exp.active as Record<string, unknown>;
  act.haulCoins = 1e40;
  act.capCoins = 1e40;
  act.supplies = ["umpan-wangi", "asing"];
  exp.fish = { "hiu-gerhana": { count: 2, bestWeightKg: 200 },
    asing: { count: 9, bestWeightKg: 9 } };
  const clamped = migrateSave(tampered, MONDAY);
  check("hasil aktif di-clamp ke cap fraksi lifetime",
    clamped.ok &&
    (clamped.state.expedition.active?.haulCoins ?? Infinity) <=
      GH.expedition.capFracLifetime * 1e33 * 1.0001);
  check("ID asing ekspedisi dibuang",
    clamped.ok && !("asing" in clamped.state.expedition.fish) &&
    clamped.state.expedition.active?.supplies.length === 1);
  const broken = migrateSave(
    { ...tampered, expedition: { totalRuns: "banyak" } }, MONDAY);
  check("tipe salah ekspedisi menolak save", !broken.ok);
}

/* ---------- 5: pacing + UI statis ---------- */
{
  const sim = read("sim/v1-sim.ts");
  check("simulator memodelkan pendapatan ekspedisi ber-cap",
    sim.includes("ekspedisi") && sim.includes("GH.expedition"));
  check("target pacing kalibrasi ulang tercatat di simulator",
    sim.includes("dikalibrasi ulang Giliran H") &&
    sim.includes('["Dc", 1e33, 37 * 86400]'));
  const panel = read("src/components/ExpeditionPanel.tsx");
  check("panel ekspedisi: rute/umpan/perlengkapan/jurnal/mundur",
    panel.includes("Pilih rute") && panel.includes("Pilih umpan") &&
    panel.includes("perlengkapan") &&
    panel.includes("Jurnal Ikan Ekspedisi") &&
    panel.includes("Mundur & pulang"));
  check("jurnal ekspedisi: deskripsi ikan hanya di detail klik",
    (panel.match(/fish\.desc/g) ?? []).length === 1 &&
    panel.includes("JournalFishCard") &&
    panel.includes("BottomSheet"));
  const missions = read("src/screens/MissionsScreen.tsx");
  check("layar misi: kontrak tertunda + aturan cap tertulis",
    missions.includes("Tertunda dari periode lalu") &&
    missions.includes("tidak pernah dibuang") &&
    missions.includes("Kontrak mingguan"));
}

console.log(`\nGiliran H: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
