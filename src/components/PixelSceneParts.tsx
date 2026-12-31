import type { PetRoleId } from "../data/systems";
import { useGameSelector } from "../hooks/useGameStore";
import { PetShape } from "./PetShape";
import { rodArtFor, type RodArt } from "./RodIcon";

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
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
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

/* Character avatar default Lost Fish — satu-satunya gambar
   character: beranda (FisherRig di semua zona) dan minigame
   tarik ikan memakai komponen ini persis, jadi avatar
   minigame selalu sama dengan avatar default/beranda/logo:
   topi biru berlogo ikan putih, rambut cokelat berponi,
   hoodie biru beritsleting, wajah chibi dua mata.
   Koordinat lokal kanvas acuan: tengah x306, pinggang y842,
   puncak topi y442. Pemanggil menskala seragam (skala x = y)
   dan menaruh pinggang di lambung sampan, jadi character
   waist-up dan proporsional, tidak gepeng. */
export function FisherCharacter({ castStage = null, reduced = false,
  rim = "rgba(255,178,107,0.5)", rimSide = "kanan" }: {
  castStage?: string | null;
  reduced?: boolean;
  rim?: string;
  rimSide?: "kanan" | "kiri";
}) {
  return (
    <g>
        {/* badan pendek membulat: hoodie biru beritsleting
            putih + tudung di leher, seperti logo */}
        <path d="M252 686 Q306 656 360 686 L352 716 Q306 694 260 716 Z"
          fill="#1450b4" stroke="#1b2250" strokeWidth="6" strokeLinejoin="round" />
        <rect x="228" y="680" width="154" height="172" rx="36" fill="#1d6fe0"
          stroke="#1b2250" strokeWidth="6" />
        <rect x="228" y="680" width="52" height="172" rx="26" fill="#2f8bf0" opacity="0.65" />
        <rect x="300" y="686" width="10" height="158" rx="5" fill="#eaf4ff" />
        <rect x="262" y="752" width="86" height="34" rx="14" fill="#1450b4"
          stroke="#1b2250" strokeWidth="5" />
        <path d="M262 762 L348 762" stroke="#eaf4ff" strokeWidth="6" strokeLinecap="round" />
        {Array.from({ length: 40 }, (_, i) => (
          <rect key={`jb${i}`} x={240 + (i % 8) * 17} y={692 + Math.floor(i / 8) * 20}
            width="9" height="9" rx="4"
            fill={i % 2 ? "#ffffff" : "#1450b4"} opacity="0.16" />
        ))}
        {/* lengan pendek membulat ke genggaman joran */}
        <Limb d="M254 706 L312 762" color="#1450b4" w={36} />
        <Limb d="M312 762 L366 796" color="#e8a878" w={29} />
        <Limb d="M362 700 L412 742" color="#1d6fe0" w={38} />
        <Limb d="M412 742 L428 772" color="#f2b98a" w={30} />
        <path d="M272 724 L300 752 M378 716 L404 740" stroke="#eaf4ff"
          strokeWidth="8" strokeLinecap="round" />
        {/* leher pendek */}
        <rect x="284" y="656" width="44" height="32" rx="12" fill="#e8a878"
          stroke="#1b2250" strokeWidth="5" />
        {/* kepala BULAT chibi: satu bentuk membulat, telinga
            kecil, tanpa sisi kubus persegi */}
        <circle cx="216" cy="598" r="19" fill="#f2b98a" stroke="#1b2250" strokeWidth="5" />
        <circle cx="396" cy="598" r="19" fill="#f2b98a" stroke="#1b2250" strokeWidth="5" />
        <rect x="214" y="508" width="184" height="164" rx="64" fill="#ffcf9e"
          stroke="#1b2250" strokeWidth="6" />
        {rimSide === "kanan"
          ? <path d="M384 548 q14 48 0 96" stroke={rim} strokeWidth="10" fill="none" strokeLinecap="round" />
          : <path d="M228 548 q-14 48 0 96" stroke={rim} strokeWidth="10" fill="none" strokeLinecap="round" />}
        {/* rambut cokelat berponi runcing + sisi pendek,
            seperti logo */}
        <rect x="212" y="540" width="24" height="96" rx="12" fill="#6b4028" />
        <rect x="376" y="540" width="24" height="96" rx="12" fill="#6b4028" />
        <path d="M214 574 Q216 496 306 494 Q396 496 398 574 L372 540 L356 574 L330 538 L306 576 L282 538 L256 574 L240 540 Z"
          fill="#6b4028" stroke="#1b2250" strokeWidth="5" strokeLinejoin="round" />
        <path d="M248 522 q26 -12 52 -4 M322 518 q24 -6 44 6"
          stroke="#96603a" strokeWidth="8" fill="none" strokeLinecap="round" />
        {/* wajah chibi lucu: alis tipis melengkung, mata bulat
            besar berkilau, hidung titik kecil, senyum, pipi */}
        <path d="M244 578 q16 -10 32 -4 M336 574 q16 -8 30 0"
          stroke="#6b4028" strokeWidth="7" fill="none" strokeLinecap="round" />
        <g className={reduced ? undefined : "anim-ph-blink"}>
          <ellipse cx="261" cy="602" rx="13" ry="18" fill="#1450b4" />
          <ellipse cx="351" cy="602" rx="13" ry="18" fill="#1450b4" />
          <ellipse cx="261" cy="604" rx="6" ry="10" fill="#0a2450" />
          <ellipse cx="351" cy="604" rx="6" ry="10" fill="#0a2450" />
        </g>
        <circle cx="266" cy="595" r="5" fill="#fff" />
        <circle cx="356" cy="595" r="5" fill="#fff" />
        <circle cx="257" cy="609" r="2.8" fill="#bfe9ff" />
        <circle cx="347" cy="609" r="2.8" fill="#bfe9ff" />
        <path d="M304 616 q7 6 1 12" stroke="#d98a4e" strokeWidth="5"
          fill="none" strokeLinecap="round" />
        {castStage === "pamer" ? (
          <path d="M276 636 q30 26 60 0 q-7 24 -30 24 q-23 0 -30 -24z"
            fill="#8a3b2e" stroke="#1b2250" strokeWidth="5" strokeLinejoin="round" />
        ) : (
          <path d="M280 638 q26 20 52 0" stroke="#b5632e" strokeWidth="7"
            fill="none" strokeLinecap="round" />
        )}
        <ellipse cx="242" cy="630" rx="18" ry="10" fill="#ff9d8a" opacity="0.95" />
        <ellipse cx="370" cy="630" rx="17" ry="10" fill="#ff9d8a" opacity="0.95" />
        {/* topi biru polos + lidah ke kanan + logo ikan putih
            di depan, persis konsep logo */}
        <path d="M238 520 Q244 446 308 444 Q372 446 378 520 Z" fill="#1673e6"
          stroke="#1b2250" strokeWidth="6" strokeLinejoin="round" />
        <path d="M238 520 Q244 446 308 444 Q330 445 346 460 Q300 452 268 478 Q248 496 244 520 Z"
          fill="#3d97f5" opacity="0.8" />
        <ellipse cx="402" cy="522" rx="48" ry="14" fill="#0f5cc4"
          stroke="#1b2250" strokeWidth="5" transform="rotate(4 402 522)" />
        <ellipse cx="326" cy="488" rx="21" ry="13" fill="#ffffff" />
        <polygon points="307,488 292,476 292,500" fill="#ffffff" />
        <circle cx="336" cy="484" r="3.6" fill="#1673e6" />
        <circle cx="308" cy="442" r="8" fill="#0f5cc4" stroke="#1b2250" strokeWidth="4" />
        {/* bit kecil rapat: tekstur mulus wajah + topi */}
        {Array.from({ length: 80 }, (_, i) => (
          <rect key={`fb${i}`} x={228 + (i % 10) * 16} y={524 + Math.floor(i / 10) * 17}
            width="8" height="8" rx="4"
            fill={i % 2 ? "#ffffff" : "#d98a4e"} opacity="0.07" />
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={`cb${i}`} x={258 + (i % 6) * 17} y={462 + Math.floor(i / 6) * 15}
            width="8" height="8" rx="4"
            fill={i % 2 ? "#ffffff" : "#1d5fc4"} opacity="0.2" />
        ))}
        {castStage === "pamer" && !reduced && (
          <g fill="#ffd23c" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round">
            <polygon points="178,520 186,542 208,542 191,555 198,577 178,564 158,577 165,555 148,542 170,542" />
            <polygon points="462,548 469,565 487,565 473,576 478,594 462,583 446,594 451,576 437,565 455,565" />
          </g>
        )}
    </g>
  );
}

/* Sampan layar + avatar default: satu-satunya gambar
   sampan+character. Beranda semua zona (FisherRig) dan
   minigame tarik ikan memakai komponen ini persis — layar
   segitiga krem/abu + tiang tengah, avatar topi biru logo
   ikan/rambut cokelat/hoodie biru waist-up di lambung kayu
   cokelat + garis air. Koordinat lokal: lambung x96-564,
   dasar y936, puncak tiang y403, tengah character x306.
   Pemanggil menskala seragam (x = y): proporsi sama,
   tidak gepeng, di beranda maupun minigame. */
export function FisherBoat({ castStage = null, reduced = false,
  rim = "rgba(255,178,107,0.5)", rimSide = "kanan" }: {
  castStage?: string | null;
  reduced?: boolean;
  rim?: string;
  rimSide?: "kanan" | "kiri";
}) {
  return (
    <g className={reduced ? undefined
      : castStage === "pamer" ? "anim-ph-happy"
      : "anim-ph-breathe"}>
        {/* layar segitiga krem/abu + tiang tengah, sampan
            kecil seperti referensi pemilik (gambar ulang) */}
        <g stroke="#1b2250" strokeWidth="6" strokeLinejoin="round">
          <polygon points="294,448 294,812 140,812" fill="#f3ead8" />
          <polygon points="310,448 310,812 454,812" fill="#c9ced6" />
        </g>
        <rect x="292" y="420" width="18" height="432" rx="8" fill="#5b3a1a"
          stroke="#1b2250" strokeWidth="6" />
        <rect x="130" y="800" width="336" height="18" rx="9" fill="#8a5a3a"
          stroke="#1b2250" strokeWidth="6" />
        <circle cx="301" cy="414" r="11" fill="#5b3a1a" stroke="#1b2250" strokeWidth="5" />
        {/* box biru pendingin di kapal (buritan kiri, di
            depan layar, belakang character) — dulu di
            dermaga, dermaga semua zona dihapus */}
        <Voxel x={126} y={786} w={96} h={54} d={12} color="#179cf1" i={3} />
        <rect x="126" y="786" width="96" height="15" fill="#eaf7ff" />
        <rect x="161" y="808" width="26" height="13" rx="4" fill="#0b5e9e" />
        {/* character agak kecil relatif kapal, pinggang ke
            atas saja: kaki di dalam lambung, tidak digambar */}
        <g transform="translate(306 842) scale(0.74) translate(-306 -842)">
          <FisherCharacter castStage={castStage} reduced={reduced}
            rim={rim} rimSide={rimSide} />
        </g>
        {/* lambung sampan kayu cokelat + garis air biru */}
        <g stroke="#1b2250" strokeWidth="7" strokeLinejoin="round">
          <path d="M104 842 L556 842 L492 936 L176 936 Z" fill="#8a5a34" />
          <path d="M104 842 L556 842 L540 876 L128 876 Z" fill="#a96f42" />
        </g>
        <rect x="96" y="826" width="468" height="24" rx="10" fill="#6b4028"
          stroke="#1b2250" strokeWidth="6" />
        <path d="M150 898 L512 898" stroke="#2b4a7a" strokeWidth="10" strokeLinecap="round" />
        <path d="M186 920 L478 920" stroke="#5b3a1a" strokeWidth="7" strokeLinecap="round" />
        <rect x="150" y="948" width="150" height="13" rx="6" fill="#35b6d9" opacity="0.9" />
        <rect x="340" y="948" width="170" height="13" rx="6" fill="#35b6d9" opacity="0.9" />
    </g>
  );
}

/* Joran di tangan character: satu-satunya gambar joran
   sampan. Beranda dan minigame memakai komponen ini persis
   (batang 3 lapis warna joran terpasang, cincin senar,
   ornamen ujung, reel, tangan menggenggam); yang beda
   hanya geometri lengkungnya — beranda mengikuti tahap
   lemparan, minigame mengikuti tegangan senar. scale
   mengecilkan ketebalan/ornamen seragam buat minigame. */
export function FisherRod({ start, ctrl, tip, rodArt, scale = 1 }: {
  start: { x: number; y: number };
  ctrl: { x: number; y: number };
  tip: { x: number; y: number };
  rodArt: RodArt;
  scale?: number;
}) {
  const d = `M${start.x} ${start.y} Q${ctrl.x} ${ctrl.y} ${tip.x} ${tip.y}`;
  return (
    <g>
      <path d={d} stroke={rodArt.handle} strokeWidth={10 * scale}
        fill="none" strokeLinecap="round" />
      <path d={d} stroke={rodArt.blank} strokeWidth={5.5 * scale}
        fill="none" strokeLinecap="round" />
      <path d={d} stroke={rodArt.accent} strokeWidth={2 * scale}
        fill="none" strokeLinecap="round" opacity="0.85" />
      {[0.32, 0.55, 0.78].map((t) => {
        const x = start.x + (tip.x - start.x) * t;
        const y = start.y + (tip.y - start.y) * t
          - Math.sin(t * Math.PI) * 18 * scale;
        return <circle key={t} cx={x} cy={y + 8 * scale} r={5 * scale}
          fill="none" stroke="#313788" strokeWidth={3 * scale} />;
      })}
      {/* ornamen ujung kecil warna aksen joran terpasang */}
      <circle cx={tip.x} cy={tip.y} r={7 * scale} fill={rodArt.accent}
        stroke="#1b2250" strokeWidth={3 * scale} />
      <circle cx={start.x + 14 * scale} cy={start.y + 6 * scale}
        r={10 * scale} fill={rodArt.accent}
        stroke="#1b2250" strokeWidth={4 * scale} />
      <circle cx={start.x + 14 * scale} cy={start.y + 6 * scale}
        r={4.5 * scale} fill={rodArt.blank}
        stroke="#1b2250" strokeWidth={2.5 * scale} />
      {/* tangan kecil menggenggam di atas joran */}
      <circle cx={start.x + 24 * scale} cy={start.y - 9 * scale}
        r={9 * scale} fill="#ffcf9e"
        stroke="#1b2250" strokeWidth={3.5 * scale} />
      <circle cx={start.x} cy={start.y} r={8.5 * scale} fill="#f2b98a"
        stroke="#1b2250" strokeWidth={3.5 * scale} />
    </g>
  );
}

/* Pemancing + pet + joran melengkung + senar + pelampung.
   rim = warna cahaya tepi dari sumber cahaya zona ini.
   Character KECIL di sampan mengikuti konsep logo
   Lost Fish (koreksi pemilik 31 Des): chibi rambut
   cokelat berponi, topi biru polos berlogo ikan putih,
   hoodie biru, celana gelap, duduk di sampan kayu berlayar
   krem berlogo ikan biru, memegang joran melengkung.
   Kapal skala 0,52 dari kanvas acuan (agak besar),
   character 0,74 di dalamnya (agak kecil), bit rapat mulus.
   Orang yang sama persis dengan avatar HUD dan character
   minigame. Sama di 16 zona. */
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
  /* Joran di tangan mengikuti joran terpasang (31 Des):
     warna batang/gagang/aksen + ornamen ujung kecil dari
     ROD_ART yang sama dengan ikon menu Item; bentuk dan
     ukuran joran tetap, tidak menutupi character. */
  const equippedRodId = useGameSelector((s) => s.gear.equipped.joran, "joran-bambu");
  const rodArt = rodArtFor(equippedRodId) ?? rodArtFor("joran-bambu")!;
  const bend = castStage === "menarik" || castStage === "naik" ? 34
    : castStage === "menyambar" ? 26
    : castStage === "mendekat" ? 14
    : waiting ? 16 : 6;
  const rodTip = { x: 648 - bend * 0.5, y: 712 + bend * 0.7 };
  const sag = castStage === "menyambar" || castStage === "menarik" ? 3
    : waiting ? 14 : 42;
  return (
    <g>
      <ellipse cx="322" cy="930" rx="118" ry="14" fill="rgba(10,16,52,0.45)" />
      <g className={reduced ? undefined : "anim-ph-sampan"}>
      <g transform="translate(320 900) scale(0.52) translate(-320 -900)">
        <FisherBoat castStage={castStage} reduced={reduced}
          rim={rim} rimSide={rimSide} />
      </g>
      </g>
      {pet && (
        <g>
          <ellipse cx="252" cy="850" rx="24" ry="6" fill="rgba(10,16,52,0.4)" />
          <foreignObject x="230" y="806" width="44" height="44">
            <PetShape petId={pet.id} level={pet.level} size={42}
              label={`${pet.name} level ${pet.level}`} />
          </foreignObject>
        </g>
      )}

      {/* Joran melengkung dari genggaman character kecil,
          senar, pelampung 55%/54% */}
      <g className={reduced ? undefined
        : castStage === "menyambar" || castStage === "menarik" || castStage === "naik"
          ? "anim-ph-rod-tension"
        : castStage === "ayun" || castStage === "lempar"
          ? "anim-ph-cast-swing" : undefined}>
      <FisherRod start={{ x: 336, y: 856 }}
        ctrl={{ x: 500, y: 772 + bend }} tip={rodTip} rodArt={rodArt} />
      <path d={`M${rodTip.x} ${rodTip.y} C ${rodTip.x + 26} ${rodTip.y + sag + 60}, ${BOBBER.x - 8} ${BOBBER.y - 90}, ${BOBBER.x} ${BOBBER.y - 12}`}
        stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.95" />
      </g>
      <g className={reduced ? undefined : "anim-ph-bobber"}>
        <ellipse cx={BOBBER.x} cy={BOBBER.y + 13} rx="30" ry="7"
          fill="none" stroke="#eaf7ff" strokeWidth="3.5" opacity="0.75"
          className={reduced ? undefined : "anim-ph-ripple"} />
        <ellipse cx={BOBBER.x} cy={BOBBER.y + 15} rx="50" ry="10"
          fill="none" stroke="#bfe9ff" strokeWidth="2.5" opacity="0.45"
          className={reduced ? undefined : "anim-ph-ripple"}
          style={{ animationDelay: "1.2s" }} />
        <circle cx={BOBBER.x} cy={BOBBER.y} r="15" fill="#e83a3a" stroke="#1b2250" strokeWidth="3.5" />
        <path d={`M${BOBBER.x - 15} ${BOBBER.y} a15 15 0 0 0 30 0 z`} fill="#fff" />
        <rect x={BOBBER.x - 2.5} y={BOBBER.y - 27} width="5" height="14" fill="#ffd23c" />
        <circle cx={BOBBER.x - 5} cy={BOBBER.y - 6} r="4.5" fill="#ffb59e" />
      </g>
    </g>
  );
}


/* Rumah kayu voxel bit rapat (gambar ulang total 31 Des,
   koreksi pemilik "rumah di belakang jelek banget"):
   proporsi rapi di kanvas lokal 190x360 — atap pelana
   bersirap per baris + bubungan + cerobong, dinding papan
   vertikal rapat + balok horizontal, jendela menyala
   berbingkai silang + kotak bunga, pintu lengkung, teras
   berpagar, lentera, bayangan kontak. Dipakai rumah zona 1
   dan pondok panggung zona 4 (stilts) supaya bangunan
   setemplate tidak ada yang kotak kasar lagi. Ukuran di
   adegan ~186px kanvas: tidak menempel character/sampan. */
export function PixelHouse({ x, y, scale = 1, wall = "#a96246",
  roof = "#6b3d22", trim = "#5b3a1a", glowId, stilts = false, reduced = false }: {
  x: number; y: number; scale?: number;
  wall?: string; roof?: string; trim?: string;
  glowId: string; stilts?: boolean; reduced?: boolean;
}) {
  const win = (wx: number) => (
    <g key={wx}>
      <circle cx={wx + 19} cy={166} r={40} fill={`url(#${glowId})`} opacity="0.75" />
      <rect x={wx - 4} y={136} width={46} height={60} rx={5} fill={trim} />
      <rect x={wx} y={140} width={38} height={52} rx={3} fill="#ffd23c" />
      <rect x={wx} y={140} width={38} height={16} fill="#ffe9a8" />
      <line x1={wx + 19} y1={140} x2={wx + 19} y2={192} stroke={trim} strokeWidth="5" />
      <line x1={wx} y1={166} x2={wx + 38} y2={166} stroke={trim} strokeWidth="5" />
      <rect x={wx - 6} y={196} width={50} height={8} rx={3} fill={trim} />
      <rect x={wx - 2} y={204} width={42} height={12} rx={4} fill="#7a4a2c" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={wx + 5 + i * 8} cy={203} r={4.5}
          fill={i % 2 ? "#ff8fab" : "#e85fd0"} />
      ))}
      {[0, 1, 2].map((i) => (
        <circle key={`l${i}`} cx={wx + 9 + i * 11} cy={208} r={4} fill="#2e9e4f" />
      ))}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* bayangan kontak di tanah/dermaga */}
      <ellipse cx={98} cy={stilts ? 398 : 348} rx={104} ry={13}
        fill="rgba(10,16,52,0.4)" />
      {stilts && [34, 92, 150].map((sx) => (
        <g key={sx}>
          <rect x={sx} y={330} width={15} height={68} fill={trim} />
          <rect x={sx} y={368} width={15} height={30} fill="rgba(10,40,50,0.45)" />
        </g>
      ))}
      {/* sisi kanan voxel (kedalaman) */}
      <polygon points="170,112 188,98 188,316 170,330" fill={shade(wall, -0.32)} />
      <polygon points="170,112 188,98 188,128 170,140" fill={shade(roof, -0.25)} />
      {/* dinding papan vertikal rapat */}
      <rect x={20} y={112} width={150} height={218} fill={wall} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={22 + i * 12.5} y={112} width={10} height={218}
          fill={shade(wall, vary(i * 3))} />
      ))}
      {/* bit kecil rapat di dinding */}
      {Array.from({ length: 96 }, (_, i) => (
        <rect key={`wb${i}`} x={26 + (i % 12) * 12} y={120 + Math.floor(i / 12) * 26}
          width={7} height={7} rx={3}
          fill={i % 2 ? "#ffffff" : "#3a2018"} opacity="0.08" />
      ))}
      {/* balok horizontal + tiang sudut */}
      {[112, 222, 318].map((by) => (
        <rect key={by} x={18} y={by} width={154} height={11} fill={trim} opacity="0.9" />
      ))}
      <rect x={20} y={112} width={11} height={218} fill={trim} />
      <rect x={159} y={112} width={11} height={218} fill={trim} />
      {/* segitiga gable + jendela loteng bulat menyala */}
      <polygon points="20,114 95,44 170,114" fill={shade(wall, 0.12)} />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={`gb${i}`} x={44 + (i % 6) * 18} y={62 + Math.floor(i / 6) * 13}
          width={8} height={8} rx={3}
          fill={i % 2 ? "#ffffff" : "#3a2018"} opacity="0.1" />
      ))}
      <circle cx={95} cy={88} r={17} fill={trim} />
      <circle cx={95} cy={88} r={12.5} fill="#ffd23c" />
      <line x1={95} y1={76} x2={95} y2={100} stroke={trim} strokeWidth="4" />
      <line x1={83} y1={88} x2={107} y2={88} stroke={trim} strokeWidth="4" />
      <circle cx={95} cy={88} r={34} fill={`url(#${glowId})`} opacity="0.8" />
      {/* cerobong + asap tipis */}
      <rect x={138} y={40} width={22} height={48} fill="#8a5a3a" stroke={trim} strokeWidth="4" />
      <rect x={134} y={34} width={30} height={11} rx={3} fill={trim} />
      {!reduced && [0, 1, 2].map((i) => (
        <circle key={i} cx={152 + i * 9} cy={24 - i * 13} r={8 + i * 3.5}
          fill="#ffffff" opacity={0.5 - i * 0.13}
          className="anim-ph-foam" style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
      {/* atap pelana: dua bidang + sirap per baris rapat */}
      <polygon points="2,120 95,26 104,26 22,120" fill={shade(roof, 0.14)} />
      <polygon points="86,26 95,26 188,120 168,120" fill={roof} />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <g key={r} stroke="rgba(30,16,8,0.45)" strokeWidth="4" fill="none">
          <line x1={14 + r * 13} y1={112 - r * 14} x2={94} y2={34 + r * 2} />
          <line x1={96} y1={34 + r * 2} x2={178 - r * 13} y2={112 - r * 14} />
        </g>
      ))}
      {Array.from({ length: 42 }, (_, i) => {
        const r = Math.floor(i / 7), c = i % 7;
        return (
          <rect key={`rb${i}`}
            x={c < 3 ? 26 + c * 20 + r * 9 : 104 + (c - 3) * 19 - r * 4}
            y={104 - r * 13} width={11} height={7} rx={3}
            fill={shade(roof, vary(i * 3) + (i % 4 === 0 ? 0.3 : 0.05))}
            opacity="0.8" />
        );
      })}
      <rect x={86} y={18} width={19} height={13} rx={5} fill={trim} />
      <line x1={2} y1={120} x2={188} y2={120} stroke={trim} strokeWidth="7" strokeLinecap="round" />
      {/* jendela menyala kiri-kanan */}
      {win(36)}
      {win(116)}
      {/* pintu lengkung tengah + anak tangga */}
      <path d="M76 330 L76 258 Q76 232 95 232 Q114 232 114 258 L114 330 Z"
        fill={trim} />
      <path d="M82 330 L82 260 Q82 240 95 240 Q108 240 108 260 L108 330 Z"
        fill="#7d4a28" />
      <rect x={88} y={252} width={14} height={20} rx={6} fill="#ffd23c" opacity="0.95" />
      <circle cx={107} cy={292} r={4} fill="#ffd23c" />
      <rect x={70} y={330} width={50} height={9} rx={4} fill={trim} />
      {/* teras: lantai + pagar dua sisi (celah pintu) */}
      <rect x={8} y={330} width={176} height={13} rx={4} fill="#8a5a3a" />
      <rect x={8} y={330} width={176} height={5} fill="#c98a52" />
      {[14, 34, 54].map((px) => (
        <rect key={px} x={px} y={292} width={7} height={40} fill="#8a5a3a" />
      ))}
      {[130, 150, 170].map((px) => (
        <rect key={px} x={px} y={292} width={7} height={40} fill="#8a5a3a" />
      ))}
      <rect x={10} y={288} width={60} height={8} rx={4} fill={trim} />
      <rect x={124} y={288} width={60} height={8} rx={4} fill={trim} />
      {/* lentera teras kanan */}
      <g className={reduced ? undefined : "anim-ph-lantern"}>
        <line x1={178} y1={196} x2={178} y2={222} stroke="#2b2350" strokeWidth="4" />
        <rect x={166} y={220} width={24} height={30} rx={6} fill="#ffd23c"
          stroke={trim} strokeWidth="4" />
        <circle cx={178} cy={235} r={34} fill={`url(#${glowId})`}
          className={reduced ? undefined : "anim-ph-glow"} />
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
