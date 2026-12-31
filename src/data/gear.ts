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
   tetap level kekuatan tanpa batas di atas peralatan ini. */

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
  { id: "joran", name: "Joran", icon: "zap", hint: "Kekuatan tarik vs kendali tegangan" },
  { id: "reel", name: "Reel", icon: "timer", hint: "Kecepatan lempar vs tenaga gulung" },
  { id: "senar", name: "Senar", icon: "waves", hint: "Kamuflase rarity vs keamanan senar" },
  { id: "umpan", name: "Umpan Khusus", icon: "bug", hint: "Rarity atas vs mutasi" },
  { id: "kail", name: "Kail", icon: "anchor", hint: "Kritis dan hasil minigame" },
  { id: "perahu", name: "Perahu", icon: "sailboat", hint: "Offline vs penghasilan otomatis" },
];

export const GEAR_OPTIONS: readonly GearOption[] = [
  /* --- Joran: tangga rarity 16 tingkat, satu per zona.
     ID tiga joran lama dipertahankan supaya save pemain utuh. --- */
  { id: "joran-bambu", slot: "joran", name: "Joran Bambu Kakek", unlockZone: 1, tier: 0, rarity: "biasa",
    desc: "Joran Biasa zona 1 Kolam Desa. Hasil manual +2%, seimbang tanpa kekurangan.", mods: { manual: 1.02 } },
  { id: "joran-lentur", slot: "joran", name: "Joran Lentur Sungai", unlockZone: 2, tier: 1, rarity: "biasa",
    desc: "Joran Biasa zona 2 Sungai Jernih. Hasil manual +4% dan tegangan senar naik 10% lebih lambat (minigame lebih aman), tetapi gulungan 3% lebih lambat.",
    mods: { manual: 1.04, tensionGain: 0.9, reelRate: 0.97 } },
  { id: "joran-kabut", slot: "joran", name: "Joran Kabut Danau", unlockZone: 3, tier: 2, rarity: "langka",
    desc: "Joran Langka zona 3 Danau Kabut. Hasil manual +7%, bobot Epik ke atas ×1,05, dan tegangan naik 4% lebih lambat.",
    mods: { manual: 1.07, rareWeight: 1.05, tensionGain: 0.96 } },
  { id: "joran-bakau", slot: "joran", name: "Joran Akar Bakau", unlockZone: 4, tier: 3, rarity: "langka",
    desc: "Joran Langka zona 4 Rawa Bakau. Hasil manual +11%, tegangan naik 8% lebih lambat, dan hadiah bos +5%.",
    mods: { manual: 1.11, tensionGain: 0.92, bossReward: 1.05 } },
  { id: "joran-kaku", slot: "joran", name: "Joran Kaku Karbon", unlockZone: 5, tier: 4, rarity: "langka",
    desc: "Joran Langka zona 5 Pantai Karang. Hasil manual +15%, tetapi tegangan naik 8% lebih cepat dan lemparan 4% lebih lambat. Buat yang percaya refleksnya.",
    mods: { manual: 1.15, tensionGain: 1.08, castFactor: 1.04 } },
  { id: "joran-tekanan", slot: "joran", name: "Joran Tekanan Laut Dalam", unlockZone: 6, tier: 5, rarity: "epik",
    desc: "Joran Epik zona 6 Laut Dalam. Hasil manual +19% dan peluang kritis +1%, tetapi tegangan naik 4% lebih cepat.",
    mods: { manual: 1.19, critChanceAdd: 0.01, tensionGain: 1.04 } },
  { id: "joran-kristal", slot: "joran", name: "Joran Kristal Palung", unlockZone: 7, tier: 6, rarity: "epik",
    desc: "Joran Epik zona 7 Palung Kristal. Hasil manual +23%, bobot Epik ke atas ×1,06, dan peluang mutasi ×1,1.",
    mods: { manual: 1.23, rareWeight: 1.06, mutation: 1.1 } },
  { id: "joran-bintang", slot: "joran", name: "Joran Bintang Samudra", unlockZone: 8, tier: 7, rarity: "epik",
    desc: "Joran Epik zona 8 Samudra Bintang. Hasil manual +28%, peluang kritis +1%, dan Ikan Emas 6% lebih sering muncul.",
    mods: { manual: 1.28, critChanceAdd: 0.01, goldenFreq: 1.06 } },
  { id: "joran-gema", slot: "joran", name: "Joran Gema Bawah Tanah", unlockZone: 9, tier: 8, rarity: "legendaris",
    desc: "Joran Legendaris zona 9 Sungai Bawah Tanah. Hasil manual +33%, tegangan naik 7% lebih lambat, dan gulungan 5% lebih cepat.",
    mods: { manual: 1.33, tensionGain: 0.93, reelRate: 1.05 } },
  { id: "joran-obsidian", slot: "joran", name: "Joran Obsidian Hitam", unlockZone: 10, tier: 9, rarity: "legendaris",
    desc: "Joran Legendaris zona 10 Danau Obsidian. Hasil manual +38%, peluang kritis +1,5%, dan hadiah bos +8%.",
    mods: { manual: 1.38, critChanceAdd: 0.015, bossReward: 1.08 } },
  { id: "joran-awan", slot: "joran", name: "Joran Sayap Awan", unlockZone: 11, tier: 10, rarity: "legendaris",
    desc: "Joran Legendaris zona 11 Laut Awan. Hasil manual +43%, lemparan 5% lebih cepat, dan bobot Epik ke atas ×1,09.",
    mods: { manual: 1.43, castFactor: 0.95, rareWeight: 1.09 } },
  { id: "joran-kabut-abadi", slot: "joran", name: "Joran Kabut Abadi", unlockZone: 12, tier: 11, rarity: "mitos",
    desc: "Joran Mitos zona 12 Kepulauan Kabut Abadi. Hasil manual +48%, tegangan naik 10% lebih lambat, dan peluang mutasi ×1,15.",
    mods: { manual: 1.48, tensionGain: 0.9, mutation: 1.15 } },
  { id: "joran-surya", slot: "joran", name: "Joran Surya Palung", unlockZone: 13, tier: 12, rarity: "mitos",
    desc: "Joran Mitos zona 13 Palung Matahari. Hasil manual +53%, menang minigame +4% nilai, dan nilai kritis +0,4×.",
    mods: { manual: 1.53, win: 1.04, critMultAdd: 0.4 } },
  { id: "joran-cermin", slot: "joran", name: "Joran Cermin Samudra", unlockZone: 14, tier: 13, rarity: "ilahi",
    desc: "Joran Ilahi zona 14 Samudra Cermin. Hasil manual +58%, bobot Epik ke atas ×1,12, dan bonus Ikan Emas +6%.",
    mods: { manual: 1.58, rareWeight: 1.12, goldenBonus: 1.06 } },
  { id: "joran-gerbang-langit", slot: "joran", name: "Joran Gerbang Langit", unlockZone: 15, tier: 14, rarity: "ilahi",
    desc: "Joran Ilahi zona 15 Gerbang Akhir Langit. Hasil manual +63%, tegangan naik 10% lebih lambat, gulungan 6% lebih cepat, dan hadiah bos +10%.",
    mods: { manual: 1.63, tensionGain: 0.9, reelRate: 1.06, bossReward: 1.1 } },
  { id: "joran-inti-semesta", slot: "joran", name: "Joran Inti Semesta", unlockZone: 16, tier: 15, rarity: "kosmik",
    desc: "Joran Kosmik zona 16 Inti Samudra Semesta. Hasil manual +70%, bobot Epik ke atas ×1,15, peluang mutasi ×1,2, dan tegangan naik 12% lebih lambat.",
    mods: { manual: 1.7, rareWeight: 1.15, mutation: 1.2, tensionGain: 0.88 } },
  /* --- Reel --- */
  { id: "reel-standar", slot: "reel", name: "Reel Standar Dermaga", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "reel-kilat", slot: "reel", name: "Reel Kilat", unlockZone: 3, tier: 1,
    desc: "Lemparan 22% lebih cepat (spam ikan kecil), tetapi hasil manual −8% dan peluang kritis −2%.",
    mods: { castFactor: 0.78, manual: 0.92, critChanceAdd: -0.02 } },
  { id: "reel-torsi", slot: "reel", name: "Reel Torsi Palung", unlockZone: 8, tier: 2,
    desc: "Gulungan minigame 15% lebih cepat menarik ikan mendekat, tetapi lemparan 18% lebih lambat dan tegangan turun 10% lebih lambat saat melepas.",
    mods: { reelRate: 1.15, castFactor: 1.18, tensionRecover: 0.9 } },
  /* --- Senar --- */
  { id: "senar-nilon", slot: "senar", name: "Senar Nilon Biasa", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "senar-fluoro", slot: "senar", name: "Senar Fluorocarbon Gaib", unlockZone: 4, tier: 1,
    desc: "Hampir tak terlihat: bobot Epik ke atas ×1,25. Tetapi lebih kaku — tegangan naik 15% lebih cepat dan hasil manual −5%.",
    mods: { rareWeight: 1.25, tensionGain: 1.15, manual: 0.95 } },
  { id: "senar-baja", slot: "senar", name: "Senar Baja Anti Putus", unlockZone: 10, tier: 2,
    desc: "Tegangan naik 20% lebih lambat dan hadiah bos +15% (berani menahan fase berontak), tetapi ikan waspada: bobot Epik ke atas ×0,85 dan hasil manual −5%.",
    mods: { tensionGain: 0.8, bossReward: 1.15, rareWeight: 0.85, manual: 0.95 } },
  /* --- Umpan khusus --- */
  { id: "umpan-cacing", slot: "umpan", name: "Cacing Tanah Segar", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "umpan-wangi-khusus", slot: "umpan", name: "Umpan Wangi Khusus", unlockZone: 3, tier: 1,
    desc: "Bobot Epik ke atas ×1,32 (menumpuk dengan Umpan Wangi level), tetapi ikan kecil Biasa/Langka nilainya −20% karena umpannya terlalu mewah.",
    mods: { rareWeight: 1.32, smallValue: 0.8 } },
  { id: "umpan-berkilau", slot: "umpan", name: "Umpan Berkilau Mutasi", unlockZone: 9, tier: 2,
    desc: "Peluang mutasi ×1,75, tetapi bobot Epik ke atas ×0,8 — ikan besar waspada, ikan aneh justru mendekat.",
    mods: { mutation: 1.75, rareWeight: 0.8 } },
  /* --- Kail --- */
  { id: "kail-biasa", slot: "kail", name: "Kail Biasa", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "kail-tajam", slot: "kail", name: "Kail Super Tajam", unlockZone: 4, tier: 1,
    desc: "Peluang kritis +4%, tetapi nilai kritis −1,2×. Sering meledak, ledakannya lebih kecil.",
    mods: { critChanceAdd: 0.04, critMultAdd: -1.2 } },
  { id: "kail-balik", slot: "kail", name: "Kail Kait Balik", unlockZone: 11, tier: 2,
    desc: "Menang minigame +8% nilai, tetapi melewati minigame −18% dan sisik ikan lepas −10%. Menghukum yang malas tarik-menarik.",
    mods: { win: 1.08, skip: 0.82, fail: 0.9 } },
  /* --- Perahu --- */
  { id: "perahu-sampan", slot: "perahu", name: "Sampan Warisan", unlockZone: 1, tier: 0,
    desc: "Seimbang, tanpa kelebihan dan tanpa kekurangan.", mods: {} },
  { id: "perahu-layar", slot: "perahu", name: "Perahu Layar Jauh", unlockZone: 6, tier: 1,
    desc: "Offline rate +1,5% (armada tetap melaut saat kamu pergi), tetapi penghasilan otomatis −8% dan manual −5% karena perahunya sering jauh.",
    mods: { offlineRateAdd: 0.015, idle: 0.92, manual: 0.95 } },
  { id: "perahu-mesin", slot: "perahu", name: "Perahu Mesin Armada", unlockZone: 12, tier: 2,
    desc: "Penghasilan otomatis +14%, tetapi offline rate −1% (mesin mati saat kamu pergi) dan Ikan Emas 10% lebih jarang karena berisik.",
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
