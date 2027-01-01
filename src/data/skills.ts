/* Pohon skill dua lapis (Giliran 5). Biaya & angka efek ada di
   data/balance.ts (G5); file ini hanya struktur cabang/tingkat dan
   teks tampil. Prasyarat node = node tingkat sebelumnya di cabang
   yang sama. Capstone (tingkat 4) satu cabang mengunci capstone
   cabang lain di lapis yang sama sampai respec. */

import { G5 } from "./balance";

export type SkillLayer = "musim" | "pelayaran";

export type SkillDef = {
  id: string;
  layer: SkillLayer;
  branch: string;
  tier: 1 | 2 | 3 | 4;
  name: string;
  desc: string;
  cost: number;
};

export type SkillBranch = {
  id: string;
  layer: SkillLayer;
  name: string;
  desc: string;
};

export const SKILL_BRANCHES: readonly SkillBranch[] = [
  { id: "pemburu", layer: "musim", name: "Hunter", desc: "manual • minigame" },
  { id: "nelayan", layer: "musim", name: "Fisher", desc: "idle • automation" },
  { id: "kolektor", layer: "musim", name: "Collector", desc: "luck • golden • offline" },
  { id: "arus-pulang", layer: "pelayaran", name: "Homeward Current", desc: "start each run faster" },
  { id: "otomatisasi-abadi", layer: "pelayaran", name: "Eternal Automation", desc: "permanent automation" },
  { id: "samudra-dalam", layer: "pelayaran", name: "Deep Ocean", desc: "pearls • offline • synergy" },
];

const musim = (
  id: keyof typeof G5.musimSkillCosts, branch: string,
  tier: SkillDef["tier"], name: string, desc: string,
): SkillDef => ({ id, layer: "musim", branch, tier, name, desc, cost: G5.musimSkillCosts[id] });

const pelayaran = (
  id: keyof typeof G5.pelayaranSkillCosts, branch: string,
  tier: SkillDef["tier"], name: string, desc: string,
): SkillDef => ({ id, layer: "pelayaran", branch, tier, name, desc, cost: G5.pelayaranSkillCosts[id] });

export const SKILLS: readonly SkillDef[] = [
  /* --- Musim: Pemburu --- */
  musim("tangan-ringan", "pemburu", 1, "Light Hands",
    "−20% delay (min 0.52 sec)"),
  musim("senar-lentur", "pemburu", 2, "Flexible Line",
    "starting tension 0.18 • −20% tension"),
  musim("umpan-berani", "pemburu", 3, "Bold Bait",
    "+5% crit (max 40%) • +2× crit value (max ×18)"),
  musim("raja-tarik", "pemburu", 4, "Reel King",
    "win ×2.30 • skip ×0.55 • locks other capstones"),
  /* --- Musim: Nelayan --- */
  musim("jadwal-dermaga", "nelayan", 1, "Dock Schedule",
    "unlock auto-buy • +8% idle"),
  musim("lempar-otomatis", "nelayan", 2, "Auto Cast",
    "unlock auto-cast 4 sec • +1% offline (max 13%)"),
  musim("mandor-dermaga", "nelayan", 3, "Dock Foreman",
    "auto-buy 0.8 sec • auto-cast 3 sec"),
  musim("musim-otomatis", "nelayan", 4, "Auto Season",
    "unlock auto-prestige + auto-claim • locks other capstones"),
  /* --- Musim: Kolektor --- */
  musim("mata-emas", "kolektor", 1, "Golden Eye",
    "golden 13 sec • +15% golden bonus"),
  musim("aroma-langka", "kolektor", 2, "Rare Aroma",
    "+35% luck"),
  musim("gudang-dingin", "kolektor", 3, "Cold Storage",
    "+2 hours offline • +2% offline (max 15%)"),
  musim("koleksi-hidup", "kolektor", 4, "Living Collection",
    "+0.5% everything/species (max +30%) • locks other capstones"),
  /* --- Pelayaran: Arus Pulang --- */
  pelayaran("peta-lama", "arus-pulang", 1, "Old Map",
    "reset: Zone 2 unlocked"),
  pelayaran("bekal-musim", "arus-pulang", 2, "Season Supplies",
    "reset: +15 gems"),
  pelayaran("dermaga-siap", "arus-pulang", 3, "Dock Ready",
    "reset: 5 Cats + 5 Buddies"),
  pelayaran("pelayaran-cepat", "arus-pulang", 4, "Fast Voyage",
    "reset: Zones 2+3 unlocked • locks other capstones"),
  /* --- Pelayaran: Otomatisasi Abadi --- */
  pelayaran("klaim-otomatis", "otomatisasi-abadi", 1, "Auto Claim",
    "permanent automatic mission claiming"),
  pelayaran("mandor-abadi", "otomatisasi-abadi", 2, "Eternal Foreman",
    "permanent auto-buy + auto-cast"),
  pelayaran("musim-sendiri", "otomatisasi-abadi", 3, "Self-Running Season",
    "permanent auto-prestige • 3 min cooldown"),
  pelayaran("armada-sendiri", "otomatisasi-abadi", 4, "Self-Running Fleet",
    "auto-buy upgrades • locks other capstones"),
  /* --- Pelayaran: Samudra Dalam --- */
  pelayaran("mutiara-berat", "samudra-dalam", 1, "Heavy Pearls",
    "pearls ×1.28"),
  pelayaran("pasang-panjang", "samudra-dalam", 2, "Long Tide",
    "+2 hours offline (max 16 hours)"),
  pelayaran("arus-emas", "samudra-dalam", 3, "Golden Current",
    "+25% golden • +25% golden bonus"),
  pelayaran("inti-samudra", "samudra-dalam", 4, "Ocean Core",
    "synergy requirement ½ • locks other capstones"),
];

export const skillById = (id: string): SkillDef | undefined =>
  SKILLS.find((s) => s.id === id);

export const skillsOfLayer = (layer: SkillLayer): SkillDef[] =>
  SKILLS.filter((s) => s.layer === layer);

export const MUSIM_SKILL_IDS: ReadonlySet<string> = new Set(
  SKILLS.filter((s) => s.layer === "musim").map((s) => s.id));
export const PELAYARAN_SKILL_IDS: ReadonlySet<string> = new Set(
  SKILLS.filter((s) => s.layer === "pelayaran").map((s) => s.id));

/* Node tingkat sebelumnya di cabang yang sama (prasyarat). */
export const skillPrereq = (def: SkillDef): SkillDef | undefined =>
  SKILLS.find((s) => s.layer === def.layer && s.branch === def.branch && s.tier === def.tier - 1);

/* Gaya musim: nama + penjelasan tampil (angka di balance.ts G5). */
export const SEASON_STYLES = [
  { id: "seimbang", name: "Balanced", desc: "balanced" },
  { id: "pemburu", name: "Hunter", desc: "+50% manual • −15% idle" },
  { id: "nelayan", name: "Fisher", desc: "+30% idle • −10% manual" },
  { id: "kolektor", name: "Collector", desc: "+35% luck • +100% mutation • −10% everything" },
] as const;
