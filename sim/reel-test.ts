/* Simulasi minigame tarik ikan (Giliran 2).
   Jalankan: bun sim/reel-test.ts
   Mengimpor mesin yang sama persis dengan game
   (data/reel.ts + engine/reel.ts) — bukan salinan rumus.
   Strategi "pemain" disimulasikan dengan jeda reaksi 150 ms
   supaya tidak sempurna seperti robot. */
import { REEL_CONFIG, REEL_PATTERNS, type ReelPatternId } from "../src/data/reel";
import {
  initialReelState, mulberry32, stepReel, type ReelState,
} from "../src/engine/reel";

type Strategy = "terampil" | "tahan-terus" | "lepas-terus" | "acak";

function simulate(
  pattern: ReelPatternId,
  rarity: number,
  seed: number,
  strategy: Strategy,
): { outcome: string; duration: number; failReason: string | null } {
  let state: ReelState = initialReelState();
  const dt = 1 / 60;
  const rand = mulberry32(seed * 7919 + 13);
  /* Pengamatan pemain tertunda 150 ms (9 frame). */
  const delayFrames = 9;
  const observed: { tension: number; force: number }[] = [];
  let holding = false;
  let toggleTimer = 0;
  while (state.outcome === "playing" && state.elapsed < 30) {
    observed.push({ tension: state.tension, force: state.force });
    const seen = observed[Math.max(0, observed.length - 1 - delayFrames)] ?? { tension: 0.3, force: 0.4 };
    if (strategy === "tahan-terus") holding = true;
    else if (strategy === "lepas-terus") holding = false;
    else if (strategy === "acak") {
      toggleTimer -= dt;
      if (toggleTimer <= 0) { holding = rand() < 0.62; toggleTimer = 0.35 + rand() * 0.55; }
    } else {
      /* Terampil: tahan kecuali tegangan tinggi atau ikan berontak;
         hysteresis supaya tidak bergetar di batas. */
      if (holding && (seen.tension > 0.8 || seen.force > 0.85)) holding = false;
      else if (!holding && seen.tension < 0.55 && seen.force < 0.72) holding = true;
    }
    state = stepReel(state, holding, dt, pattern, seed, rarity);
  }
  return { outcome: state.outcome, duration: state.elapsed, failReason: state.failReason };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};
const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
};

console.log("=== Minigame tarik ikan: simulasi strategi ===");
for (const rarity of [2, 3, 4, 5, 6]) {
  const rarityName = ["", "", "Epik", "Legendaris", "Mitos", "Ilahi", "Kosmik"][rarity];
  for (const pattern of REEL_PATTERNS) {
    for (const strategy of ["terampil", "tahan-terus", "lepas-terus", "acak"] as Strategy[]) {
      const runs = Array.from({ length: 200 }, (_, i) =>
        simulate(pattern.id, rarity, 1000 + i * 37, strategy));
      const wins = runs.filter((r) => r.outcome === "win");
      const winDur = wins.map((r) => r.duration);
      const failReasons = runs.filter((r) => r.outcome === "fail")
        .reduce<Record<string, number>>((acc, r) => {
          const k = r.failReason ?? "?"; acc[k] = (acc[k] ?? 0) + 1; return acc;
        }, {});
      console.log(
        `${rarityName.padEnd(11)} ${pattern.name.padEnd(16)} ${strategy.padEnd(12)} ` +
        `menang ${String(Math.round((wins.length / runs.length) * 100)).padStart(3)}%  ` +
        (wins.length
          ? `durasi menang median ${median(winDur).toFixed(1)} dtk (p10 ${pct(winDur, 0.1).toFixed(1)}, p90 ${pct(winDur, 0.9).toFixed(1)})  `
          : "durasi menang -  ") +
        `gagal: ${JSON.stringify(failReasons)}`,
      );
    }
  }
}

console.log("\n=== Nilai harapan hadiah (per ikan besar, relatif nilai ikan) ===");
for (const winRate of [0.6, 0.75, 0.8, 0.9]) {
  const ev = winRate * REEL_CONFIG.rewardWin + (1 - winRate) * REEL_CONFIG.rewardFail;
  console.log(
    `menang ${Math.round(winRate * 100)}%: EV main x${ev.toFixed(3)} | lewati x${REEL_CONFIG.rewardSkip} | ` +
    `selalu-main vs mancing biasa per lemparan x${(0.19 + 0.81 * ev).toFixed(3)} (ikan besar = 81% nilai manual), ` +
    `selalu-lewati x${(0.19 + 0.81 * REEL_CONFIG.rewardSkip).toFixed(3)}`,
  );
}
console.log(
  "Catatan waktu: satu tarikan 5-15 detik menggantikan ±3-10 lemparan biasa (0,65-1,5 dtk), " +
  "jadi per waktu main selalu-main lebih lambat dari angka per lemparan di atas; " +
  "bonus minigame tidak bisa mengalahkan idle/offline.",
);

/* Giliran 6 + Iconic: Ilahi/Kosmik/Iconic harus tetap masuk akal
   5-15 detik untuk pemain terampil dan tidak bisa dimenangkan
   tahan-terus. */
let reelFailures = 0;
for (const rarity of [5, 6, 7]) {
  for (const pattern of REEL_PATTERNS) {
    const runs = Array.from({ length: 200 }, (_, i) =>
      simulate(pattern.id, rarity, 1000 + i * 37, "terampil"));
    const wins = runs.filter((r) => r.outcome === "win");
    const med = median(wins.map((r) => r.duration));
    const ok = wins.length >= 100 && med >= 5 && med <= 15;
    if (!ok) reelFailures++;
    console.log(`${ok ? "LOLOS" : "GAGAL"} rarity ${rarity} ${pattern.name}: ` +
      `menang ${wins.length}/200, median ${med.toFixed(1)} dtk`);
    const holdRuns = Array.from({ length: 50 }, (_, i) =>
      simulate(pattern.id, rarity, 500 + i * 37, "tahan-terus"));
    const holdWins = holdRuns.filter((r) => r.outcome === "win").length;
    if (holdWins > 5) reelFailures++;
    console.log(`${holdWins <= 5 ? "LOLOS" : "GAGAL"} rarity ${rarity} ${pattern.name} tahan-terus menang ${holdWins}/50`);
  }
}
if (reelFailures > 0) process.exitCode = 1;
