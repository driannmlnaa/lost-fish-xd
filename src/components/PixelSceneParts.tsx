import type { PetRoleId } from "../data/systems";
import { PetShape } from "./PetShape";

/* ============================================================
   Pixel Harbor — bagian adegan bersama (V3): primitif voxel,
   pemancing chibi yang sama di semua zona, joran+senar+
   pelampung, dan lapisan cuaca tipis. Diekstrak apa adanya
   dari Beranda zona 1 (V1/V2) supaya karakter tidak berubah
   antar zona; yang membedakan zona adalah langit, siluet,
   landmark, dermaga, dasar air, dan efeknya (ZoneScenes).
   Kanvas acuan 941x1672, posisi persen sama di semua zona.
   ============================================================ */

/* --- util warna voxel: atas +20%, depan asli, samping -30% --- */
export function shade(hex: string, pct: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(
    pct >= 0 ? v + (255 - v) * pct : v * (1 + pct))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
/* Variasi antarblok ±6% deterministik (bukan acak render). */
export const vary = (i: number) => ((i * 37) % 13 - 6) / 100;

/* Satu blok voxel: muka depan, sisi atas terang, sisi kanan
   gelap. Kedalaman d digeser ke kanan-atas. V6 tekstur:
   bintik per blok deterministik (terang kiri-atas, gelap
   kanan-bawah), garis tepi atas terang, AO bawah, dan
   gradasi sisi kanan dua tingkat supaya tidak datar. */
export function Voxel({ x, y, w, h, d = 10, color, i = 0 }: {
  x: number; y: number; w: number; h: number; d?: number;
  color: string; i?: number;
}) {
  const c = shade(color, vary(i));
  const cell = Math.max(14, Math.min(30, w / 4));
  const cols = Math.max(1, Math.floor(w / cell));
  const rows = Math.max(1, Math.floor(h / cell));
  return (
    <g>
      <polygon points={`${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}`}
        fill={shade(color, 0.2 + vary(i))} />
      <polygon points={`${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`}
        fill={shade(color, -0.3 + vary(i))} />
      <polygon points={`${x + w},${y + h * 0.55} ${x + w + d},${y + h * 0.55 - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`}
        fill={shade(color, -0.42 + vary(i))} />
      <rect x={x} y={y} width={w} height={h} fill={c} />
      {Array.from({ length: cols * rows }, (_, k) => {
        const cx = x + (k % cols) * cell;
        const cy = y + Math.floor(k / cols) * cell;
        const v = vary(i * 7 + k * 3);
        return (
          <rect key={k} x={cx + cell * 0.18} y={cy + cell * 0.18}
            width={cell * 0.64} height={cell * 0.64}
            fill={shade(color, v + (v > 0 ? 0.1 : -0.1))} opacity="0.55" />
        );
      })}
      <rect x={x} y={y} width={w} height={Math.max(4, h * 0.06)}
        fill={shade(color, 0.28)} opacity="0.8" />
      <rect x={x} y={y + h - Math.max(5, h * 0.09)} width={w}
        height={Math.max(5, h * 0.09)} fill="rgba(6,16,48,0.35)" />
      <rect x={x + w - Math.max(4, w * 0.05)} y={y}
        width={Math.max(4, w * 0.05)} height={h}
        fill="rgba(6,16,48,0.28)" />
    </g>
  );
}

/* Kubus voxel character: muka depan asli, sisi atas lebih
   terang, sisi kanan lebih gelap, outline gelap tegas di
   siluet. Dipakai membangun pemancing chibi dari blok
   berlapis (kepala, badan, ransel, sarung, ember), bukan
   bentuk datar sekali gambar. */
export function VBox({ x, y, w, h, d = 14, color, outline = "#1b2250", ow = 5 }: {
  x: number; y: number; w: number; h: number; d?: number;
  color: string; outline?: string; ow?: number;
}) {
  return (
    <g stroke={outline} strokeWidth={ow} strokeLinejoin="round">
      <polygon points={`${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}`}
        fill={shade(color, 0.22)} />
      <polygon points={`${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`}
        fill={shade(color, -0.3)} />
      <rect x={x} y={y} width={w} height={h} fill={color} />
    </g>
  );
}

/* Lengan/kaki voxel: ruas tebal beroutline dengan garis
   terang di sisi atas, ujung kotak (bukan membulat). */
function Limb({ d, color, w = 26 }: { d: string; color: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="square" strokeLinejoin="round">
      <path d={d} stroke="#1b2250" strokeWidth={w + 9} />
      <path d={d} stroke={color} strokeWidth={w} />
      <path d={d} stroke={shade(color, 0.25)} strokeWidth={Math.max(4, w * 0.32)}
        transform="translate(-3 -5)" opacity="0.8" />
    </g>
  );
}

/* Gugus blok piksel (daun, awan, karang): pola baris [dx,lebar]
   dalam satuan blok s. */
export function Cluster({ x, y, s, color, rows, top }: {
  x: number; y: number; s: number; color: string;
  rows: [number, number][]; top?: string;
}) {
  /* V6: tiap baris dipecah per sel blok dengan variasi warna
     sendiri; baris atas lebih terang, baris bawah dan sel
     paling kanan lebih gelap (sisi samping), jadi gugus
     daun/awan/karang terbaca bertekstur, bukan pita datar. */
  return (
    <g>
      {rows.map(([dx, w], r) => (
        <g key={r}>
          {Array.from({ length: w }, (_, c) => (
            <rect key={c} x={x + (dx + c) * s} y={y + r * s}
              width={s} height={s}
              fill={shade(color,
                vary(r * 11 + dx * 3 + c * 5) +
                (r === 0 ? 0.16 : r === rows.length - 1 ? -0.14 : 0) +
                (c === w - 1 ? -0.12 : c === 0 ? 0.05 : 0))} />
          ))}
        </g>
      ))}
      {top && rows[0] && (
        <rect x={x + rows[0][0] * s} y={y - s * 0.35}
          width={rows[0][1] * s} height={s * 0.35} fill={top} />
      )}
    </g>
  );
}

export function Tree({ x, y, s, dark = false }: {
  x: number; y: number; s: number; dark?: boolean;
}) {
  const leaf = dark ? "#1d6b3a" : "#2e9e4f";
  return (
    <g>
      <ellipse cx={x + s * 2} cy={y + s * 5.1} rx={s * 2.1} ry={s * 0.42}
        fill="rgba(10,16,52,0.35)" />
      <rect x={x + s * 1.7} y={y + s * 3.4} width={s * 0.6} height={s * 1.7}
        fill="#6b3d22" />
      <rect x={x + s * 1.78} y={y + s * 3.5} width={s * 0.14} height={s * 1.5}
        fill="#8a5a3a" />
      <rect x={x + s * 2.12} y={y + s * 3.5} width={s * 0.14} height={s * 1.5}
        fill="#4a2a16" />
      <polygon points={`${x + s * 1.7},${y + s * 5.1} ${x + s * 1.3},${y + s * 5.35} ${x + s * 2.7},${y + s * 5.35} ${x + s * 2.3},${y + s * 5.1}`}
        fill="#54301e" />
      <Cluster x={x} y={y} s={s} color={leaf} top="#7ee787"
        rows={[[1, 2], [0, 4], [0, 4], [1, 2]]} />
      <rect x={x + s * 0.4} y={y + s * 1.2} width={s * 0.7} height={s * 0.7} fill="#7ee787" opacity="0.8" />
      <rect x={x + s * 2.2} y={y + s * 0.4} width={s * 0.7} height={s * 0.7} fill="#a7f3b0" opacity="0.8" />
      <rect x={x + s * 1.2} y={y + s * 2.4} width={s * 0.8} height={s * 0.7} fill="rgba(10,40,24,0.45)" />
      <rect x={x + s * 3} y={y + s * 2.6} width={s * 0.7} height={s * 0.7} fill="rgba(10,40,24,0.4)" />
      <rect x={x + s * 3.4} y={y + s} width={s * 0.6} height={s * 2}
        fill="rgba(255,190,110,0.5)" />
      {/* bintik voxel daun: terang di atas, gelap di bawah */}
      <rect x={x + s * 1.5} y={y + s * 0.3} width={s * 0.5} height={s * 0.5} fill="#a7f3b0" opacity="0.85" />
      <rect x={x + s * 0.6} y={y + s * 1.9} width={s * 0.5} height={s * 0.5} fill="rgba(10,40,24,0.5)" />
      <rect x={x + s * 2.6} y={y + s * 1.7} width={s * 0.5} height={s * 0.5} fill="#7ee787" opacity="0.75" />
      <rect x={x + s * 1.8} y={y + s * 3} width={s * 0.5} height={s * 0.5} fill="rgba(10,40,24,0.45)" />
      <rect x={x + s * 1.85} y={y + s * 3.6} width={s * 0.3} height={s * 1.4} fill="rgba(255,190,110,0.45)" />
    </g>
  );
}

/* Ikan piksel bawah air: badan berblok, ekor bertingkat,
   sirip, mata, garis corak; bayangan di dasar dekatnya. */
export function PixelFish({ x, y, s, color, accent, flip = false, cls = "", delay = "0s", shadow = true }: {
  x: number; y: number; s: number; color: string; accent: string;
  flip?: boolean; cls?: string; delay?: string; shadow?: boolean;
}) {
  return (
    <g className={cls} style={{ animationDelay: delay }}>
      {shadow && (
        <ellipse cx={x + s * 3.4} cy={y + s * 4.6} rx={s * 3} ry={s * 0.55}
          fill="rgba(1,20,52,0.4)" />
      )}
      <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
        <polygon points="-2.2,0.2 -3.4,-1.2 -3.4,1.8 -2.2,1.2" fill={shade(color, -0.18)}
          className={cls ? "anim-ph-tail" : undefined} />
        <polygon points="0.6,-1.1 2,-2 2.8,-1" fill={accent} />
        <rect x="-2.2" y="-1" width="5.4" height="2.6" rx="0.9" fill={color} />
        <rect x="-2.2" y="-1" width="5.4" height="0.8" rx="0.4" fill={shade(color, 0.22)} />
        <rect x="-0.6" y="-1" width="0.9" height="2.6" fill={accent} opacity="0.85" />
        <rect x="1.3" y="-1" width="0.9" height="2.6" fill={accent} opacity="0.85" />
        <polygon points="0.4,1.5 1.6,2.5 2.2,1.5" fill={accent} />
        {/* sisik voxel V6: baris lengkung sisik + perut terang
            + punggung gelap, bukan badan polos */}
        <rect x="-2.2" y="0.9" width="5.4" height="0.7" rx="0.35"
          fill={shade(color, 0.3)} opacity="0.65" />
        <path d="M-1.8 -0.5 q0.5 0.55 0 1.1 M-0.9 -0.6 q0.5 0.6 0 1.2 M0.9 -0.6 q0.5 0.6 0 1.2 M1.8 -0.5 q0.5 0.55 0 1.1"
          stroke={shade(color, -0.28)} strokeWidth="0.16" fill="none" opacity="0.75" />
        <path d="M-1.35 0.35 q0.5 0.55 0 1.1 M0.45 0.3 q0.5 0.6 0 1.2 M1.45 0.35 q0.5 0.55 0 1.1"
          stroke={shade(color, 0.32)} strokeWidth="0.14" fill="none" opacity="0.8" />
        <circle cx="-1.2" cy="0.9" r="0.3" fill={shade(color, 0.28)} opacity="0.8" />
        <circle cx="0.2" cy="-0.35" r="0.28" fill={shade(color, -0.22)} opacity="0.7" />
        <circle cx="1.9" cy="0.85" r="0.26" fill={shade(color, 0.28)} opacity="0.8" />
        <circle cx="2.5" cy="-0.1" r="0.34" fill="#10163d" />
        <circle cx="2.62" cy="-0.22" r="0.13" fill="#fff" />
      </g>
    </g>
  );
}

export const HORIZON = 686;   /* cakrawala y41% */
export const SPLIT = 936;     /* garis belah air y56% */
export const BOBBER = { x: 518, y: 903 }; /* pelampung 55%/54% */

/* Pemancing + pet + joran melengkung + senar + pelampung.
   rim = warna cahaya tepi dari sumber cahaya zona ini. */
export function FisherRig({ waiting, castStage, reduced, pet, rim = "rgba(255,178,107,0.5)", rimSide = "kanan" }: {
  waiting: boolean;
  castStage: string | null;
  reduced: boolean;
  pet: { id: PetRoleId; level: number; name: string } | null;
  rim?: string;
  /* Sisi cahaya tepi mengikuti sumber cahaya zona: matahari
     rendah kiri (rawa) memberi rim kiri, zona lain kanan. */
  rimSide?: "kanan" | "kiri";
}) {
  const bend = castStage === "menarik" || castStage === "naik" ? 34
    : castStage === "menyambar" ? 26
    : castStage === "mendekat" ? 14
    : waiting ? 16 : 6;
  const rodTip = { x: 648 - bend * 0.5, y: 712 + bend * 0.7 };
  const sag = castStage === "menyambar" || castStage === "menarik" ? 3
    : waiting ? 14 : 42;
  return (
    <g>
      {/* Pemancing voxel chibi (gambar ulang total): kepala
          kubus besar membulat oleh blok bertingkat + pipi
          tembam, topi kecil di atas kepala, badan pendek
          lebar jaket nelayan, sarung, lengan pendek tebal
          dua tangan memegang joran, kaki pendek sandal
          menggantung dari tepi dermaga, ransel + ember.
          Tiap bagian: sisi atas terang, depan asli, samping
          gelap, outline navy tegas. Sama di 16 zona. */}
      <ellipse cx="305" cy="858" rx="132" ry="17" fill="rgba(10,16,52,0.5)" />
      <polygon points="205,842 420,842 378,892 168,892" fill="rgba(10,16,52,0.3)" />
      <g className={reduced ? undefined : "anim-ph-sampan"}>
      <g transform="translate(320 884) scale(0.62) translate(-320 -884)">
      <g className={reduced ? undefined
        : castStage === "pamer" ? "anim-ph-happy"
        : "anim-ph-breathe"}>
        {/* layar kecil + tiang di belakang, jangkar, tali,
            bit rapat papan sampan */}
        <rect x="176" y="420" width="17" height="432" rx="7" fill="#8a5a3a"
          stroke="#1b2250" strokeWidth="5" />
        <circle cx="184" cy="412" r="14" fill="#ffd23c" stroke="#1b2250" strokeWidth="5" />
        <g stroke="#1b2250" strokeWidth="5" strokeLinejoin="round">
          <polygon points="193,438 193,760 392,760" fill="#f4f6ff" />
          <polygon points="193,438 300,760 392,760" fill="#dbeafe" />
          <polygon points="168,760 420,760 420,788 168,788" fill="#a96f42" />
        </g>
        <ellipse cx="272" cy="672" rx="42" ry="28" fill="#179cf1" />
        <polygon points="234,672 204,652 204,692" fill="#179cf1" />
        <circle cx="288" cy="664" r="6" fill="#fff" />
        {Array.from({ length: 60 }, (_, i) => (
          <rect key={`sb${i}`} x={205 + (i % 10) * 18} y={470 + Math.floor(i / 10) * 46}
            width="10" height="10" rx="3"
            fill={i % 2 ? "#ffffff" : "#8fa3e8"} opacity="0.35" />
        ))}
        <path d="M184 430 L96 838 M184 430 L470 830" stroke="rgba(27,34,80,0.55)"
          strokeWidth="4" fill="none" />
        <g stroke="#5b6f96" strokeWidth="13" fill="none" strokeLinecap="round">
          <path d="M150 818 v64 M122 842 h56 M118 862 q32 30 64 0" />
        </g>
        <circle cx="150" cy="806" r="13" fill="none" stroke="#5b6f96" strokeWidth="9" />
        <ellipse cx="462" cy="824" rx="34" ry="13" fill="none" stroke="#c9a86a" strokeWidth="10" />
        <ellipse cx="462" cy="812" rx="26" ry="10" fill="none" stroke="#a98a4e" strokeWidth="8" />
        {Array.from({ length: 84 }, (_, i) => (
          <rect key={`hb${i}`} x={126 + (i % 14) * 30} y={862 + Math.floor(i / 14) * 15}
            width="17" height="8" rx="4"
            fill={i % 2 ? "#e0aa6e" : "#7a4a22"} opacity="0.45" />
        ))}
        {/* sampan kayu voxel: haluan melengkung naik di kanan,
            bangku, dayung tersandar, riak + pantulan */}
        <ellipse cx="320" cy="962" rx="215" ry="20" fill="rgba(10,16,52,0.4)" />
        <path d="M118 958 q60 -14 120 0 M330 972 q70 -14 140 0 M180 986 q50 -10 100 0"
          stroke="rgba(255,255,255,0.55)" strokeWidth="6" fill="none" strokeLinecap="round" />
        <g stroke="#1b2250" strokeWidth="6" strokeLinejoin="round">
          <path d="M108 850 Q300 826 468 846 Q524 836 550 792 L532 898 Q320 968 152 922 Q104 898 108 850 Z"
            fill="#a96f42" />
          <path d="M108 850 Q300 826 468 846 Q524 836 550 792 L544 828 Q500 868 330 872 Q180 874 112 878 Z"
            fill="#c98a52" />
        </g>
        <path d="M122 884 Q320 862 520 876 M140 908 Q320 934 500 902"
          stroke="#7a4a22" strokeWidth="6" fill="none" strokeLinecap="round" />
        {[0,1,2,3,4,5,6].map((i) => (
          <rect key={`pl${i}`} x={150 + i * 56} y={856 + (i % 2) * 8} width="34" height="13" rx="6"
            fill="#e0aa6e" opacity="0.7" />
        ))}
        <rect x="196" y="812" width="210" height="26" rx="9" fill="#8a5a3a"
          stroke="#1b2250" strokeWidth="5" />
        <g stroke="#1b2250" strokeWidth="5" strokeLinejoin="round">
          <path d="M150 838 L96 742" stroke="#8a5a3a" strokeWidth="15" strokeLinecap="round" />
          <polygon points="96,742 66,700 92,688 116,728" fill="#c98a52" />
        </g>
        {/* ransel di punggung kiri, bertingkat */}
        <VBox x={152} y={712} w={66} h={104} d={18} color="#4f6b3a" ow={6} />
        <VBox x={152} y={712} w={66} h={32} d={18} color="#6b9a4a" ow={6} />
        <rect x="166" y="758" width="38" height="40" fill="#3f5a2e"
          stroke="#1b2250" strokeWidth="5" />
        <rect x="178" y="768" width="14" height="16" fill="#ffd23c" />
        <rect x="210" y="724" width="16" height="74" fill="#8a5a3a"
          stroke="#1b2250" strokeWidth="4" />
        {/* kaki pendek tebal menggantung + sandal lebar */}
        <VBox x={292} y={838} w={36} h={40} d={11} color="#e8a878" ow={5} />
        <VBox x={342} y={834} w={38} h={44} d={11} color="#f2b98a" ow={5} />
        <g stroke="#1b2250" strokeWidth="5" strokeLinejoin="round">
          <polygon points="282,878 340,878 348,894 290,894" fill="#8a5a3a" />
          <polygon points="334,878 398,878 406,894 342,894" fill="#a96f42" />
        </g>
        <path d="M296 878 l13 -12 M320 878 l-10 -12 M350 878 l13 -12 M378 878 l-10 -12"
          stroke="#5b3a1a" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* sarung kotak-kotak lebar menutup paha */}
        <VBox x={218} y={786} w={178} h={58} d={20} color="#7a2e4a" ow={6} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={`sv${i}`} x={240 + i * 28} y="786" width="11" height="58"
            fill="#a83a5e" opacity="0.85" />
        ))}
        <rect x="218" y="806" width="178" height="10" fill="#e8b64c" opacity="0.9" />
        <rect x="218" y="830" width="178" height="14" fill="#4a1d30" opacity="0.55" />
        <path d="M196 852 Q330 838 452 852 L446 902 Q320 932 210 904 Z"
          fill="#b57a48" stroke="#1b2250" strokeWidth="6" strokeLinejoin="round" />
        <path d="M210 878 Q330 864 442 876" stroke="#7a4a22" strokeWidth="6"
          fill="none" strokeLinecap="round" />
        {/* badan pendek lebar: jaket nelayan teal terbuka,
            kaos putih, perut membulat bertingkat */}
        <VBox x={228} y={684} w={152} h={112} d={20} color="#17808a" ow={6} />
        <rect x="264" y="684" width="80" height="112" fill="#f4f6ff" />
        <rect x="264" y="684" width="80" height="26" fill="#2f7ee8" />
        <rect x="228" y="684" width="20" height="112" fill="#0f5f68" />
        <rect x="360" y="684" width="20" height="112" fill="#0f5f68" />
        <rect x="248" y="770" width="112" height="26" fill="#0f5f68" opacity="0.35" />
        <ellipse cx="304" cy="752" rx="20" ry="14" fill="#179cf1" />
        <polygon points="286,752 272,742 272,762" fill="#179cf1" />
        <circle cx="312" cy="749" r="3.4" fill="#fff" />
        {/* lengan jauh tebal: bahu -> siku -> tangan bawah */}
        <Limb d="M252 706 L312 764" color="#0f6b74" w={40} />
        <Limb d="M312 764 L366 796" color="#e8a878" w={33} />
        {/* lengan dekat tebal: bahu -> siku -> tangan atas */}
        <Limb d="M364 700 L414 744" color="#17808a" w={42} />
        <Limb d="M414 744 L428 772" color="#f2b98a" w={34} />
        {/* leher pendek lebar */}
        <rect x="282" y="664" width="46" height="28" fill="#e8a878"
          stroke="#1b2250" strokeWidth="5" />
        {/* kepala kubus besar bertingkat: dahi sempit, pipi
            tembam paling lebar, dagu menyempit */}
        <VBox x={232} y={512} w={148} h={52} d={22} color="#ffcf9e" ow={6} />
        <VBox x={214} y={560} w={184} h={64} d={22} color="#ffcf9e" ow={6} />
        <VBox x={232} y={620} w={148} h={52} d={22} color="#ffcf9e" ow={6} />
        <rect x="214" y="560" width="22" height="64" fill="#f2b98a" />
        {rimSide === "kanan"
          ? <rect x="384" y="566" width="11" height="52" fill={rim} />
          : <rect x="217" y="566" width="11" height="52" fill={rim} />}
        {/* telinga menonjol dua sisi */}
        <VBox x={194} y={578} w={24} h={38} d={9} color="#f2b98a" ow={5} />
        <rect x="202" y="590" width="9" height="16" fill="#d98a4e" />
        {/* rambut hitam blok berlapis: massa belakang
            bertingkat + poni zigzag besar */}
        <g fill="#3a2018" stroke="#1b2250" strokeWidth="5" strokeLinejoin="round">
          <polygon points="214,512 248,512 244,664 216,650" />
          <polygon points="216,624 244,634 242,672 220,660" />
        </g>
        <rect x="224" y="526" width="11" height="104" fill="#54301e" />
        <g fill="#3a2018" stroke="#1b2250" strokeWidth="5" strokeLinejoin="round">
          <polygon points="232,512 268,512 256,556 236,542" />
          <polygon points="268,512 306,512 296,562 272,546" />
          <polygon points="306,512 344,512 336,556 312,544" />
          <polygon points="344,512 380,512 376,550 350,540" />
        </g>
        <rect x="248" y="520" width="13" height="22" fill="#6b4028" />
        <rect x="322" y="520" width="13" height="20" fill="#6b4028" />
        {/* wajah: alis tebal, dua mata besar berkilau,
            hidung kecil, senyum lebar, pipi tembam kemerahan */}
        <path d="M248 574 q15 -9 30 -3 M316 571 q15 -8 29 0"
          stroke="#3a2018" strokeWidth="8" fill="none" strokeLinecap="round" />
        <g className={reduced ? undefined : "anim-ph-blink"}>
          <rect x="252" y="582" width="25" height="36" rx="11" fill="#10163d" />
          <rect x="320" y="582" width="25" height="36" rx="11" fill="#10163d" />
        </g>
        <circle cx="261" cy="592" r="6.5" fill="#fff" />
        <circle cx="329" cy="592" r="6.5" fill="#fff" />
        <circle cx="270" cy="606" r="3.2" fill="#bfe9ff" />
        <circle cx="338" cy="606" r="3.2" fill="#bfe9ff" />
        <polygon points="300,600 312,618 299,621" fill="#e8a878"
          stroke="#d98a4e" strokeWidth="4" strokeLinejoin="round" />
        {castStage === "pamer" ? (
          <path d="M272 632 q28 24 56 0 q-6 22 -28 22 q-22 0 -28 -22z"
            fill="#8a3b2e" stroke="#1b2250" strokeWidth="4.5" strokeLinejoin="round" />
        ) : (
          <path d="M274 634 q26 18 52 0" stroke="#b5632e" strokeWidth="7"
            fill="none" strokeLinecap="round" />
        )}
        <ellipse cx="240" cy="622" rx="19" ry="11" fill="#ff9d8a" opacity="0.95" />
        <ellipse cx="372" cy="622" rx="18" ry="11" fill="#ff9d8a" opacity="0.95" />
        {/* topi kecil biru-putih di atas kepala, tidak
            menutup wajah: kubah bertingkat + lidah + logo */}
        <VBox x={246} y={478} w={124} h={38} d={20} color="#2f7ee8" ow={6} />
        <VBox x={266} y={452} w={84} h={32} d={17} color="#2f7ee8" ow={6} />
        <rect x="266" y="452" width="42" height="64" fill="#f4f6ff" />
        <rect x="246" y="478" width="30" height="38" fill="#f4f6ff" />
        <rect x="334" y="452" width="16" height="64" fill="#1d5fc4" opacity="0.65" />
        <ellipse cx="288" cy="484" rx="19" ry="13" fill="#179cf1"
          stroke="#ffffff" strokeWidth="4.5" />
        <polygon points="271,484 257,474 257,494" fill="#179cf1"
          stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="296" cy="481" r="3.4" fill="#fff" />
        <VBox x={366} y={500} w={80} h={19} d={13} color="#1d5fc4" ow={5.5} />
        <rect x="366" y="512" width="80" height="7" fill="#123f7d" />
        <rect x="298" y="438" width="21" height="16" fill="#ffd23c"
          stroke="#1b2250" strokeWidth="4.5" />
        {/* bit voxel kecil rapat: tekstur mulus wajah/jaket/topi */}
        {Array.from({ length: 48 }, (_, i) => (
          <rect key={`fb${i}`} x={226 + (i % 8) * 21} y={522 + Math.floor(i / 8) * 24}
            width="13" height="13" rx="5"
            fill={i % 2 ? "#ffffff" : "#d98a4e"} opacity="0.07" />
        ))}
        {Array.from({ length: 28 }, (_, i) => (
          <rect key={`jb${i}`} x={238 + (i % 7) * 20} y={692 + Math.floor(i / 7) * 26}
            width="12" height="12" rx="5"
            fill={i % 2 ? "#ffffff" : "#0f5f68"} opacity="0.2" />
        ))}
        {Array.from({ length: 18 }, (_, i) => (
          <rect key={`cb${i}`} x={254 + (i % 6) * 19} y={458 + Math.floor(i / 6) * 19}
            width="11" height="11" rx="5"
            fill={i % 2 ? "#ffffff" : "#1d5fc4"} opacity="0.22" />
        ))}
        {castStage === "pamer" && !reduced && (
          <g fill="#ffd23c" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round">
            <polygon points="178,520 186,542 208,542 191,555 198,577 178,564 158,577 165,555 148,542 170,542" />
            <polygon points="462,548 469,565 487,565 473,576 478,594 462,583 446,594 451,576 437,565 455,565" />
          </g>
        )}
      </g>
      </g>
      </g>
      {pet && (
        <g>
          <ellipse cx="402" cy="848" rx="34" ry="8" fill="rgba(10,16,52,0.4)" />
          <foreignObject x="362" y="768" width="80" height="80">
            <PetShape petId={pet.id} level={pet.level} size={76}
              label={`${pet.name} level ${pet.level}`} />
          </foreignObject>
        </g>
      )}

      {/* Joran panjang melengkung, senar, pelampung
          (ujung sekitar 49%/41%, pelampung 55%/54%) */}
      <g className={reduced ? undefined
        : castStage === "menyambar" || castStage === "menarik" || castStage === "naik"
          ? "anim-ph-rod-tension"
        : castStage === "ayun" || castStage === "lempar"
          ? "anim-ph-cast-swing" : undefined}>
      <path d={`M338 842 Q505 ${768 + bend} ${rodTip.x} ${rodTip.y}`}
        stroke="#3a2018" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d={`M338 842 Q505 ${768 + bend} ${rodTip.x} ${rodTip.y}`}
        stroke="#8a5a3a" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d={`M338 842 Q505 ${768 + bend} ${rodTip.x} ${rodTip.y}`}
        stroke="#ffb26b" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
      {[0.32, 0.55, 0.78].map((t) => {
        const x = 338 + (rodTip.x - 338) * t;
        const y = 842 + (rodTip.y - 842) * t - Math.sin(t * Math.PI) * 20;
        return <circle key={t} cx={x} cy={y + 9} r="6" fill="none" stroke="#313788" strokeWidth="3.5" />;
      })}
      <circle cx="352" cy="850" r="13" fill="#aab4d8" stroke="#1b2250" strokeWidth="4.5" />
      <circle cx="352" cy="850" r="5.5" fill="#ffc52e" stroke="#1b2250" strokeWidth="3" />
      {/* tangan menggenggam di atas joran */}
      <circle cx="388" cy="818" r="11.5" fill="#ffcf9e" stroke="#1b2250" strokeWidth="4" />
      <circle cx="352" cy="832" r="11" fill="#f2b98a" stroke="#1b2250" strokeWidth="4" />
      <path d={`M${rodTip.x} ${rodTip.y} C ${rodTip.x + 26} ${rodTip.y + sag + 60}, ${BOBBER.x - 8} ${BOBBER.y - 90}, ${BOBBER.x} ${BOBBER.y - 12}`}
        stroke="#ffffff" strokeWidth="3.5" fill="none" opacity="0.95" />
      </g>
      <g className={reduced ? undefined : "anim-ph-bobber"}>
        <ellipse cx={BOBBER.x} cy={BOBBER.y + 14} rx="34" ry="8"
          fill="none" stroke="#eaf7ff" strokeWidth="4" opacity="0.75"
          className={reduced ? undefined : "anim-ph-ripple"} />
        <ellipse cx={BOBBER.x} cy={BOBBER.y + 16} rx="56" ry="12"
          fill="none" stroke="#bfe9ff" strokeWidth="3" opacity="0.45"
          className={reduced ? undefined : "anim-ph-ripple"}
          style={{ animationDelay: "1.2s" }} />
        <circle cx={BOBBER.x} cy={BOBBER.y} r="17" fill="#e83a3a" stroke="#1b2250" strokeWidth="3.5" />
        <path d={`M${BOBBER.x - 17} ${BOBBER.y} a17 17 0 0 0 34 0 z`} fill="#fff" />
        <rect x={BOBBER.x - 3} y={BOBBER.y - 30} width="6" height="16" fill="#ffd23c" />
        <circle cx={BOBBER.x - 6} cy={BOBBER.y - 7} r="5" fill="#ffb59e" />
      </g>
    </g>
  );
}

/* Lapisan cuaca tipis di atas langit/air: opasitas dibatasi,
   kabut hanya pita horizon, tidak memucatkan pemancing/ikan.
   Adegan zona menaruhnya sebelum dermaga/pemancing; zona 1
   mempertahankannya di akhir seperti V1/V2. */
export function WeatherLayer({ weather }: { weather: string }) {
  return (
    <g>
      {/* Lapisan cuaca tipis (tidak memucatkan adegan) */}
      {weather === "kabut" && (
        <g fill="#e8f4ff">
          <rect x="0" y="600" width="941" height="46" opacity="0.35" />
          <rect x="0" y="660" width="941" height="30" opacity="0.28" />
        </g>
      )}
      {(weather === "hujan" || weather === "badai") && (
        <g stroke="#bfe9ff" strokeWidth="4" opacity="0.55" strokeLinecap="round">
          {Array.from({ length: weather === "badai" ? 42 : 26 }, (_, i) => {
            const x = (i * 149) % 920;
            const y = (i * 211) % 900;
            return <line key={i} x1={x} y1={y} x2={x - 16} y2={y + 44} />;
          })}
        </g>
      )}
      {weather === "aurora" && (
        <g fill="none" strokeLinecap="round">
          <path d="M-20 240 Q300 120 560 210 T960 160" stroke="#7ef0c1"
            strokeWidth="34" opacity="0.28" />
          <path d="M-20 300 Q320 190 600 270 T960 220" stroke="#c77dff"
            strokeWidth="24" opacity="0.22" />
        </g>
      )}
    </g>
  );
}
