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
  { id: "pemburu", layer: "musim", name: "Pemburu", desc: "Mancing manual dan minigame tarik ikan." },
  { id: "nelayan", layer: "musim", name: "Nelayan", desc: "Pembantu dan otomatisasi dermaga." },
  { id: "kolektor", layer: "musim", name: "Kolektor", desc: "Ikan langka, Ikan Emas, dan offline." },
  { id: "arus-pulang", layer: "pelayaran", name: "Arus Pulang", desc: "Mulai run baru lebih cepat setelah reset." },
  { id: "otomatisasi-abadi", layer: "pelayaran", name: "Otomatisasi Abadi", desc: "Otomatisasi yang tidak ikut tereset Pelayaran." },
  { id: "samudra-dalam", layer: "pelayaran", name: "Samudra Dalam", desc: "Mutiara, offline panjang, dan sinergi." },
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
  musim("tangan-ringan", "pemburu", 1, "Tangan Ringan",
    "Jeda lempar umpan 20% lebih cepat (paling cepat 0,52 detik)."),
  musim("senar-lentur", "pemburu", 2, "Senar Lentur",
    "Minigame tarik ikan: tegangan awal 0,18 (dari 0,30) dan tegangan naik 20% lebih lambat."),
  musim("umpan-berani", "pemburu", 3, "Umpan Berani",
    "Peluang tangkapan KRITIS +5% (maks 40%) dan nilai kritis +2 (maks ×18)."),
  musim("raja-tarik", "pemburu", 4, "Raja Tarik",
    "CAPSTONE: menang minigame ×2,30 (dari ×1,90) dan lewati minigame ×0,55 (dari ×0,35). Mengunci capstone cabang Musim lain."),
  /* --- Musim: Nelayan --- */
  musim("jadwal-dermaga", "nelayan", 1, "Jadwal Dermaga",
    "Membuka AUTO-BELI pembantu (termurah / payback tercepat) dan penghasilan pembantu ×1,08."),
  musim("lempar-otomatis", "nelayan", 2, "Lempar Otomatis",
    "Membuka AUTO-CAST (1 lemparan per 4 detik, ikan besar dilewati ×0,35, bonus manual auto-cast hanya 35%) dan offline rate +1% (maks 13%)."),
  musim("mandor-dermaga", "nelayan", 3, "Mandor Dermaga",
    "Auto-beli memeriksa tiap 0,8 detik (dari 2 detik) dan auto-cast tiap 3 detik (dari 4 detik)."),
  musim("musim-otomatis", "nelayan", 4, "Musim Otomatis",
    "CAPSTONE: membuka AUTO-PRESTIGE Musim (ambang permata bisa diatur) dan klaim misi otomatis. Mengunci capstone cabang Musim lain."),
  /* --- Musim: Kolektor --- */
  musim("mata-emas", "kolektor", 1, "Mata Emas",
    "Ikan Emas terlihat 13 detik (dari 9 detik) dan bonusnya ×1,15."),
  musim("aroma-langka", "kolektor", 2, "Aroma Langka",
    "Peluang ikan Epik ke atas naik (termasuk Ilahi dan Kosmik saat zonanya terbuka): bobotnya ×1,35."),
  musim("gudang-dingin", "kolektor", 3, "Gudang Dingin",
    "Batas offline +2 jam (jadi 14 jam) dan offline rate +2% (maks 15%)."),
  musim("koleksi-hidup", "kolektor", 4, "Koleksi Hidup",
    "CAPSTONE: tiap spesies ikan di koleksi memberi +0,5% semua penghasilan (maks +30%). Mengunci capstone cabang Musim lain."),
  /* --- Pelayaran: Arus Pulang --- */
  pelayaran("peta-lama", "arus-pulang", 1, "Peta Lama",
    "Setiap reset run (Musim maupun Pelayaran) mulai dengan zona 2 (Sungai Jernih) sudah terbuka."),
  pelayaran("bekal-musim", "arus-pulang", 2, "Bekal Musim",
    "Setiap reset run memberi +15 permata bekal di awal musim."),
  pelayaran("dermaga-siap", "arus-pulang", 3, "Dermaga Siap",
    "Setiap reset run mulai dengan 5 Kucing Pemancing dan 5 Teman Mancing."),
  pelayaran("pelayaran-cepat", "arus-pulang", 4, "Pelayaran Cepat",
    "CAPSTONE: setiap reset run mulai dengan zona 2 dan 3 sudah terbuka. Mengunci capstone cabang Pelayaran lain."),
  /* --- Pelayaran: Otomatisasi Abadi --- */
  pelayaran("klaim-otomatis", "otomatisasi-abadi", 1, "Klaim Otomatis",
    "Misi yang selesai terklaim otomatis, permanen."),
  pelayaran("mandor-abadi", "otomatisasi-abadi", 2, "Mandor Abadi",
    "Auto-beli dan auto-cast tetap terbuka walau skill Musim tereset oleh Pelayaran."),
  pelayaran("musim-sendiri", "otomatisasi-abadi", 3, "Musim Sendiri",
    "Auto-prestige tetap terbuka walau skill Musim tereset, dan cooldown-nya 3 menit (dari 10 menit)."),
  pelayaran("armada-sendiri", "otomatisasi-abadi", 4, "Armada Sendiri",
    "CAPSTONE: auto-beli juga bisa membeli upgrade (bukan cuma pembantu). Mengunci capstone cabang Pelayaran lain."),
  /* --- Pelayaran: Samudra Dalam --- */
  pelayaran("mutiara-berat", "samudra-dalam", 1, "Mutiara Berat",
    "Pengali tiap mutiara ×1,28 (dari ×1,25), dihitung dari total mutiara seumur hidup."),
  pelayaran("pasang-panjang", "samudra-dalam", 2, "Pasang Panjang",
    "Batas offline +2 jam lagi (bertumpuk dengan Gudang Dingin, maks 16 jam)."),
  pelayaran("arus-emas", "samudra-dalam", 3, "Arus Emas",
    "Ikan Emas muncul 25% lebih sering dan bonusnya ×1,25."),
  pelayaran("inti-samudra", "samudra-dalam", 4, "Inti Samudra",
    "CAPSTONE: syarat jumlah sinergi pembantu hanya separuhnya. Mengunci capstone cabang Pelayaran lain."),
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
  { id: "seimbang", name: "Seimbang", desc: "Tanpa bonus, tanpa hukuman." },
  { id: "pemburu", name: "Pemburu", desc: "Mancing manual & minigame ×1,5, penghasilan pembantu ×0,85." },
  { id: "nelayan", name: "Nelayan", desc: "Pembantu & offline ×1,3, mancing manual ×0,9." },
  { id: "kolektor", name: "Kolektor", desc: "Peluang Epik ke atas naik (bobot ×1,35), peluang mutasi ×2, semua koin ×0,9." },
] as const;
