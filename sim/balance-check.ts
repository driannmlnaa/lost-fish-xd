/* Cek konsistensi angka: game live == balance.ts == simulator.
   Jalankan: bun sim/balance-check.ts
   Nilai "diharapkan" adalah angka sesudah perbaikan balancing
   pasca-Giliran 8; kalau balance.ts berubah tanpa sengaja, cek
   ini gagal. Simulator sim/v1-sim.ts mengimpor modul balance.ts
   yang sama persis dengan game. */

import { ACHIEVEMENTS } from "../src/data/achievements";
import {
  G5, G6, G7, G8, LIVE, V1, V1_GENERATORS, V1_ZONES, aquariumSlotsFor,
  bossDailyFactorFor, manualBonusFor,
  bulkCostFor, castMsFor, marketAskFor, marketBidFor, marketIndexFor,
  marketTurnoverCapFor,
  clickMultFor, critChanceFor, goldenBonusFor, mutationChancesFor,
  mutationEvFor, mutationPityFactorFor, offlineGainFor, pearlGainFor,
  prestigeGainFor, prestigeMultFor, tasMultFor, tickGainFor,
  fishChanceOneIn, v1RarityWeightsFor, zoneBonusFor,
  zoneFishChances, zoneMechanicSimMultFor,
} from "../src/data/balance";
import { ALL_FISH, GENERATORS, RARITIES, UPGRADES, ZONES } from "../src/data/gameData";
import { REEL_CONFIG } from "../src/data/reel";
import {
  avgManualCatchValue, bulkCost, castMs, clickMult, cpsOf, critChance,
  goldenBonus, manualCatchBonus, offlineGain, offlineRate, petCatchValue,
  prestigeGain, prestigeMult, rarityWeights, tasMultOf,
  tickGain, zoneBonus,
} from "../src/engine/economy";
import { rollCatch } from "../src/engine/actions";
import { freshState } from "../src/engine/save";
import { dayPhaseAt, weatherAt } from "../src/data/world";
import type { GameState } from "../src/engine/types";

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = ""): void {
  if (cond) { pass++; } else { fail++; console.log(`GAGAL ${name} ${detail}`); }
}
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const near = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-12);

/* 1. Angka LIVE == angka hotfix yang diharapkan (independen). */
check("rarity base/rentang base chance", eq(
  LIVE.rarities.map((r) => [r.base, ...r.chanceOneIn]),
  [[2, 2, 26], [9, 50, 125], [40, 250, 750], [220, 1000, 4500],
   [1200, 7109, 25000]]));
check("zona mult/cost", eq(LIVE.zones.map((z) => [z.mult, z.cost]),
  [[1, 0], [6, 500000], [35, 1200000000], [200, 30000000000],
   [1200, 300000000000000], [8000, 4000000000000000],
   [60000, 40000000000000000], [500000, 120000000000000000]]));
check("pembantu cost/cps", eq(LIVE.generators.map((g) => [g.cost, g.cps]),
  [[45, 1], [520, 5], [9000, 32], [150000, 210], [2500000, 1400],
   [35000000, 9500], [500000000, 160000], [2500000000, 1800000],
   [45000000000, 18000000]]));
check("upgrade cost/growth", eq(LIVE.upgrades.map((u) => [u.cost, u.growth]),
  [[40, 1.9], [300, 2.15], [200, 1.95], [1500, 3.1], [1000, 2.1], [1800, 2.3]]));
check("genGrowth", LIVE.genGrowth === 1.15);
check("hadiah minigame", LIVE.reelRewardWin === 1.9 && LIVE.reelRewardSkip === 0.35 && LIVE.reelRewardFail === 0.3);
check("offline dasar 4% +0,5%/level cap 12%, cap waktu 12 jam",
  LIVE.offlineBase === 0.04 && LIVE.offlinePerLevel === 0.005 &&
  LIVE.offlineCap === 0.12 && LIVE.offlineMaxSec === 12 * 3600);
check("bonus manual 0,90 cps, auto-cast 35%",
  V1.manualCpsFrac === 0.9 && V1.autoManualFracFactor === 0.35 &&
  manualBonusFor(1000) === 900 && manualBonusFor(1000, 0.35) === 315);
check("zona 9-16 monoton naik",
  V1.zones9to16.every((z, i, arr) => i === 0 || z.cost > (arr[i - 1]?.cost ?? 0)));

/* 2. Data game mengambil angka dari balance.ts. */
check("RARITIES == V1 (8 rarity, Iconic di atas Kosmik)", eq(
  RARITIES.map((r) => [r.id, r.base, ...r.chanceOneIn]),
  V1.rarities.map((r) => [r.id, r.base, ...r.chanceOneIn])));
check("RARITIES 5 pertama == LIVE", eq(
  RARITIES.slice(0, 5).map((r) => [r.id, r.base, ...r.chanceOneIn]),
  LIVE.rarities.map((r) => [r.id, r.base, ...r.chanceOneIn])));
check("ZONES 16 (8 LIVE + 8 V1)", ZONES.length === 16 &&
  eq(ZONES.slice(0, 8).map((z) => [z.id, z.mult, z.cost]),
    LIVE.zones.map((z) => [z.id, z.mult, z.cost])) &&
  eq(ZONES.slice(8).map((z) => [z.id, z.mult, z.cost]),
    V1.zones9to16.map((z) => [z.id, z.mult, z.cost])));
check("GENERATORS 16 (9 LIVE + tier 10-16 V1)", GENERATORS.length === 16 &&
  eq(GENERATORS.slice(0, 9).map((g) => [g.id, g.cost, g.cps]),
    LIVE.generators.map((g) => [g.id, g.cost, g.cps])) &&
  eq(GENERATORS.slice(9).map((g) => [g.id, g.cost, g.cps, g.unlockZone]),
    V1.generators10to16.map((g) => [g.id, g.cost, g.cps, g.unlockZone])));
check("UPGRADES == LIVE", eq(UPGRADES.map((u) => [u.id, u.cost, u.growth]),
  LIVE.upgrades.map((u) => [u.id, u.cost, u.growth])));
check("REEL_CONFIG hadiah == LIVE",
  REEL_CONFIG.rewardWin === LIVE.reelRewardWin &&
  REEL_CONFIG.rewardSkip === LIVE.reelRewardSkip &&
  REEL_CONFIG.rewardFail === LIVE.reelRewardFail &&
  REEL_CONFIG.bigFishMinRarity === LIVE.reelBigFishMinRarity);
check("permata achievement lama == LIVE", ACHIEVEMENTS
  .filter((a) => a.id in LIVE.achievementGems)
  .every((a) => a.gems ===
    LIVE.achievementGems[a.id as keyof typeof LIVE.achievementGems]));
check("61 achievement, total permata 69 lama + 452 baru = 521",
  ACHIEVEMENTS.length === 61 &&
  ACHIEVEMENTS.reduce((sum, a) => sum + a.gems, 0) === 521);

/* 3. Rumus engine == rumus balance.ts pada state contoh. */
let CALM = 1798656000000;
while (!(weatherAt(CALM) === "cerah" && dayPhaseAt(CALM) === "siang")) {
  CALM += 3600000;
}
const s: GameState = {
  ...freshState(0),
  clockMs: CALM,
  coins: 1e12, gems: 79, runEarned: 5e11, lifetimeEarned: 9e11,
  catches: 1000, casts: 1100, crits: 50, goldenCaught: 3,
  reelWins: 10, reelFails: 2, reelSkips: 1,
  zoneId: "rawa-bakau",
  unlockedZoneIds: ["kolam-desa", "sungai-jernih", "danau-kabut", "rawa-bakau"],
  prestigeCount: 1,
  generators: { kucing: 50, teman: 40, perahu: 30, jaring: 20 },
  upgrades: { joran: 12, umpan: 8, reel: 10, tas: 6, magnet: 9, lampu: 7 },
  collection: {}, claimed: [], sound: true, notation: "suffix",
  notationNoticeSeen: true, lastSeen: 0, startedAt: 0,
};
check("prestigeMult", near(prestigeMult(s), prestigeMultFor(s.gems)));
check("zoneBonus", near(zoneBonus(s), zoneBonusFor(4)));
check("clickMult", near(clickMult(s), clickMultFor(12)));
check("tasMult", near(tasMultOf(s), tasMultFor(6)));
check("castMs", near(castMs(s), castMsFor(10)));
check("critChance", near(critChance(s), critChanceFor(9)));
check("rarityWeights zona 4 = agregat v1 (Secret/Divine/Lost 0)",
  eq(rarityWeights(s), v1RarityWeightsFor(8, 4)) &&
  rarityWeights(s)[5] === 0 && rarityWeights(s)[6] === 0 &&
  rarityWeights(s)[7] === 0);
check("bulkCost", bulkCost(45, 50, 10) === bulkCostFor(45, 50, 10));
check("prestigeGain", prestigeGain(s) === prestigeGainFor(s.runEarned));
check("goldenBonus komponen cps 30x", goldenBonus(s) >= 30 * cpsOf(s));
check("offlineRate live = rumus balance (lampu 7 = 7,5%)",
  near(offlineRate(s), 0.04 + 0.005 * 7));
check("offlineGain cap 12 jam", near(offlineGain(s, 100 * 3600),
  offlineGainFor(cpsOf(s), offlineRate(s), 100 * 3600)));
check("tickGain", near(tickGain(s, 3600),
  tickGainFor(cpsOf(s), offlineRate(s), 3600)));
check("bonus manual live = 0,90 cps x joran bambu 1,02 x fase siang 1,03",
  near(manualCatchBonus(s), manualBonusFor(cpsOf(s)) * 1.02 * 1.03));
check("bonus auto-cast live = 35% bonus manual",
  near(manualCatchBonus(s, "auto"), manualCatchBonus(s) * 0.35));
check("rollCatch memuat bonus manual live", (() => {
  const data = rollCatch(s, () => 0.5);
  return near(data.manualBonus ?? -1, manualCatchBonus(s)) &&
    near(data.value, (data.fishValue ?? 0) + (data.manualBonus ?? 0));
})());
check("avg manual = ikan + bonus", avgManualCatchValue(s) > manualCatchBonus(s));
check("pet tanpa pet aktif = 0", petCatchValue(s) === 0);
check("bos menyusut harian", bossDailyFactorFor(0) === 1 &&
  near(bossDailyFactorFor(1), 1 / 1.75) && G7.boss.hoursCps === 0.65 &&
  G7.boss.capFracLifetime === 0.04);

/* 4. Struktur V1 siap ditambah tanpa migrasi merusak. */
check("V1 zona 16", V1_ZONES.length === 16);
check("V1 pembantu 16 tier", V1_GENERATORS.length === 16);
check("V1 rarity 8 (Iconic ke-8)", V1.rarities.length === 8);
check("hitungan ikan 130 (126 zona + 4 Forgotten)", (() => {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const f of ALL_FISH) {
    const idx = RARITIES.findIndex((r) => r.id === f.rarityId);
    counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return eq(counts, [39, 21, 17, 16, 14, 8, 8, 7]) &&
    counts.reduce((a, b) => a + b, 0) === 130;
})());
check("rentang base chance 8 rarity persis permintaan", eq(
  V1.rarities.map((r) => [...r.chanceOneIn]),
  [[2, 26], [50, 125], [250, 750], [1000, 4500], [7109, 25000],
   [1508544, 5000000], [2650000, 10700000], [5000000, 20000000]]));
check("EV mutasi dasar ~1,126", Math.abs(mutationEvFor(1) - 1.126) < 0.001,
  `dapat ${mutationEvFor(1)}`);
check("mutiara gerbang zona 8 (Giliran 5)", pearlGainFor(1e25, 7) === 0 && pearlGainFor(1e25, 8) === 11);
check("pengali mutiara dasar 1,25", V1.prestige2.pearlMultBase === 1.25);
check("milestone Giliran 5", eq([...V1.genMilestones], [10, 25, 50, 100, 200]));
check("sinergi Giliran 5 ada 5 (3 live + 2 zona masa depan)", V1.synergies.length === 5);
check("skill Musim 12 node", Object.keys(G5.musimSkillCosts).length === 12);
check("skill Pelayaran 12 node", Object.keys(G5.pelayaranSkillCosts).length === 12);

/* 5. Giliran 6: mutasi/pity/mekanik/gerbang. */
check("peluang mutasi dasar total 3,2%",
  Math.abs(mutationChancesFor(1, 0).reduce((a, b) => a + b, 0) - 0.032) < 1e-12);
check("faktor eksternal mutasi dibatasi x4",
  eq(mutationChancesFor(100, 0), mutationChancesFor(4, 0)));
check("pity mutasi: 199->x1, 200->x2, cap x8",
  mutationPityFactorFor(199) === 1 && mutationPityFactorFor(200) === 2 &&
  mutationPityFactorFor(100000) === 8);
check("total peluang mutasi dibatasi 60%",
  mutationChancesFor(4, 100000).reduce((a, b) => a + b, 0) <= 0.6 + 1e-12);
check("base chance per ikan di dalam rentang rarity-nya", (() => {
  return ZONES.every((zone, zi) => {
    const chances = zoneFishChances(zi + 1);
    return zone.fish.length === chances.length && zone.fish.every((f, fi) => {
      const rarity = RARITIES.find((r) => r.id === f.rarityId);
      const oneIn = chances[fi]?.oneIn ?? 0;
      return !!rarity && chances[fi]?.rarityIdx ===
        RARITIES.findIndex((r) => r.id === f.rarityId) &&
        oneIn >= rarity.chanceOneIn[0] && oneIn <= rarity.chanceOneIn[1];
    });
  });
})());
check("Lost hanya zona 10-16, 5 juta sampai maks 20 juta",
  ZONES.every((zone, zi) => {
    const lost = zone.fish.filter((f) => f.rarityId === "iconic");
    const lostNames = [
      "Obsidian Leviathan", "Aether Manta", "Mistborn Kraken",
      "Solaris Megalodon", "Prism Leviathan", "Astral Seraph",
      "Singularity Whale",
    ];
    return zi < 9 ? lost.length === 0
      : lost.length === 1 && lost[0]?.name === lostNames[zi - 9];
  }) &&
  fishChanceOneIn(10, 8) === 5000000 &&
  fishChanceOneIn(13, 8) === 10000000 &&
  fishChanceOneIn(16, 8) === 20000000 &&
  [10, 11, 12, 13, 14, 15, 16].every((z) =>
    (fishChanceOneIn(z, 8) ?? Infinity) <= 20000000) &&
  fishChanceOneIn(9, 8) === null);
check("Secret/Divine hanya zona 10-16, ujung rentang persis",
  ZONES.every((zone, zi) => zi < 9
    ? zone.fish.every((f) => f.rarityId !== "kosmik" && f.rarityId !== "ilahi")
    : zone.fish.some((f) => f.rarityId === "kosmik") &&
      zone.fish.some((f) => f.rarityId === "ilahi")) &&
  fishChanceOneIn(10, 6) === 1508544 &&
  fishChanceOneIn(16, 6) === 5000000 &&
  fishChanceOneIn(10, 7) === 2650000 &&
  fishChanceOneIn(16, 7) === 10700000);
check("mekanik zona sim 9-16",
  zoneMechanicSimMultFor(8) === 1 && zoneMechanicSimMultFor(9) > 1 &&
  zoneMechanicSimMultFor(16) > 1 && zoneMechanicSimMultFor(17) === 1);
check("gerbang Pelayaran tetap zona 8 (Giliran 6)",
  V1.prestige2.unlockZone === 8 && pearlGainFor(1e21, 8) === 3);

/* 6. Giliran 8: pet/akuarium/masak/pasar = desain V1 + keputusan
   implementasi yang dicatat di DESIGN.md. */
check("syarat buka G8 bertahap 3/4/6/7",
  eq([G8.aquarium.unlockZone, G8.pet.unlockZone,
      G8.cooking.unlockZone, G8.market.unlockZone], [3, 4, 6, 7]));
check("biaya dasar G8 = desain V1",
  G8.pet.baseCost === V1.pet.baseCost &&
  G8.aquarium.baseCost === V1.aquarium.baseCost &&
  G8.cooking.baseCost === V1.cooking.baseCost &&
  G8.market.baseCost === V1.market.baseCost);
check("level maks G8 = desain V1",
  eq([G8.pet.maxLevel, G8.aquarium.maxLevel,
      G8.cooking.maxLevel, G8.market.maxLevel], [30, 12, 15, 10]));
check("slot akuarium Lv1=4, Lv12=26",
  aquariumSlotsFor(0) === 0 && aquariumSlotsFor(1) === 4 &&
  aquariumSlotsFor(12) === 26);
check("cap bonus akuarium total 12%",
  G8.aquarium.totalCap === 0.12 && V1.aquarium.cap === 0.12 &&
  G8.aquarium.slotBonusCap + G8.aquarium.setBonusCap >= G8.aquarium.totalCap &&
  near(Object.values(G8.aquarium.setBonuses).reduce((a, b) => a + b, 0), 0.075));
check("buff masak 2 jam, cap 4 jam, 3 masak + 3 pakai/hari",
  G8.cooking.buffSec === 7200 && G8.cooking.buffMaxSec === 14400 &&
  G8.cooking.maxCookPerDay === 3 && G8.cooking.maxUsePerDay === 3);
check("indeks pasar dalam 0,70-1,60 dan deterministik", (() => {
  for (let slot = 0; slot < 200; slot++) {
    for (let stream = 0; stream < 8; stream++) {
      const index = marketIndexFor(slot, stream);
      if (index < 0.7 || index > 1.6) return false;
      if (index !== marketIndexFor(slot, stream)) return false;
    }
  }
  return true;
})());
check("loop pasar seketika rugi (bid/ask < 0,95)",
  marketBidFor(1) / marketAskFor(1) < 0.95);
check("cap turnover pasar = 0,3 jam cps x (1+0,5/level)",
  marketTurnoverCapFor(1000, 1) === 1080000 &&
  marketTurnoverCapFor(1000, 3) === 2160000 &&
  marketTurnoverCapFor(1000, 0) === 0);
check("peran pet berbeda nyata (idle/interval/offline)",
  G8.pet.roles.anjing.idlePerLevel > G8.pet.roles.kucing.idlePerLevel &&
  G8.pet.roles.kucing.intervalSec < G8.pet.roles.anjing.intervalSec &&
  G8.pet.roles.anjing.offlineFactor === 0.45 &&
  G8.pet.roles.kucing.offlineFactor === 0.2 &&
  G8.pet.roles.camar.goldenChanceCap > G8.pet.roles.kucing.goldenChanceCap);

console.log(`Cek balance (game == balance.ts == simulator): ${pass} LOLOS, ${fail} GAGAL`);
if (fail > 0) process.exit(1);
