import { useId } from "react";
import { patternForSpecies } from "../data/art";
import type { FishShapeId, MutationId } from "../data/gameData";

/* Bahasa visual ikan (Giliran 9, ART.md): 20 siluet dasar,
   gradasi terang-gelap mengikuti arah cahaya global (terang
   dari kanan atas, gelap ke kiri bawah), pola sisik/garis/
   totol/belang deterministik per spesies, dan ekor + sirip
   bergerak terpisah dari badan saat `animated`.
   Mutasi = lapisan di atas siluet spesiesnya: Albino pucat
   bermata merah muda, Emas berkilau, Kristal berfaset,
   Raksasa membesar berbingkai. */

const BODY: Record<FishShapeId, string> = {
  standar: "M6 31 Q38 4 68 14 Q88 21 94 31 Q88 41 68 48 Q38 58 6 31 Z",
  panjang: "M2 31 Q34 16 70 20 Q90 23 97 31 Q90 39 70 42 Q34 46 2 31 Z",
  bulat: "M14 31 Q30 2 62 6 Q90 10 95 31 Q90 52 62 56 Q30 60 14 31 Z",
  "sirip-besar": "M8 31 Q40 6 68 14 Q88 21 94 31 Q88 41 68 48 Q40 56 8 31 Z",
  "ekor-panjang": "M16 31 Q44 8 70 15 Q88 21 94 31 Q88 41 70 47 Q44 54 16 31 Z",
  bertanduk: "M8 34 Q38 8 66 16 Q86 22 94 33 Q86 44 66 49 Q38 57 8 34 Z",
  pipih: "M4 31 Q36 12 66 16 Q90 20 97 31 Q90 42 66 46 Q36 50 4 31 Z",
  segitiga: "M10 31 L62 10 Q88 18 96 31 Q88 44 62 52 Z",
  berduri: "M8 31 Q36 6 64 13 Q86 19 94 31 Q86 43 64 49 Q36 56 8 31 Z",
  bercahaya: "M8 31 Q38 7 67 14 Q87 21 94 31 Q87 41 67 48 Q38 55 8 31 Z",
  berkumis: "M8 31 Q36 8 66 14 Q88 20 95 31 Q88 42 66 48 Q36 54 8 31 Z",
  belut: "M0 36 Q22 18 44 30 Q66 42 84 26 Q93 18 98 24 Q96 34 86 38 Q64 52 42 40 Q20 28 2 44 Z",
  pari: "M14 31 Q40 6 74 12 Q96 17 98 31 Q96 45 74 50 Q40 56 14 31 Z",
  hiu: "M10 32 Q42 12 72 18 Q90 22 98 32 Q90 40 70 44 Q40 48 10 32 Z",
  torpedo: "M12 31 Q44 14 74 20 Q92 24 98 31 Q92 38 74 42 Q44 48 12 31 Z",
  "kuda-laut": "M58 6 Q76 2 82 14 Q86 24 76 28 Q64 32 66 42 Q68 52 56 54 Q44 56 42 46 Q40 38 48 36 Q54 34 54 40 Q54 46 60 44 Q64 42 60 34 Q54 22 58 6 Z",
  tentakel: "M34 34 Q30 8 58 4 Q88 8 84 34 Q72 40 58 38 Q44 40 34 34 Z",
  kapak: "M26 31 Q34 2 64 4 Q90 8 94 31 Q90 54 64 58 Q34 60 26 31 Z",
  layar: "M8 34 Q38 14 66 18 Q88 22 95 34 Q88 44 66 49 Q38 54 8 34 Z",
  mahkota: "M8 33 Q38 10 66 16 Q88 21 95 33 Q88 44 66 49 Q38 55 8 33 Z",
};

/* Ekor terpisah supaya bisa mengibas sendiri (nomor 43). */
const TAIL: Record<FishShapeId, string> = {
  standar: "M10 31 L-2 14 Q4 31 -2 48 Z",
  panjang: "M8 31 L-4 20 Q1 31 -4 42 Z",
  bulat: "M18 31 L4 16 Q10 31 4 46 Z",
  "sirip-besar": "M12 31 L-4 8 Q2 31 -4 54 Z",
  "ekor-panjang": "M20 31 Q2 14 -6 2 Q8 10 14 24 Q6 30 -8 34 Q6 38 14 38 Q8 50 -4 60 Q4 48 20 31 Z",
  bertanduk: "M12 33 L0 18 Q6 33 0 48 Z",
  pipih: "M8 31 L-6 22 Q0 31 -6 40 Z",
  segitiga: "M14 31 L0 14 L10 31 L0 48 Z",
  berduri: "M12 31 L0 16 L6 31 L0 46 Z",
  bercahaya: "M12 31 L0 15 Q6 31 0 47 Z",
  berkumis: "M12 31 L0 15 Q6 31 0 47 Z",
  belut: "M4 38 Q-6 30 -8 20 Q2 26 8 34 Z",
  pari: "M16 34 Q2 44 -8 58 Q4 50 18 40 Z",
  hiu: "M14 32 L0 10 Q8 28 6 32 Q8 38 0 52 Z",
  torpedo: "M14 31 L0 14 L6 31 L0 48 Z",
  "kuda-laut": "M48 38 Q38 44 40 52 Q44 60 54 58 Q46 52 50 44 Z",
  tentakel: "M40 36 Q36 50 42 60 Q46 48 46 38 Z M56 38 Q54 52 58 62 Q62 50 62 38 Z M72 36 Q72 50 78 58 Q80 46 78 36 Z",
  kapak: "M28 31 L14 20 Q20 31 14 42 Z",
  layar: "M12 34 L0 20 Q6 34 0 48 Z",
  mahkota: "M12 33 L0 18 Q6 33 0 48 Z",
};

/* Sirip punggung/perut/samping, bergerak terpisah dari ekor. */
function Fins({ shape, color }: { shape: FishShapeId; color: string }) {
  switch (shape) {
    case "panjang":
      return <path d="M44 20 Q54 12 64 18 Q54 24 44 20 Z" fill={color} opacity="0.8" />;
    case "bulat":
      return (<>
        <path d="M42 12 Q54 0 66 8 Q54 16 42 12 Z" fill={color} opacity="0.8" />
        <path d="M46 48 Q56 58 66 52 Q56 44 46 48 Z" fill={color} opacity="0.7" />
      </>);
    case "sirip-besar":
      return (<>
        <path d="M36 14 Q50 -4 68 8 Q52 20 36 14 Z" fill={color} opacity="0.85" />
        <path d="M40 47 Q54 62 70 52 Q54 40 40 47 Z" fill={color} opacity="0.75" />
      </>);
    case "ekor-panjang":
      return <path d="M44 15 Q56 4 68 12 Q56 20 44 15 Z" fill={color} opacity="0.8" />;
    case "bertanduk":
      return (<>
        <path d="M70 16 Q76 2 88 0 Q82 12 78 20 Z" fill={color} />
        <path d="M58 13 Q60 0 70 -2 Q68 10 66 17 Z" fill={color} opacity="0.85" transform="translate(0 3)" />
        <path d="M40 15 Q50 5 60 12 Q50 19 40 15 Z" fill={color} opacity="0.8" />
      </>);
    case "pipih":
      return (<>
        <path d="M30 17 Q52 4 76 14 Q52 22 30 17 Z" fill={color} opacity="0.55" />
        <path d="M30 45 Q52 58 76 48 Q52 40 30 45 Z" fill={color} opacity="0.55" />
      </>);
    case "segitiga":
      return <path d="M44 16 L58 2 L62 18 Z" fill={color} opacity="0.85" />;
    case "berduri":
      return (<>
        <path d="M30 13 L36 0 L42 11 L50 0 L54 12 L64 3 L64 15 Q46 8 30 13 Z" fill={color} opacity="0.9" />
        <path d="M42 47 L50 58 L56 46 Z" fill={color} opacity="0.75" />
      </>);
    case "bercahaya":
      return (<>
        <circle cx="34" cy="24" r="3" fill="#fff" opacity="0.9" />
        <circle cx="48" cy="36" r="2.4" fill="#fff" opacity="0.8" />
        <circle cx="58" cy="22" r="2" fill="#fff" opacity="0.85" />
        <circle cx="70" cy="40" r="2.6" fill="#fff" opacity="0.75" />
        <path d="M78 16 Q84 4 94 4" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="95" cy="4" r="4" fill="#fff7ae" />
      </>);
    case "berkumis":
      return (<>
        <path d="M88 34 Q100 38 104 46" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M86 38 Q96 46 98 54" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85" />
        <path d="M40 14 Q52 4 62 11 Q52 18 40 14 Z" fill={color} opacity="0.8" />
      </>);
    case "belut":
      return <path d="M30 26 Q48 16 66 26 Q48 30 30 26 Z" fill={color} opacity="0.65" />;
    case "pari":
      return (<>
        <path d="M30 22 Q52 10 78 16 Q54 24 30 22 Z" fill="#ffffff" opacity="0.28" />
        <circle cx="72" cy="24" r="2.2" fill="rgba(0,0,0,0.35)" />
      </>);
    case "hiu":
      return (<>
        <path d="M42 18 L54 0 L60 20 Z" fill={color} opacity="0.95" />
        <path d="M48 42 L58 56 L64 42 Z" fill={color} opacity="0.85" />
        <path d="M66 22 Q70 32 66 42 M72 23 Q76 32 72 41" stroke="rgba(0,0,0,0.3)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>);
    case "torpedo":
      return (<>
        <path d="M46 18 L56 6 L60 20 Z" fill={color} opacity="0.9" />
        <path d="M24 24 L30 18 L32 26 Z M24 38 L30 44 L32 36 Z" fill={color} opacity="0.8" />
      </>);
    case "kuda-laut":
      return (<>
        <path d="M56 24 Q42 18 38 28 Q48 34 56 30 Z" fill={color} opacity="0.75" />
        <path d="M62 8 L58 0 L66 4 L68 -3 L72 5 L78 0 L76 9 Z" fill={color} opacity="0.9" />
        <path d="M80 16 Q92 18 94 22 Q86 26 78 22 Z" fill={color} opacity="0.85" />
      </>);
    case "tentakel":
      return (<>
        <path d="M44 20 Q58 10 74 20" stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.45" strokeLinecap="round" />
        <circle cx="50" cy="26" r="3" fill="#ffffff" opacity="0.5" />
        <circle cx="68" cy="24" r="2.4" fill="#ffffff" opacity="0.45" />
      </>);
    case "kapak":
      return (<>
        <path d="M44 8 Q58 -2 72 6 Q58 12 44 8 Z" fill={color} opacity="0.8" />
        <path d="M46 54 Q58 62 70 54 Q58 48 46 54 Z" fill={color} opacity="0.7" />
      </>);
    case "layar":
      return (<>
        <path d="M26 20 Q34 -6 62 2 Q56 14 52 22 Q38 16 26 20 Z" fill={color} opacity="0.88" />
        <path d="M34 12 Q40 2 52 6 M42 16 Q46 6 56 9" stroke="rgba(255,255,255,0.5)" strokeWidth="2" fill="none" />
      </>);
    case "mahkota":
      return (<>
        <path d="M62 14 L60 2 L68 10 L72 0 L78 10 L84 2 L84 16 Q72 10 62 14 Z" fill="#ffc93c" opacity="0.95" />
        <path d="M38 14 Q50 4 60 12 Q50 18 38 14 Z" fill={color} opacity="0.8" />
      </>);
    default:
      return (<>
        <path d="M40 16 Q50 4 62 12 Q52 20 40 16 Z" fill={color} opacity="0.8" />
        <path d="M48 44 Q56 54 66 48 Q56 40 48 44 Z" fill={color} opacity="0.7" />
      </>);
  }
}

const EYE: Partial<Record<FishShapeId, [number, number]>> = {
  pari: [82, 27], belut: [88, 27], "kuda-laut": [72, 15],
  tentakel: [70, 27], kapak: [76, 26], hiu: [84, 27],
};

/* Campur warna hex ke putih (t>0) atau hitam (t<0). */
function shade(hex: string, t: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1]!, 16);
  const mix = (c: number) => Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

/* Pola per spesies, terpotong bentuk badan (clipPath). */
function Pattern({ speciesId }: { speciesId: string }) {
  const p = patternForSpecies(speciesId);
  const dark = `rgba(4,32,44,${(p.strength * 0.55).toFixed(2)})`;
  const light = `rgba(255,255,255,${(p.strength * 0.5).toFixed(2)})`;
  const off = p.phase * 14;
  if (p.kind === "garis") {
    return (<g fill="none" stroke={dark} strokeWidth="5" strokeLinecap="round">
      {Array.from({ length: p.count }, (_, i) => {
        const x = 18 + off + i * (62 / Math.max(1, p.count - 1 || 1));
        return <path key={i} d={`M${x} 8 Q${x + 7} 31 ${x} 54`} />;
      })}
    </g>);
  }
  if (p.kind === "belang") {
    return (<g>
      {Array.from({ length: p.count }, (_, i) => {
        const y = 14 + p.phase * 8 + i * (34 / Math.max(1, p.count - 1 || 1));
        return <path key={i} d={`M6 ${y} Q50 ${y - 6} 96 ${y}`} stroke={i % 2 ? light : dark} strokeWidth="4.5" fill="none" strokeLinecap="round" />;
      })}
    </g>);
  }
  if (p.kind === "totol") {
    return (<g>
      {Array.from({ length: p.count * 2 }, (_, i) => {
        const x = 20 + ((i * 37 + off * 3) % 62);
        const y = 16 + ((i * 23 + p.phase * 20) % 30);
        return <circle key={i} cx={x} cy={y} r={3.4 + (i % 3)} fill={i % 3 === 0 ? light : dark} />;
      })}
    </g>);
  }
  if (p.kind === "bintik-halus") {
    return (<g>
      {Array.from({ length: p.count * 5 }, (_, i) => {
        const x = 14 + ((i * 17 + off * 2) % 72);
        const y = 12 + ((i * 11 + p.phase * 16) % 38);
        return <circle key={i} cx={x} cy={y} r="1.7" fill={i % 2 ? light : dark} />;
      })}
    </g>);
  }
  /* sisik: baris lengkung tumpang tindih */
  return (<g fill="none" stroke={dark} strokeWidth="2">
    {Array.from({ length: 3 }, (_, row) =>
      Array.from({ length: p.count + 2 }, (_, i) => {
        const x = 16 + off + i * 11 + (row % 2) * 5;
        const y = 18 + row * 11;
        return <path key={`${row}-${i}`} d={`M${x} ${y} Q${x + 6} ${y + 7} ${x + 12} ${y}`} />;
      }))}
  </g>);
}

function MutationOverlay({ mutation, shape }: { mutation: MutationId; shape: FishShapeId }) {
  if (mutation === "albino") {
    return <path d={BODY[shape]} fill="#ffffff" opacity="0.62" />;
  }
  if (mutation === "emas") {
    return (<>
      <path d={BODY[shape]} fill="#ffd700" opacity="0.62" />
      <path d="M30 12 l2.2 5 5 2.2 -5 2.2 -2.2 5 -2.2 -5 -5 -2.2 5 -2.2 Z" fill="#fff3b0" />
      <path d="M66 40 l1.8 4 4 1.8 -4 1.8 -1.8 4 -1.8 -4 -4 -1.8 4 -1.8 Z" fill="#fff3b0" />
    </>);
  }
  if (mutation === "kristal") {
    return (<>
      <path d={BODY[shape]} fill="#a5f3fc" opacity="0.45" />
      <path d="M28 18 L48 31 L30 46 M48 31 L72 20 M48 31 L70 44 M48 31 L50 14" stroke="#e0fbff" strokeWidth="2" fill="none" opacity="0.9" />
    </>);
  }
  /* raksasa: bingkai tebal, badannya sendiri diperbesar pemanggil */
  return <path d={BODY[shape]} fill="none" stroke="#ff9e6d" strokeWidth="3.5" opacity="0.95" />;
}

export function FishShape({
  color, size = 40, flip = false, shape = "standar", mutation = null,
  speciesId = null, animated = false,
}: {
  color: string;
  size?: number;
  flip?: boolean;
  shape?: FishShapeId;
  mutation?: MutationId | null;
  /* ID spesies untuk pola deterministik; tanpa ini pola
     diturunkan dari warna+bentuk supaya tetap bervariasi. */
  speciesId?: string | null;
  /* Ekor/sirip bergerak + badan meliuk (adegan, akuarium,
     tangkapan, minigame). Koleksi statis demi performa. */
  animated?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `fg${uid}`;
  const clipId = `fc${uid}`;
  const scale = mutation === "raksasa" ? 1.22 : 1;
  const transforms = [
    flip ? "scaleX(-1)" : "",
    scale !== 1 ? `scale(${scale})` : "",
  ].filter(Boolean).join(" ");
  const [eyeX, eyeY] = EYE[shape] ?? [78, 26];
  return (
    <svg width={size} height={size * 0.62} viewBox="-8 -4 112 70"
      className={animated ? "anim-fish-undulate" : undefined}
      style={transforms ? { transform: transforms } : undefined} aria-hidden="true">
      <defs>
        {/* Cahaya global dari kanan atas: terang di punggung
            kanan, gelap di perut kiri (nomor 1 + 6). */}
        <linearGradient id={gradId} x1="1" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor={shade(color, 0.48)} />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={shade(color, -0.38)} />
        </linearGradient>
        <clipPath id={clipId}><path d={BODY[shape]} /></clipPath>
      </defs>
      <g className={animated ? "anim-tail" : undefined}
        style={{ transformOrigin: "16px 31px" }}>
        <path d={TAIL[shape]} fill={shade(color, -0.12)} opacity="0.82" />
      </g>
      {/* Garis tepi cokelat tipis (Giliran D): ikan tetap
          trofi berwarna penuh dan terbaca di air zona mana
          pun, termasuk kabut dan air pucat. */}
      <path d={BODY[shape]} fill={`url(#${gradId})`}
        stroke="rgba(61,42,20,0.45)" strokeWidth="1.6" strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`}>
        <Pattern speciesId={speciesId ?? `${shape}:${color}`} />
        {/* kilau punggung mengikuti cahaya */}
        <ellipse cx="62" cy="15" rx="26" ry="7" fill="#ffffff" opacity="0.22" />
      </g>
      <g className={animated ? "anim-fin" : undefined}
        style={{ transformOrigin: "48px 30px" }}>
        <Fins shape={shape} color={color} />
      </g>
      {mutation && <MutationOverlay mutation={mutation} shape={shape} />}
      <circle cx={eyeX} cy={eyeY} r="4.5" fill={mutation === "albino" ? "#e75480" : "#06232e"} />
      <circle cx={eyeX + 1.5} cy={eyeY - 1.5} r="1.6" fill="#fff" />
      <path d="M62 18 Q68 31 62 44" stroke="rgba(0,0,0,0.18)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
