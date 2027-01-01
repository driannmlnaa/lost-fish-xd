import {
  GH, expeditionDayFactorFor, type BaitId,
} from "../data/balance";
import {
  EXPEDITION_NODES, expeditionFishById, expeditionNodeOptions,
  expeditionRouteById, expeditionWeeklyCondition,
  type ExpeditionNode, type ExpeditionNodeId,
  type ExpeditionRouteId, type ExpeditionSupplyId,
} from "../data/expedition";
import { dailyKeyAt, weeklyKeyAt } from "../data/world";
import type {
  ActiveExpedition, ExpeditionState, GameState,
} from "./types";

/* Transisi ekspedisi murni (Giliran H). Angka hanya dari
   balance.ts GH; nama/cerita dari data/expedition.ts.
   Gagal/mundur tidak pernah mengurangi progres utama: hasil
   yang sudah terkumpul tetap dibawa pulang (gagal sebagian),
   ikan khas yang sudah didapat tetap tercatat. */

const earn = (s: GameState, value: number): GameState => ({
  ...s,
  coins: s.coins + value,
  runEarned: s.runEarned + value,
  lifetimeEarned: s.lifetimeEarned + value,
});

export const expeditionUnlocked = (s: GameState): boolean =>
  s.highestZoneEver >= GH.expedition.unlockZone;

export type ExpeditionResult = {
  state: GameState;
  ok: boolean;
  message: string;
  /* Koin yang dibayar pada transisi ini (pulang/gagal/mundur). */
  coins: number;
  fishId: string | null;
  finished: boolean;
};

const fail = (s: GameState, message: string): ExpeditionResult => ({
  state: s, ok: false, message, coins: 0, fishId: null, finished: false,
});

/* Pengali hasil satu perjalanan dari rute + umpan +
   perlengkapan + kondisi mingguan. */
export function expeditionHaulMult(
  active: Pick<ActiveExpedition, "routeId" | "baitId" | "supplies">,
  weeklyKey: string,
): number {
  const e = GH.expedition;
  let mult = e.routes[active.routeId].haulMult *
    e.baits[active.baitId].haulMult;
  for (const id of active.supplies) {
    const supply = e.supplies[id];
    if ("haulMult" in supply) mult *= supply.haulMult;
  }
  if (expeditionWeeklyCondition(weeklyKey).routeId === active.routeId) {
    mult *= e.weeklyRouteBonusMult;
  }
  return mult;
}

const riskMultOf = (
  active: Pick<ActiveExpedition, "routeId" | "baitId" | "supplies">,
): number => {
  const e = GH.expedition;
  let mult = e.routes[active.routeId].riskMult *
    e.baits[active.baitId].riskMult;
  for (const id of active.supplies) {
    const supply = e.supplies[id];
    if ("riskMult" in supply) mult *= supply.riskMult;
  }
  return mult;
};

const fishChanceMultOf = (
  active: Pick<ActiveExpedition, "routeId" | "baitId" | "supplies">,
): number => {
  const e = GH.expedition;
  let mult = e.routes[active.routeId].fishChanceMult *
    e.baits[active.baitId].fishChanceMult;
  for (const id of active.supplies) {
    const supply = e.supplies[id];
    if ("fishChanceMult" in supply) mult *= supply.fishChanceMult;
  }
  return mult;
};

/* Dua simpul cabang untuk langkah aktif sekarang. */
export function currentExpeditionOptions(
  s: GameState,
): [ExpeditionNode, ExpeditionNode] | null {
  const active = s.expedition.active;
  if (!active) return null;
  return expeditionNodeOptions(active.seed, active.step, GH.expedition.steps);
}

export function startExpedition(
  s: GameState,
  routeId: ExpeditionRouteId,
  baitId: BaitId,
  supplies: ExpeditionSupplyId[],
): ExpeditionResult {
  if (!expeditionUnlocked(s)) {
    return fail(s,
      `The Expedition unlocks after Zone ${GH.expedition.unlockZone} ` +
      "(Universal Ocean Core) has been unlocked.");
  }
  if (s.expedition.active) {
    return fail(s, "A journey is still in progress. Finish it or retreat first.");
  }
  const route = expeditionRouteById(routeId);
  if (!route) return fail(s, "Unknown expedition route.");
  const picks = [...new Set(supplies)]
    .filter((id) => id in GH.expedition.supplies)
    .slice(0, GH.expedition.supplyPicks);
  const dayKey = dailyKeyAt(s.clockMs);
  const runsToday = s.expedition.runsDayKey === dayKey
    ? s.expedition.runsToday : 0;
  const dayFactor = expeditionDayFactorFor(runsToday);
  const capCoins = GH.expedition.capFracLifetime *
    Math.max(s.lifetimeEarned, 1) * dayFactor;
  let bekal = GH.expedition.startBekal;
  for (const id of picks) {
    const supply = GH.expedition.supplies[id];
    if ("bonusBekal" in supply) bekal += supply.bonusBekal;
  }
  /* Seed dari jam efektif + nomor perjalanan: perjalanan
     berikutnya selalu susunan simpul berbeda, reload tidak
     mengocok ulang karena seed tersimpan di save. */
  const seed = Math.floor(s.clockMs / 1000) +
    s.expedition.totalRuns * 7919;
  const active: ActiveExpedition = {
    seed, routeId, baitId, supplies: picks,
    step: 0, bekal, haulCoins: 0, capCoins, dayFactor,
    fishCaught: [],
    log: [`Set out for ${route.name} with ${bekal} supplies.`],
    startedAt: s.clockMs,
  };
  return {
    ok: true, coins: 0, fishId: null, finished: false,
    message: `${route.name} Expedition started: ${GH.expedition.steps} steps, ${bekal} supplies.` +
      (dayFactor < 1
        ? " This journey's reward is reduced because you have already set out several times today."
        : ""),
    state: {
      ...s,
      expedition: {
        ...s.expedition,
        totalRuns: s.expedition.totalRuns + 1,
        runsDayKey: dayKey,
        runsToday: runsToday + 1,
        active,
      },
    },
  };
}

/* Pulang: bayar hasil (dibatasi cap perjalanan dan cap fraksi
   lifetime saat pulang), catat statistik, kosongkan aktif.
   Ikan khas sudah tercatat saat didapat, jadi gagal pun
   ikannya tetap milik pemain. */
function finishExpedition(
  s: GameState,
  expedition: ExpeditionState,
  active: ActiveExpedition,
  outcome: "selesai" | "gagal" | "mundur",
  logLine: string,
): ExpeditionResult {
  const keepFrac = outcome === "gagal" ? GH.expedition.failKeepFrac : 1;
  const capNow = GH.expedition.capFracLifetime *
    Math.max(s.lifetimeEarned, 1) * active.dayFactor;
  const coins = Math.max(0, Math.min(
    active.haulCoins * keepFrac, active.capCoins, capNow,
  ));
  const route = expeditionRouteById(active.routeId);
  const routeName = route?.name ?? "Expedition";
  const message = outcome === "selesai"
    ? `${routeName} Expedition complete! You return with the full haul.`
    : outcome === "gagal"
      ? `Supplies ran out at ${routeName}. You return safely with part of the haul; your main progress is untouched.`
      : `Retreated from ${routeName} and returned with the haul gathered so far.`;
  const nextExpedition: ExpeditionState = {
    ...expedition,
    completedRuns: expedition.completedRuns +
      (outcome === "selesai" ? 1 : 0),
    failedRuns: expedition.failedRuns + (outcome === "gagal" ? 1 : 0),
    active: null,
    lastResult: `${message} ${logLine}`.trim(),
  };
  return {
    ok: true, coins, fishId: null, finished: true, message,
    state: { ...earn(s, coins), expedition: nextExpedition },
  };
}

export function abandonExpedition(s: GameState): ExpeditionResult {
  const active = s.expedition.active;
  if (!active) return fail(s, "No journey is in progress.");
  return finishExpedition(s, s.expedition, active, "mundur",
    "The gathered haul was brought home in full.");
}

/* Satu keputusan di satu simpul cabang. optionIndex 0/1 memilih
   simpul dari currentExpeditionOptions; choiceId keputusan di
   simpul itu. rng disuntik supaya bisa dites deterministik. */
export function chooseExpeditionNode(
  s: GameState,
  optionIndex: number,
  choiceId: string,
  rng: () => number = Math.random,
): ExpeditionResult {
  const active = s.expedition.active;
  if (!active) return fail(s, "No journey is in progress.");
  const options = currentExpeditionOptions(s);
  const node = options?.[optionIndex === 1 ? 1 : 0];
  if (!node || !node.choices.some((c) => c.id === choiceId)) {
    return fail(s, "Invalid expedition node choice.");
  }
  const e = GH.expedition;
  const weeklyKey = weeklyKeyAt(s.clockMs);
  const haulMult = expeditionHaulMult(active, weeklyKey);
  const riskMult = riskMultOf(active);
  const fishMult = fishChanceMultOf(active);
  const haul = (fracOfCap: number): number =>
    Math.min(
      active.capCoins,
      active.haulCoins + fracOfCap * active.capCoins * haulMult,
    );

  let bekal = active.bekal - 1;
  let haulCoins = active.haulCoins;
  let fishId: string | null = null;
  let expedition = s.expedition;
  const lines: string[] = [];

  const rollFish = (baseChance: number): void => {
    const route = expeditionRouteById(active.routeId);
    if (!route) return;
    if (rng() >= Math.min(0.95, baseChance * fishMult)) return;
    /* Ikan khas rute: yang belum punya diutamakan supaya
       jurnal terisi; sesudah lengkap, acak dari keduanya. */
    const missing = route.fishIds.filter(
      (id) => !(expedition.fish[id]?.count));
    const pool = missing.length > 0 ? missing : route.fishIds;
    const picked = pool[Math.floor(rng() * pool.length) % pool.length];
    if (!picked) return;
    const def = expeditionFishById(picked);
    if (!def) return;
    fishId = picked;
    const weightKg = def.baseWeightKg * (0.7 + rng() * 0.8);
    const prev = expedition.fish[picked];
    expedition = {
      ...expedition,
      fish: {
        ...expedition.fish,
        [picked]: {
          count: (prev?.count ?? 0) + 1,
          bestWeightKg: Math.max(prev?.bestWeightKg ?? 0, weightKg),
        },
      },
    };
    lines.push(
      `Signature fish caught: ${def.name} ${weightKg.toFixed(1)} kg, recorded in the Expedition Journal.`);
  };

  const nodeId: ExpeditionNodeId = node.id;
  if (nodeId === "mancing") {
    if (choiceId === "jauh") {
      haulCoins = haul(e.nodes.mancing.jauhFrac);
      lines.push("Cast far: a big haul goes into the backpack.");
      if (rng() < Math.min(0.9, e.nodes.mancing.jauhBekalRisk * riskMult)) {
        bekal -= 1;
        lines.push("The current dragged the boat: −1 supply.");
      }
    } else {
      haulCoins = haul(e.nodes.mancing.hatiHatiFrac);
      lines.push("Cast carefully: medium haul, supplies safe.");
    }
  } else if (nodeId === "arus") {
    if (choiceId === "terjang") {
      haulCoins = haul(e.nodes.arus.terjangFrac);
      lines.push("Charged through the current: a big haul goes into the backpack.");
      if (rng() < Math.min(0.9, e.nodes.arus.terjangBekalRisk * riskMult)) {
        bekal -= 1;
        lines.push("The current slammed the hull: −1 supply.");
      }
    } else {
      haulCoins = haul(e.nodes.arus.putarFrac);
      lines.push("Went around the edge: a small but certain haul.");
    }
  } else if (nodeId === "karang") {
    if (choiceId === "selam") {
      haulCoins = haul(e.nodes.karang.selamFrac);
      lines.push("Dove at the glowing reef.");
      rollFish(e.nodes.karang.selamFishChance);
      if (!fishId) lines.push("No signature fish showed itself this time.");
    } else {
      haulCoins = haul(e.nodes.karang.permukaanFrac);
      lines.push("Fished at the reef surface: medium haul.");
    }
  } else if (nodeId === "istirahat") {
    if (choiceId === "istirahat") {
      bekal += e.nodes.istirahat.bekalGain;
      lines.push(`Rested on the small island: +${e.nodes.istirahat.bekalGain} supplies.`);
    } else {
      haulCoins = haul(e.nodes.istirahat.mancingFrac);
      lines.push("Fished from the island shore: small haul.");
    }
  } else {
    /* pusaran */
    if (choiceId === "masuk") {
      if (rng() < Math.min(0.9, e.nodes.pusaran.masukFailChance * riskMult)) {
        bekal -= e.nodes.pusaran.masukFailBekalLoss;
        haulCoins = haulCoins *
          (1 - e.nodes.pusaran.masukFailHaulLossFrac);
        lines.push(
          `The whirlpool threw the boat out: −${e.nodes.pusaran.masukFailBekalLoss} supplies and part of the haul lost.`);
      } else {
        haulCoins = haul(e.nodes.pusaran.masukFrac);
        lines.push("Spun in the heart of the whirlpool: a huge harvest!");
        rollFish(e.nodes.pusaran.pinggirFishChance * 2);
      }
    } else {
      haulCoins = haul(e.nodes.pusaran.pinggirFrac);
      lines.push("Fished at the whirlpool's edge: medium haul.");
      rollFish(e.nodes.pusaran.pinggirFishChance);
    }
  }

  const step = active.step + 1;
  const nextActive: ActiveExpedition = {
    ...active,
    step,
    bekal,
    haulCoins,
    fishCaught: fishId
      ? [...active.fishCaught, fishId] : active.fishCaught,
    log: [...active.log, ...lines].slice(-6),
  };
  const withActive: GameState = {
    ...s,
    expedition: { ...expedition, active: nextActive },
  };

  if (step >= e.steps) {
    const bonus = Math.min(
      active.capCoins,
      haulCoins + e.finishBonusFracOfCap * active.capCoins * haulMult,
    );
    const done = finishExpedition(
      withActive, withActive.expedition,
      { ...nextActive, haulCoins: bonus }, "selesai",
      lines.join(" "),
    );
    return { ...done, fishId };
  }
  if (bekal <= 0) {
    const done = finishExpedition(
      withActive, withActive.expedition, nextActive, "gagal",
      lines.join(" "),
    );
    return { ...done, fishId };
  }
  return {
    state: withActive, ok: true, coins: 0, fishId, finished: false,
    message: lines.join(" "),
  };
}

export { EXPEDITION_NODES };
