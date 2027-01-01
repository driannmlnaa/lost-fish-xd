import { hashSeed } from "../data/art";
import type { FishShapeId, MutationId } from "../data/gameData";

/* Redesign penuh art ikan (2 Jan 2027, permintaan Andrian
   "full fish art redesign 130 unique fish, except
   Forgotten keep PNG"): 13 pola badan, bentuk ekor +
   sirip punggung khas per spesies, aksen warna kedua,
   dan ciri khas dari nama spesies (mahkota raja/ratu,
   tiara putri, halo + sayap serafim/dewa, tanduk naga,
   petir listrik, bintang kosmik/nebula, api matahari,
   kilau cermin, faset kristal, kabut, jantung semesta).
   Forgotten/Lost + PNG rahasia tidak disentuh.
   Remodel awal (1 Jan 2027, "remodel 130 ikan kecuali
   Forgotten, buat 130 ikan berbeda"):
   semua ikan non-Forgotten digambar ulang sebagai sprite
   pixel 16-bit sekeluarga dengan character/boat/cooler —
   outline gelap mengikuti siluet, shading berbanding
   dither, perut terang, sirip/ekor berusuk, mata besar
   berkilau. 20 keluarga siluet dari shape spesies, dan
   tiap spesies dapat parameter sendiri dari hash ID-nya:
   proporsi badan, ukuran ekor/sirip, jenis + jumlah +
   fase pola, geser rona aksen, ukuran mata, gaya sirip
   punggung. Kombinasinya membuat 123 ikan non-Forgotten
   semuanya berbeda gambar (dibuktikan sim/fish-pixel-test
   yang meng-hash piksel tiap spesies); 7 Forgotten/Lost
   tidak disentuh (ikon SVG kiriman Andrian di FishShape).
   Generator ini murni: grid sel warna, tanpa DOM, jadi
   bisa dites di bun dan dirender ke canvas sekali lalu
   di-cache sebagai gambar oleh FishShape (DOM jauh lebih
   ringan dari SVG per ikan — Koleksi 130 kartu tidak lagi
   membawa ribuan node, scroll lebih smooth). */

export const FISH_W = 88;
export const FISH_H = 52;

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [120, 180, 220];
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

function hslToCss(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(1, s)) * 100;
  const ll = Math.max(0, Math.min(1, l)) * 100;
  return `hsl(${hh.toFixed(0)},${ss.toFixed(0)}%,${ll.toFixed(0)}%)`;
}

/* RNG deterministik dari seed spesies: urutan panggilan
   tetap, jadi parameter spesies sama di semua sesi. */
function rngFrom(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type TailKind = "fork" | "fan" | "crescent" | "round" | "ribbon" | "small" | "spade" | "streamer";
type DorsalKind =
  | "round" | "sail" | "spiky" | "long" | "shark" | "big" | "none";

type ShapeDef = {
  x0: number; x1: number; half: number; cy: number;
  tail: TailKind; tailLen: number;
  dorsal: DorsalKind; anal: boolean;
  eyeX: number; eyeY: number;
  profile: "ellipse" | "triangle" | "disc" | "sleek";
};

const SHAPES: Record<FishShapeId, ShapeDef> = {
  standar: { x0: 27, x1: 83, half: 14, cy: 27, tail: "fork", tailLen: 17, dorsal: "round", anal: true, eyeX: 72, eyeY: 23, profile: "ellipse" },
  panjang: { x0: 24, x1: 85, half: 10, cy: 27, tail: "fork", tailLen: 16, dorsal: "long", anal: false, eyeX: 75, eyeY: 24, profile: "sleek" },
  bulat: { x0: 30, x1: 82, half: 17, cy: 27, tail: "round", tailLen: 15, dorsal: "round", anal: true, eyeX: 70, eyeY: 23, profile: "disc" },
  "sirip-besar": { x0: 29, x1: 82, half: 14, cy: 27, tail: "fan", tailLen: 20, dorsal: "big", anal: true, eyeX: 71, eyeY: 23, profile: "ellipse" },
  "ekor-panjang": { x0: 34, x1: 83, half: 13, cy: 27, tail: "ribbon", tailLen: 30, dorsal: "round", anal: false, eyeX: 72, eyeY: 23, profile: "ellipse" },
  bertanduk: { x0: 27, x1: 82, half: 13, cy: 30, tail: "fork", tailLen: 16, dorsal: "round", anal: true, eyeX: 71, eyeY: 26, profile: "ellipse" },
  pipih: { x0: 26, x1: 84, half: 16, cy: 27, tail: "small", tailLen: 13, dorsal: "long", anal: true, eyeX: 73, eyeY: 23, profile: "disc" },
  segitiga: { x0: 28, x1: 83, half: 15, cy: 27, tail: "fork", tailLen: 17, dorsal: "shark", anal: false, eyeX: 72, eyeY: 24, profile: "triangle" },
  berduri: { x0: 28, x1: 82, half: 15, cy: 28, tail: "fork", tailLen: 16, dorsal: "spiky", anal: true, eyeX: 71, eyeY: 24, profile: "ellipse" },
  bercahaya: { x0: 27, x1: 82, half: 14, cy: 29, tail: "fan", tailLen: 17, dorsal: "none", anal: true, eyeX: 71, eyeY: 25, profile: "ellipse" },
  berkumis: { x0: 27, x1: 83, half: 14, cy: 27, tail: "fork", tailLen: 17, dorsal: "round", anal: true, eyeX: 71, eyeY: 23, profile: "ellipse" },
  belut: { x0: 8, x1: 84, half: 7, cy: 27, tail: "small", tailLen: 4, dorsal: "long", anal: false, eyeX: 74, eyeY: 22, profile: "sleek" },
  pari: { x0: 30, x1: 84, half: 15, cy: 25, tail: "small", tailLen: 4, dorsal: "none", anal: false, eyeX: 72, eyeY: 20, profile: "disc" },
  hiu: { x0: 26, x1: 86, half: 12, cy: 27, tail: "crescent", tailLen: 18, dorsal: "shark", anal: true, eyeX: 74, eyeY: 24, profile: "sleek" },
  torpedo: { x0: 27, x1: 85, half: 11, cy: 27, tail: "crescent", tailLen: 17, dorsal: "shark", anal: false, eyeX: 74, eyeY: 24, profile: "sleek" },
  "kuda-laut": { x0: 30, x1: 80, half: 13, cy: 27, tail: "small", tailLen: 4, dorsal: "round", anal: false, eyeX: 62, eyeY: 14, profile: "ellipse" },
  tentakel: { x0: 28, x1: 76, half: 14, cy: 20, tail: "small", tailLen: 4, dorsal: "none", anal: false, eyeX: 62, eyeY: 22, profile: "disc" },
  kapak: { x0: 34, x1: 82, half: 19, cy: 27, tail: "small", tailLen: 14, dorsal: "round", anal: true, eyeX: 70, eyeY: 23, profile: "disc" },
  layar: { x0: 27, x1: 82, half: 13, cy: 31, tail: "fork", tailLen: 16, dorsal: "sail", anal: true, eyeX: 71, eyeY: 27, profile: "ellipse" },
  mahkota: { x0: 27, x1: 82, half: 14, cy: 29, tail: "fan", tailLen: 17, dorsal: "round", anal: true, eyeX: 71, eyeY: 25, profile: "ellipse" },
};

export type FishPixelGrid = {
  w: number; h: number;
  cells: (string | null)[];
};

type Palette = {
  light: string; base: string; dark: string; deep: string;
  belly: string; accent: string; accentDark: string;
  accentLight: string; accent2: string; outline: string;
  iris: string;
};

const PATTERNS = [
  "garis", "belang", "totol", "bintik", "sisik", "belah", "polos",
  "chevron", "berlian", "pita-mata", "pita-ekor", "pelana",
  "gradasi", "cincin",
] as const;
type PatternKind = (typeof PATTERNS)[number];

export function fishPixelGrid(args: {
  speciesId: string;
  color: string;
  shape: FishShapeId;
  mutation?: MutationId | null;
  iconic?: boolean;
}): FishPixelGrid {
  const { speciesId, color, shape } = args;
  const mutation = args.mutation ?? null;
  const iconic = !!args.iconic;
  const rng = rngFrom(`${speciesId}:${shape}`);
  const def = SHAPES[shape];

  /* Parameter khas spesies (semua dari hash ID). */
  const heightScale = 0.88 + rng() * 0.26;
  const lengthScale = 0.94 + rng() * 0.1;
  const tailScale = 0.85 + rng() * 0.4;
  const finScale = 0.8 + rng() * 0.55;
  const pattern: PatternKind =
    PATTERNS[Math.floor(rng() * PATTERNS.length)]!;
  const patternCount = 3 + Math.floor(rng() * 5);
  const patternPhase = rng();
  const accentShift = (40 + rng() * 110) * (rng() < 0.5 ? -1 : 1);
  const eyeScale = (0.85 + rng() * 0.4) * (shape === "belut" ? 0.72 : 1);
  const bellyAmt = 0.55 + rng() * 0.45;
  const dorsalVariant = rng();
  const spotSeed = rng() * 1000;
  /* Redesign v2: ekor + sirip punggung khas spesies
     (hash), kecuali bentuk khusus yang siluetnya tetap. */
  const tailRoll = rng();
  const dorsalRoll = rng();
  const headBump = rng() * 0.22;
  const bellySag = rng() * 0.18;
  const specialShape = shape === "pari" || shape === "belut" ||
    shape === "kuda-laut" || shape === "tentakel";
  const tailKind: TailKind = specialShape || def.tail === "ribbon"
    ? def.tail
    : (["fork", "fan", "crescent", "round", "spade", "streamer"] as const)[
        Math.floor(tailRoll * 6)]!;
  const dorsalKind: DorsalKind = specialShape || def.dorsal === "none" ||
      def.dorsal === "sail" || def.dorsal === "big"
    ? def.dorsal
    : (["round", "spiky", "long", "shark", "sail"] as const)[
        Math.floor(dorsalRoll * 5)]!;

  /* Palet dari warna spesies + aksen geser rona. */
  const [bh, bs0, bl0] = rgbToHsl(hexToRgb(color));
  const bs = bs0 < 0.16 ? bs0 + 0.08 : Math.max(0.48, Math.min(0.92, bs0 + 0.12));
  const bl = Math.max(0.34, Math.min(0.6, bl0));
  const ah = bh + accentShift;
  let pal: Palette = {
    light: hslToCss(bh, bs, bl + 0.2),
    base: hslToCss(bh, bs, bl),
    dark: hslToCss(bh, bs, bl - 0.15),
    deep: hslToCss(bh, Math.min(1, bs + 0.08), bl - 0.27),
    belly: hslToCss(bh - 8, bs * 0.5, 0.8),
    accent: hslToCss(ah, 0.68, 0.55),
    accentDark: hslToCss(ah, 0.72, 0.4),
    accentLight: hslToCss(ah, 0.85, 0.74),
    accent2: hslToCss(bh + accentShift + 140, 0.8, 0.62),
    outline: hslToCss(bh, Math.min(1, bs + 0.15), Math.max(0.1, bl - 0.38)),
    iris: hslToCss(ah, 0.75, 0.34),
  };
  if (iconic) {
    pal = {
      light: "#fff3a6", base: "#ffd60a", dark: "#a87e00",
      deep: "#241a00", belly: "#0d0d0d", accent: "#ffe45c",
      accentDark: "#7a5c00", accentLight: "#fffbe6",
      accent2: "#ffffff",
      outline: "#000000", iris: "#ffd60a",
    };
  }
  /* Mutasi mengubah palet (dan pola khusus di bawah). */
  if (mutation === "albino") {
    pal = { ...pal, light: "#ffffff", base: "#fdf3f6", dark: "#f3cfdd",
      deep: "#dfa9c2", belly: "#ffffff", accent: "#ff9ebb",
      accentDark: "#e75480", accentLight: "#ffd6e4",
      outline: "#8a5a6e", iris: "#e75480" };
  } else if (mutation === "emas") {
    pal = { ...pal, light: "#fff0a6", base: "#ffd700", dark: "#d9a400",
      deep: "#9a6b00", belly: "#fff3b0", accent: "#ff9e00",
      accentDark: "#b45f06", accentLight: "#ffe45c",
      outline: "#6e4a00", iris: "#8a5a00" };
  } else if (mutation === "kristal") {
    pal = { ...pal, light: "#ffffff", base: "#a5f3fc", dark: "#67c7dd",
      deep: "#2e7f9e", belly: "#e0fbff", accent: "#7dd3fc",
      accentDark: "#0369a1", accentLight: "#e0f2fe",
      outline: "#155e75", iris: "#0369a1" };
  } else if (mutation === "abyssal-quartz") {
    pal = { ...pal, light: "#e9d5ff", base: "#7e57c2", dark: "#4527a0",
      deep: "#1a1033", belly: "#311b5e", accent: "#c77dff",
      accentDark: "#6a1b9a", accentLight: "#f3e8ff",
      outline: "#120826", iris: "#c77dff" };
  } else if (mutation === "temporal-brass") {
    pal = { ...pal, light: "#ffe9b0", base: "#e0aa3e", dark: "#a8741a",
      deep: "#5e3d08", belly: "#f7dc9a", accent: "#8d6e63",
      accentDark: "#4e342e", accentLight: "#ffecb3",
      outline: "#3e2703", iris: "#4e342e" };
  } else if (mutation === "galaxy") {
    pal = { ...pal, light: "#b388ff", base: "#5e35b1", dark: "#311b92",
      deep: "#12002e", belly: "#1a0533", accent: "#ff8fab",
      accentDark: "#7b2cbf", accentLight: "#ffffff",
      outline: "#0a0018", iris: "#ff8fab" };
  } else if (mutation === "event-horizon") {
    pal = { ...pal, light: "#5c7cfa", base: "#1b2a6b", dark: "#0d1440",
      deep: "#05081f", belly: "#0a0f33", accent: "#ff922b",
      accentDark: "#d9480f", accentLight: "#ffd8a8",
      outline: "#02040f", iris: "#ff922b" };
  }

  const cells: (string | null)[] = new Array(FISH_W * FISH_H).fill(null);
  const set = (x: number, y: number, c: string) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < FISH_W && yi >= 0 && yi < FISH_H) {
      cells[yi * FISH_W + xi] = c;
    }
  };
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.4) set(x, y, c);
      }
    }
  };

  const x1 = Math.min(86, def.x0 + (def.x1 - def.x0) * lengthScale);
  const x0 = def.x0;
  const halfMax = def.half * heightScale;
  const cy = def.cy;

  const halfAt = (x: number): number => {
    const t = (x - x0) / Math.max(1, x1 - x0);
    if (t < 0 || t > 1) return 0;
    let p: number;
    if (shape === "pari") {
      /* Sayap pari: puncak di depan, meruncing ke hidung
         dan ke pangkal cambuk, bukan oval pil. */
      p = t < 0.38
        ? Math.sqrt(Math.max(0, 1 - ((t - 0.38) / 0.42) ** 2))
        : Math.sqrt(Math.max(0, 1 - ((t - 0.38) / 0.62) ** 2));
    } else if (def.profile === "triangle") {
      p = t < 0.78 ? 0.22 + 0.78 * (t / 0.78) : 1 - (t - 0.78) * 2.6;
    } else if (def.profile === "disc") {
      const u = t > 0.46 ? (t - 0.46) / 0.54 : (t - 0.46) / 0.5;
      p = Math.sqrt(Math.max(0, 1 - u * u));
    } else if (def.profile === "sleek") {
      const u = (t - 0.46) / 0.58;
      p = Math.sqrt(Math.max(0, 1 - u * u)) * (t > 0.86 ? 1 - (t - 0.86) * 2.2 : 1);
    } else {
      const u = (t - 0.54) / 0.57;
      p = Math.sqrt(Math.max(0, 1 - u * u));
    }
    /* Pangkal ekor menyempit (peduncle) kecuali bentuk cakram. */
    if (def.profile !== "disc" && t < 0.18) {
      p *= 0.34 + 0.66 * (t / 0.18);
    }
    /* Kepala lebih besar + perut menggantung khas spesies. */
    if (t > 0.72) p *= 1 + headBump * ((t - 0.72) / 0.28);
    if (t > 0.3 && t < 0.75) p *= 1 + bellySag * Math.sin((t - 0.3) / 0.45 * Math.PI);
    return Math.max(0, p * halfMax);
  };
  const centerAt = (x: number): number => {
    if (shape === "belut") {
      return cy + Math.sin((x - 8) / 13) * 5.5;
    }
    return cy;
  };
  const inBody = (x: number, y: number): boolean => {
    if (shape === "tentakel") {
      const u = (x - 52) / 25;
      const v = (y - 21) / 15;
      return u * u + v * v <= 1 && y <= 33;
    }
    if (shape === "kuda-laut") return false;
    return Math.abs(y - centerAt(x)) <= halfAt(x);
  };

  /* ---------- ekor (di belakang badan) ---------- */
  const drawTail = () => {
    const len = def.tailLen * tailScale;
    const baseHalf = Math.max(2.2, halfAt(x0 + 2) * 0.55);
    if (shape === "pari") {
      /* Cambuk pari melengkung ke kiri bawah + duri. */
      for (let i = 0; i < 30; i++) {
        const x = x0 + 2 - i;
        const y = cy + 6 + i * 0.55 + Math.sin(i / 5) * 1.6;
        set(x, y, pal.dark);
        set(x, y + 1, pal.deep);
      }
      set(x0 - 12, cy + 9, pal.accent);
      set(x0 - 13, cy + 8, pal.accent);
      return;
    }
    if (tailKind === "ribbon") {
      /* Dua pita panjang mengalir (koi/arwana). */
      for (const dir of [-1, 1]) {
        for (let i = 0; i < len; i++) {
          const x = x0 + 3 - i;
          const spread = Math.sin((i / len) * Math.PI * 0.72) * 11;
          const yc = cy + dir * spread * 0.72 + Math.sin(i / 6 + dir) * 1.8;
          const w = 4.4 * (1 - i / len) + 1.3;
          for (let dy = -w; dy <= w; dy++) {
            const c = i > len * 0.72 ? pal.accentLight
              : Math.abs(dy) > w - 1 ? pal.accent : pal.accentDark;
            set(x, yc + dy, c);
          }
        }
      }
      return;
    }
    for (let i = 0; i < len; i++) {
      const x = x0 + 2 - i;
      const t = i / len;
      let h: number;
      if (tailKind === "fork") {
        h = baseHalf + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * 11 * tailScale;
      } else if (tailKind === "fan") {
        h = baseHalf + Math.sin(t * Math.PI * 0.72) * 13 * tailScale;
      } else if (tailKind === "crescent") {
        h = baseHalf + Math.sin(t * Math.PI * 0.7) * 12 * tailScale;
      } else if (tailKind === "round") {
        h = baseHalf + Math.sin(t * Math.PI * 0.8) * 9 * tailScale;
      } else if (tailKind === "spade") {
        h = baseHalf + Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * 10 * tailScale *
          (t > 0.75 ? 1 - (t - 0.75) * 2.4 : 1);
      } else if (tailKind === "streamer") {
        h = baseHalf + Math.sin(t * Math.PI * 0.55) * 8 * tailScale;
      } else {
        h = baseHalf + Math.sin(t * Math.PI * 0.6) * 6 * tailScale;
      }
      for (let dy = -h; dy <= h; dy++) {
        const ady = Math.abs(dy);
        /* Lekukan tengah garpu/bulan sabit. */
        if ((tailKind === "fork" || tailKind === "crescent") &&
            t > 0.45 && ady < (t - 0.45) * h * 1.15) continue;
        /* Streamer: dua ujung pita atas-bawah saja. */
        if (tailKind === "streamer" && t > 0.4 &&
            ady < h * (0.25 + t * 0.55)) continue;
        const ray = Math.round((dy + h) / 3.2) % 2 === 0;
        const c = t > 0.86 ? pal.accent2
          : t > 0.68 ? pal.accent
          : ray ? pal.accentDark : pal.dark;
        set(x, cy + dy, c);
      }
    }
  };

  /* ---------- sirip punggung + perut ---------- */
  const finColumn = (
    x: number, topY: number, botY: number, cTop: string, cBot: string,
  ) => {
    for (let y = Math.round(topY); y <= botY; y++) {
      const t = (y - topY) / Math.max(1, botY - topY);
      set(x, y, t < 0.35 ? cTop : cBot);
    }
  };
  const drawDorsal = () => {
    if (dorsalKind === "none" || shape === "tentakel" ||
        shape === "kuda-laut" || shape === "pari") return;
    const fx0 = x0 + (x1 - x0) * (0.3 + dorsalVariant * 0.12);
    const fx1 = x0 + (x1 - x0) * (0.68 + dorsalVariant * 0.1);
    for (let x = fx0; x <= fx1; x++) {
      const t = (x - fx0) / Math.max(1, fx1 - fx0);
      const backY = centerAt(x) - halfAt(x);
      let h = 0;
      if (dorsalKind === "round") h = Math.sin(t * Math.PI) * 7 * finScale + 1;
      else if (dorsalKind === "big") h = Math.sin(t * Math.PI) * 12 * finScale + 2;
      else if (dorsalKind === "long") h = 3.2 * finScale + Math.sin(t * Math.PI) * 2;
      else if (dorsalKind === "shark") {
        h = (t < 0.42 ? (t / 0.42) * 11 : 11 * (1 - (t - 0.42) / 0.58)) * finScale;
      } else if (dorsalKind === "sail") {
        h = (3 + Math.sin(t * Math.PI * 0.85) * 11) * finScale;
      } else if (dorsalKind === "spiky") {
        const tooth = Math.abs(((x - fx0) % 7) - 3.5) / 3.5;
        h = (3 + (1 - tooth) * 8 * Math.sin(t * Math.PI)) * finScale;
      }
      const ray = Math.round(x / 3) % 2 === 0;
      finColumn(x, backY - h + 2, backY + 2,
        ray ? pal.accentLight : pal.accent, pal.accentDark);
    }
    if (def.anal) {
      const ax0 = x0 + (x1 - x0) * 0.34;
      const ax1 = x0 + (x1 - x0) * 0.62;
      for (let x = ax0; x <= ax1; x++) {
        const t = (x - ax0) / Math.max(1, ax1 - ax0);
        const botY = centerAt(x) + halfAt(x);
        const h = Math.sin(t * Math.PI) * 6 * finScale + 1;
        const ray = Math.round(x / 3) % 2 === 0;
        finColumn(x, botY - 2, botY + h - 2,
          pal.accentDark, ray ? pal.accent : pal.accentDark);
      }
    }
  };

  /* ---------- pola di dalam badan ---------- */
  const patternAt = (x: number, y: number): string | null => {
    const t = (x - x0) / Math.max(1, x1 - x0);
    const v = (y - (centerAt(x) - halfAt(x))) /
      Math.max(1, halfAt(x) * 2);
    if (mutation === "prismatic-mirror") {
      return hslToCss((t * 300 + patternPhase * 120) % 360, 0.85, 0.62);
    }
    if (mutation === "galaxy") {
      const h = hashSeed(`${speciesId}:${x}:${y}`);
      if (h % 23 === 0) return "#ffffff";
      if (h % 41 === 0) return pal.accent;
      return null;
    }
    if (mutation === "temporal-brass") {
      const d = Math.hypot(x - (x0 + (x1 - x0) * 0.45), (y - cy) * 1.4);
      if (Math.abs(d - 7) < 1.1 || Math.abs(d - 12) < 1.1) {
        return pal.accentDark;
      }
      return null;
    }
    if (mutation === "event-horizon") {
      const d = Math.hypot(x - (x0 + (x1 - x0) * 0.45), (y - cy) * 1.35);
      if (d < 5.5) return "#000000";
      if (d < 7.5) return pal.accent;
      if (d < 9) return pal.accentLight;
      return null;
    }
    switch (pattern) {
      case "garis": {
        const pos = (t * patternCount + patternPhase) % 1;
        if (pos < 0.3) return pal.accentDark;
        if (pos < 0.42) return pal.accent;
        return null;
      }
      case "belang": {
        const pos = (v * patternCount * 0.8 + patternPhase) % 1;
        if (pos < 0.3) return pal.accentDark;
        if (pos < 0.4) return pal.accentLight;
        return null;
      }
      case "totol": {
        const gx = Math.floor((x + patternPhase * 17) / 11);
        const gy = Math.floor((y + spotSeed) / 9);
        const h = hashSeed(`${speciesId}:spot:${gx}:${gy}`);
        const cx = gx * 11 + 5 - patternPhase * 17 + (h % 5) - 2;
        const cyy = gy * 9 + 4 - spotSeed + ((h >> 3) % 5) - 2;
        const r = 2.2 + (h % 3) * 0.7;
        if (Math.hypot(x - cx, y - cyy) < r) {
          return h % 3 === 0 ? pal.accent : pal.deep;
        }
        return null;
      }
      case "bintik": {
        const h = hashSeed(`${speciesId}:dot:${x}:${y}`);
        if (h % 13 === 0) return pal.accent;
        if (h % 19 === 0) return pal.accentLight;
        if (h % 29 === 0) return pal.deep;
        return null;
      }
      case "sisik": {
        const row = Math.floor((y + patternPhase * 8) / 6);
        const col = Math.floor((x + (row % 2) * 4 + patternPhase * 10) / 8);
        const lx = (x + (row % 2) * 4 + patternPhase * 10) % 8;
        const ly = (y + patternPhase * 8) % 6;
        if (ly >= 4 && lx >= 1 && lx <= 6 &&
            Math.abs(lx - 3.5) + (5 - ly) * 1.6 > 3.4) {
          return (row + col) % 4 === 0 ? pal.accent : pal.dark;
        }
        return null;
      }
      case "belah": {
        const cut = 0.34 + patternPhase * 0.3 + (v - 0.5) * 0.12;
        if (t < cut - 0.05) return pal.dark;
        if (t < cut) return pal.accent;
        return null;
      }
      case "chevron": {
        const pos = ((t + Math.abs(v - 0.5) * 0.55) * patternCount +
          patternPhase) % 1;
        if (pos < 0.24) return pal.accentDark;
        if (pos < 0.34) return pal.accent2;
        return null;
      }
      case "berlian": {
        const gx = Math.floor((x + patternPhase * 13) / 13);
        const gy = Math.floor(y / 11);
        const cx = gx * 13 + 6.5 - patternPhase * 13;
        const cyy = gy * 11 + 5.5;
        const d = Math.abs(x - cx) / 5 + Math.abs(y - cyy) / 4;
        if (d < 0.55) return pal.accent;
        if (d < 0.95) return pal.accentDark;
        return null;
      }
      case "pita-mata": {
        if (t > 0.78 && t < 0.88) return pal.deep;
        if (t >= 0.88 && t < 0.92) return pal.accent2;
        if (v > 0.42 && v < 0.56 && t < 0.78) return pal.accent;
        return null;
      }
      case "pita-ekor": {
        if (t < 0.1) return pal.accent2;
        if (t < 0.2) return pal.accentDark;
        if (t < 0.26) return pal.accentLight;
        return null;
      }
      case "pelana": {
        const saddle = Math.sin(t * Math.PI * (patternCount * 0.5) +
          patternPhase * 6) > 0.25;
        if (saddle && v < 0.42) return pal.deep;
        if (saddle && v < 0.52) return pal.accent;
        return null;
      }
      case "gradasi": {
        if (t < 0.3) return pal.accentDark;
        if (t < 0.5) return pal.accent;
        if (t < 0.68) return pal.accent2;
        return null;
      }
      case "cincin": {
        const d = Math.hypot((x - (x0 + (x1 - x0) * 0.5)) * 0.62,
          y - cy);
        const ring = Math.floor(d / 4.5 + patternPhase * 2) % 2;
        if (ring === 0 && d > 3) return pal.accentDark;
        return null;
      }
      default:
        return null;
    }
  };

  const bodyColorAt = (x: number, y: number): string => {
    const h = Math.max(1, halfAt(x));
    const v = (y - centerAt(x)) / h; /* -1 punggung .. 1 perut */
    const pat = patternAt(x, y);
    if (pat && v < 0.55) return pat;
    if (v < -0.62) return pal.light;
    if (v < -0.3) return (x + y) % 2 === 0 ? pal.light : pal.base;
    if (v < 0.28) return pal.base;
    if (v < 0.55) return (x + y) % 2 === 0 ? pal.base : pal.dark;
    if (v < 0.55 + bellyAmt * 0.2) return pal.dark;
    return pal.belly;
  };

  /* ---------- badan khusus: kuda laut + ubur ---------- */
  const drawSeahorse = () => {
    /* Tulang punggung S: kepala di atas, perut buncit,
       ekor melingkar. Cakram beradius berubah di sepanjang
       kurva; belang melintang mengikuti jarak kurva. */
    const spine: [number, number, number][] = [
      [58, 14, 8.5], [54, 21, 7.5], [52, 28, 8], [54, 35, 9.5],
      [56, 41, 8], [52, 46, 6], [46, 48, 4.6], [41, 45, 3.8],
      [41, 40, 3.1], [45, 38, 2.4],
    ];
    let dist = 0;
    for (let i = 0; i < spine.length; i++) {
      const [sx, sy, r] = spine[i]!;
      if (i > 0) {
        const [px, py] = spine[i - 1]!;
        dist += Math.hypot(sx - px, sy - py);
      }
      const band = Math.floor((dist + patternPhase * 9) / 7) % 2 === 0;
      disc(sx, sy, r * heightScale, band ? pal.base : pal.dark);
      disc(sx + r * 0.3, sy - r * 0.25, r * 0.55, pal.light);
      disc(sx + r * 0.35, sy + r * 0.4, r * 0.5, pal.belly);
      if (band) disc(sx - r * 0.45, sy, r * 0.4, pal.accent);
    }
    /* Moncong tabung ke kanan + mulut kecil. */
    for (let x = 62; x <= 74; x++) {
      set(x, 13, pal.light); set(x, 14, pal.base);
      set(x, 15, pal.base); set(x, 16, pal.dark);
    }
    set(75, 14, pal.deep); set(75, 15, pal.deep);
    /* Mahkota kecil (coronet) + duri punggung. */
    for (const [x, y] of [[52, 4], [56, 2], [60, 4], [64, 6]] as const) {
      set(x, y, pal.accent); set(x, y + 1, pal.accent);
      set(x - 1, y + 2, pal.accentDark); set(x + 1, y + 2, pal.accentDark);
    }
    for (const [x, y] of [[45, 22], [44, 30], [46, 38]] as const) {
      set(x, y, pal.accent); set(x - 1, y + 1, pal.accentDark);
      set(x, y + 1, pal.accent);
    }
    /* Sirip punggung kipas di belakang perut. */
    for (let i = 0; i < 10; i++) {
      const x = 49 - i;
      const h = Math.sin((i / 10) * Math.PI) * 7 * finScale;
      finColumn(x, 30 - h, 30 + h * 0.7, pal.accentLight, pal.accent);
    }
  };

  const drawJelly = () => {
    /* Kubah + rok bergelombang + tentakel menjuntai. */
    for (let y = 4; y <= 34; y++) {
      for (let x = 24; x <= 80; x++) {
        if (!inBody(x, y)) continue;
        const v = (y - 6) / 28;
        const pat = patternAt(x, y);
        set(x, y, pat && v < 0.7 ? pat
          : v < 0.3 ? pal.light : v < 0.65 ? pal.base : pal.dark);
      }
    }
    for (let x = 28; x <= 76; x += 4) {
      disc(x, 34 + ((x / 4) % 2) * 2, 2.6, pal.accent);
    }
    const tentacles = 5 + Math.floor(patternPhase * 3);
    for (let i = 0; i < tentacles; i++) {
      const bx = 34 + i * (36 / Math.max(1, tentacles - 1));
      const len = 13 + ((i * 7 + Math.floor(spotSeed)) % 6);
      for (let j = 0; j < len; j++) {
        const x = bx + Math.sin(j / 3.4 + i * 1.7) * 2.4;
        const y = 35 + j;
        set(x, y, j % 4 === 3 ? pal.accentLight : pal.accentDark);
        set(x + 1, y, pal.accent);
      }
    }
    disc(44, 16, 3, pal.accentLight);
    disc(62, 12, 2.4, pal.accentLight);
  };

  /* ---------- rakit ---------- */
  drawTail();
  drawDorsal();
  if (shape === "kuda-laut") {
    drawSeahorse();
  } else if (shape === "tentakel") {
    drawJelly();
  } else {
    for (let x = Math.floor(x0); x <= x1; x++) {
      const h = halfAt(x);
      const c = centerAt(x);
      for (let y = Math.floor(c - h); y <= c + h; y++) {
        if (Math.abs(y - c) <= h) set(x, y, bodyColorAt(x, y));
      }
    }
    /* Garis lateral putus-putus aksen. */
    for (let x = Math.floor(x0 + 4); x < x1 - 12; x += 4) {
      set(x, centerAt(x) - 1, pal.accentLight);
      set(x + 1, centerAt(x) - 1, pal.accentLight);
    }
  }

  /* Sirip dada kipas aksen di atas badan. */
  if (shape !== "tentakel" && shape !== "kuda-laut" && shape !== "pari") {
    const px = def.eyeX - 15;
    const py = cy + 5;
    for (let i = 0; i < 8.5 * finScale; i++) {
      const x = px - i;
      const h = Math.sin((i / (8.5 * finScale)) * Math.PI * 0.8) * 4.6;
      finColumn(x, py - h * 0.3 + i * 0.32, py + h + i * 0.32,
        pal.accentLight, pal.accentDark);
    }
  }

  /* ---------- ciri khas bentuk ---------- */
  if (shape === "bertanduk") {
    for (const [hx, hy, len] of [[66, 15, 13], [56, 13, 10]] as const) {
      for (let i = 0; i < len; i++) {
        const x = hx - i * 0.72;
        const y = hy - i * 0.95;
        const w = Math.max(0.8, 3 - i * 0.2);
        for (let dy = -w; dy <= w; dy++) {
          set(x, y + dy, i > len - 3 ? pal.accentLight : pal.accentDark);
        }
      }
    }
  }
  if (shape === "mahkota" || iconic) {
    const cx0 = 57;
    const cy0 = cy - halfAt(67) - 1;
    for (let x = cx0; x <= cx0 + 20; x++) {
      const tooth = [1, 10, 19].some((o) => Math.abs(x - cx0 - o) <= 2);
      const top = tooth ? cy0 - 8 : cy0 - 3;
      for (let y = top; y <= cy0 + 2; y++) {
        set(x, y, y > cy0 ? "#c79a00" : "#ffd60a");
      }
    }
    disc(cx0 + 10, cy0 - 1, 2, pal.accent);
    disc(cx0 + 3, cy0, 1.4, "#ff5d8f");
    disc(cx0 + 17, cy0, 1.4, "#4cc9f0");
  }
  if (shape === "bercahaya") {
    /* Tangkai umpan + bola cahaya + titik glow di badan. */
    for (let i = 0; i <= 12; i++) {
      const x = 68 + i * 0.9;
      const y = cy - halfMax + 2 - Math.sin((i / 12) * Math.PI * 0.6) * 11;
      set(x, y, pal.deep);
      set(x, y + 1, pal.dark);
    }
    disc(80, cy - halfMax - 7, 4.6, "#fff7ae");
    disc(80, cy - halfMax - 7, 2.6, "#ffffff");
    for (let i = 0; i < 5; i++) {
      const x = x0 + 10 + i * 10 + patternPhase * 4;
      disc(x, cy + 4 + (i % 2) * 4, 1.9, "#fff7ae");
    }
  }
  if (shape === "berduri") {
    for (let i = 0; i < 6; i++) {
      const x = x0 + 8 + i * 8;
      const backY = centerAt(x) - halfAt(x);
      set(x, backY - 3, pal.accentLight);
      set(x - 1, backY - 1, pal.accent);
      set(x + 1, backY - 1, pal.accent);
      disc(x + 4, cy + (i % 2 ? 6 : -5), 1.7, pal.accent);
    }
  }
  if (mutation === "abyssal-quartz") {
    for (const [x, h] of [[38, 9], [48, 13], [58, 8]] as const) {
      const backY = centerAt(x) - halfAt(x);
      for (let i = 0; i < h; i++) {
        const w = Math.max(0.6, 2.6 - i * 0.24);
        for (let dx = -w; dx <= w; dx++) {
          set(x + dx, backY - i, i > h - 3 ? pal.accentLight : pal.accent);
        }
      }
    }
  }

  /* ---------- ciri khas nama spesies (redesign v2) ---------- */
  const idHas = (...words: string[]) =>
    words.some((w) => speciesId.includes(w));
  if (!specialShape) {
    const headTopY = cy - halfAt(def.eyeX - 4);
    /* Mahkota raja/ratu/sultan/dewa + tiara putri/dewi. */
    if (idHas("raja", "ratu", "sultan", "sovereign", "penguasa",
        "dewa", "primeval", "horizon-arbiter") && shape !== "mahkota") {
      const cx0 = def.eyeX - 13;
      for (let x = cx0; x <= cx0 + 16; x++) {
        const tooth = [1, 8, 15].some((o) => Math.abs(x - cx0 - o) <= 1.6);
        const top = headTopY - (tooth ? 7 : 3);
        for (let y = top; y <= headTopY + 1; y++) {
          set(x, y, y > headTopY - 1 ? "#c79a00" : "#ffd60a");
        }
      }
      disc(cx0 + 8, headTopY - 1, 1.6, pal.accent2);
    } else if (idHas("putri", "dewi", "goddess", "siren")) {
      for (let i = 0; i <= 12; i++) {
        const x = def.eyeX - 12 + i;
        const y = headTopY - 1 - Math.sin((i / 12) * Math.PI) * 3;
        set(x, y, "#ffd60a");
        if (i % 4 === 2) disc(x, y - 1.6, 1.3, pal.accent2);
      }
    }
    /* Halo + sayap serafim/malaikat/dewa. */
    if (idHas("seraph", "serafim", "angel", "malaikat", "dewa",
        "dewi", "goddess", "primeval")) {
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        set(def.eyeX - 5 + Math.cos(a) * 8,
          headTopY - 7 + Math.sin(a) * 2.4, "#ffe45c");
      }
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 15; i++) {
          const x = x0 + 16 - i * 0.9;
          const y = cy - 8 - i * 0.75 + dir * 2;
          const w = 3.4 * (1 - i / 15) + 0.8;
          for (let dy = -w; dy <= w; dy++) {
            set(x, y + dy, i > 10 ? pal.accentLight : "#ffffff");
          }
        }
      }
    }
    /* Tanduk + kumis naga/wyrm/leviathan. */
    if (idHas("naga", "wyrm", "leviathan", "drake") &&
        shape !== "bertanduk") {
      for (const [hx, len] of [[def.eyeX - 6, 11],
          [def.eyeX - 14, 8]] as const) {
        for (let i = 0; i < len; i++) {
          const x = hx - i * 0.7;
          const y = headTopY + 2 - i * 0.95;
          const w = Math.max(0.7, 2.4 - i * 0.18);
          for (let dy = -w; dy <= w; dy++) {
            set(x, y + dy, i > len - 3 ? pal.accentLight : pal.accentDark);
          }
        }
      }
    }
    /* Petir listrik/volt di badan. */
    if (idHas("listrik", "volt", "kilat")) {
      const bx = x0 + (x1 - x0) * 0.45;
      const bolt: [number, number][] = [
        [2, -11], [0, -4], [3, -4], [-1, 5], [1, 5], [-3, 12],
      ];
      for (let i = 0; i < bolt.length - 1; i++) {
        const [ax, ay] = bolt[i]!;
        const [bx2, by2] = bolt[i + 1]!;
        for (let j = 0; j <= 6; j++) {
          const x = bx + ax + (bx2 - ax) * (j / 6);
          const y = cy + ay + (by2 - ay) * (j / 6);
          set(x, y, "#ffe45c"); set(x + 1, y, "#ffd60a");
        }
      }
    }
    /* Bintang kosmik/nebula/galaksi/bintang/semesta. */
    if (idHas("kosmik", "nebula", "galaksi", "bintang", "semesta",
        "cosmos", "stardust", "debu-bintang")) {
      for (let i = 0; i < 9; i++) {
        const h = hashSeed(`${speciesId}:star:${i}`);
        const x = x0 + 6 + (h % Math.max(8, Math.floor(x1 - x0 - 16)));
        const y = cy - halfAt(x) + 3 +
          ((h >> 4) % Math.max(4, Math.floor(halfAt(x) * 1.4)));
        set(x, y, "#ffffff");
        set(x - 1, y, pal.accentLight); set(x + 1, y, pal.accentLight);
        set(x, y - 1, pal.accentLight); set(x, y + 1, pal.accentLight);
      }
    }
    /* Api/bara/surya/matahari/phoenix: ujung sirip menyala. */
    if (idHas("api", "bara", "surya", "matahari", "phoenix",
        "solar", "corona", "flare", "supernova")) {
      for (let i = 0; i < 7; i++) {
        const x = x0 + 10 + i * 8;
        const backY = centerAt(x) - halfAt(x);
        const fh = 4 + ((i * 3) % 4);
        for (let j = 0; j < fh; j++) {
          const w = Math.max(0.6, 2.2 - j * 0.4);
          for (let dx = -w; dx <= w; dx++) {
            set(x + dx + Math.sin(j / 2 + i) * 1.2, backY - 2 - j,
              j > fh - 2 ? "#ffd60a" : "#fb8500");
          }
        }
      }
    }
    /* Kilau cermin/perak/kaca: garis diagonal terang. */
    if (idHas("cermin", "perak", "kaca", "pantul", "mirror",
        "reflex", "specular")) {
      for (let i = 0; i < 22; i++) {
        const x = x0 + 12 + i * 2.2;
        const y = cy - halfAt(x) + 3 + i * 0.55;
        if (inBody(x, y)) { set(x, y, "#ffffff"); set(x + 1, y, "#e0fbff"); }
      }
    }
    /* Faset kristal/berlian/permata: segitiga terang. */
    if (idHas("kristal", "berlian", "permata", "quartz", "diamond",
        "prism", "facet", "geode")) {
      for (let i = 0; i < 6; i++) {
        const x = x0 + 12 + i * 9;
        const y = cy - 4 + (i % 2) * 7;
        disc(x, y, 2.2, "#ffffff");
        set(x, y - 3, pal.accentLight);
        set(x - 3, y + 2, pal.accentLight);
        set(x + 3, y + 2, pal.accentLight);
      }
    }
    /* Kabut/awan/langit: pita pucat melayang. */
    if (idHas("kabut", "awan", "langit", "mist", "haze", "fog",
        "cloud", "cirrus", "nimbus", "shroud", "phantom")) {
      for (let i = 0; i < 5; i++) {
        const x = x0 + 10 + i * 12 + patternPhase * 5;
        disc(x, cy - halfAt(x) + 4, 3.4, "#ffffff");
        disc(x + 4, cy + halfAt(x) - 4, 2.8, "#eef6ff");
      }
    }
    /* Koi: bercak besar dua warna. */
    if (idHas("koi")) {
      for (let i = 0; i < 4; i++) {
        const h = hashSeed(`${speciesId}:koi:${i}`);
        const x = x0 + 12 + (h % Math.max(8, Math.floor(x1 - x0 - 24)));
        const y = cy - 5 + ((h >> 3) % 10);
        disc(x, y, 4.6, i % 2 ? pal.accent2 : pal.accent);
        disc(x + 3, y + 2, 3, i % 2 ? pal.accent : pal.accent2);
      }
    }
    /* Jantung semesta + lubang hitam/gravitasi. */
    if (idHas("jantung", "heart")) {
      const hx = x0 + (x1 - x0) * 0.5;
      disc(hx - 2.4, cy - 2, 2.8, "#ff5d8f");
      disc(hx + 2.4, cy - 2, 2.8, "#ff5d8f");
      for (let j = 0; j < 6; j++) {
        const w = 4.4 - j * 0.75;
        for (let dx = -w; dx <= w; dx++) set(hx + dx, cy + j, "#ff5d8f");
      }
    }
    if (idHas("lubang-hitam", "gravitasi", "singularity", "void")) {
      const hx = x0 + (x1 - x0) * 0.5;
      disc(hx, cy, 5.4, pal.accent);
      disc(hx, cy, 3.6, "#000000");
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        set(hx + Math.cos(a) * 8, cy + Math.sin(a) * 3.4, pal.accentLight);
      }
    }
    /* Paus: garis perut. */
    if (idHas("paus", "whale")) {
      for (let i = 0; i < 5; i++) {
        const y = cy + 4 + i * 2.4;
        for (let x = x0 + 14; x < x1 - 14; x += 2) {
          if (inBody(x, y)) set(x, y, pal.dark);
        }
      }
    }
  }

  /* Insang melengkung + pipi. */
  if (shape !== "tentakel" && shape !== "kuda-laut") {
    const gx = def.eyeX - 9;
    for (let dy = -8; dy <= 8; dy++) {
      const x = gx + Math.round(Math.cos((dy / 8) * Math.PI * 0.5) * 2.4);
      if (inBody(x, def.eyeY + dy + 2)) {
        set(x, def.eyeY + dy + 2, pal.deep);
      }
    }
    disc(def.eyeX - 4, def.eyeY + 8, 2.1, "#ffb59e");
  }

  /* ---------- mata + mulut ---------- */
  const drawEye = (ex: number, ey: number) => {
    const r = 3.4 * eyeScale;
    disc(ex, ey, r + 0.7, "#ffffff");
    disc(ex, ey, r, pal.iris);
    disc(ex + 0.6, ey, r * 0.58, "#0b1026");
    disc(ex + 1.4, ey - 1.5, 1.15, "#ffffff");
    set(ex - 1.6, ey + 1.8, "#ffffff");
  };
  if (shape === "tentakel") {
    drawEye(44, 22);
    drawEye(60, 22);
    disc(37, 28, 2.6, "#ff9ebb");
    disc(67, 28, 2.6, "#ff9ebb");
    for (const [x, y] of [[49, 29], [51, 30], [53, 30], [55, 29]] as const) {
      set(x, y, pal.deep);
    }
  } else if (shape === "pari") {
    drawEye(def.eyeX - 6, def.eyeY);
    drawEye(def.eyeX + 5, def.eyeY - 1);
  } else {
    drawEye(def.eyeX, def.eyeY);
    /* Alis galak predator / bulu mata putri / bintang kosmik. */
    if (idHas("hiu", "toman", "gabus", "naga", "leviathan",
        "kakap", "kerapu")) {
      for (let i = 0; i < 7; i++) {
        set(def.eyeX - 4 + i, def.eyeY - 5 + Math.floor(i / 3), pal.deep);
        set(def.eyeX - 4 + i, def.eyeY - 4 + Math.floor(i / 3), pal.deep);
      }
    } else if (idHas("putri", "dewi", "goddess", "siren")) {
      for (const [dx, dy] of [[3, -3], [4, -2], [4, 0]] as const) {
        set(def.eyeX + dx, def.eyeY + dy, "#0b1026");
      }
    }
    if (idHas("kosmik", "nebula", "bintang")) {
      set(def.eyeX + 1, def.eyeY - 1, "#ffe45c");
    }
  }

  if (shape === "hiu") {
    /* Seringai bergigi. */
    for (let i = 0; i < 12; i++) {
      const x = def.eyeX + 2 + i;
      const y = def.eyeY + 8 + Math.sin((i / 12) * Math.PI) * 2.4;
      set(x, y, pal.deep);
      if (i % 3 === 1) { set(x, y + 1, "#ffffff"); set(x, y + 2, "#ffffff"); }
    }
    for (let i = 0; i < 3; i++) {
      const gx = def.eyeX - 8 - i * 4;
      for (let dy = -6; dy <= 6; dy++) set(gx, def.eyeY + dy + 2, pal.deep);
    }
  } else if (shape !== "tentakel" && shape !== "kuda-laut") {
    const mx = Math.min(84, x1 - 3);
    const my = cy + 3;
    set(mx, my, pal.deep);
    set(mx - 1, my + 1, pal.deep);
    set(mx - 2, my + 2, pal.deep);
    set(mx - 3, my + 2, pal.deep);
    if (shape === "berkumis") {
      disc(mx - 1, my + 1, 2.2, pal.accentLight);
    }
  }

  /* Kumis lele digambar sesudah outline supaya tetap tipis. */
  const whiskers: [number, number][] = [];
  if (shape === "berkumis") {
    for (const [dy0, len] of [[0, 15], [3, 12], [-3, 11]] as const) {
      for (let i = 0; i < len; i++) {
        whiskers.push([
          Math.min(86, x1 - 2) + i * 0.55,
          cy + 3 + dy0 + i * (dy0 >= 0 ? 0.62 : -0.3) +
            Math.sin(i / 3) * 1.2,
        ]);
      }
    }
  }

  /* ---------- outline mengikuti siluet ---------- */
  const filled = cells.map((c) => c !== null);
  for (let y = 0; y < FISH_H; y++) {
    for (let x = 0; x < FISH_W; x++) {
      if (!filled[y * FISH_W + x]) continue;
      const edge =
        x === 0 || !filled[y * FISH_W + x - 1] ||
        x === FISH_W - 1 || !filled[y * FISH_W + x + 1] ||
        y === 0 || !filled[(y - 1) * FISH_W + x] ||
        y === FISH_H - 1 || !filled[(y + 1) * FISH_W + x];
      if (edge) {
        cells[y * FISH_W + x] =
          mutation === "raksasa" ? "#e8590c" : pal.outline;
      }
    }
  }
  for (const [x, y] of whiskers) set(x, y, pal.accentDark);

  /* Kilau mutasi emas/kristal: bintang plus kecil. */
  if (mutation === "emas" || mutation === "kristal" ||
      mutation === "prismatic-mirror") {
    for (const [x, y] of [[34, 12], [62, 40], [50, 18]] as const) {
      set(x, y, "#ffffff");
      set(x - 2, y, "#fff3b0"); set(x + 2, y, "#fff3b0");
      set(x, y - 2, "#fff3b0"); set(x, y + 2, "#fff3b0");
      set(x - 1, y, "#ffffff"); set(x + 1, y, "#ffffff");
      set(x, y - 1, "#ffffff"); set(x, y + 1, "#ffffff");
    }
  }

  return { w: FISH_W, h: FISH_H, cells };
}

/* Hash piksel sprite (untuk tes keunikan 130 ikan). */
export function fishPixelHash(grid: FishPixelGrid): string {
  let h = 0x811c9dc5;
  for (const c of grid.cells) {
    const s = c ?? ".";
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  return (h >>> 0).toString(16);
}
