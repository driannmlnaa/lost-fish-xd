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
  milestones: { level: number; text: string; short: string }[];
};

export const PETS: readonly PetDef[] = [
  {
    id: "kucing", name: "Milo", species: "Dock Cat",
    desc: "A small-fish hunter who never comes home empty-handed. Its pet catches are the most valuable and most frequent, but its idle bonus is the smallest.",
    role: "Manual & cooking ingredients",
    color: "#f2a65a",
    milestones: [
      { level: 5, text: "Mutation Nose: your catch mutation chance ×1.25 while Milo is active.", short: "+25% mutation" },
      { level: 10, text: "Helper Claws: skipping the minigame gives +0.05 multiplier (skipped big fish hurt less).", short: "+0.05 skip" },
      { level: 20, text: "Epic Hunter: pet catches can be Epic fish and go into the backpack as ingredients.", short: "Epic catches" },
      { level: 30, text: "King of the Dock: manual catch yield +10% and pet catches ×1.5 value.", short: "+10% manual • +50% pet catches" },
    ],
  },
  {
    id: "camar", name: "Sinta", species: "Seagull",
    desc: "Guardian of the dock sky. Best at spotting Golden Fish and reading the weather, but its own pet catches are the lightest.",
    role: "Golden Fish & weather",
    color: "#e0fbfc",
    milestones: [
      { level: 5, text: "Weather Eye: during Rain/Fog, Epic-and-above weight ×1.15 extra.", short: "Rain/Fog +15% luck" },
      { level: 10, text: "Golden Beak: Golden Fish bonus +25% and Golden Fish 15% more often.", short: "+25% golden bonus • +15% golden" },
      { level: 20, text: "Storm Dancer: during Storm/Aurora, mutation chance ×1.25 extra.", short: "Storm/Aurora +25% mutation" },
      { level: 30, text: "Sky Legend: the chance to fetch a Golden Fish rises to 75%.", short: "fetch golden 75%" },
    ],
  },
  {
    id: "anjing", name: "Bimo", species: "Little Seal",
    desc: "A loyal fleet guardian. Its idle income bonus is the biggest and it hunts hardest while you're offline (45% rate), but its catches are slow.",
    role: "Idle, offline & bosses",
    color: "#90e0ef",
    milestones: [
      { level: 5, text: "Night Guard: offline pet catches at 45% rate (other pets 20%).", short: "offline pet 45%" },
      { level: 10, text: "Shield Body: minigame tension rises 8% slower, great for bosses.", short: "−8% tension" },
      { level: 20, text: "Aquarium Friend: aquarium set bonuses +25% relative.", short: "+25% set bonus" },
      { level: 30, text: "Honorary Chef: cooking buffs last 25% longer and boss rewards +10%.", short: "+25% buff duration • +10% boss" },
    ],
  },
];

export const petById = (id: PetRoleId): PetDef =>
  PETS.find((p) => p.id === id) ?? PETS[0]!;

export const petRoleParams = (id: PetRoleId) => G8.pet.roles[id];

/* Nama evolusi per tonggak level. */
export function petEvolutionName(id: PetRoleId, level: number): string {
  const base = petById(id).species;
  if (level >= 30) return `Legendary ${base}`;
  if (level >= 20) return `Senior ${base}`;
  if (level >= 10) return `Trained ${base}`;
  if (level >= 5) return `Young ${base}`;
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
    id: "empat-perairan", name: "Four Waters", bonus: G8.aquarium.setBonuses["empat-perairan"],
    kind: "zoneGroups", target: 4,
    desc: "4 zone groups",
  },
  {
    id: "spektrum-rarity", name: "Rarity Spectrum", bonus: G8.aquarium.setBonuses["spektrum-rarity"],
    kind: "rarities", target: 5,
    desc: "5 rarities",
  },
  {
    id: "empat-mutasi", name: "Four Mutations", bonus: G8.aquarium.setBonuses["empat-mutasi"],
    kind: "mutations", target: 4,
    desc: "4 mutations",
  },
  {
    id: "keluarga-zona", name: "One-Zone Family", bonus: G8.aquarium.setBonuses["keluarga-zona"],
    kind: "sameZone", target: 4,
    desc: "4 fish from 1 zone",
  },
  {
    id: "koleksi-khas", name: "Signature Fish Collection", bonus: G8.aquarium.setBonuses["koleksi-khas"],
    kind: "sixth", target: 3,
    desc: "3 signature fish",
  },
  {
    id: "ruang-rekor", name: "Record Room", bonus: G8.aquarium.setBonuses["ruang-rekor"],
    kind: "records", target: 3,
    desc: "3 records",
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
  { id: "bambu-pagi", name: "Morning Bamboo Dock", unlockZone: 3,
    desc: "Clear teal water and a woven bamboo floor, like the village pond in the morning.",
    water: ["#0b6e7e", "#07304a"], floor: "#b08968" },
  { id: "karang-warna", name: "Colorful Coral", unlockZone: 5,
    desc: "Shallow coral-coast water with a bright sand floor.",
    water: ["#0e7fa8", "#083a5e"], floor: "#e8c39e" },
  { id: "palung-kristal", name: "Crystal Trench", unlockZone: 7,
    desc: "Dark trench purple with crystal facets on the tank floor.",
    water: ["#4a1d7a", "#17082e"], floor: "#7b4bb5" },
  { id: "samudra-bintang", name: "Starlight Ocean", unlockZone: 8,
    desc: "Star-sprinkled blue-black, like swimming in a galaxy.",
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
  { id: "teratai", name: "Pond Lotus", unlockZone: 3,
    desc: "Lotus leaves floating like in the Village Pond." },
  { id: "akar-bakau", name: "Mangrove Roots", unlockZone: 4,
    desc: "Mangrove roots gripping the tank floor like in the Mangrove Swamp." },
  { id: "karang-merah", name: "Pink Coral", unlockZone: 5,
    desc: "A Coral Coast coral cluster in the tank corner." },
  { id: "bintang-laut", name: "Starfish", unlockZone: 5,
    desc: "An orange starfish stuck to the tank glass." },
  { id: "kristal-palung", name: "Trench Crystal", unlockZone: 7,
    desc: "Faceted purple-cyan crystal from the Crystal Trench." },
  { id: "mercusuar-mini", name: "Mini Lighthouse", unlockZone: 12,
    desc: "The red-and-white Eternal Mist Archipelago lighthouse, mini version." },
  { id: "gerbang-mini", name: "Mini Sky Gate", unlockZone: 15,
    desc: "The stone gate arch from Sky's End Gate." },
  { id: "cincin-orbit", name: "Orbit Ring", unlockZone: 16,
    desc: "A galaxy orbit ring turning very slowly." },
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
    id: "sup-desa", name: "Village Fish Soup",
    desc: "Warm and simple. A small buff to all income, with the cheapest ingredients.",
    unlockKitchenLevel: 1, cookSec: 120,
    ingredients: [{ count: 3, exactRarity: "biasa", label: "3 Common fish" }],
    category: "semua", factor: 0.35, durationFactor: 1,
  },
  {
    id: "makanan-pet", name: "Special Pet Food",
    desc: "Given to your active pet: +25 bond XP (level-up discount). Gives no income buff.",
    unlockKitchenLevel: 1, cookSec: 90,
    ingredients: [{ count: 2, minRarity: 0, label: "2 fish of any kind" }],
    category: "pet", factor: 0, durationFactor: 0,
  },
  {
    id: "sate-langka", name: "Rare Fish Skewers",
    desc: "For hands that fish themselves: a manual yield and minigame buff.",
    unlockKitchenLevel: 2, cookSec: 180,
    ingredients: [
      { count: 2, exactRarity: "langka", label: "2 Rare fish" },
      { count: 1, exactRarity: "biasa", label: "1 Common fish" },
    ],
    category: "manual", factor: 0.8, durationFactor: 1,
  },
  {
    id: "kari-epik", name: "Epic Dock Curry",
    desc: "The kitchen's main dish: a full all-income buff scaled by kitchen level.",
    unlockKitchenLevel: 3, cookSec: 300,
    ingredients: [
      { count: 1, minRarity: 2, label: "1 Epic-or-above fish" },
      { count: 2, exactRarity: "langka", label: "2 Rare fish" },
    ],
    category: "semua", factor: 1, durationFactor: 1,
  },
  {
    id: "puding-mutasi", name: "Mutation Pudding",
    desc: "Its flavor keeps changing. Mutation chance rises a lot while the buff is active; its ingredient is a mutated fish that could sell for a lot.",
    unlockKitchenLevel: 5, cookSec: 240,
    ingredients: [
      { count: 1, mutation: true, label: "1 mutated fish of any kind" },
      { count: 1, exactRarity: "langka", label: "1 Rare fish" },
    ],
    category: "mutasi", factor: 1, durationFactor: 0.75,
  },
  {
    id: "kaldu-bos", name: "Boss Challenger Broth",
    desc: "Drink it before challenging a boss: gentler tension and higher boss rewards.",
    unlockKitchenLevel: 7, cookSec: 360,
    ingredients: [
      { count: 1, minRarity: 3, label: "1 Legendary-or-above fish" },
      { count: 2, minRarity: 2, label: "2 Epic-or-above fish" },
    ],
    category: "bos", factor: 1, durationFactor: 1.5,
  },
  {
    id: "hidangan-semesta", name: "Universe Core Feast",
    desc: "Once a season it truly hits: an all-income buff 1.6× the Epic Curry, made from Mythic-or-above fish.",
    unlockKitchenLevel: 10, cookSec: 600,
    ingredients: [
      { count: 1, minRarity: 4, label: "1 Mythic-or-above fish" },
      { count: 1, mutation: true, label: "1 mutated fish of any kind" },
    ],
    category: "semua", factor: 1.6, durationFactor: 1,
  },
];

export const recipeById = (id: string): RecipeDef | undefined =>
  RECIPES.find((r) => r.id === id);

/* Urutan buka bertahap empat sistem (zona terbuka saat ini). */
export const SYSTEM_UNLOCKS = [
  { id: "akuarium", name: "Aquarium", zone: G8.aquarium.unlockZone },
  { id: "pet", name: "Pet", zone: G8.pet.unlockZone },
  { id: "masak", name: "Kitchen", zone: G8.cooking.unlockZone },
  { id: "pasar", name: "Fish Market", zone: G8.market.unlockZone },
] as const;

export type SystemId = (typeof SYSTEM_UNLOCKS)[number]["id"];
