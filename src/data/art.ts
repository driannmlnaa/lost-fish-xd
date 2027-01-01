import type { FxQuality } from "../engine/types";

/* Bahasa visual game: pola per spesies, anggaran efek per
   kualitas, bingkai rarity, dan kontras teks. Arah cahaya/
   grading/properti adegan lama dihapus di Pixel Harbor V6
   (ke-16 zona voxel membawa sumber cahayanya sendiri).
   Semua fungsi di sini murni presentasi: tidak ada angka
   ekonomi/peluang yang dibaca atau diubah dari sini. */

/* ---------- Anggaran efek per kualitas ---------- */

export type QualityBudget = {
  /* Partikel cipratan umpan jatuh / ikan besar. */
  splashSmall: number;
  splashBig: number;
  /* Lapis gelombang permukaan (kecepatan beda tiap lapis). */
  waveLayers: number;
  /* Ikan latar berenang + gelembung. */
  swimmers: number;
  bubbles: number;
  /* Koin terbang ke HUD. */
  coinFly: number;
  /* Bintang latar (zona malam/langit). */
  stars: number;
  /* Blur bayangan & backdrop diperbolehkan. */
  softShadows: boolean;
  /* Parallax latar bergerak. */
  parallax: boolean;
};

export const QUALITY_BUDGET: Record<FxQuality, QualityBudget> = {
  rendah: {
    splashSmall: 5, splashBig: 9, waveLayers: 1, swimmers: 2,
    bubbles: 0, coinFly: 3, stars: 10, softShadows: false,
    parallax: false,
  },
  sedang: {
    splashSmall: 11, splashBig: 18, waveLayers: 2, swimmers: 3,
    bubbles: 2, coinFly: 6, stars: 22, softShadows: true,
    parallax: true,
  },
  tinggi: {
    splashSmall: 18, splashBig: 30, waveLayers: 3, swimmers: 5,
    bubbles: 4, coinFly: 10, stars: 40, softShadows: true,
    parallax: true,
  },
};

/* ---------- Pola per spesies ---------- */

export type FishPatternKind = "sisik" | "garis" | "totol" | "belang" | "bintik-halus";

export type FishPattern = {
  kind: FishPatternKind;
  /* Jumlah elemen pola (garis/totol/sisik). */
  count: number;
  /* Fase 0..1 menggeser posisi pola supaya spesies sejenis
     pun tidak identik. */
  phase: number;
  /* Kekuatan pola 0..1. */
  strength: number;
};

/* Hash string stabil (FNV-1a) — pola spesies sama di semua
   layar dan sesi, tanpa menyimpan apa pun di save. */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const PATTERN_KINDS: readonly FishPatternKind[] = [
  "sisik", "garis", "totol", "belang", "bintik-halus",
];

export function patternForSpecies(speciesId: string): FishPattern {
  const h = hashSeed(speciesId);
  /* Geser unsigned (>>>): >> mengubah hash jadi signed, jadi
     count/phase/strength bisa negatif dan pola ikan tertentu
     (mis. Forgotten zona 12/14/15/16) kosong/kembar. */
  return {
    kind: PATTERN_KINDS[h % PATTERN_KINDS.length]!,
    count: 3 + ((h >>> 3) % 5),
    phase: ((h >>> 6) % 100) / 100,
    strength: 0.35 + ((h >>> 12) % 50) / 100,
  };
}

/* Tanda tangan pola untuk tes: dua spesies berbeda praktis
   tidak pernah berbagi tanda tangan yang sama persis. */
export const patternSignature = (speciesId: string): string => {
  const p = patternForSpecies(speciesId);
  return `${p.kind}:${p.count}:${p.phase.toFixed(2)}:${p.strength.toFixed(2)}`;
};

/* Partikel cipratan deterministik dari seed: posisi/arah
   tetap per kejadian, tidak mengocok ulang tiap render. */
export function splashParticles(
  seed: number, count: number, power: number,
): { dx: number; dy: number; size: number; delay: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const h = hashSeed(`${seed}:${i}`);
    const angle = ((h % 100) / 100 - 0.5) * 1.9; // menyebar ke atas
    const dist = (0.45 + ((h >> 7) % 60) / 100) * power;
    return {
      dx: Math.sin(angle) * dist,
      dy: -Math.cos(angle) * dist * (0.75 + ((h >> 13) % 40) / 100),
      size: 3 + ((h >> 17) % 4),
      delay: ((h >> 21) % 90) / 1000,
    };
  });
}

/* Bingkai kartu rarity (Giliran 10 nomor 73 + 98): tiap
   rarity beda ketebalan/gaya bingkai dan selalu disertai
   simbol + nama, tidak pernah warna saja. Kelas CSS-nya di
   theme.css (.rarity-frame-*), warna lewat --rarity-color. */
export const RARITY_FRAME_CLASS: Record<string, string> = {
  biasa: "rarity-frame rarity-frame-biasa",
  langka: "rarity-frame rarity-frame-langka",
  epik: "rarity-frame rarity-frame-epik",
  legendaris: "rarity-frame rarity-frame-legendaris",
  mitos: "rarity-frame rarity-frame-mitos",
  ilahi: "rarity-frame rarity-frame-ilahi",
  kosmik: "rarity-frame rarity-frame-kosmik",
  iconic: "rarity-frame rarity-frame-iconic",
};

export const rarityFrameClass = (rarityId: string): string =>
  RARITY_FRAME_CLASS[rarityId] ?? RARITY_FRAME_CLASS.biasa!;

/* Rasio kontras WCAG dua warna hex (dipindah dari
   artDirections.ts yang dihapus di V6; dipakai tes kontras
   pasangan teks/latar yang benar-benar tampil). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const chan = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (chan[0] ?? 0) + 0.7152 * (chan[1] ?? 0) +
      0.0722 * (chan[2] ?? 0);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}
