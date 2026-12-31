/* Definisi konten Giliran 8: pet, set akuarium, resep masak.
   Angka ekonomi (biaya, cap, peran) ada di data/balance.ts (G8);
   file ini nama, deskripsi, syarat, dan bentuk keputusannya. */

import { G8, type PetRoleId } from "./balance";
import type { BuffCategory } from "../engine/types";
import type { RarityId } from "./gameData";

export type { PetRoleId };

/* ---------- Pet ---------- */

export type PetDef = {
  id: PetRoleId;
  name: string;
  species: string;
  desc: string;
  role: string;
  color: string;
  milestones: { level: number; text: string }[];
};

export const PETS: readonly PetDef[] = [
  {
    id: "kucing", name: "Milo", species: "Kucing Dermaga",
    desc: "Pemburu ikan kecil yang tidak pernah pulang dengan tangan kosong. Tangkapan pet-nya paling berharga dan paling sering, tetapi bonus otomatisnya paling kecil.",
    role: "Manual & bahan masak",
    color: "#f2a65a",
    milestones: [
      { level: 5, text: "Hidung Mutasi: peluang mutasi tangkapanmu ×1,25 saat Milo aktif." },
      { level: 10, text: "Cakar Penolong: melewati minigame memberi +0,05 pengali (ikan besar yang dilewati tidak terlalu rugi)." },
      { level: 20, text: "Pemburu Epik: tangkapan pet bisa berupa ikan Epik dan masuk keranjang sebagai bahan." },
      { level: 30, text: "Raja Dermaga: hasil tangkapan manual +10% dan tangkapan pet ×1,5 nilai." },
    ],
  },
  {
    id: "camar", name: "Sinta", species: "Burung Camar",
    desc: "Penjaga langit dermaga. Paling jago melihat Ikan Emas dan membaca cuaca, tetapi tangkapan pet-nya sendiri paling ringan.",
    role: "Ikan Emas & cuaca",
    color: "#e0fbfc",
    milestones: [
      { level: 5, text: "Mata Cuaca: saat Hujan/Kabut, bobot Epik ke atas ×1,15 tambahan." },
      { level: 10, text: "Paruh Emas: bonus Ikan Emas +25% dan Ikan Emas 15% lebih sering." },
      { level: 20, text: "Penari Badai: saat Badai/Aurora, peluang mutasi ×1,25 tambahan." },
      { level: 30, text: "Legenda Langit: peluang mengambilkan Ikan Emas naik sampai 75%." },
    ],
  },
  {
    id: "anjing", name: "Bimo", species: "Anjing Laut Kecil",
    desc: "Penjaga armada yang setia. Bonus penghasilan otomatisnya paling besar dan ia berburu paling rajin saat kamu offline (45% laju), tetapi tangkapannya lambat.",
    role: "Idle, offline & bos",
    color: "#90e0ef",
    milestones: [
      { level: 5, text: "Penjaga Malam: tangkapan pet offline 45% laju (pet lain 20%)." },
      { level: 10, text: "Badan Tameng: tegangan minigame naik 8% lebih lambat, enak buat bos." },
      { level: 20, text: "Teman Akuarium: bonus set akuarium +25% relatif." },
      { level: 30, text: "Koki Kehormatan: buff masakan bertahan 25% lebih lama dan hadiah bos +10%." },
    ],
  },
];

export const petById = (id: PetRoleId): PetDef =>
  PETS.find((p) => p.id === id) ?? PETS[0]!;

export const petRoleParams = (id: PetRoleId) => G8.pet.roles[id];

/* Nama evolusi per tonggak level. */
export function petEvolutionName(id: PetRoleId, level: number): string {
  const base = petById(id).species;
  if (level >= 30) return `${base} Legendaris`;
  if (level >= 20) return `${base} Senior`;
  if (level >= 10) return `${base} Terlatih`;
  if (level >= 5) return `${base} Muda`;
  return base;
}

/* ---------- Set akuarium ---------- */

export type AquariumSetDef = {
  id: string;
  name: string;
  desc: string;
  bonus: number;
  /* Kunci progres yang dihitung engine/systemEconomy.ts. */
  kind: "zoneGroups" | "rarities" | "mutations" | "sameZone" | "sixth" | "records";
  target: number;
};

export const AQUARIUM_SETS: readonly AquariumSetDef[] = [
  {
    id: "empat-perairan", name: "Empat Perairan", bonus: G8.aquarium.setBonuses["empat-perairan"],
    kind: "zoneGroups", target: 4,
    desc: "Pajang ikan dari 4 kelompok zona berbeda (desa 1-4, liar 5-8, dalam 9-12, akhir 13-16).",
  },
  {
    id: "spektrum-rarity", name: "Spektrum Rarity", bonus: G8.aquarium.setBonuses["spektrum-rarity"],
    kind: "rarities", target: 5,
    desc: "Pajang 5 rarity berbeda sekaligus.",
  },
  {
    id: "empat-mutasi", name: "Empat Mutasi", bonus: G8.aquarium.setBonuses["empat-mutasi"],
    kind: "mutations", target: 4,
    desc: "Pajang Albino, Emas, Kristal, dan Raksasa sekaligus.",
  },
  {
    id: "keluarga-zona", name: "Keluarga Satu Zona", bonus: G8.aquarium.setBonuses["keluarga-zona"],
    kind: "sameZone", target: 4,
    desc: "Pajang 4 ikan dari zona yang sama. Bertabrakan dengan Empat Perairan: slotmu terbatas.",
  },
  {
    id: "koleksi-khas", name: "Koleksi Ikan Khas", bonus: G8.aquarium.setBonuses["koleksi-khas"],
    kind: "sixth", target: 3,
    desc: "Pajang 3 ikan khas zona (label KHAS di Koleksi).",
  },
  {
    id: "ruang-rekor", name: "Ruang Rekor", bonus: G8.aquarium.setBonuses["ruang-rekor"],
    kind: "records", target: 3,
    desc: "Pajang 3 spesimen rekor pribadi.",
  },
];

/* ---------- Tata akuarium (Giliran G) ----------
   Tema + dekorasi murni kosmetik: tidak ada biaya koin dan
   tidak ada bonus, jadi tidak ada angka ekonomi baru di luar
   balance.ts. Terbuka mengikuti zona tertinggi yang pernah
   dicapai, jadi prestige tidak mengunci lagi hiasan yang
   sudah pernah terbuka. */

export type AquariumThemeDef = {
  id: "bambu-pagi" | "karang-warna" | "palung-kristal" | "samudra-bintang";
  name: string;
  desc: string;
  unlockZone: number;
  /* Gradien air tank + warna dasar pasir/karang. */
  water: [string, string];
  floor: string;
};

export const AQUARIUM_THEMES: readonly AquariumThemeDef[] = [
  { id: "bambu-pagi", name: "Dermaga Bambu Pagi", unlockZone: 3,
    desc: "Air toska jernih dan dasar anyaman bambu, seperti kolam desa di pagi hari.",
    water: ["#0b6e7e", "#07304a"], floor: "#b08968" },
  { id: "karang-warna", name: "Karang Warna", unlockZone: 5,
    desc: "Air dangkal pantai karang dengan dasar pasir terang.",
    water: ["#0e7fa8", "#083a5e"], floor: "#e8c39e" },
  { id: "palung-kristal", name: "Palung Kristal", unlockZone: 7,
    desc: "Ungu gelap palung dengan faset kristal di dasar tank.",
    water: ["#4a1d7a", "#17082e"], floor: "#7b4bb5" },
  { id: "samudra-bintang", name: "Samudra Bintang", unlockZone: 8,
    desc: "Hitam kebiruan bertabur bintang, seperti berenang di galaksi.",
    water: ["#16265e", "#020617"], floor: "#2c3a6e" },
];

export const aquariumThemeById = (id: string): AquariumThemeDef =>
  AQUARIUM_THEMES.find((t) => t.id === id) ?? AQUARIUM_THEMES[0]!;

export type AquariumDecorDef = {
  id: string;
  name: string;
  desc: string;
  unlockZone: number;
};

export const AQUARIUM_DECOR_MAX = 4;

export const AQUARIUM_DECOR: readonly AquariumDecorDef[] = [
  { id: "teratai", name: "Teratai Kolam", unlockZone: 3,
    desc: "Daun teratai mengapung seperti di Kolam Desa." },
  { id: "akar-bakau", name: "Akar Bakau", unlockZone: 4,
    desc: "Akar bakau mencengkeram dasar tank seperti di Rawa Bakau." },
  { id: "karang-merah", name: "Karang Merah Muda", unlockZone: 5,
    desc: "Rumpun karang Pantai Karang di sudut tank." },
  { id: "bintang-laut", name: "Bintang Laut", unlockZone: 5,
    desc: "Bintang laut oranye menempel di kaca tank." },
  { id: "kristal-palung", name: "Kristal Palung", unlockZone: 7,
    desc: "Kristal berfaset ungu-cyan dari Palung Kristal." },
  { id: "mercusuar-mini", name: "Mercusuar Mini", unlockZone: 12,
    desc: "Mercusuar merah-putih Kepulauan Kabut Abadi, versi mini." },
  { id: "gerbang-mini", name: "Gerbang Langit Mini", unlockZone: 15,
    desc: "Lengkungan gerbang batu dari Gerbang Akhir Langit." },
  { id: "cincin-orbit", name: "Cincin Orbit", unlockZone: 16,
    desc: "Cincin orbit galaksi yang berputar sangat pelan." },
];

export const aquariumDecorById = (id: string): AquariumDecorDef | undefined =>
  AQUARIUM_DECOR.find((d) => d.id === id);

/* ---------- Resep masak ---------- */

export type IngredientReq = {
  count: number;
  /* Rarity minimum (indeks) atau rarity persis bila exactRarity. */
  minRarity?: number;
  exactRarity?: RarityId;
  mutation?: boolean;
  label: string;
};

export type RecipeDef = {
  id: string;
  name: string;
  desc: string;
  unlockKitchenLevel: number;
  cookSec: number;
  ingredients: IngredientReq[];
  category: BuffCategory | "pet";
  /* Faktor besar buff terhadap buffPerLevel x level dapur.
     Makanan pet tidak memberi buff (factor 0). */
  factor: number;
  durationFactor: number;
};

export const RECIPES: readonly RecipeDef[] = [
  {
    id: "sup-desa", name: "Sup Ikan Desa",
    desc: "Hangat dan sederhana. Buff semua penghasilan kecil, bahannya paling murah.",
    unlockKitchenLevel: 1, cookSec: 120,
    ingredients: [{ count: 3, exactRarity: "biasa", label: "3 ikan Biasa" }],
    category: "semua", factor: 0.35, durationFactor: 1,
  },
  {
    id: "makanan-pet", name: "Makanan Pet Spesial",
    desc: "Diberikan ke pet aktif: +25 XP ikatan (diskon naik level). Tidak memberi buff penghasilan.",
    unlockKitchenLevel: 1, cookSec: 90,
    ingredients: [{ count: 2, minRarity: 0, label: "2 ikan apa pun (Biasa/Langka dipilih dulu)" }],
    category: "pet", factor: 0, durationFactor: 0,
  },
  {
    id: "sate-langka", name: "Sate Ikan Langka",
    desc: "Buat tangan yang memancing sendiri: buff hasil manual dan minigame.",
    unlockKitchenLevel: 2, cookSec: 180,
    ingredients: [
      { count: 2, exactRarity: "langka", label: "2 ikan Langka" },
      { count: 1, exactRarity: "biasa", label: "1 ikan Biasa" },
    ],
    category: "manual", factor: 0.8, durationFactor: 1,
  },
  {
    id: "kari-epik", name: "Kari Epik Dermaga",
    desc: "Hidangan utama dapur: buff semua penghasilan penuh sesuai level dapur.",
    unlockKitchenLevel: 3, cookSec: 300,
    ingredients: [
      { count: 1, minRarity: 2, label: "1 ikan Epik ke atas" },
      { count: 2, exactRarity: "langka", label: "2 ikan Langka" },
    ],
    category: "semua", factor: 1, durationFactor: 1,
  },
  {
    id: "puding-mutasi", name: "Puding Mutasi",
    desc: "Rasanya berubah-ubah. Peluang mutasi naik besar selama buff aktif; bahannya ikan bermutasi yang bisa saja dijual mahal.",
    unlockKitchenLevel: 5, cookSec: 240,
    ingredients: [
      { count: 1, mutation: true, label: "1 ikan bermutasi apa pun" },
      { count: 1, exactRarity: "langka", label: "1 ikan Langka" },
    ],
    category: "mutasi", factor: 1, durationFactor: 0.75,
  },
  {
    id: "kaldu-bos", name: "Kaldu Penantang Bos",
    desc: "Diminum sebelum menantang bos: tegangan lebih jinak dan hadiah bos naik.",
    unlockKitchenLevel: 7, cookSec: 360,
    ingredients: [
      { count: 1, minRarity: 3, label: "1 ikan Legendaris ke atas" },
      { count: 2, minRarity: 2, label: "2 ikan Epik ke atas" },
    ],
    category: "bos", factor: 1, durationFactor: 1.5,
  },
  {
    id: "hidangan-semesta", name: "Hidangan Inti Semesta",
    desc: "Sekali seumur musim terasa: buff semua penghasilan 1,6x lipat Kari Epik, bahannya ikan Mitos ke atas.",
    unlockKitchenLevel: 10, cookSec: 600,
    ingredients: [
      { count: 1, minRarity: 4, label: "1 ikan Mitos ke atas" },
      { count: 1, mutation: true, label: "1 ikan bermutasi apa pun" },
    ],
    category: "semua", factor: 1.6, durationFactor: 1,
  },
];

export const recipeById = (id: string): RecipeDef | undefined =>
  RECIPES.find((r) => r.id === id);

/* Urutan buka bertahap empat sistem (zona terbuka saat ini). */
export const SYSTEM_UNLOCKS = [
  { id: "akuarium", name: "Akuarium", zone: G8.aquarium.unlockZone },
  { id: "pet", name: "Pet", zone: G8.pet.unlockZone },
  { id: "masak", name: "Dapur Masak", zone: G8.cooking.unlockZone },
  { id: "pasar", name: "Pasar Ikan", zone: G8.market.unlockZone },
] as const;

export type SystemId = (typeof SYSTEM_UNLOCKS)[number]["id"];
