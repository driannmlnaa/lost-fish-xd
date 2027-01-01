/* Appearance guide + silhouette hints.
   Every line here is derived from the engine that actually
   runs: a normal fish lives only in its zone with its own
   base chance "1 in X" (fishChanceOneIn), Epic-and-above
   weight is multiplied by the rarity factor (Aroma Bait,
   weather, time phase, Cloud Wind / Rotating Gates zone
   mechanics), Common/Rare are not multiplied by that factor,
   weather/phase only matter from Zone 2 (G7.weather), and
   Aurora only matters in Zone 13 and deeper. No invented
   conditions: no fish is "night only" or "one bait only" in
   this engine. Forgotten fish sit outside the RNG pool and
   arrive by guaranteed cast in their home zone. */

import { G6, G7, GF, fishChanceOneIn } from "../data/balance";
import { fmtFull } from "./format";
import {
  ZONES, rarityById, rarityIndex,
  type FishSpecies, type Zone,
} from "../data/gameData";

export function zoneOfFish(fish: FishSpecies): Zone | null {
  return ZONES.find((z) => z.fish.some((f) => f.id === fish.id)) ?? null;
}

const fmtFactor = (x: number): string => String(x);

/* "1 in 250,000" style base chance shown to players; the
   rarest Lost fish (Zone 16) is "1 in 20,000,000". Numbers
   use the game's own grouping (fmtFull). */
export const fmtOneIn = (oneIn: number): string =>
  `1 in ${fmtFull(oneIn)}`;

/* "Where / when / with what" lines for a caught fish's detail
   page. Forgotten fish show their guaranteed-cast condition
   instead of normal roll weight. */
export function appearanceLines(fish: FishSpecies): string[] {
  if (fish.secret) {
    return [
      `A Forgotten fish, bound to Zone ${fish.secret.zoneNumber} ${fish.secret.zoneName}. It never enters the ordinary catch pool, in any zone.`,
      `The trial: ${fish.secret.clue}`,
      "The reel minigame still decides the landing; if it escapes, the trial stays complete and the guaranteed cast is not lost.",
    ];
  }
  const zone = zoneOfFish(fish);
  if (!zone) return [];
  const zoneNumber = ZONES.findIndex((z) => z.id === zone.id) + 1;
  const fishIndex = zone.fish.findIndex((f) => f.id === fish.id);
  const rarity = rarityById(fish.rarityId);
  const lines: string[] = [
    `Its only habitat: Zone ${zoneNumber} ${zone.name}. In every other zone its chance is zero.`,
  ];
  const oneIn = fishChanceOneIn(zoneNumber, fishIndex);
  if (oneIn !== null) {
    lines.push(
      `Its base chance is ${fmtOneIn(oneIn)} (${rarity.symbol} ${rarity.name} range: ${fmtOneIn(rarity.chanceOneIn[0])} – ${fmtOneIn(rarity.chanceOneIn[1])}). Luck raises its weight from that base number.`,
    );
  }
  if (fish.sixth) {
    lines.push(
      `It is this zone's signature fish, rarity ${rarity.symbol} ${rarity.name}.`,
    );
  }
  const epicUp = rarityIndex(fish.rarityId) >= 2;
  if (epicUp) {
    lines.push(
      `Best bait for hunting it: Aroma Bait (Epic-and-above weight x${fmtFactor(GF.baits.aroma.rareWeight)}), paid for with slower casts. Flash Bait lowers it instead.`,
    );
    if (zoneNumber >= G7.weather.unlockZone) {
      const w = G7.weather.effects;
      const weatherLine = zoneNumber >= 13
        ? `Best weather: Aurora (Epic-and-above weight x${fmtFactor(w.aurora.rareWeight)} in Zone 13 and deeper), then Thick Fog x${fmtFactor(w.kabut.rareWeight)} and Rain x${fmtFactor(w.hujan.rareWeight)}.`
        : `Best weather: Thick Fog (Epic-and-above weight x${fmtFactor(w.kabut.rareWeight)}), then Rain x${fmtFactor(w.hujan.rareWeight)} and Storm x${fmtFactor(w.badai.rareWeight)}. Aurora has no effect in this zone.`;
      lines.push(weatherLine);
      lines.push(
        `Best time phase: Night (Epic-and-above weight x${fmtFactor(G7.weather.phases.malam.rareWeight)}), then Dusk x${fmtFactor(G7.weather.phases.senja.rareWeight)}. Morning lowers it slightly (x${fmtFactor(G7.weather.phases.pagi.rareWeight)}) because Golden Fish pass more often.`,
      );
    } else {
      lines.push(
        "Weather and time phase have no effect in Zone 1, so it can appear whenever you cast here.",
      );
    }
    if (zone.mechanic?.id === "angin-awan") {
      lines.push(
        `This zone's mechanic helps too: during the Rising Wind window (first ${G6.zoneMechanics.anginAwan.window} casts of the ${G6.zoneMechanics.anginAwan.cycle}-cast cycle), Epic-and-above weight rises another x${fmtFactor(G6.zoneMechanics.anginAwan.rareWeight)}.`,
      );
    }
    if (zone.mechanic?.id === "gerbang") {
      lines.push(
        `This zone's mechanic helps too: on the 2 Rising Rarity casts of the Rotating Gates cycle, Epic-and-above weight rises x${fmtFactor(G7.zoneMechanics.gerbang.rareWeight)}.`,
      );
    }
  } else {
    lines.push(
      "Most efficient bait for it: Basic Bait or Flash Bait. Aroma Bait shifts chances toward Epic and above, so this species shows up less.",
    );
    if (zoneNumber >= G7.weather.unlockZone) {
      lines.push(
        "Fog/Rain weather and the Night phase raise Epic-and-above weight, which shrinks this rarity's share. It shows up most on clear days.",
      );
    } else {
      lines.push(
        "Weather and time phase have no effect in Zone 1, so it can appear whenever you cast here.",
      );
    }
  }
  lines.push(
    "No time, weather or bait condition locks it away completely: everything above only shifts the odds, never gates them.",
  );
  return lines;
}

/* ---------- Silhouette hints for uncaught fish ---------- */

export type SilhouetteHint = {
  /* 0 = habitat locked, 1 = zone open, 2 = half the zone
     collected, 3 = only this one (or nearly) left. */
  level: 0 | 1 | 2 | 3;
  lines: string[];
};

const SHAPE_HINT: Record<FishSpecies["shape"], string> = {
  standar: "an ordinary fish body, nothing odd about its silhouette",
  panjang: "a long body, like a ruler that swims",
  bulat: "a round, plump body, almost a circle in silhouette",
  "sirip-besar": "big fins that spread like a fan",
  "ekor-panjang": "a long tail trailing far behind its body",
  bertanduk: "horns or hard ridges on its head",
  pipih: "a thin, flat body like a plate swimming upright",
  segitiga: "sharp angles, shaped almost like a triangle",
  berduri: "spines bristling along its back",
  bercahaya: "a body that glows on its own in dark water",
  berkumis: "long whiskers trailing from its mouth",
  belut: "a long, wriggling eel-like body",
  pari: "wide wings spread like a ray",
  hiu: "an upright dorsal fin like a shark",
  torpedo: "a sleek torpedo body, built for speed",
  "kuda-laut": "an upright posture like a seahorse",
  tentakel: "tentacles trailing from its body",
  kapak: "a deep, flat body like an axe head",
  layar: "an upright dorsal fin like a boat sail",
  mahkota: "head spines standing up like a crown",
};

export function silhouetteHint(
  fish: FishSpecies,
  opts: {
    zoneUnlocked: boolean;
    zoneSpeciesCaught: number;
    zoneSpeciesTotal: number;
  },
): SilhouetteHint {
  const rarity = rarityById(fish.rarityId);
  if (fish.secret) {
    /* Forgotten fish stay hidden: only the official condition
       hint plus per-part progress, no name/story/shape detail
       beyond the silhouette itself. */
    return { level: 1, lines: [`The trial: ${fish.secret.clue}`] };
  }
  const zone = zoneOfFish(fish);
  const zoneNumber = zone
    ? ZONES.findIndex((z) => z.id === zone.id) + 1 : 0;
  if (!opts.zoneUnlocked || !zone) {
    return {
      level: 0,
      lines: [
        `Its habitat is Zone ${zoneNumber} ${zone?.name ?? ""}, which you have not opened yet. This silhouette and its ${rarity.symbol} ${rarity.name} rarity are your only hints for now.`,
      ],
    };
  }
  const lines: string[] = [
    `Lives in Zone ${zoneNumber} ${zone.name} as a ${rarity.symbol} ${rarity.name} fish${fish.sixth ? ", this zone's signature" : ""}.`,
  ];
  const epicUp = rarityIndex(fish.rarityId) >= 2;
  lines.push(epicUp
    ? "Its odds rise with Aroma Bait, Fog/Rain weather and the Night phase; nothing locks it away completely."
    : "It shows up most with Basic/Flash Bait on clear days; Aroma Bait shifts odds toward higher rarities instead.");
  const half = Math.ceil(opts.zoneSpeciesTotal / 2);
  if (opts.zoneSpeciesCaught >= opts.zoneSpeciesTotal - 1) {
    lines.push(
      `Almost complete: ${SHAPE_HINT[fish.shape]}, and its size is ${fish.sizeFactor >= 1.25 ? "far above its rarity's average" : fish.sizeFactor <= 0.8 ? "small for its rarity" : "typical for its rarity"}. It is the last one missing from this zone's collection.`,
    );
    return { level: 3, lines };
  }
  if (opts.zoneSpeciesCaught >= half) {
    lines.push(
      `You have collected ${opts.zoneSpeciesCaught} of ${opts.zoneSpeciesTotal} fish in this zone, so here is a shape hint: ${SHAPE_HINT[fish.shape]}.`,
    );
    return { level: 2, lines };
  }
  lines.push(
    `Collect ${half} fish in this zone to unlock its shape hint; ${opts.zoneSpeciesTotal - 1} fish for the final hint.`,
  );
  return { level: 1, lines };
}
