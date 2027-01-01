/* Gambar 16 joran (31 Des 2026): sheet kiriman Andrian
   (4x4, latar hitam) dipotong per joran mengikuti urutan
   kiri-kanan atas-bawah = zona 1-16, latar hitam diolah
   jadi transparan, semua dikanvas 360x240 WebP yang sama
   supaya kartu konsisten dan loading tetap ringan
   (total ±445 KB, dimuat malas hanya yang tampil).
   ROD_ART di bawah tetap dipakai joran SVG di tangan
   character (sampan + minigame): warnanya disamakan
   dengan gambar tiap joran, jadi equip tetap terbaca
   tanpa senar ganda dari gambar. */

import rodBambu from "../assets/rods/joran-bambu.webp";
import rodLentur from "../assets/rods/joran-lentur.webp";
import rodKabut from "../assets/rods/joran-kabut.webp";
import rodBakau from "../assets/rods/joran-bakau.webp";
import rodKaku from "../assets/rods/joran-kaku.webp";
import rodTekanan from "../assets/rods/joran-tekanan.webp";
import rodKristal from "../assets/rods/joran-kristal.webp";
import rodBintang from "../assets/rods/joran-bintang.webp";
import rodGema from "../assets/rods/joran-gema.webp";
import rodObsidian from "../assets/rods/joran-obsidian.webp";
import rodAwan from "../assets/rods/joran-awan.webp";
import rodKabutAbadi from "../assets/rods/joran-kabut-abadi.webp";
import rodSurya from "../assets/rods/joran-surya.webp";
import rodCermin from "../assets/rods/joran-cermin.webp";
import rodGerbangLangit from "../assets/rods/joran-gerbang-langit.webp";
import rodIntiSemesta from "../assets/rods/joran-inti-semesta.webp";

export const ROD_IMAGES: Record<string, string> = {
  "joran-bambu": rodBambu,
  "joran-lentur": rodLentur,
  "joran-kabut": rodKabut,
  "joran-bakau": rodBakau,
  "joran-kaku": rodKaku,
  "joran-tekanan": rodTekanan,
  "joran-kristal": rodKristal,
  "joran-bintang": rodBintang,
  "joran-gema": rodGema,
  "joran-obsidian": rodObsidian,
  "joran-awan": rodAwan,
  "joran-kabut-abadi": rodKabutAbadi,
  "joran-surya": rodSurya,
  "joran-cermin": rodCermin,
  "joran-gerbang-langit": rodGerbangLangit,
  "joran-inti-semesta": rodIntiSemesta,
};

export const rodImageFor = (gearId: string): string | undefined =>
  ROD_IMAGES[gearId];

/* Gambar joran apa adanya (rasio kanvas 3:2 sama semua).
   width = lebar tampil px; tinggi mengikuti rasio. */
export function RodImage({ gearId, width, alt = "" }: {
  gearId: string;
  width: number;
  alt?: string;
}) {
  const src = rodImageFor(gearId);
  if (!src) return null;
  return (
    <img src={src} alt={alt} width={360} height={240}
      loading="lazy" decoding="async" draggable={false}
      style={{
        display: "block", flexShrink: 0,
        width, maxWidth: "100%", height: "auto",
        aspectRatio: "3 / 2",
        objectFit: "contain",
      }} />
  );
}

export type RodMotif =
  | "ruas-bambu" | "ombak" | "kabut" | "akar" | "stripe-karbon"
  | "gelembung" | "kristal" | "bintang" | "gema" | "retak"
  | "sayap" | "bulan-kabut" | "surya" | "cermin" | "halo"
  | "inti-semesta";

export type RodArt = {
  /* Warna batang joran, gagang, dan aksen motif/reel. */
  blank: string;
  handle: string;
  accent: string;
  motif: RodMotif;
  /* Titik kontrol lengkung batang: makin jauh dari garis
     lurus (34,30) makin melengkung; karbon lurus kaku. */
  bend: readonly [number, number];
};

/* Palet disamakan dengan gambar sheet Andrian per joran. */
export const ROD_ART: Record<string, RodArt> = {
  "joran-bambu": { blank: "#c9974f", handle: "#8a5a2b", accent: "#5d8a3c", motif: "ruas-bambu", bend: [35, 31] },
  "joran-lentur": { blank: "#a06a35", handle: "#6b4a2f", accent: "#38b6e8", motif: "ombak", bend: [29, 25] },
  "joran-kabut": { blank: "#4a4356", handle: "#2e2a38", accent: "#ffb52e", motif: "kabut", bend: [35, 31] },
  "joran-bakau": { blank: "#7a5230", handle: "#4e3421", accent: "#4c9a4c", motif: "akar", bend: [36, 32] },
  "joran-kaku": { blank: "#2b3350", handle: "#141926", accent: "#4cc9f0", motif: "stripe-karbon", bend: [34, 30] },
  "joran-tekanan": { blank: "#1d4e89", handle: "#0f2c4d", accent: "#7fd4ff", motif: "gelembung", bend: [34, 30] },
  "joran-kristal": { blank: "#3a7bd5", handle: "#274b8f", accent: "#a8e8ff", motif: "kristal", bend: [35, 31] },
  "joran-bintang": { blank: "#2b3a8f", handle: "#1a2260", accent: "#ffd93c", motif: "bintang", bend: [35, 31] },
  "joran-gema": { blank: "#3a3a42", handle: "#1c1c22", accent: "#ff7a1a", motif: "retak", bend: [36, 32] },
  "joran-obsidian": { blank: "#33283f", handle: "#171021", accent: "#b45cff", motif: "kristal", bend: [34, 30] },
  "joran-awan": { blank: "#d9c9a8", handle: "#a8842e", accent: "#ffffff", motif: "sayap", bend: [32, 28] },
  "joran-kabut-abadi": { blank: "#8f7fd5", handle: "#55448f", accent: "#d8ccff", motif: "bulan-kabut", bend: [33, 29] },
  "joran-surya": { blank: "#e8a00c", handle: "#92400e", accent: "#ffd93c", motif: "surya", bend: [35, 31] },
  "joran-cermin": { blank: "#4a90c4", handle: "#2b5a80", accent: "#a8e8ff", motif: "cermin", bend: [34, 30] },
  "joran-gerbang-langit": { blank: "#d9a92e", handle: "#8a6d1f", accent: "#fff3c4", motif: "halo", bend: [35, 31] },
  "joran-inti-semesta": { blank: "#5b2ea6", handle: "#2e1470", accent: "#ffb52e", motif: "inti-semesta", bend: [35, 31] },
};

export const rodArtFor = (gearId: string): RodArt | undefined =>
  ROD_ART[gearId];

/* Motif kecil khas tiap joran; semua bentuk tebal sederhana
   supaya tidak hilang di ukuran ikon. */
function Motif({ art }: { art: RodArt }) {
  const a = art.accent;
  switch (art.motif) {
    case "ruas-bambu":
      return (
        <g stroke={a} strokeWidth="3" strokeLinecap="round">
          <path d="M21 37 L27 43" />
          <path d="M31 27 L37 33" />
          <path d="M41 17 L47 23" />
        </g>
      );
    case "ombak":
      return (
        <path d="M24 59 q4.5 -4.5 9 0 q4.5 4.5 9 0" fill="none"
          stroke={a} strokeWidth="3" strokeLinecap="round" />
      );
    case "kabut":
      return (
        <g fill="#ffffff" opacity="0.8">
          <ellipse cx="34" cy="54" rx="11" ry="4" />
          <ellipse cx="47" cy="45" rx="8" ry="3.4" />
        </g>
      );
    case "akar":
      return (
        <g>
          <g stroke={art.handle} strokeWidth="3.4" strokeLinecap="round" fill="none">
            <path d="M11 53 L4 60" />
            <path d="M12 54 L11 61" />
            <path d="M13 53 L19 59" />
          </g>
          <path d="M19 41 Q11 33 20 29 Q25 36 19 41 Z" fill={a} />
        </g>
      );
    case "stripe-karbon":
      return (
        <path d="M19 45 Q36 28 51 13" fill="none" stroke={a}
          strokeWidth="2.2" strokeLinecap="round" />
      );
    case "gelembung":
      return (
        <g fill="none" stroke={a} strokeWidth="2.2">
          <circle cx="43" cy="42" r="3.4" />
          <circle cx="52" cy="50" r="2.4" />
          <circle cx="36" cy="52" r="1.9" />
        </g>
      );
    case "kristal":
      return (
        <path d="M53 2 L59.5 10 L53 18 L46.5 10 Z" fill={a}
          stroke="#4c2a85" strokeWidth="1.8" strokeLinejoin="round" />
      );
    case "bintang":
      return (
        <path d="M51 1 L53.4 7.6 L60 10 L53.4 12.4 L51 19 L48.6 12.4 L42 10 L48.6 7.6 Z"
          fill={a} stroke="#b07d00" strokeWidth="1.4" strokeLinejoin="round" />
      );
    case "gema":
      return (
        <g fill="none" stroke={a} strokeWidth="2.6" strokeLinecap="round">
          <path d="M45 3 A10 10 0 0 1 61 17" />
          <path d="M41 0.5 A15 15 0 0 1 63.5 21" opacity="0.65" />
        </g>
      );
    case "retak":
      return (
        <path d="M21 45 L28 38 L25.5 34 L34 27 L32.5 22.5 L41 16"
          fill="none" stroke={a} strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
      );
    case "sayap":
      return (
        <g fill={a} stroke="#bcd9f5" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M17 47 Q5 45 3 33 Q12 35 17 42 Z" />
          <path d="M18 50 Q9 51 5 43 Q13 43 18 47 Z" />
        </g>
      );
    case "bulan-kabut":
      return (
        <g>
          <ellipse cx="36" cy="55" rx="10" ry="3.8" fill="#ffffff" opacity="0.75" />
          <path d="M57 2 A8.5 8.5 0 1 0 57 19 A6.8 6.8 0 1 1 57 2 Z" fill={a} />
        </g>
      );
    case "surya":
      return (
        <g stroke={a} strokeWidth="2.8" strokeLinecap="round">
          <path d="M53 0.5 L53 3.5" />
          <path d="M44 3 L46 5.5" />
          <path d="M62 3 L60 5.5" />
          <path d="M42.5 10 L45.5 10" />
          <path d="M60.5 10 L63.5 10" />
          <circle cx="53" cy="10" r="5" fill="#ffd93c" stroke="#e8890c" strokeWidth="1.8" />
        </g>
      );
    case "cermin":
      return (
        <g>
          <path d="M28 36 Q42 22 51 13" fill="none" stroke={a}
            strokeWidth="2.6" strokeLinecap="round" />
          <path d="M44 34 L45.6 38.4 L50 40 L45.6 41.6 L44 46 L42.4 41.6 L38 40 L42.4 38.4 Z"
            fill={a} />
        </g>
      );
    case "halo":
      return (
        <ellipse cx="53" cy="7" rx="9" ry="3.4" fill="none"
          stroke={a} strokeWidth="3" transform="rotate(-18 53 7)" />
      );
    case "inti-semesta":
      return (
        <g>
          <ellipse cx="53" cy="10" rx="11" ry="4" fill="none"
            stroke={a} strokeWidth="2.2" transform="rotate(-24 53 10)" />
          <circle cx="53" cy="10" r="5.4" fill="#c77dff" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="51.4" cy="8.2" r="1.6" fill="#ffffff" />
          <circle cx="40" cy="42" r="1.7" fill={a} />
          <circle cx="48" cy="52" r="1.3" fill={a} />
        </g>
      );
  }
}

export function RodIcon({ gearId, size = 36 }: {
  gearId: string;
  size?: number;
}) {
  const art = rodArtFor(gearId);
  if (!art) return null;
  const [cx, cy] = art.bend;
  const blankPath = `M14 50 Q${cx} ${cy} 54 10`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64"
      role="img" aria-hidden="true" focusable="false"
      style={{ display: "block", flexShrink: 0 }}>
      {/* Senar + kail dari ujung joran. */}
      <path d="M54 10 Q60.5 21 57.5 32" fill="none"
        stroke="#5b7aa8" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M57.5 32 L57.5 38 Q57.5 42.5 53.8 41.6 Q50.6 40.8 51.2 37"
        fill="none" stroke="#3d4a63" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" />
      {/* Batang: garis luar gelap tipis supaya joran pucat
          tetap terbaca di lingkaran ikon yang terang. */}
      <path d={blankPath} fill="none" stroke="#1b2250" opacity="0.22"
        strokeWidth="8.6" strokeLinecap="round" />
      <path d={blankPath} fill="none" stroke={art.blank}
        strokeWidth="5.6" strokeLinecap="round" />
      {/* Gagang. */}
      <path d="M8.5 55.5 L18 46" fill="none" stroke={art.handle}
        strokeWidth="8" strokeLinecap="round" />
      {/* Reel di bawah batang + engkol. */}
      <path d="M23 45 L29 50" stroke="#3d4a63" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="30.5" cy="51.5" r="2.4" fill="#3d4a63" />
      <circle cx="21.5" cy="43.5" r="6.4" fill={art.accent}
        stroke="#1b2250" strokeWidth="2.2" />
      <circle cx="21.5" cy="43.5" r="2.3" fill="#1b2250" />
      <Motif art={art} />
    </svg>
  );
}
