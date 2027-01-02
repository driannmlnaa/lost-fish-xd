/* Peralatan pilihan (Giliran 7): 6 slot — joran, reel, senar,
   umpan, kail, perahu. Dibeli sekali dengan koin, dimiliki
   selamanya, dan bisa diganti kapan pun di menu Item.
   Peralatan TIDAK hilang saat Pindah Musim maupun Pelayaran
   (aturan dinyatakan di UI dan dites).
   Joran (31 Des 2026): tangga rarity 16 joran, satu per zona
   1-16, rarity naik Biasa → Kosmik, efek manual makin kuat
   tiap tingkat. Harga semua item (31 Des 2026 malam): di atas
   harga buka zona syaratnya, di bawah harga buka zona
   berikutnya (G7.gearBandFrac), joran zona 16 target akhir.
   Buff diaudit tidak berlebihan: manual joran maks +70%,
   pengali rarity/mutasi satu item maks x1,32/x1,75, dan total
   loadout terbaik dibatasi tes sim/g7-test.ts.
   Slot lain tetap starter gratis + dua alternatif gaya dengan
   kelebihan DAN kekurangan. Upgrade Joran/Umpan/Reel level
   tetap level kekuatan (mentok 500) di atas peralatan ini. */

import { G7, V1_ZONES } from "./balance";
import type { RarityId } from "./gameData";

export type GearSlotId = "joran" | "reel" | "senar" | "umpan" | "kail" | "perahu";

/* Pengali/penambah efek satu pilihan peralatan atau buff event.
   Semua opsional; kosong = netral (1 untuk pengali, 0 penambah). */
export type Modifiers = {
  manual?: number;
  idle?: number;
  castFactor?: number;
  critChanceAdd?: number;
  critMultAdd?: number;
  rareWeight?: number;
  mutation?: number;
  tensionGain?: number;
  tensionRecover?: number;
  reelRate?: number;
  win?: number;
  skip?: number;
  fail?: number;
  goldenFreq?: number;
  goldenBonus?: number;
  bigValue?: number;
  smallValue?: number;
  offlineRateAdd?: number;
  bossReward?: number;
};

export type GearOption = {
  id: string;
  slot: GearSlotId;
  name: string;
  desc: string;
  /* Zona (1-based) yang harus terbuka sebelum bisa dibeli. */
  unlockZone: number;
  /* Tingkat item: 0 starter gratis, 1-2 alternatif (harga pita zona). Joran tier = indeks tangga rarity. */
  tier: number;
  /* Rarity tangga joran (hanya slot joran); slot lain tanpa rarity. */
  rarity?: RarityId;
  mods: Modifiers;
};

export const GEAR_SLOTS: readonly { id: GearSlotId; name: string; icon: string; hint: string }[] = [
  { id: "joran", name: "Rod", icon: "rod", hint: "Pulling power vs tension control" },
  { id: "reel", name: "Reel", icon: "reel", hint: "Cast speed vs reeling power" },
  { id: "senar", name: "Line", icon: "line", hint: "Rarity camouflage vs line safety" },
  { id: "umpan", name: "Special Bait", icon: "bug", hint: "High rarity vs mutation" },
  { id: "kail", name: "Hook", icon: "hook", hint: "Crits and minigame results" },
  { id: "perahu", name: "Boat", icon: "sailboat", hint: "Offline vs idle income" },
];

export const GEAR_OPTIONS: readonly GearOption[] = [
  /* --- Joran: tangga rarity 16 tingkat, satu per zona.
     ID tiga joran lama dipertahankan supaya save pemain utuh. --- */
  { id: "joran-bambu", slot: "joran", name: "Grandpa's Bamboo Rod", unlockZone: 1, tier: 0, rarity: "biasa",
    desc: "Common rod, Zone 1 Village Pond. Manual yield +2%, balanced with no drawback.", mods: { manual: 1.02 } },
  { id: "joran-lentur", slot: "joran", name: "Flexible River Rod", unlockZone: 2, tier: 1, rarity: "biasa",
    desc: "Common rod, Zone 2 Clear River. Manual yield +4% and line tension rises 10% slower (safer minigame), but reeling is 3% slower.",
    mods: { manual: 1.04, tensionGain: 0.9, reelRate: 0.97 } },
  { id: "joran-kabut", slot: "joran", name: "Lake Mist Rod", unlockZone: 3, tier: 2, rarity: "langka",
    desc: "Rare rod, Zone 3 Mist Lake. Manual yield +7%, Epic-and-above weight ×1.05, tension rises 4% slower.",
    mods: { manual: 1.07, rareWeight: 1.05, tensionGain: 0.96 } },
  { id: "joran-bakau", slot: "joran", name: "Mangrove Root Rod", unlockZone: 4, tier: 3, rarity: "langka",
    desc: "Rare rod, Zone 4 Mangrove Swamp. Manual yield +11%, tension rises 8% slower, boss rewards +5%.",
    mods: { manual: 1.11, tensionGain: 0.92, bossReward: 1.05 } },
  { id: "joran-kaku", slot: "joran", name: "Stiff Carbon Rod", unlockZone: 5, tier: 4, rarity: "langka",
    desc: "Rare rod, Zone 5 Coral Coast. Manual yield +15%, but tension rises 8% faster and casts are 4% slower. For players who trust their reflexes.",
    mods: { manual: 1.15, tensionGain: 1.08, castFactor: 1.04 } },
  { id: "joran-tekanan", slot: "joran", name: "Deep Sea Pressure Rod", unlockZone: 6, tier: 5, rarity: "epik",
    desc: "Epic rod, Zone 6 Deep Sea. Manual yield +19% and crit chance +1%, but tension rises 4% faster.",
    mods: { manual: 1.19, critChanceAdd: 0.01, tensionGain: 1.04 } },
  { id: "joran-kristal", slot: "joran", name: "Crystal Trench Rod", unlockZone: 7, tier: 6, rarity: "epik",
    desc: "Epic rod, Zone 7 Crystal Trench. Manual yield +23%, Epic-and-above weight ×1.06, mutation chance ×1.1.",
    mods: { manual: 1.23, rareWeight: 1.06, mutation: 1.1 } },
  { id: "joran-bintang", slot: "joran", name: "Starlight Ocean Rod", unlockZone: 8, tier: 7, rarity: "epik",
    desc: "Epic rod, Zone 8 Starlight Ocean. Manual yield +28%, crit chance +1%, Golden Fish appear 6% more often.",
    mods: { manual: 1.28, critChanceAdd: 0.01, goldenFreq: 1.06 } },
  { id: "joran-gema", slot: "joran", name: "Underground Echo Rod", unlockZone: 9, tier: 8, rarity: "legendaris",
    desc: "Legendary rod, Zone 9 Subterranean River. Manual yield +33%, tension rises 7% slower, reeling 5% faster.",
    mods: { manual: 1.33, tensionGain: 0.93, reelRate: 1.05 } },
  { id: "joran-obsidian", slot: "joran", name: "Black Obsidian Rod", unlockZone: 10, tier: 9, rarity: "legendaris",
    desc: "Legendary rod, Zone 10 Obsidian Lake. Manual yield +38%, crit chance +1.5%, boss rewards +8%.",
    mods: { manual: 1.38, critChanceAdd: 0.015, bossReward: 1.08 } },
  { id: "joran-awan", slot: "joran", name: "Cloud Wing Rod", unlockZone: 11, tier: 10, rarity: "legendaris",
    desc: "Legendary rod, Zone 11 Cloud Sea. Manual yield +43%, casts 5% faster, Epic-and-above weight ×1.09.",
    mods: { manual: 1.43, castFactor: 0.95, rareWeight: 1.09 } },
  { id: "joran-kabut-abadi", slot: "joran", name: "Eternal Mist Rod", unlockZone: 12, tier: 11, rarity: "mitos",
    desc: "Mythic rod, Zone 12 Eternal Mist Archipelago. Manual yield +48%, tension rises 10% slower, mutation chance ×1.15.",
    mods: { manual: 1.48, tensionGain: 0.9, mutation: 1.15 } },
  { id: "joran-surya", slot: "joran", name: "Sun Trench Rod", unlockZone: 13, tier: 12, rarity: "mitos",
    desc: "Mythic rod, Zone 13 Sun Trench. Manual yield +53%, minigame wins +4% value, crit value +0.4×.",
    mods: { manual: 1.53, win: 1.04, critMultAdd: 0.4 } },
  { id: "joran-cermin", slot: "joran", name: "Mirror Ocean Rod", unlockZone: 14, tier: 13, rarity: "kosmik",
    desc: "Secret rod, Zone 14 Mirror Ocean. Manual yield +58%, Epic-and-above weight ×1.12, Golden Fish bonus +6%.",
    mods: { manual: 1.58, rareWeight: 1.12, goldenBonus: 1.06 } },
  { id: "joran-gerbang-langit", slot: "joran", name: "Sky Gate Rod", unlockZone: 15, tier: 14, rarity: "ilahi",
    desc: "Divine rod, Zone 15 Sky's End Gate. Manual yield +63%, tension rises 10% slower, reeling 6% faster, boss rewards +10%.",
    mods: { manual: 1.63, tensionGain: 0.9, reelRate: 1.06, bossReward: 1.1 } },
  { id: "joran-inti-semesta", slot: "joran", name: "Universe Core Rod", unlockZone: 16, tier: 15, rarity: "iconic",
    desc: "Lost rod, Zone 16 Universal Ocean Core. Manual yield +70%, Epic-and-above weight ×1.15, mutation chance ×1.2, tension rises 12% slower.",
    mods: { manual: 1.7, rareWeight: 1.15, mutation: 1.2, tensionGain: 0.88 } },
  /* --- Reel --- */
  { id: "reel-standar", slot: "reel", name: "Standard Dock Reel", unlockZone: 1, tier: 0,
    desc: "Balanced, with no strengths and no weaknesses.", mods: {} },
  { id: "reel-kilat", slot: "reel", name: "Flash Reel", unlockZone: 3, tier: 1,
    desc: "Casts 22% faster (small-fish spam), but manual yield −8% and crit chance −2%.",
    mods: { castFactor: 0.78, manual: 0.92, critChanceAdd: -0.02 } },
  { id: "reel-torsi", slot: "reel", name: "Trench Torque Reel", unlockZone: 8, tier: 2,
    desc: "Minigame reeling pulls fish in 15% faster, but casts are 18% slower and tension falls 10% slower when you release.",
    mods: { reelRate: 1.15, castFactor: 1.18, tensionRecover: 0.9 } },
  /* --- Senar --- */
  { id: "senar-nilon", slot: "senar", name: "Plain Nylon Line", unlockZone: 1, tier: 0,
    desc: "Balanced, with no strengths and no weaknesses.", mods: {} },
  { id: "senar-fluoro", slot: "senar", name: "Invisible Fluorocarbon Line", unlockZone: 4, tier: 1,
    desc: "Almost invisible: Epic-and-above weight ×1.25. But stiffer — tension rises 15% faster and manual yield −5%.",
    mods: { rareWeight: 1.25, tensionGain: 1.15, manual: 0.95 } },
  { id: "senar-baja", slot: "senar", name: "Unbreakable Steel Line", unlockZone: 10, tier: 2,
    desc: "Tension rises 20% slower and boss rewards +15% (dare to hold through the rebel phase), but fish are wary: Epic-and-above weight ×0.85 and manual yield −5%.",
    mods: { tensionGain: 0.8, bossReward: 1.15, rareWeight: 0.85, manual: 0.95 } },
  /* --- Umpan khusus --- */
  { id: "umpan-cacing", slot: "umpan", name: "Fresh Earthworms", unlockZone: 1, tier: 0,
    desc: "Balanced, with no strengths and no weaknesses.", mods: {} },
  { id: "umpan-wangi-khusus", slot: "umpan", name: "Special Scented Bait", unlockZone: 3, tier: 1,
    desc: "Epic-and-above weight ×1.32 (stacks with Scented Bait levels), but small Common/Rare fish are worth −20% because the bait is too fancy.",
    mods: { rareWeight: 1.32, smallValue: 0.8 } },
  { id: "umpan-berkilau", slot: "umpan", name: "Sparkling Mutation Bait", unlockZone: 9, tier: 2,
    desc: "Mutation chance ×1.75, but Epic-and-above weight ×0.8 — big fish are wary, strange fish come closer instead.",
    mods: { mutation: 1.75, rareWeight: 0.8 } },
  /* --- Kail --- */
  { id: "kail-biasa", slot: "kail", name: "Plain Hook", unlockZone: 1, tier: 0,
    desc: "Balanced, with no strengths and no weaknesses.", mods: {} },
  { id: "kail-tajam", slot: "kail", name: "Super Sharp Hook", unlockZone: 4, tier: 1,
    desc: "Crit chance +4%, but crit value −1.2×. It bursts often, but the bursts are smaller.",
    mods: { critChanceAdd: 0.04, critMultAdd: -1.2 } },
  { id: "kail-balik", slot: "kail", name: "Barbed Hook", unlockZone: 11, tier: 2,
    desc: "Winning the minigame +8% value, but skipping it −18% and loose scales −10%. It punishes lazy reeling.",
    mods: { win: 1.08, skip: 0.82, fail: 0.9 } },
  /* --- Perahu --- */
  { id: "perahu-sampan", slot: "perahu", name: "Inherited Canoe", unlockZone: 1, tier: 0,
    desc: "Balanced, with no strengths and no weaknesses.", mods: {} },
  { id: "perahu-layar", slot: "perahu", name: "Far-Sailing Boat", unlockZone: 6, tier: 1,
    desc: "Offline rate +1.5% (the fleet keeps sailing while you're away), but idle income −8% and manual −5% because the boat is often far away.",
    mods: { offlineRateAdd: 0.015, idle: 0.92, manual: 0.95 } },
  { id: "perahu-mesin", slot: "perahu", name: "Fleet Motorboat", unlockZone: 12, tier: 2,
    desc: "Idle income +14%, but offline rate −1% (the engine stops while you're away) and Golden Fish 10% rarer because it's noisy.",
    mods: { idle: 1.14, offlineRateAdd: -0.01, goldenFreq: 0.9 } },
];

export const gearById = (id: string): GearOption | undefined =>
  GEAR_OPTIONS.find((g) => g.id === id);

export const gearOptionsForSlot = (slot: GearSlotId): GearOption[] =>
  GEAR_OPTIONS.filter((g) => g.slot === slot);

export const starterGearId = (slot: GearSlotId): string =>
  GEAR_OPTIONS.find((g) => g.slot === slot && g.tier === 0)?.id ?? "";

/* Harga beli sekali (31 Des 2026 malam): item berbayar selalu
   di atas harga buka zona syaratnya dan di bawah harga buka
   zona berikutnya, diposisikan skala log di pita itu
   (G7.gearBandFrac: joran 0,30, item tier 2 0,24, tier 1 0,18),
   dibulatkan 3 angka penting supaya harga tampil = harga bayar.
   Joran zona 16: G7.gearFinalRodMult x harga buka zona 16
   sebagai target akhir. Starter tier 0 gratis. */
export function gearCost(option: GearOption): number {
  if (option.tier === 0) return 0;
  const zoneCost = V1_ZONES[option.unlockZone - 1]?.cost ?? 0;
  const nextCost = V1_ZONES[option.unlockZone]?.cost;
  if (nextCost === undefined) {
    return Math.ceil(zoneCost * G7.gearFinalRodMult);
  }
  const frac = option.slot === "joran"
    ? G7.gearBandFrac.joran
    : option.tier >= 2 ? G7.gearBandFrac.itemTier2 : G7.gearBandFrac.itemTier1;
  const raw = zoneCost * Math.pow(nextCost / zoneCost, frac);
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)) - 2);
  return Math.round(raw / magnitude) * magnitude;
}

/* Gabungan modifier dari daftar (peralatan terpasang + buff event). */
export function combineModifiers(list: readonly Modifiers[]): Required<Modifiers> {
  const out: Required<Modifiers> = {
    manual: 1, idle: 1, castFactor: 1, critChanceAdd: 0, critMultAdd: 0,
    rareWeight: 1, mutation: 1, tensionGain: 1, tensionRecover: 1,
    reelRate: 1, win: 1, skip: 1, fail: 1, goldenFreq: 1, goldenBonus: 1,
    bigValue: 1, smallValue: 1, offlineRateAdd: 0, bossReward: 1,
  };
  for (const m of list) {
    out.manual *= m.manual ?? 1;
    out.idle *= m.idle ?? 1;
    out.castFactor *= m.castFactor ?? 1;
    out.critChanceAdd += m.critChanceAdd ?? 0;
    out.critMultAdd += m.critMultAdd ?? 0;
    out.rareWeight *= m.rareWeight ?? 1;
    out.mutation *= m.mutation ?? 1;
    out.tensionGain *= m.tensionGain ?? 1;
    out.tensionRecover *= m.tensionRecover ?? 1;
    out.reelRate *= m.reelRate ?? 1;
    out.win *= m.win ?? 1;
    out.skip *= m.skip ?? 1;
    out.fail *= m.fail ?? 1;
    out.goldenFreq *= m.goldenFreq ?? 1;
    out.goldenBonus *= m.goldenBonus ?? 1;
    out.bigValue *= m.bigValue ?? 1;
    out.smallValue *= m.smallValue ?? 1;
    out.offlineRateAdd += m.offlineRateAdd ?? 0;
    out.bossReward *= m.bossReward ?? 1;
  }
  return out;
}
