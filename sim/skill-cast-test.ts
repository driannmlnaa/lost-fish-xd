/* Tes Giliran F (Versi 2): bidik tahan-lepas, umpan untung-rugi,
   jendela sambaran + rentetan sempurna, auto-cast tanpa bonus,
   migrasi save pilihan umpan/rentetan, ketuk cepat, reduced
   motion. Jalankan: bun sim/skill-cast-test.ts
   Ini bukti logika/statis; rasa bidik di HP asli BELUM DITES. */
import { readFileSync } from "node:fs";
import {
  GF, aimGradeFor, baitGuidedCastFactorFor, baitGuidedEvFactorFor,
  biteGradeFor, perfectMultForStreak, skillEvFor,
  streakAfterBite,
} from "../src/data/balance";
import {
  applyCastSkill, doPrestige, recordAutoCast, recordCastSkill,
  resolveReelCatch, rollCatch, setBait,
} from "../src/engine/actions";
import {
  avgManualCatchValue, castMs, rarityWeights,
} from "../src/engine/economy";
import { aimMarkerXPct, aimTargetXPct } from "../src/engine/skillCast";
import { freshState, migrateSave, parseSaveText, serializeSave } from "../src/engine/save";
import type { GameState, PendingCatch } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;
const read = (path: string) => readFileSync(path, "utf8");
const controller = read("src/hooks/useGameController.ts");
const fishing = read("src/components/PixelHarborHome.tsx");
const theme = read("src/theme.css");
const baitsUi = read("src/data/baits.ts");
const sim = read("sim/v1-sim.ts");

/* 1: bidik tepat/dekat/meleset + zona longgar tenang/reduced */
check("bidik jarak 0 = tepat", aimGradeFor(0, "dasar", false) === "tepat");
check("bidik tepi tepat", aimGradeFor(GF.aim.tepatDistancePct, "dasar", false) === "tepat");
check("bidik dekat", aimGradeFor(10, "dasar", false) === "dekat");
check("bidik meleset jauh", aimGradeFor(30, "dasar", false) === "meleset");
check("umpan tenang zona tepat lebih lebar",
  aimGradeFor(8, "dasar", false) !== "tepat" &&
  aimGradeFor(8, "tenang", false) === "tepat");
check("reduced motion zona tepat lebih lebar",
  aimGradeFor(8, "dasar", true) === "tepat");
check("penanda mulai kiri, menyapu, berbalik (ping-pong)",
  near(aimMarkerXPct(0, "dasar", false), GF.aim.markerMinPct) &&
  aimMarkerXPct(GF.aim.sweepMs, "dasar", false) > 85 &&
  aimMarkerXPct(GF.aim.sweepMs * 2, "dasar", false) < 20);
check("bayangan sasaran selalu di air terbaca (22-82%)",
  Array.from({ length: 40 }, (_, i) => aimTargetXPct(i * 300, "dasar", false))
    .every((x) => x >= 20 && x <= 84));
check("reduced motion sapuan penanda lebih lambat",
  aimMarkerXPct(400, "dasar", true) < aimMarkerXPct(400, "dasar", false));

/* 2: jendela sambaran + rentetan cap/putus */
check("sambaran tepat momen = sempurna", biteGradeFor(0, "dasar", false) === "sempurna");
check("sambaran awal dalam jendela = sempurna", biteGradeFor(-140, "dasar", false) === "sempurna");
check("sambaran agak telat = bagus", biteGradeFor(250, "dasar", false) === "bagus");
check("sambaran jauh = meleset", biteGradeFor(900, "dasar", false) === "meleset");
check("umpan tenang jendela sempurna lebih lebar",
  biteGradeFor(200, "dasar", false) !== "sempurna" &&
  biteGradeFor(200, "tenang", false) === "sempurna");
check("reduced motion jendela sempurna lebih lebar",
  biteGradeFor(200, "dasar", true) === "sempurna");
check("rentetan naik ber-cap",
  streakAfterBite(0, "sempurna") === 1 &&
  streakAfterBite(GF.bite.streakCap, "sempurna") === GF.bite.streakCap &&
  streakAfterBite(99, "sempurna") === GF.bite.streakCap);
check("rentetan putus bagus/meleset/lewat",
  streakAfterBite(5, "bagus") === 0 &&
  streakAfterBite(5, "meleset") === 0 &&
  streakAfterBite(5, "lewat") === 0);
check("pengali sempurna ber-cap",
  perfectMultForStreak(0) === GF.bite.perfectMult &&
  near(perfectMultForStreak(99),
    GF.bite.perfectMult * (1 + GF.bite.streakCap * GF.bite.streakPerLevel)));

/* 3: pengali keahlian ke nilai tangkapan */
const baseData: PendingCatch = {
  fishId: "lele-kampung", name: "Lele", color: "#fff", shape: "standar",
  rarityId: "biasa", value: 100, fishValue: 60, manualBonus: 40,
  crit: false, isNew: false, zoneId: "kolam-desa", mutationId: null,
  weightKg: 1, lengthCm: 30, mechanicMult: 1, mechanicLabel: null,
  secretId: null,
};
check("ketuk biasa + lewat = nilai lama persis",
  applyCastSkill(baseData, "biasa", "lewat", 3).value === 100);
check("bidik meleset + sambaran meleset tidak menghukum",
  applyCastSkill(baseData, "meleset", "meleset", 3).value === 100);
const skilled = applyCastSkill(baseData, "tepat", "sempurna", 2);
check("tepat+sempurna mengalikan nilai+komponen",
  near(skilled.value, 100 * GF.aim.tepatMult * perfectMultForStreak(2)) &&
  near(skilled.fishValue ?? 0, 60 * (skilled.skillMult ?? 0)) &&
  (skilled.skillLabel ?? "").includes("PERFECT AIM") &&
  (skilled.skillLabel ?? "").includes("streak 3/"));
check("sambaran bagus pengali kecil, label jelas",
  near(applyCastSkill(baseData, "biasa", "bagus", 5).value, 100 * GF.bite.goodMult));

/* 4: catat rentetan/statistik, ikan lepas memutus */
let s: GameState = { ...freshState(1000), perfectStreak: 4 };
s = recordCastSkill(s, "tepat", "sempurna", true);
check("sempurna mendarat: rentetan+statistik naik",
  s.perfectStreak === 5 && s.skillStats.aimTepat === 1 &&
  s.skillStats.bitePerfect === 1 && s.skillStats.bestStreak === 5);
s = recordCastSkill(s, "dekat", "bagus", true);
check("bagus: rentetan putus, statistik tercatat",
  s.perfectStreak === 0 && s.skillStats.aimDekat === 1 &&
  s.skillStats.biteGood === 1 && s.skillStats.bestStreak === 5);
s = recordCastSkill({ ...s, perfectStreak: 7 }, "tepat", "sempurna", false);
check("ikan besar lepas memutus rentetan walau sempurna",
  s.perfectStreak === 0);

/* 5: umpan untung-rugi nyata, tidak ada selalu terbaik */
const fresh = freshState(1000);
const withBait = (id: GameState["baitId"]): GameState => setBait(fresh, id);
const rareShare = (st: GameState) => {
  const w = rarityWeights(st);
  return w.slice(2).reduce((a, b) => a + b, 0) / w.reduce((a, b) => a + b, 0);
};
check("aroma: rarity atas naik, lemparan melambat",
  rareShare(withBait("aroma")) > rareShare(withBait("dasar")) &&
  castMs(withBait("aroma")) > castMs(withBait("dasar")));
check("kilat: lemparan cepat, rarity atas turun",
  castMs(withBait("kilat")) < castMs(withBait("dasar")) &&
  rareShare(withBait("kilat")) < rareShare(withBait("dasar")));
check("tenang: nilai per lemparan turun (harga jendela longgar)",
  avgManualCatchValue(withBait("tenang")) < avgManualCatchValue(withBait("dasar")));
/* Daftar ikan baru: zona 1-2 rarity atasnya tipis (Epic/
   Legendary saja) jadi Kilat menang di sana; mulai zona 3
   Aroma mengalahkan Kilat per waktu. */
const earlyZone3: GameState = {
  ...fresh, zoneId: "danau-kabut",
  unlockedZoneIds: ["kolam-desa", "sungai-jernih", "danau-kabut"],
};
const rateEarly = (id: GameState["baitId"]) => {
  const st = setBait(earlyZone3, id);
  return avgManualCatchValue(st) / castMs(st);
};
check("zona 3 aroma mengalahkan kilat per waktu",
  rateEarly("aroma") > rateEarly("kilat"),
  `${rateEarly("aroma")} vs ${rateEarly("kilat")}`);
/* Akhir game: bonus manual dari cps dominan -> kilat menang. */
const late: GameState = {
  ...fresh, generators: { gerbang: 200 }, unlockedZoneIds: ["kolam-desa"],
};
const rateLate = (id: GameState["baitId"]) => {
  const st = setBait(late, id);
  return avgManualCatchValue(st) / castMs(st);
};
check("akhir game kilat mengalahkan aroma per waktu (tradeoff berbalik)",
  rateLate("kilat") > rateLate("aroma"),
  `${rateLate("kilat")} vs ${rateLate("aroma")}`);
check("umpan dasar gratis tanpa stok di data",
  GF.baits.dasar.castFactor === 1 && !("stock" in GF.baits.dasar) &&
  !("cost" in GF.baits.dasar));

/* 5b: kecepatan Kilat terikat bidik (perbaikan celah F):
   spam ketuk/auto-cast hanya castFactor kecilnya, bidik
   dekat/tepat memicu luncuran penuh. */
check("luncuran Kilat hanya bidik dekat/tepat",
  baitGuidedCastFactorFor("kilat", "tepat") ===
    GF.baits.kilat.guidedCastFactor &&
  baitGuidedCastFactorFor("kilat", "dekat") ===
    GF.baits.kilat.guidedCastFactor &&
  baitGuidedCastFactorFor("kilat", "biasa") === 1 &&
  baitGuidedCastFactorFor("kilat", "meleset") === 1);
check("umpan lain tanpa luncuran terbimbing",
  (["dasar", "aroma", "tenang"] as const).every((id) =>
    baitGuidedCastFactorFor(id, "tepat") === 1 &&
    GF.baits[id].guidedCastFactor === 1));
check("kilat ketuk biasa nyaris secepat dasar, terbimbing jauh lebih singkat",
  castMs(withBait("kilat")) >= 0.95 * castMs(withBait("dasar")) &&
  castMs(withBait("kilat")) * GF.baits.kilat.guidedCastFactor <
    0.8 * castMs(withBait("dasar")),
  `${castMs(withBait("kilat"))} vs ${castMs(withBait("dasar"))}`);
const spamRates = {
  aimAttemptRate: 0, aimTepatRate: 0, aimDekatRate: 0,
  bitePerfectRate: 0, biteGoodRate: 0,
};
check("EV luncuran persona spam = 1 untuk semua umpan statis",
  (["dasar", "kilat", "aroma", "tenang"] as const).every((id) =>
    baitGuidedEvFactorFor(id, spamRates) === 1));
check("EV luncuran terampil kilat < 1, dasar = 1",
  baitGuidedEvFactorFor("kilat", {
    aimAttemptRate: 0.9, aimTepatRate: 0.65, aimDekatRate: 0.25,
    bitePerfectRate: 0.55, biteGoodRate: 0.25,
  }) < 0.85 &&
  baitGuidedEvFactorFor("dasar", {
    aimAttemptRate: 0.9, aimTepatRate: 0.65, aimDekatRate: 0.25,
    bitePerfectRate: 0.55, biteGoodRate: 0.25,
  }) === 1);
check("controller memakai luncuran terbimbing + notifikasi Kilat",
  controller.includes("baitGuidedCastFactorFor(s.baitId, aimGrade)") &&
  controller.includes("Flash Glide active"));
check("deskripsi Kilat UI menjelaskan luncuran + spam tidak diuntungkan",
  baitsUi.includes("Flash Glide") && baitsUi.includes("tap spam"));
check("simulator menilai auto-clicker umpan statis terbaik sebagai persona utama",
  sim.includes("PENILAIAN GILIRAN F: AUTO-CLICKER UMPAN STATIS TERBAIK") &&
  sim.includes('["dasar", "kilat", "aroma", "tenang"]') &&
  sim.includes("target >= 1,350x"));

/* 6: auto-cast tanpa bonus keahlian */
const autoData = rollCatch(withBait("aroma"), () => 0.5, "auto");
check("roll auto-cast tanpa field keahlian",
  autoData.skillMult === undefined && autoData.aimGrade === undefined);
check("recordAutoCast memutus rentetan",
  recordAutoCast({ ...fresh, perfectStreak: 6 }).perfectStreak === 0);
const bigAuto: PendingCatch = { ...baseData, rarityId: "epik", value: 1000 };
const skipped = resolveReelCatch(fresh, bigAuto, "skip", { source: "auto" });
check("auto-cast ikan besar tetap dilewati tanpa bonus sempurna",
  near(skipped.value, 1000 * 0.35) && skipped.state.perfectStreak === 0);

/* 7: EV persona jujur (tidak 100% sempurna) */
const evSkilled = skillEvFor("dasar", {
  aimAttemptRate: 0.9, aimTepatRate: 0.65, aimDekatRate: 0.25,
  bitePerfectRate: 0.55, biteGoodRate: 0.25,
});
const evCasual = skillEvFor("dasar", {
  aimAttemptRate: 0.3, aimTepatRate: 0.35, aimDekatRate: 0.35,
  bitePerfectRate: 0.25, biteGoodRate: 0.3,
});
const evAuto = skillEvFor("dasar", {
  aimAttemptRate: 0, aimTepatRate: 0, aimDekatRate: 0,
  bitePerfectRate: 0, biteGoodRate: 0,
});
check("EV terampil > santai > auto-clicker (=1)",
  evSkilled > evCasual && evCasual > 1 && near(evAuto, 1),
  `${evSkilled.toFixed(3)}/${evCasual.toFixed(3)}/${evAuto}`);

/* 8: save migrasi pilihan umpan/rentetan/statistik */
const oldSave = { coins: 500, catches: 10, lifetimeEarned: 5000, version: 7 };
const migrated = migrateSave(oldSave, 1000);
check("save lama tanpa field F: umpan dasar + rentetan 0",
  migrated.ok && migrated.state.baitId === "dasar" &&
  migrated.state.perfectStreak === 0 &&
  migrated.state.skillStats.bestStreak === 0);
const chosen: GameState = {
  ...fresh, baitId: "aroma", perfectStreak: 4,
  skillStats: { ...fresh.skillStats, aimTepat: 9, bitePerfect: 7, bestStreak: 6 },
};
const roundtrip = parseSaveText(serializeSave(chosen, 1000), 1000);
check("pilihan umpan+rentetan+statistik round-trip ekspor/impor",
  roundtrip.ok && roundtrip.state.baitId === "aroma" &&
  roundtrip.state.perfectStreak === 4 &&
  roundtrip.state.skillStats.aimTepat === 9);
const tampered = migrateSave(
  { ...oldSave, baitId: "umpan-curang", perfectStreak: 999 }, 1000);
check("umpan tak dikenal diabaikan, rentetan di-clamp cap",
  tampered.ok && tampered.state.baitId === "dasar" &&
  tampered.state.perfectStreak === GF.bite.streakCap);
const prestigeState: GameState = {
  ...chosen, runEarned: 5e12, coins: 1e6,
};
const prestige = doPrestige(prestigeState);
check("prestige: umpan bertahan, rentetan putus",
  prestige.gain >= 1 && prestige.state.baitId === "aroma" &&
  prestige.state.perfectStreak === 0);

/* 9: UI/controller statis — tahan-lepas, satu percobaan
      sambaran, target sentuh, reduced motion */
check("tombol tahan-lepas + keyboard + anti klik dobel",
  fishing.includes("onPointerDown") && fishing.includes("controller.aimStart()") &&
  fishing.includes("controller.aimRelease()") &&
  fishing.includes("suppressClickRef") && fishing.includes("touch-none"));
check("ambang tahan: ketuk cepat = lempar biasa",
  controller.includes("GF.aim.holdThresholdMs") &&
  controller.includes('cast("biasa")'));
check("satu percobaan sambaran per lemparan (spam tidak memanen)",
  controller.includes("biteAttemptedRef") &&
  controller.includes("elapsed >= plan.approachAtMs"));
check("bayangan sasaran + penanda + lingkaran sambaran tampil",
  fishing.includes("PixelAim") && fishing.includes("aimTargetXPct") &&
  fishing.includes("anim-bite-ring") && fishing.includes("bitePrompt"));
check("pemilih umpan 4 pilihan target >=44px + rentetan tampil",
  fishing.includes("BAITS.map") && fishing.includes("min-h-11") &&
  fishing.includes("Perfect streak") && fishing.includes("aria-pressed"));
check("lingkaran sambaran mati saat reduced motion",
  theme.includes(".fx-reduced .anim-bite-ring") &&
  fishing.includes('reduced ? "" : "anim-bite-ring"'));
check("label bidik/sambaran terbaca tanpa suara",
  fishing.includes("Hold Cast!, release right on the fish shadow") &&
  controller.includes("Perfect bite!") &&
  controller.includes("Perfect aim!"));

console.log(`\nskill-cast-test: ${passed} lolos, ${failed} gagal`);
console.log(`EV keahlian: terampil x${evSkilled.toFixed(3)}, santai x${evCasual.toFixed(3)}, auto-clicker x${evAuto.toFixed(3)}`);
if (failed > 0) process.exit(1);
