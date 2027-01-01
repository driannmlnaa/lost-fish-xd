import { useId } from "react";
import {
  AetherMantaArt, AstralSeraphArt, MistbornKrakenArt,
  ObsidianLeviathanArt, PrismLeviathanArt, SingularityWhaleArt,
  SolarisMegalodonArt,
} from "./LostFishArt";
import { FISH_H, FISH_W, fishPixelGrid } from "./fishPixel";
import type { FishShapeId, MutationId } from "../data/gameData";

/* Ikan digambar ulang 1 Jan 2027 (permintaan Andrian
   "remodel 130 ikan kecuali Forgotten, buat 130 ikan
   berbeda"): 123 ikan non-Forgotten jadi sprite pixel
   16-bit unik per spesies (generator murni di fishPixel.ts,
   dirender ke canvas sekali lalu di-cache sebagai gambar —
   Koleksi/panel tidak lagi membawa ribuan node SVG, jadi
   scroll dan animasi panel lebih smooth). 7 Forgotten/Lost
   zona 10-16 TIDAK diubah: ikon SVG vektor kiriman
   Andrian persis seperti sebelumnya (LostFishShape). */

/* Bintang kilau empat sisi di titik (cx, cy) sebesar r. */
function Sparkle({ cx, cy, r, fill, stroke }: {
  cx: number; cy: number; r: number; fill: string; stroke?: string;
}) {
  const w = r * 0.3;
  return (
    <path
      d={`M${cx} ${cy - r} L${cx + w} ${cy - w} L${cx + r} ${cy} L${cx + w} ${cy + w} L${cx} ${cy + r} L${cx - w} ${cy + w} L${cx - r} ${cy} L${cx - w} ${cy - w} Z`}
      fill={fill} stroke={stroke} strokeWidth={stroke ? 0.9 : undefined}
      strokeLinejoin="round" />
  );
}
/* Ikon Lost zona 10-16: SVG vektor persis file kiriman
   Andrian 7_Rare_Fish_Ultra-Detailed_SVG_Showcase_33_5wh6.html
   (viewBox 0 0 300 300, diskalakan 0,4 ke bingkai ikon 120
   di LostFishArt; path, gradasi, dan warna tidak diubah,
   ID gradasi/filter diberi awalan unik per render supaya
   tidak bentrok antar ikan di layar yang sama).
   Di game ikan menghadap kanan, jadi ikon dicerminkan sekali
   di dalam LostFishShape; prop flip membalikkannya lagi
   seperti ikan lain (minigame). ID spesies tetap
   "forgotten-<zona>" demi save lama. */
const LOST_ICON_IDS: ReadonlySet<string> = new Set([
  "forgotten-danau-obsidian",
  "forgotten-laut-awan",
  "forgotten-kepulauan-kabut-abadi",
  "forgotten-palung-matahari",
  "forgotten-samudra-cermin",
  "forgotten-gerbang-akhir-langit",
  "forgotten-inti-samudra-semesta",
]);

function LostIconArt({ speciesId, p }: {
  speciesId: string; p: string;
}) {
  switch (speciesId) {
    /* Zone 10 Obsidian Lake: Obsidian Leviathan */
    case "forgotten-danau-obsidian":
      return <ObsidianLeviathanArt p={p} />;
    /* Zone 11 Cloud Sea: Aether Manta */
    case "forgotten-laut-awan":
      return <AetherMantaArt p={p} />;
    /* Zone 12 Eternal Fog Isles: Mistborn Kraken */
    case "forgotten-kepulauan-kabut-abadi":
      return <MistbornKrakenArt p={p} />;
    /* Zone 13 Sun Trench: Solaris Megalodon */
    case "forgotten-palung-matahari":
      return <SolarisMegalodonArt p={p} />;
    /* Zone 14 Mirror Ocean: Prism Leviathan */
    case "forgotten-samudra-cermin":
      return <PrismLeviathanArt p={p} />;
    /* Zone 15 Sky End Gate: Astral Seraph */
    case "forgotten-gerbang-akhir-langit":
      return <AstralSeraphArt p={p} />;
    /* Zone 16 Universe Core Ocean: Singularity Whale */
    default:
      return <SingularityWhaleArt p={p} />;
  }
}

/* Lapisan mutasi di atas ikon Lost: salinan ikon ditintai
   (Albino diputihkan, Emas dikeemasan, Kristal di-es-kan)
   plus kilau; Raksasa membesarkan ikon + cincin oranye. */
const LOST_MUTATION_FILTER: Partial<Record<MutationId, string>> = {
  albino: "brightness(0) invert(1)",
  emas: "sepia(1) saturate(3.2) hue-rotate(4deg) brightness(1.12)",
  kristal: "hue-rotate(155deg) saturate(1.5) brightness(1.3)",
};

function LostFishShape({ speciesId, size, flip, mutation, animated }: {
  speciesId: string;
  size: number;
  flip: boolean;
  mutation: MutationId | null;
  animated: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const scale = mutation === "raksasa" ? 1.22 : 1;
  const transforms = [
    flip ? "scaleX(-1)" : "",
    scale !== 1 ? `scale(${scale})` : "",
  ].filter(Boolean).join(" ");
  const mutationFilter = mutation ? LOST_MUTATION_FILTER[mutation] : undefined;
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid meet"
      className={animated ? "anim-fish-undulate" : undefined}
      style={{
        ...(transforms ? { transform: transforms } : {}),
        filter: "drop-shadow(0 0 5px rgba(255,214,10,0.8)) drop-shadow(0 0 14px rgba(255,214,10,0.45)) drop-shadow(0 3px 5px rgba(0,0,0,0.5))",
      }} aria-hidden="true">
      {mutation === "raksasa" && (
        <ellipse cx="60" cy="60" rx="57" ry="52" fill="none"
          stroke="#ff9e6d" strokeWidth="3.4" opacity="0.95" />
      )}
      {/* Dicerminkan supaya menghadap kanan seperti ikan lain. */}
      <g transform="translate(120 0) scale(-1 1)">
        <LostIconArt speciesId={speciesId} p={uid} />
        {mutationFilter && (
          <g opacity="0.42" style={{ filter: mutationFilter }}>
            <LostIconArt speciesId={speciesId} p={`${uid}m`} />
          </g>
        )}
      </g>
      {(mutation === "emas" || mutation === "kristal") && (<>
        <Sparkle cx={26} cy={22} r={7} fill="#fff3b0" stroke="#c79a00" />
        <Sparkle cx={94} cy={88} r={6} fill="#ffffff" stroke="#c79a00" />
        <Sparkle cx={66} cy={14} r={4.6} fill="#fffbe6" stroke="#c79a00" />
      </>)}
      <g className="anim-iconic-sparkle">
        <Sparkle cx={14} cy={16} r={5.5} fill="#ffe45c" stroke="#000000" />
        <Sparkle cx={106} cy={98} r={5} fill="#ffffff" stroke="#c79a00" />
      </g>
      <g className="anim-iconic-sparkle anim-iconic-sparkle-late">
        <Sparkle cx={104} cy={14} r={4.6} fill="#fff06a" stroke="#000000" />
        <Sparkle cx={16} cy={102} r={4.6} fill="#ffe45c" stroke="#000000" />
      </g>
    </svg>
  );
}

/* Cache sprite pixel per spesies+warna+bentuk+mutasi:
   digambar sekali ke canvas 88x52 lalu dipakai ulang di
   semua layar (Koleksi, tangkapan, minigame, akuarium). */
const spriteCache = new Map<string, string>();

function fishSpriteUrl(
  speciesId: string, color: string, shape: FishShapeId,
  mutation: MutationId | null, iconic: boolean,
): string | null {
  const key = `${speciesId}|${color}|${shape}|${mutation ?? ""}|${iconic ? 1 : 0}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;
  const grid = fishPixelGrid({ speciesId, color, shape, mutation, iconic });
  const canvas = document.createElement("canvas");
  canvas.width = FISH_W;
  canvas.height = FISH_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  for (let y = 0; y < FISH_H; y++) {
    for (let x = 0; x < FISH_W; x++) {
      const c = grid.cells[y * FISH_W + x];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const url = canvas.toDataURL("image/png");
  spriteCache.set(key, url);
  return url;
}

export function FishShape({
  color, size = 40, flip = false, shape = "standar", mutation = null,
  speciesId = null, animated = false, shiny = false,
}: {
  color: string;
  size?: number;
  flip?: boolean;
  shape?: FishShapeId;
  mutation?: MutationId | null;
  /* ID spesies menentukan sprite pixel uniknya; tanpa ini
     diturunkan dari warna+bentuk supaya tetap bervariasi. */
  speciesId?: string | null;
  /* Badan meliuk halus (adegan, akuarium, tangkapan,
     minigame). Koleksi statis demi performa. */
  animated?: boolean;
  /* Kilau Iconic kuning-hitam; ikan Lost otomatis dari
     ID-nya dan digambar ikon SVG vektornya sendiri. */
  shiny?: boolean;
}) {
  if (speciesId && LOST_ICON_IDS.has(speciesId)) {
    return <LostFishShape speciesId={speciesId} size={size}
      flip={flip} mutation={mutation} animated={animated} />;
  }
  const iconic = shiny || (speciesId?.startsWith("forgotten-") ?? false);
  const seed = speciesId ?? `${shape}:${color}`;
  const url = fishSpriteUrl(seed, color, shape, mutation, iconic);
  const scale = mutation === "raksasa" ? 1.22 : 1;
  const transforms = [
    flip ? "scaleX(-1)" : "",
    scale !== 1 ? `scale(${scale})` : "",
  ].filter(Boolean).join(" ");
  return (
    <span aria-hidden="true"
      className="relative inline-block shrink-0"
      style={{
        width: size, height: size * (FISH_H / FISH_W),
        lineHeight: 0,
        ...(transforms ? { transform: transforms } : {}),
      }}>
      {url && (
        <img src={url} alt="" draggable={false}
          width={size} height={size * (FISH_H / FISH_W)}
          className={animated ? "anim-fish-undulate" : undefined}
          style={{
            display: "block",
            imageRendering: "pixelated",
            ...(iconic ? {
              filter: "drop-shadow(0 0 5px rgba(255,214,10,0.95)) drop-shadow(0 0 15px rgba(255,214,10,0.6)) drop-shadow(0 3px 5px rgba(0,0,0,0.55))",
            } : {}),
          }} />
      )}
    </span>
  );
}
