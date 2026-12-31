/* Peralatan pilihan (Giliran 7): 6 slot — joran, reel, senar,
   umpan, kail, perahu. Tiap slot punya starter gratis dan dua
   alternatif yang dibeli sekali dengan koin, dimiliki selamanya,
   dan bisa diganti kapan pun di tab Upgrade. Peralatan TIDAK
   hilang saat Pindah Musim maupun Pelayaran (aturan dinyatakan
   di UI dan dites).
   Hubungan dengan upgrade lama: upgrade Joran/Umpan/Reel adalah
   level kekuatan tanpa batas; peralatan adalah pilihan gaya
   dengan kelebihan DAN kekurangan. Tidak ada pilihan yang hanya
   "angka lebih besar" — tiap alternatif membayar kelebihannya
   dengan kelemahan nyata di sistem lain (minigame, rarity,
   mutasi, kritis, offline, Ikan Emas, bos). */

import { G7, V1_ZONES } from "./balance";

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
  /* Indeks tier harga di G7.gearTierFactors (0 = starter gratis). */
  tier: number;
  mods: Modifiers;
};

export const GEAR_SLOTS: readonly { id: GearSlotId; name: string; icon: string; hint: string }[] = [
  { id: "joran", name: "Joran", icon: "zap", hint: "Kekuatan tarik vs kendali tegangan" },
  { id: "reel", name: "Reel", icon: "timer", hint: "Kecepatan lempar vs tenaga gulung" },
  { id: "senar", name: "Senar", icon: "waves", hint: "Kamuflase rarity vs keamanan senar" },
  { id: "umpan", name: "Umpan Khusus", icon: "bug", hint: "Rarity atas vs mutasi" },
  { id: "kail", name: "Kail", icon: "anchor", hint: "Kritis dan hasil minigame" },
  { id: "perahu", name: "Perahu", icon: "sailboat", hint: "Offline vs penghasilan otomatis" },
];

export const GEAR_OPTIONS: readonly GearOption[] = [
  /* --- Joran --- */
  { id: "joran-bambu", slot: "joran", name: "Joran Bambu Kakek", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "joran-lentur", slot: "joran", name: "Joran Lentur Sungai", unlockZone: 2, tier: 1,
    desc: "Tegangan senar naik 25% lebih lambat (minigame jauh lebih aman, enak buat bos dan badai), tetapi hasil tangkapan manual −10% dan gulungan 5% lebih lambat.",
    mods: { manual: 0.9, tensionGain: 0.75, reelRate: 0.95 } },
  { id: "joran-kaku", slot: "joran", name: "Joran Kaku Karbon", unlockZone: 5, tier: 2,
    desc: "Hasil tangkapan manual +35%, tetapi tegangan naik 25% lebih cepat dan lemparan 10% lebih lambat. Buat yang percaya refleksnya.",
    mods: { manual: 1.35, tensionGain: 1.25, castFactor: 1.1 } },
  /* --- Reel --- */
  { id: "reel-standar", slot: "reel", name: "Reel Standar Dermaga", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "reel-kilat", slot: "reel", name: "Reel Kilat", unlockZone: 3, tier: 1,
    desc: "Lemparan 28% lebih cepat (spam ikan kecil), tetapi hasil manual −8% dan peluang kritis −2%.",
    mods: { castFactor: 0.72, manual: 0.92, critChanceAdd: -0.02 } },
  { id: "reel-torsi", slot: "reel", name: "Reel Torsi Palung", unlockZone: 8, tier: 2,
    desc: "Gulungan minigame 22% lebih cepat menarik ikan mendekat, tetapi lemparan 18% lebih lambat dan tegangan turun 10% lebih lambat saat melepas.",
    mods: { reelRate: 1.22, castFactor: 1.18, tensionRecover: 0.9 } },
  /* --- Senar --- */
  { id: "senar-nilon", slot: "senar", name: "Senar Nilon Biasa", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "senar-fluoro", slot: "senar", name: "Senar Fluorocarbon Gaib", unlockZone: 4, tier: 1,
    desc: "Hampir tak terlihat: bobot Epik ke atas ×1,35. Tetapi lebih kaku — tegangan naik 15% lebih cepat dan hasil manual −5%.",
    mods: { rareWeight: 1.35, tensionGain: 1.15, manual: 0.95 } },
  { id: "senar-baja", slot: "senar", name: "Senar Baja Anti Putus", unlockZone: 10, tier: 2,
    desc: "Tegangan naik 28% lebih lambat dan hadiah bos +25% (berani menahan fase berontak), tetapi ikan waspada: bobot Epik ke atas ×0,85 dan hasil manual −5%.",
    mods: { tensionGain: 0.72, bossReward: 1.25, rareWeight: 0.85, manual: 0.95 } },
  /* --- Umpan khusus --- */
  { id: "umpan-cacing", slot: "umpan", name: "Cacing Tanah Segar", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "umpan-wangi-khusus", slot: "umpan", name: "Umpan Wangi Khusus", unlockZone: 3, tier: 1,
    desc: "Bobot Epik ke atas ×1,45 (menumpuk dengan Umpan Wangi level), tetapi ikan kecil Biasa/Langka nilainya −20% karena umpannya terlalu mewah.",
    mods: { rareWeight: 1.45, smallValue: 0.8 } },
  { id: "umpan-berkilau", slot: "umpan", name: "Umpan Berkilau Mutasi", unlockZone: 9, tier: 2,
    desc: "Peluang mutasi ×2,2, tetapi bobot Epik ke atas ×0,8 — ikan besar waspada, ikan aneh justru mendekat.",
    mods: { mutation: 2.2, rareWeight: 0.8 } },
  /* --- Kail --- */
  { id: "kail-biasa", slot: "kail", name: "Kail Biasa", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "kail-tajam", slot: "kail", name: "Kail Super Tajam", unlockZone: 4, tier: 1,
    desc: "Peluang kritis +6%, tetapi nilai kritis −1,5×. Sering meledak, ledakannya lebih kecil.",
    mods: { critChanceAdd: 0.06, critMultAdd: -1.5 } },
  { id: "kail-balik", slot: "kail", name: "Kail Kait Balik", unlockZone: 11, tier: 2,
    desc: "Menang minigame +12% nilai, tetapi melewati minigame −18% dan sisik ikan lepas −10%. Menghukum yang malas tarik-menarik.",
    mods: { win: 1.12, skip: 0.82, fail: 0.9 } },
  /* --- Perahu --- */
  { id: "perahu-sampan", slot: "perahu", name: "Sampan Warisan", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "perahu-layar", slot: "perahu", name: "Perahu Layar Jauh", unlockZone: 6, tier: 1,
    desc: "Offline rate +2% (armada tetap melaut saat kamu pergi), tetapi penghasilan otomatis −8% dan manual −5% karena perahunya sering jauh.",
    mods: { offlineRateAdd: 0.02, idle: 0.92, manual: 0.95 } },
  { id: "perahu-mesin", slot: "perahu", name: "Perahu Mesin Armada", unlockZone: 12, tier: 2,
    desc: "Penghasilan otomatis +22%, tetapi offline rate −1% (mesin mati saat kamu pergi) dan Ikan Emas 10% lebih jarang karena berisik.",
    mods: { idle: 1.22, offlineRateAdd: -0.01, goldenFreq: 0.9 } },
];

export const gearById = (id: string): GearOption | undefined =>
  GEAR_OPTIONS.find((g) => g.id === id);

export const gearOptionsForSlot = (slot: GearSlotId): GearOption[] =>
  GEAR_OPTIONS.filter((g) => g.slot === slot);

export const starterGearId = (slot: GearSlotId): string =>
  GEAR_OPTIONS.find((g) => g.slot === slot && g.tier === 0)?.id ?? "";

/* Harga beli sekali: diskalakan pengali ikan zona syaratnya,
   jadi relevan saat terbuka dan tidak bisa dibeli murah dari
   zona awal untuk dipakai di akhir. */
export function gearCost(option: GearOption): number {
  const zoneMult = V1_ZONES[option.unlockZone - 1]?.mult ?? 1;
  const tierFactor = G7.gearTierFactors[option.tier] ?? 1;
  return Math.ceil(G7.gearCostBase * zoneMult * tierFactor);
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
