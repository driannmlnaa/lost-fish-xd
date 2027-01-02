import { ACHIEVEMENTS, type Achievement } from "../data/achievements";
import {
  G5, G6, G7, GF, LIVE, V1, bossDailyFactorFor, bulkCostFor, castMsFor,
  clickMultFor, genMilestoneMultFor,
  goldenBonusFor, manualBonusFor, maxAffordableFor, mutationEvFor, nextGemTargetFor,
  nextMilestoneFor, offlineGainFor, pearlGainFor, prestigeGainFor,
  prestigeMultFor, synergyActiveFor, synergyMultFor, tasMultFor,
  tickGainFor, upgradeCostFor, zoneBonusFor, zoneFishWeightsFor,
} from "../data/balance";
import {
  GENERATORS, RARITIES, UPGRADES, ZONES, zoneById,
  type GeneratorDef, type UpgradeDef,
} from "../data/gameData";
import { skillById, skillPrereq, type SkillDef } from "../data/skills";
import {
  GEAR_OPTIONS, combineModifiers, gearById, gearCost, gearOptionsForSlot,
  type GearOption, type GearSlotId, type Modifiers,
} from "../data/gear";
import {
  dayPhaseAt, eventById, weatherAt, type DayPhaseId, type WeatherId,
} from "../data/world";
import {
  aquariumMult, buffMagnitude, cookingIdleMult, cookingManualMult,
  petCatchValueFactor, petHasMilestone, petIdleMult, petLevel,
  systemsMutationFactor, systemsRareWeightFactor,
} from "./systemEconomy";
import type { BuyAmt, GameState } from "./types";

/* Ekonomi murni. Semua rumus & angka ada di data/balance.ts
   (LIVE + V1 + G5); file ini mengikat rumus itu ke GameState.
   Giliran 5 menambah: milestone + sinergi pembantu, pengali
   mutiara, gaya musim, efek pohon skill dua lapis, dan pilihan
   auto-beli. Tanpa React/DOM, bisa dites tanpa UI. */

export const up = (s: GameState, id: string): number => s.upgrades[id] ?? 0;

/* Mentok 500: batas tiap talenta dan tiap jenis kru. */
export const LEVEL_CAP = LIVE.levelCap;

export const unlockedCount = (s: GameState): number => s.unlockedZoneIds.length;

export const nextZone = (s: GameState) =>
  ZONES.find((z) => !s.unlockedZoneIds.includes(z.id));

export const hasMusimSkill = (s: GameState, id: string): boolean =>
  s.musimSkills.includes(id);
export const hasPelayaranSkill = (s: GameState, id: string): boolean =>
  s.pelayaranSkills.includes(id);

export const styleOf = (s: GameState) => G5.seasonStyles[s.seasonStyle];

/* Umpan pilihan aktif (Giliran F): angka untung-ruginya di
   balance.ts GF.baits. Berlaku untuk lemparan manual dan
   auto-cast (keputusan pemain), bukan untuk pet/bos. */
export const baitOf = (s: GameState) => GF.baits[s.baitId] ?? GF.baits.dasar;

/* --- Giliran 7: modifier peralatan + event + cuaca/jam --- */

/* Jam efektif: high-water di save, tidak pernah mundur. */
export const effectiveNow = (s: GameState, nowMs: number = Date.now()): number =>
  Math.max(s.clockMs, nowMs);

export const weatherOf = (s: GameState): WeatherId => weatherAt(s.clockMs);
export const phaseOf = (s: GameState): DayPhaseId => dayPhaseAt(s.clockMs);

/* Cuaca hanya berpengaruh mulai zona syarat; aurora hanya
   berpengaruh di zona 13 ke atas (di bawah itu pemandangan). */
export function weatherMods(s: GameState): Modifiers {
  const zoneNumber = ZONES.findIndex((z) => z.id === s.zoneId) + 1;
  if (zoneNumber < G7.weather.unlockZone) return {};
  const weather = weatherOf(s);
  if (weather === "aurora" && zoneNumber < 13) return {};
  const e = G7.weather.effects[weather];
  return {
    rareWeight: e.rareWeight, mutation: e.mutation,
    tensionGain: e.tension, goldenFreq: e.golden, manual: e.value,
  };
}

export function phaseMods(s: GameState): Modifiers {
  const zoneNumber = ZONES.findIndex((z) => z.id === s.zoneId) + 1;
  if (zoneNumber < G7.weather.unlockZone) return {};
  const e = G7.weather.phases[phaseOf(s)];
  return {
    rareWeight: e.rareWeight, mutation: e.mutation,
    goldenFreq: e.golden, manual: e.value,
  };
}

export function eventMods(s: GameState): Modifiers {
  if (!s.event.activeId || s.clockMs >= s.event.activeUntil) return {};
  const def = eventById(s.event.activeId);
  const choice = def?.choices.find((c) => c.id === s.event.activeChoiceId);
  return choice?.mods ?? {};
}

export function gearMods(s: GameState): Modifiers[] {
  return Object.values(s.gear.equipped)
    .map((id) => gearById(id)?.mods ?? {});
}

/* Semua modifier aktif digabung: peralatan terpasang + buff
   event + cuaca + fase jam. */
export const activeMods = (s: GameState): Required<Modifiers> =>
  combineModifiers([...gearMods(s), eventMods(s), weatherMods(s), phaseMods(s)]);

/* Modifier peralatan saja (untuk kartu perbandingan di UI). */
export const gearOnlyMods = (s: GameState): Required<Modifiers> =>
  combineModifiers(gearMods(s));

/* Pengali permata: hanya saldo permata yang belum dibelanjakan. */
export const prestigeMult = (s: GameState): number => prestigeMultFor(s.gems);
/* Pengali mutiara: dari total mutiara seumur hidup, jadi mutiara
   yang dibelanjakan ke pohon Pelayaran tetap memberi pengali. */
export const pearlMult = (s: GameState): number =>
  Math.pow(
    hasPelayaranSkill(s, "mutiara-berat")
      ? G5.effects.mutiaraBeratBase
      : V1.prestige2.pearlMultBase,
    s.pearlsTotal,
  );
export const zoneBonus = (s: GameState): number => zoneBonusFor(unlockedCount(s));
export const clickMult = (s: GameState): number => clickMultFor(up(s, "joran"));
export const tasMultOf = (s: GameState): number => tasMultFor(up(s, "tas"));

/* Capstone Koleksi Hidup: +0,5% semua penghasilan per spesies. */
export const collectionMult = (s: GameState): number =>
  hasMusimSkill(s, "koleksi-hidup")
    ? 1 + Math.min(
        G5.effects.koleksiHidupCap,
        G5.effects.koleksiHidupPerSpecies * Object.keys(s.collection).length,
      )
    : 1;

const jadwalMult = (s: GameState): number =>
  hasMusimSkill(s, "jadwal-dermaga") ? G5.effects.jadwalDermagaGenMult : 1;

export const synergyThresholdScale = (s: GameState): number =>
  hasPelayaranSkill(s, "inti-samudra")
    ? G5.effects.intiSamudraSynergyThresholdScale
    : 1;

export const generatorMilestoneMult = (owned: number): number =>
  genMilestoneMultFor(owned);
export const generatorNextMilestone = (owned: number): number | null =>
  nextMilestoneFor(owned);
export const generatorSynergyMult = (s: GameState, genId: string): number =>
  synergyMultFor(genId, s.generators, synergyThresholdScale(s));

export type SynergyStatus = {
  id: string;
  members: readonly string[];
  memberNames: string[];
  minEach: number;
  needEach: number;
  counts: number[];
  mult: number;
  active: boolean;
};

/* Status semua sinergi untuk UI (syarat + aktif/tidak). */
export function synergyStatuses(s: GameState): SynergyStatus[] {
  const scale = synergyThresholdScale(s);
  const nameOf = (id: string) =>
    GENERATORS.find((g) => g.id === id)?.name ?? id;
  /* Sinergi yang anggotanya belum semua ada di game live
     (Jantung Cermin, zona 13-15) tidak ditampilkan sampai
     pembantunya dibangun. Pelabuhan Awan tampil sejak Giliran 6. */
  return V1.synergies
    .filter((syn) => syn.members.every((id) => GENERATORS.some((g) => g.id === id)))
    .map((syn) => ({
      id: syn.id,
      members: syn.members,
      memberNames: syn.members.map(nameOf),
      minEach: syn.minEach,
      needEach: Math.max(1, Math.ceil(syn.minEach * scale)),
      counts: syn.members.map((id) => s.generators[id] ?? 0),
      mult: syn.mult,
      active: synergyActiveFor(syn, s.generators, scale),
    }));
}

export function castMs(s: GameState): number {
  const base = castMsFor(up(s, "reel")) * activeMods(s).castFactor *
    baitOf(s).castFactor;
  if (!hasMusimSkill(s, "tangan-ringan")) return Math.max(420, base);
  return Math.max(
    G5.effects.tanganRinganCastFloorMs,
    base * G5.effects.tanganRinganCastFactor,
  );
}

export function critChance(s: GameState): number {
  const berani = hasMusimSkill(s, "umpan-berani");
  const cap = berani
    ? G5.effects.umpanBeraniCritChanceCap
    : LIVE.critChanceCap;
  const bonus = berani ? G5.effects.umpanBeraniCritChanceBonus : 0;
  return Math.max(0, Math.min(cap,
    LIVE.critBase + LIVE.critPerLevel * up(s, "magnet") + bonus +
    activeMods(s).critChanceAdd));
}

export function critMult(s: GameState): number {
  const berani = hasMusimSkill(s, "umpan-berani");
  const cap = berani ? G5.effects.umpanBeraniCritMultCap : LIVE.critMultCap;
  const bonus = berani ? G5.effects.umpanBeraniCritMultBonus : 0;
  return Math.max(1, Math.min(cap,
    LIVE.critMultBase + LIVE.critMultPerLevel * up(s, "magnet") + bonus +
    activeMods(s).critMultAdd));
}

export function offlineRate(s: GameState): number {
  let rate = LIVE.offlineBase + LIVE.offlinePerLevel * up(s, "lampu") +
    activeMods(s).offlineRateAdd;
  let cap: number = LIVE.offlineCap;
  if (hasMusimSkill(s, "lempar-otomatis")) {
    rate += G5.effects.lemparOtomatisOfflineBonus;
    cap = Math.max(cap, G5.effects.lemparOtomatisOfflineCap);
  }
  if (hasMusimSkill(s, "gudang-dingin")) {
    rate += G5.effects.gudangDinginOfflineBonus;
    cap = Math.max(cap, G5.effects.gudangDinginOfflineCap);
  }
  /* Cap skill benar-benar membatasi (perbaikan balancing:
     sebelumnya cap efektif selalu minimal 85%). Peralatan bisa
     membantu mencapai cap, tidak melewatinya. */
  return Math.max(0, Math.min(cap, rate));
}

export function offlineCapSec(s: GameState): number {
  let cap = LIVE.offlineMaxSec;
  if (hasMusimSkill(s, "gudang-dingin")) cap += G5.effects.gudangDinginOfflineCapBonusSec;
  if (hasPelayaranSkill(s, "pasang-panjang")) cap += G5.effects.pasangPanjangOfflineCapBonusSec;
  return cap;
}

/* Pengali bersama penghasilan pembantu (idle). */
const idleCommonMult = (s: GameState): number =>
  tasMultOf(s) * zoneBonus(s) * prestigeMult(s) * pearlMult(s) *
  collectionMult(s) * styleOf(s).idle * styleOf(s).coinAll * jadwalMult(s) *
  activeMods(s).idle * petIdleMult(s) * aquariumMult(s) * cookingIdleMult(s);

export function cpsOf(s: GameState): number {
  const scale = synergyThresholdScale(s);
  const base = GENERATORS.reduce(
    (sum, g) => {
      const owned = s.generators[g.id] ?? 0;
      return sum + owned * g.cps * genMilestoneMultFor(owned) *
        synergyMultFor(g.id, s.generators, scale);
    },
    0,
  );
  return base * idleCommonMult(s);
}

/* Penghasilan otomatis per satu pembantu jenis ini (untuk kartu,
   termasuk milestone + sinergi pada jumlah saat ini). */
export const generatorEachCps = (s: GameState, g: GeneratorDef): number =>
  g.cps * genMilestoneMultFor(s.generators[g.id] ?? 0) *
  generatorSynergyMult(s, g.id) * idleCommonMult(s);

/* Faktor luck rarity atas (Epik ke atas) saat ini: umpan pilihan
   + skill Aroma Langka + gaya musim + modifier aktif
   (peralatan/cuaca/fase jam/event) + sistem (pet camar) +
   jendela mekanik zona (Angin Awan zona 11, Gerbang zona 15).
   Biasa/Langka tidak ikut dikali faktor ini; Umpan Wangi
   menaikkan Langka ke atas lewat rarityLuckMultFor. */
export function rareWeightFactor(s: GameState): number {
  const zone = zoneById(s.zoneId);
  let factor = baitOf(s).rareWeight *
    (hasMusimSkill(s, "aroma-langka") ? G5.effects.aromaLangkaRareWeight : 1) *
    styleOf(s).rareWeight * activeMods(s).rareWeight *
    systemsRareWeightFactor(s);
  if (zone.mechanic?.id === "angin-awan" &&
      s.mechanic.awan < G6.zoneMechanics.anginAwan.window) {
    factor *= G6.zoneMechanics.anginAwan.rareWeight;
  }
  if (zone.mechanic?.id === "gerbang" && s.mechanic.gerbang < 2) {
    factor *= G7.zoneMechanics.gerbang.rareWeight;
  }
  return factor;
}

/* Bobot roll per ikan di zona aktif, urutan sama dengan fish[]
   zona itu: base chance ikan itu (1 in X dari balance.ts)
   dikali luck Umpan Wangi rarity-nya, dan untuk Epik ke atas
   dikali faktor luck rarity atas. Roll tangkapan memilih ikan
   langsung dari bobot ini, jadi peluang ikan = bobotnya dibagi
   total bobot 6 ikan zona itu. */
export function fishWeights(s: GameState): number[] {
  const zone = zoneById(s.zoneId);
  const zoneNumber = ZONES.findIndex((z) => z.id === zone.id) + 1;
  const base = zoneFishWeightsFor(up(s, "umpan"), zoneNumber);
  const factor = rareWeightFactor(s);
  return zone.fish.map((fish, i) => {
    const rarityIdx = RARITIES.findIndex((r) => r.id === fish.rarityId);
    return (base[i] ?? 0) * (rarityIdx >= 2 ? factor : 1);
  });
}

/* Bobot agregat 8 rarity di zona aktif (jumlah bobot ikan
   rarity itu). Rarity yang tidak punya spesies di zona ini
   bobotnya 0 — Ilahi 0 di luar zona 13-14, Kosmik 0 di luar
   zona 15-16. Dipakai nilai rata-rata tangkapan dan tampilan
   porsi luck; roll-nya sendiri per ikan (fishWeights). */
export function rarityWeights(s: GameState): number[] {
  const zone = zoneById(s.zoneId);
  const weights = RARITIES.map(() => 0);
  fishWeights(s).forEach((weight, i) => {
    const rarityIdx = RARITIES.findIndex(
      (r) => r.id === zone.fish[i]?.rarityId);
    if (rarityIdx >= 0) {
      weights[rarityIdx] = (weights[rarityIdx] ?? 0) + weight;
    }
  });
  return weights;
}

/* Faktor eksternal peluang mutasi saat ini: gaya Kolektor x2 dan
   Jejak Kabut zona 12 (maks x3). Cap total x4 ada di balance.ts
   (mutationChancesFor); pity dihitung terpisah di sana. */
export function mutationExternalFactor(s: GameState): number {
  let factor = baitOf(s).mutation * styleOf(s).mutation *
    activeMods(s).mutation * systemsMutationFactor(s);
  const mechanicId = zoneById(s.zoneId).mechanic?.id;
  if (mechanicId === "jejak-kabut") {
    const jejak = G6.zoneMechanics.jejakKabut;
    factor *= Math.min(jejak.capFactor, 1 + s.mechanic.jejak * jejak.perStack);
  }
  if (mechanicId === "gerbang" && s.mechanic.gerbang >= 2 && s.mechanic.gerbang < 4) {
    factor *= G7.zoneMechanics.gerbang.mutationFactor;
  }
  return factor;
}

/* Pengali nilai mekanik zona untuk lemparan berikutnya: Gema Gua
   (zona 9, dari tumpukan saat ini) atau Pantulan Obsidian
   (zona 10, bila lemparan berikutnya adalah yang ke-5). */
export function mechanicValueMult(s: GameState): { mult: number; label: string | null } {
  const mechanic = zoneById(s.zoneId).mechanic;
  if (mechanic?.id === "gema" && s.mechanic.gema > 0) {
    const mult = 1 + Math.min(G6.zoneMechanics.gema.maxStacks, s.mechanic.gema) *
      G6.zoneMechanics.gema.perStack;
    return { mult, label: `Cave Blessing ×${mult.toFixed(2)}` };
  }
  if (mechanic?.id === "pantulan" &&
      s.mechanic.pantulan >= G6.zoneMechanics.pantulan.every - 1) {
    return {
      mult: G6.zoneMechanics.pantulan.mult,
      label: `Obsidian Reflection ×${String(G6.zoneMechanics.pantulan.mult)}`,
    };
  }
  if (mechanic?.id === "surya" && s.mechanic.surya > 0) {
    const mult = 1 + Math.min(G7.zoneMechanics.surya.maxStacks, s.mechanic.surya) *
      G7.zoneMechanics.surya.perStack;
    return { mult, label: `Solar Tide ×${mult.toFixed(2)}` };
  }
  if (mechanic?.id === "gerbang" && s.mechanic.gerbang >= 4) {
    return {
      mult: G7.zoneMechanics.gerbang.valueMult,
      label: `Gate Value Up ×${String(G7.zoneMechanics.gerbang.valueMult)}`,
    };
  }
  if (mechanic?.id === "inti" && s.mechanic.inti > 0) {
    const mult = 1 + Math.min(G7.zoneMechanics.inti.maxStacks, s.mechanic.inti) *
      G7.zoneMechanics.inti.perStack;
    return { mult, label: `Pulsing Core ×${mult.toFixed(2)}` };
  }
  return { mult: 1, label: null };
}

/* Pengali bersama tangkapan manual (di luar nilai dasar/zona/
   variasi/kritis). Dipakai avgCatchValue dan rollCatch. */
export const manualCommonMult = (s: GameState): number =>
  clickMult(s) * prestigeMult(s) * pearlMult(s) * collectionMult(s) *
  styleOf(s).manual * styleOf(s).coinAll * activeMods(s).manual *
  cookingManualMult(s) *
  (petHasMilestone(s, "kucing", 30) ? 1.1 : 1);

/* Bonus manual satu lemparan: 0,90 x cps, diskalakan gaya musim,
   modifier manual peralatan/cuaca/event, dan buff kategori
   manual. Buff "semua" sudah masuk lewat cps, jadi tidak
   dihitung dua kali. Auto-cast menerima 35% bonus ini. */
export function manualCatchBonus(
  s: GameState, source: "manual" | "auto" = "manual",
): number {
  const sourceFactor = source === "auto" ? V1.autoManualFracFactor : 1;
  return manualBonusFor(cpsOf(s), sourceFactor) * styleOf(s).manual *
    activeMods(s).manual * (1 + buffMagnitude(s, "manual"));
}

/* Nilai rata-rata ikan saja (tanpa bonus manual). Dipakai Ikan
   Emas dan sebagai komponen ikan dari tangkapan manual. */
export function avgCatchValue(s: GameState): number {
  const zone = zoneById(s.zoneId);
  const w = rarityWeights(s);
  const total = w.reduce((a, b) => a + b, 0);
  const avgBase = RARITIES.reduce((sum, r, i) => sum + r.base * ((w[i] ?? 0) / total), 0);
  const critAvg = 1 + critChance(s) * (critMult(s) - 1);
  /* EV mutasi pada faktor eksternal saat ini (tanpa pity, supaya
     bonus Ikan Emas tidak melonjak hanya karena pity tinggi) dan
     pengali mekanik zona lemparan berikutnya. */
  return avgBase * zone.mult * manualCommonMult(s) * critAvg *
    mutationEvFor(mutationExternalFactor(s)) * mechanicValueMult(s).mult *
    baitOf(s).value;
}

export const GEN_GROWTH = LIVE.genGrowth;

export function bulkCost(base: number, owned: number, amount: number): number {
  return bulkCostFor(base, owned, amount);
}

export function maxAffordable(base: number, owned: number, coins: number): number {
  return maxAffordableFor(base, owned, coins);
}

export function generatorPurchase(
  g: GeneratorDef, owned: number, coins: number, amt: BuyAmt,
): { amount: number; cost: number; afford: boolean } {
  /* Mentok 500 per jenis kru: x10/x100/Max berhenti tepat
     di 500, yang sudah 500 tidak bisa dibeli lagi. */
  const remaining = Math.max(0, LEVEL_CAP - owned);
  if (remaining < 1) return { amount: 0, cost: 0, afford: false };
  if (amt === "max") {
    const amount = Math.min(maxAffordable(g.cost, owned, coins), remaining);
    if (amount < 1) return { amount: 0, cost: bulkCost(g.cost, owned, 1), afford: false };
    return { amount, cost: bulkCost(g.cost, owned, amount), afford: true };
  }
  const amount = Math.min(amt, remaining);
  const cost = bulkCost(g.cost, owned, amount);
  return { amount, cost, afford: coins >= cost };
}

export const upgradeCost = (base: number, growth: number, level: number): number =>
  upgradeCostFor(base, growth, level);

/* Beli talenta sekaligus x1/x10/x100/Max, pola sama dengan
   generatorPurchase: biaya deret geometri harga per level. */
export function upgradePurchase(
  u: UpgradeDef, level: number, coins: number, amt: BuyAmt,
): { amount: number; cost: number; afford: boolean } {
  const bulk = (n: number): number => {
    let total = 0;
    for (let i = 0; i < n; i++) total += upgradeCost(u.cost, u.growth, level + i);
    return total;
  };
  /* Mentok level 500: x10/x100/Max berhenti tepat di 500,
     yang sudah 500 tidak bisa dinaikkan lagi. */
  const remaining = Math.max(0, LEVEL_CAP - level);
  if (remaining < 1) return { amount: 0, cost: 0, afford: false };
  if (amt === "max") {
    let amount = 0;
    let cost = 0;
    while (amount < remaining) {
      const next = upgradeCost(u.cost, u.growth, level + amount);
      if (cost + next > coins) break;
      cost += next;
      amount += 1;
    }
    if (amount < 1) return { amount: 0, cost: bulk(1), afford: false };
    return { amount, cost, afford: true };
  }
  const amount = Math.min(amt, remaining);
  const cost = bulk(amount);
  return { amount, cost, afford: coins >= cost };
}

export const prestigeGain = (s: GameState): number => prestigeGainFor(s.runEarned);
export const nextGemTarget = (s: GameState): number => nextGemTargetFor(s.runEarned);
export const prestigeProgress = (s: GameState): number =>
  Math.min(1, s.runEarned / nextGemTarget(s));

/* Pelayaran (lapis 2): syarat zona >= 8 terbuka dan run >= 1 Sx. */
export const pelayaranGain = (s: GameState): number =>
  pearlGainFor(s.runEarned, unlockedCount(s));
export const PELAYARAN_MIN_RUN = V1.prestige2.minRun;
export const PELAYARAN_MIN_ZONES = V1.prestige2.unlockZone;
export const pelayaranProgress = (s: GameState): number =>
  Math.min(1, s.runEarned / PELAYARAN_MIN_RUN);

/* Hadiah minigame (Raja Tarik menaikkan menang/lewati). */
export const reelWinMult = (s: GameState): number =>
  (hasMusimSkill(s, "raja-tarik") ? G5.effects.rajaTarikWinMult : LIVE.reelRewardWin) *
  activeMods(s).win;
export const reelSkipMult = (s: GameState): number =>
  Math.min(0.98,
    (hasMusimSkill(s, "raja-tarik") ? G5.effects.rajaTarikSkipMult : LIVE.reelRewardSkip) *
    activeMods(s).skip +
    (petHasMilestone(s, "kucing", 10) ? 0.05 : 0));
export const reelFailMult = (s: GameState): number =>
  LIVE.reelRewardFail * activeMods(s).fail;
export const reelStartTension = (s: GameState): number =>
  hasMusimSkill(s, "senar-lentur") ? G5.effects.senarLenturStartTension : 0.3;
/* Faktor tegangan gabungan: skill Senar Lentur, peralatan,
   cuaca/event, Panas zona 13, dan jendela Nilai zona 15. */
export const reelTensionGainFactor = (s: GameState): number => {
  let factor = (hasMusimSkill(s, "senar-lentur")
    ? G5.effects.senarLenturTensionGainFactor : 1) * activeMods(s).tensionGain;
  const mechanicId = zoneById(s.zoneId).mechanic?.id;
  if (mechanicId === "surya") {
    factor *= 1 + s.mechanic.surya * G7.zoneMechanics.surya.tensionPerStack;
  }
  if (mechanicId === "gerbang" && s.mechanic.gerbang >= 4) {
    factor *= G7.zoneMechanics.gerbang.tensionFactor;
  }
  if (petHasMilestone(s, "anjing", 10)) factor *= 0.92;
  factor *= 1 - Math.min(0.25, buffMagnitude(s, "bos") * 0.25);
  return factor;
};
export const reelRateFactor = (s: GameState): number => activeMods(s).reelRate;
export const reelRecoverFactor = (s: GameState): number =>
  activeMods(s).tensionRecover;

/* Ikan Emas: bonus, lama terlihat, jeda kemunculan. */
export const GOLDEN_INTERVAL_MIN_MS = LIVE.goldenIntervalMinMs;
export const GOLDEN_INTERVAL_SPREAD_MS = LIVE.goldenIntervalSpreadMs;
export const GOLDEN_VISIBLE_MS = LIVE.goldenVisibleMs;
export const goldenVisibleMs = (s: GameState): number =>
  hasMusimSkill(s, "mata-emas") ? G5.effects.mataEmasVisibleMs : LIVE.goldenVisibleMs;
export const goldenIntervalFactor = (s: GameState): number =>
  (hasPelayaranSkill(s, "arus-emas") ? G5.effects.arusEmasIntervalFactor : 1) /
  Math.max(0.2, activeMods(s).goldenFreq *
    (petHasMilestone(s, "camar", 10) ? 1.15 : 1));
export const goldenBonus = (s: GameState): number =>
  goldenBonusFor(cpsOf(s), avgCatchValue(s), zoneById(s.zoneId).mult) *
  (hasMusimSkill(s, "mata-emas") ? G5.effects.mataEmasBonusMult : 1) *
  (hasPelayaranSkill(s, "arus-emas") ? G5.effects.arusEmasBonusMult : 1) *
  (petHasMilestone(s, "camar", 10) ? 1.25 : 1) *
  activeMods(s).goldenBonus;

/* Nilai rata-rata satu lemparan manual penuh (ikan + bonus). */
export const avgManualCatchValue = (s: GameState): number =>
  avgCatchValue(s) + manualCatchBonus(s);

/* Nilai satu tangkapan pet aktif (koin, atau nilai dasar spesimen
   bila masuk keranjang): fraksi kecil dari nilai manual rata-rata
   supaya pet tetap berarti di akhir game tanpa menggantikan
   tangan pemain. */
export const petCatchValue = (s: GameState): number =>
  avgManualCatchValue(s) * petCatchValueFactor(s);

/* Pembantu tier 10-13 terkunci sampai zonanya terbuka (Giliran 6);
   auto-beli dan banner upgrade menghormati kunci ini. */
export const generatorUnlocked = (s: GameState, g: GeneratorDef): boolean =>
  unlockedCount(s) >= g.unlockZone;

/* Tampilan berurutan (permintaan pemilik 31 Des malam):
   opsi terkunci jauh tidak ditampilkan semua. Kru dan
   Talenta menampilkan yang sudah dimiliki (jumlah/level
   > 0) plus satu opsi berikutnya di paling bawah sebagai
   target; opsi sesudahnya baru muncul setelah opsi paling
   bawah itu dibeli. Yang sudah dimiliki di urutan mana pun
   tetap tampil, jadi save lama yang pernah melompat tidak
   kehilangan apa pun. Item per slot menampilkan yang
   dimiliki/sudah terbuka zonanya plus satu terkunci
   berikutnya per slot (syarat zona + harganya tetap
   kelihatan). Hanya tampilan: mekanik, harga, dan syarat
   buka tidak berubah. */
export function visibleGenerators(s: GameState): GeneratorDef[] {
  const next = GENERATORS.find((g) => !(s.generators[g.id] ?? 0));
  return GENERATORS.filter((g) =>
    (s.generators[g.id] ?? 0) > 0 || g === next);
}

export function visibleUpgrades(s: GameState): UpgradeDef[] {
  const next = UPGRADES.find((u) => up(s, u.id) === 0);
  return UPGRADES.filter((u) => up(s, u.id) > 0 || u === next);
}

export function visibleGearOptions(
  s: GameState, slot: GearSlotId,
): GearOption[] {
  const options = gearOptionsForSlot(slot);
  const shown = (o: GearOption) =>
    s.gear.owned.includes(o.id) || unlockedCount(s) >= o.unlockZone;
  const next = options.find((o) => !shown(o));
  return options.filter((o) => shown(o) || o === next);
}

/* Badge alert Crew/Talent mengikuti mode beli menu itu
   sendiri (koreksi Andrian 2 Jan 2027): mode beli tiap
   menu terpisah — x100 di Crew hanya x100 di Crew, Talent
   tidak ikut x100 — dan alert tiap menu dihitung dari
   mode menu itu: Talent mode x100 yang semua tombolnya
   abu/tidak terjangkau = alert Talent hilang, walau x1-nya
   terjangkau dan walau alert Crew tetap menyala karena
   mode Crew sendiri terjangkau. Hanya opsi yang tampil
   yang dihitung, supaya badge tidak menyala karena opsi
   yang masih tersembunyi. */
export function anyGeneratorAffordable(s: GameState, amt: BuyAmt): boolean {
  return visibleGenerators(s).some((g) => generatorUnlocked(s, g) &&
    generatorPurchase(g, s.generators[g.id] ?? 0, s.coins, amt).afford);
}

export function anyUpgradeAffordable(s: GameState, amt: BuyAmt): boolean {
  return visibleUpgrades(s).some((u) =>
    upgradePurchase(u, up(s, u.id), s.coins, amt).afford);
}

/* Badge Rod/Item dan tab slot Item satu syarat: peralatan
   yang tampil di slot itu, belum dimiliki, zonanya sudah
   terbuka, dan harganya terjangkau sekarang. */
export function anyGearAffordable(s: GameState, slot: GearSlotId): boolean {
  return visibleGearOptions(s, slot).some((o) =>
    !s.gear.owned.includes(o.id) &&
    unlockedCount(s) >= o.unlockZone &&
    gearCost(o) > 0 && s.coins >= gearCost(o));
}

export function anyAffordable(
  s: GameState, crewAmt: BuyAmt, talentAmt: BuyAmt,
): boolean {
  return anyGeneratorAffordable(s, crewAmt) ||
    anyUpgradeAffordable(s, talentAmt);
}

export const genTotal = (s: GameState): number =>
  Object.values(s.generators).reduce((a, b) => a + b, 0);

export const mythicCount = (s: GameState): number =>
  ZONES.reduce((sum, z) => sum + z.fish
    .filter((f) => f.rarityId === "mitos")
    .reduce((a, f) => a + (s.collection[f.id] ?? 0), 0), 0);

/* Total tangkapan bermutasi per jenis, dari rekor per spesies. */
export function mutationCounts(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const record of Object.values(s.records)) {
    for (const [id, count] of Object.entries(record.mutations)) {
      out[id] = (out[id] ?? 0) + (count ?? 0);
    }
  }
  return out;
}

/* Rekor terberat di semua spesies (untuk statistik). */
export function biggestRecord(s: GameState): { fishId: string; weightKg: number } | null {
  let best: { fishId: string; weightKg: number } | null = null;
  for (const [fishId, record] of Object.entries(s.records)) {
    if (!best || record.bestWeightKg > best.weightKg) {
      best = { fishId, weightKg: record.bestWeightKg };
    }
  }
  return best;
}

export const collectionCount = (s: GameState): number =>
  Object.keys(s.collection).length;

export function achievementMetricValue(s: GameState, a: Achievement): number {
  switch (a.metric) {
    case "catches": return s.catches;
    case "casts": return s.casts;
    case "crits": return s.crits;
    case "lifetimeEarned": return s.lifetimeEarned;
    case "generatorTotal": return genTotal(s);
    case "milestoneMax":
      return Math.max(0, ...Object.values(s.generators));
    case "synergyActive":
      return synergyStatuses(s).filter((x) => x.active).length;
    case "unlockedZones": return Math.max(unlockedCount(s), s.highestZoneEver);
    case "mythicCount": return mythicCount(s);
    case "species": return collectionCount(s);
    case "ilahi": return s.ilahiCaught;
    case "kosmik": return s.kosmikCaught;
    /* Forgotten tidak punya penghitung state sendiri; jumlahnya
       diturunkan dari koleksi (ID forgotten-<zona>). */
    case "iconic": return Object.entries(s.collection)
      .filter(([id]) => id.startsWith("forgotten-"))
      .reduce((sum, [, n]) => sum + n, 0);
    case "mutations": return s.mutationsCaught;
    case "mutationAlbino": return mutationCounts(s).albino ?? 0;
    case "mutationEmas": return mutationCounts(s).emas ?? 0;
    case "mutationKristal": return mutationCounts(s).kristal ?? 0;
    case "mutationRaksasa": return mutationCounts(s).raksasa ?? 0;
    case "biggestWeight": return biggestRecord(s)?.weightKg ?? 0;
    case "goldenCaught": return s.goldenCaught;
    case "reelWins": return s.reelWins;
    case "perfect": return s.perfectReels;
    case "prestigeCount": return s.prestigeCount;
    case "pelayaranCount": return s.pelayaranCount;
    case "bossWins": return Object.values(s.boss.wins).reduce((x, y) => x + y, 0);
    case "bossDistinct":
      return Object.values(s.boss.wins).filter((n) => n > 0).length;
    case "gearAltOwned":
      return s.gear.owned.filter((id) => (gearById(id)?.tier ?? 0) > 0).length;
    case "eventChoices": return s.eventChoices;
    case "dailyMissions": return s.dailyMissionsClaimed;
    case "storyRead": return s.storyRead.length;
  }
}

export const achievementDone = (s: GameState, a: Achievement): boolean =>
  achievementMetricValue(s, a) >= a.target;

export const claimableAchievements = (s: GameState): Achievement[] =>
  ACHIEVEMENTS.filter((a) => achievementDone(s, a) && !s.claimed.includes(a.id));

export function offlineGain(s: GameState, elapsedSec: number): number {
  const credited = Math.min(offlineCapSec(s), Math.max(0, elapsedSec));
  const buffMult = cookingIdleMult(s);
  if (buffMult <= 1) {
    return offlineGainFor(cpsOf(s), offlineRate(s), elapsedSec, offlineCapSec(s));
  }
  /* Buff masakan hanya menutup sisa durasinya sejak lastSeen,
     bukan seluruh jeda offline. */
  const buffUntil = Math.max(
    0, ...s.systems.cooking.buffs
      .filter((b) => b.category === "semua")
      .map((b) => b.until));
  const buffSec = Math.min(
    credited, Math.max(0, (buffUntil - s.lastSeen) / 1000));
  const cpsBuffed = cpsOf(s);
  const cpsPlain = cpsBuffed / buffMult;
  return offlineRate(s) *
    (cpsPlain * credited + (cpsBuffed - cpsPlain) * buffSec);
}

export function tickGain(s: GameState, dtSec: number): number {
  return tickGainFor(cpsOf(s), offlineRate(s), dtSec, offlineCapSec(s));
}

/* ---------- Pohon skill: status node ---------- */

export type SkillStatus =
  | "owned" | "available" | "unaffordable" | "locked-prereq" | "locked-capstone";

export function skillStatus(s: GameState, def: SkillDef): SkillStatus {
  const owned = def.layer === "musim" ? s.musimSkills : s.pelayaranSkills;
  if (owned.includes(def.id)) return "owned";
  const prereq = skillPrereq(def);
  if (prereq && !owned.includes(prereq.id)) return "locked-prereq";
  if (def.tier === 4) {
    const otherCapstone = owned.some((id) => {
      const other = skillById(id);
      return other && other.layer === def.layer && other.tier === 4 &&
        other.branch !== def.branch;
    });
    if (otherCapstone) return "locked-capstone";
  }
  const balance = def.layer === "musim" ? s.gems : s.pearls;
  return balance >= def.cost ? "available" : "unaffordable";
}

/* Total biaya skill satu lapis yang dimiliki (untuk respec). */
export function skillSpent(s: GameState, layer: "musim" | "pelayaran"): number {
  const owned = layer === "musim" ? s.musimSkills : s.pelayaranSkills;
  return owned.reduce((sum, id) => sum + (skillById(id)?.cost ?? 0), 0);
}

export const respecRefund = (spent: number): number =>
  Math.floor(spent * G5.respecRefundFrac);

/* ---------- Otomatisasi: kunci & interval ---------- */

export const autoBuyUnlocked = (s: GameState): boolean =>
  hasMusimSkill(s, "jadwal-dermaga") || hasPelayaranSkill(s, "mandor-abadi");
export const autoCastUnlocked = (s: GameState): boolean =>
  hasMusimSkill(s, "lempar-otomatis") || hasPelayaranSkill(s, "mandor-abadi");
export const autoPrestigeUnlocked = (s: GameState): boolean =>
  hasMusimSkill(s, "musim-otomatis") || hasPelayaranSkill(s, "musim-sendiri");
export const autoClaimUnlocked = (s: GameState): boolean =>
  hasMusimSkill(s, "musim-otomatis") || hasPelayaranSkill(s, "klaim-otomatis");
export const autoBuyIncludesUpgrades = (s: GameState): boolean =>
  hasPelayaranSkill(s, "armada-sendiri");

export const autoCastIntervalMs = (s: GameState): number =>
  hasMusimSkill(s, "mandor-dermaga")
    ? G5.automation.autoCastIntervalFastMs
    : G5.automation.autoCastIntervalMs;
export const autoBuyIntervalMs = (s: GameState): number =>
  hasMusimSkill(s, "mandor-dermaga")
    ? G5.automation.autoBuyIntervalFastMs
    : G5.automation.autoBuyIntervalMs;
export const autoPrestigeCooldownMs = (s: GameState): number =>
  hasPelayaranSkill(s, "musim-sendiri")
    ? G5.automation.autoPrestigeCooldownFastMs
    : G5.automation.autoPrestigeCooldownMs;

/* Penghasilan efektif per detik untuk payback auto-beli upgrade:
   cps + mancing manual diasumsikan 35% waktu sesi. */
export const effIncomePerSec = (s: GameState): number =>
  cpsOf(s) + avgManualCatchValue(s) * (1000 / castMs(s)) * 0.35;

export type AutoBuyChoice = {
  kind: "generator" | "upgrade";
  id: string;
  name: string;
  amount: number;
  cost: number;
  paybackSec: number;
};

/* Pilihan auto-beli berikutnya. Hanya pembantu (dan upgrade bila
   Armada Sendiri); tidak pernah zona, prestige, atau skill.
   Menghormati mode beli pemain dan cadangan koin yang disisakan:
   belanja hanya dari koin di atas cadangan. */
export function autoBuyChoice(s: GameState, amt: BuyAmt): AutoBuyChoice | null {
  const mode = s.automation.autoBuyMode;
  if (mode === "off" || !autoBuyUnlocked(s)) return null;
  const spendable = Math.floor(s.coins * (1 - s.automation.autoBuyReservePct / 100));
  if (spendable <= 0) return null;
  const baseEff = effIncomePerSec(s);
  const candidates: AutoBuyChoice[] = [];
  for (const g of GENERATORS) {
    if (!generatorUnlocked(s, g)) continue;
    const owned = s.generators[g.id] ?? 0;
    const purchase = generatorPurchase(g, owned, spendable, amt);
    if (!purchase.afford || purchase.amount < 1) continue;
    const hypo: GameState = {
      ...s, generators: { ...s.generators, [g.id]: owned + purchase.amount },
    };
    const delta = effIncomePerSec(hypo) - baseEff;
    candidates.push({
      kind: "generator", id: g.id, name: g.name,
      amount: purchase.amount, cost: purchase.cost,
      paybackSec: delta > 0 ? purchase.cost / delta : Infinity,
    });
  }
  if (autoBuyIncludesUpgrades(s)) {
    for (const u of UPGRADES) {
      const level = up(s, u.id);
      if (level >= LEVEL_CAP) continue;
      const cost = upgradeCost(u.cost, u.growth, level);
      if (cost > spendable) continue;
      const hypo: GameState = {
        ...s, upgrades: { ...s.upgrades, [u.id]: level + 1 },
      };
      const delta = effIncomePerSec(hypo) - baseEff;
      if (delta <= 0) continue;
      candidates.push({
        kind: "upgrade", id: u.id, name: u.name,
        amount: 1, cost, paybackSec: cost / delta,
      });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) =>
    mode === "termurah"
      ? a.cost - b.cost || a.paybackSec - b.paybackSec
      : a.paybackSec - b.paybackSec || a.cost - b.cost);
  return candidates[0] ?? null;
}


/* ---------- Bos, misi, rahasia (Giliran 7) ---------- */

export const bossWinsTotal = (s: GameState): number =>
  Object.values(s.boss.wins).reduce((a, b) => a + b, 0);
export const bossDistinctWins = (s: GameState): number =>
  Object.values(s.boss.wins).filter((n) => n > 0).length;

/* Hadiah bos dihitung saat tantangan dimulai (cps saat itu),
   dibatasi fraksi lifetime; senar baja menaikkannya. Kemenangan
   bos lain pada hari yang sama menyusutkan hadiah berikutnya. */
export function bossReward(s: GameState, otherWinsToday: number = 0): number {
  const raw = G7.boss.hoursCps * 3600 * cpsOf(s) * activeMods(s).bossReward *
    (1 + buffMagnitude(s, "bos") * 0.5) *
    (petHasMilestone(s, "anjing", 30) ? 1.1 : 1) *
    bossDailyFactorFor(otherWinsToday);
  const cap = G7.boss.capFracLifetime * Math.max(s.lifetimeEarned, 1);
  const floor = 100 * zoneById(s.zoneId).mult;
  return Math.max(floor, Math.min(raw, Math.max(cap, floor)));
}

export type BossStatus = {
  canFight: boolean;
  reason: string;
  wins: number;
  reward: number;
  firstWinGems: number;
};

export function bossStatus(
  s: GameState, zoneId: string, todayKey: string,
): BossStatus {
  const zoneIndex = ZONES.findIndex((z) => z.id === zoneId);
  const wins = s.boss.wins[zoneId] ?? 0;
  const group = Math.min(3, Math.max(0, Math.floor(zoneIndex / 4)));
  const firstWinGems = wins === 0 ? (G7.boss.firstWinGemsByGroup[group] ?? 0) : 0;
  const otherWinsToday = Object.entries(s.boss.lastWinDay)
    .filter(([id, day]) => id !== zoneId && day === todayKey).length;
  const reward = bossReward({ ...s, zoneId }, otherWinsToday);
  if (!s.unlockedZoneIds.includes(zoneId)) {
    return { canFight: false, reason: "Unlock its zone first.", wins, reward, firstWinGems };
  }
  if (s.boss.lastWinDay[zoneId] === todayKey) {
    return { canFight: false, reason: "Already defeated today. Come back tomorrow.", wins, reward, firstWinGems };
  }
  const cooldown = s.boss.cooldownUntil[zoneId] ?? 0;
  if (s.clockMs < cooldown) {
    const mins = Math.ceil((cooldown - s.clockMs) / 60000);
    return {
      canFight: false,
      reason: `The boss is hiding after the last fight. Try again in ${mins} min.`,
      wins, reward, firstWinGems,
    };
  }
  return { canFight: true, reason: "", wins, reward, firstWinGems };
}

/* Nilai metrik misi (penghitung seumur hidup / keadaan yang
   tidak hilang karena prestige, kecuali peralatan/koleksi yang
   memang tetap). */
export function missionMetricValue(
  s: GameState, metric: string,
): number {
  switch (metric) {
    case "catches": return s.catches;
    case "crits": return s.crits;
    case "mutations": return s.mutationsCaught;
    case "golden": return s.goldenCaught;
    case "reelWins": return s.reelWins;
    case "perfect": return s.perfectReels;
    case "bossWins": return bossWinsTotal(s);
    case "generatorsBought": return s.generatorsBought;
    case "gearOwned": return s.gear.owned.length;
    case "species": return collectionCount(s);
    case "ilahiKosmik": return s.ilahiCaught + s.kosmikCaught;
    case "prestige": return s.prestigeCount;
    case "petCatches": return s.systems.stats.petCatches;
    case "displayed": return s.systems.stats.displayed;
    case "cooked": return s.systems.cooking.totalCooked;
    case "marketTrades": return s.systems.market.totalTrades;
    case "petLevel": return petLevel(s);
    case "aquariumFilled": return s.systems.aquarium.displays.length;
    default: return 0;
  }
}

/* Progres Forgotten sekarang misi NPC di engine/forgotten.ts
   (secretProgress di sana, kompatibel UI Koleksi). */

export const gearAltOwnedCount = (s: GameState): number =>
  s.gear.owned.filter((id) => (gearById(id)?.tier ?? 0) > 0).length;
export const gearTotalOptions = GEAR_OPTIONS.length;
