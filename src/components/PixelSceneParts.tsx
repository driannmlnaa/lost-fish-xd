import { useEffect, useRef, useState } from "react";
import type { PetRoleId } from "../data/systems";
import { PetShape } from "./PetShape";
import { ROD_ART, rodArtFor } from "./RodIcon";
import { useGameSelector } from "../hooks/useGameStore";
import characterPng from "../assets/pixel-fisher/character-pixel.png";
import boatPng from "../assets/pixel-fisher/boat-pixel.png";
import boatBackPng from "../assets/pixel-fisher/boat-back-pixel.png";
import coolerPng from "../assets/pixel-fisher/cooler-pixel.png";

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

/* Character + boat + cooler + pet dirakit di sini —
   cooler di buritan kiri, character di tengah, boat
   panjang menutup kaki character dan dasar cooler, pet
   aktif duduk di buritan kiri character. Character,
   boat, dan cooler buatan builder sendiri (permintaan
   Andrian 1 Jan 2027: "Character dari buatanmu sendiri"),
   gaya pixel seperti gambar referensi kirimannya: anak
   bertopi biru-putih, rambut cokelat, jaket biru garis
   putih, tanpa mulut; perahu kayu cokelat panjang
   bermotor tempel + percikan air biru; cooler biru tutup
   putih. Sprite digambar piksel demi piksel di grid
   16-bit (tools/draw-pixel-sprites.py: character
   96x128 membulat chibi tidak ngotak, boat 320x76,
   cooler 96x56, pet 96x96 terpisah) ditampilkan pixelated
   supaya pikselnya chunky. Lengan kanan character hanya
   sampai bahu di sprite: lengan + tangan digambar
   dinamis 50 bentuk (HAND_FORMS di FisherRod) mengikuti
   angkat-turun rod dengan smooth. Rod dinamis mengikuti joran
   terpasang (FisherRod, tangan nempel gagang), bentuknya
   ditebalkan berkotak khas pixel seperti joran cokelat
   di gambar referensi. Satu-satunya gambar
   character/boat/cooler: beranda semua zona (FisherRig)
   dan minigame tarik ikan memakai komponen ini persis.
   Koordinat lokal kanvas acuan: boat x15-655, bibir boat
   y~812, dasar percikan air y942, puncak topi character
   y458 (character berdiri di boat: bahu/lengan/celana/
   kaki/kaus kaki terlihat, bibir boat memotong di
   pergelangan kaki, tangan kanan memegang gagang rod). Kotak tiap sprite mengikuti rasio
   aslinya dan pemanggil menskala seragam (x = y):
   proporsi sama, tidak gepeng. Character + boat + pet
   diam, tidak goyang.
   Duduk natural + sampan panjang lebar (1 Jan 2027):
   character duduk di bangku sampan (paha terbuka, lutut
   tekuk, betis tertutup bibir sampan), sampan 720x173
   lokal (dulu 640x152) interior lebar berbangku. */
export function FisherCharacter() {
  /* Character duduk tanpa kaki (2 Jan 2027): sprite hanya
     kepala + badan duduk, hem jaket berakhir di bibir
     sampan — paha/betis/sepatu tidak digambar karena
     tertutup sampan. Topi kecil pas kepala, dua mata
     hitam saja. Grid 96x128 ditampilkan 225x384
     pixelated di y486; bahu kanan lokal ~(396,684):
     lengan + tangan 50 bentuk digambar dinamis dari bahu
     itu ke gagang rod (FisherRod). Diam, tidak goyang. */
  return (
    <image href={characterPng} x={237} y={486} width={225} height={384}
      preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
  );
}

export function FisherBoat({ castStage = null, reduced = false, pet = null }: {
  castStage?: string | null;
  reduced?: boolean;
  /* Pet aktif duduk di buritan: digambar sesudah cooler
     (kucing tidak tertutup cooler) tetapi sebelum lambung,
     jadi badannya di dalam perahu dan kepalanya kelihatan
     jelas di atas bibir boat. Agak sedikit besar
     (permintaan Andrian). Diam, tidak goyang. */
  pet?: { id: PetRoleId; level: number; name: string } | null;
  /* rim/rimSide: cahaya tepi zona, tidak dipakai sprite
     pixel (warnanya sudah jadi dari gambar kiriman);
     prop dipertahankan supaya pemanggil lama tidak berubah. */
  rim?: string;
  rimSide?: "kanan" | "kiri";
}) {
  /* Character + boat diam, tidak goyang sama sekali
     (permintaan Andrian "jangan buat goyang"): tidak ada
     animasi idle/lompat pada character maupun sampan. */
  return (
    <g>
        {/* lapis belakang sampan: interior lebar + bangku
            duduk + motor, di belakang character supaya
            character duduk di dalam sampan */}
        <image href={boatBackPng} x={-25} y={769} width={720} height={173}
          preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
        {/* cooler biru di buritan kiri, di belakang
            character; dasarnya tertutup bibir boat.
            Box ini juga tempat penghasilan offline
            (ketuk cooler = ambil koin). */}
        <image href={coolerPng} x={108} y={738} width={152} height={90}
          preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
        <FisherCharacter />
        {pet && (
          <foreignObject x="116" y="650" width="142" height="142">
            <PetShape petId={pet.id} level={pet.level} size={136}
              label={`${pet.name} level ${pet.level}`} />
          </foreignObject>
        )}
        {/* sampan kayu panjang lebar + bangku duduk +
            percikan air, digambar terakhir menutup betis
            character yang duduk */}
        <image href={boatPng} x={-25} y={769} width={720} height={173}
          preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
        {castStage === "pamer" && !reduced && (
          <g fill="#ffd23c" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round">
            <polygon points="150,560 158,582 180,582 163,595 170,617 150,604 130,617 137,595 120,582 142,582" />
            <polygon points="540,590 547,607 565,607 551,618 556,636 540,625 524,636 529,618 515,607 533,607" />
          </g>
        )}
    </g>
  );
}

/* Rod buatan builder (permintaan Andrian "pakai buatanmu
   aja rodnya"; tangan diperbaiki atas "tangannya patah
   perbaiki"): SVG ramping mengikuti joran terpasang —
   batang meruncing ke ujung, gagang berbalut cincin aksen
   + tutup ujung, reel berspool + engkol, cincin senar —
   warna batang/gagang/aksen dari ROD_ART yang sama dengan
   ikon/kartu joran, jadi equip langsung terbaca di tangan
   character. Beranda dan minigame memakai komponen ini
   persis; yang beda hanya geometrinya (start = titik
   genggam tangan utama character, tip = ujung rod yang
   turun mengikuti tahap lemparan/tegangan, gripCell =
   ukuran sel sprite character di koordinat pemanggil:
   beranda 3,12, minigame 1,62).
   Tangan nempel rod: kepalan pixel 7x6 sel seukuran sel
   sprite character (peta FIST_* di bawah, jempol di sisi
   atas, garis jari di ujung bawah kepalan, sisi
   pergelangan tanpa outline supaya menyambung lengan
   sprite) menggenggam gagang — tangan utama di start,
   tangan belakang rapat di belakangnya, keduanya di atas
   bibir boat. Lengan + manset digambar utuh di sprite
   (satu manset per pergelangan); grup rod hanya membawa
   kepalannya, jadi saat rod berayun/melengkung kepalan
   ikut rod dan tetap menutup sambungan pergelangan.
   Senar + pelampung tetap digambar dinamis oleh
   pemanggil. */
const FIST_FRONT = [
  "..SSKK...",
  ".SSSSSK..",
  "SSSSSSSK.",
  "SSSSSSSSK",
  "KSSSSSSSK",
  "KsSsSsSsK",
  ".KKKKKKK.",
];
const FIST_REAR = [
  "...KKSS..",
  "..KSSSSS.",
  ".KSSSSSSS",
  "KSSSSSSSS",
  "KSSSSSSSK",
  "KsSsSsSsK",
  ".KKKKKKK.",
];
/* 50 BENTUK TANGAN (permintaan Andrian: "tangan punya 50
   bentuk biar angkat turun rod smooth"): 50 pose lengan+
   kepalan dari rod paling turun (bentuk 0) sampai paling
   terangkat (bentuk 49). Tiap bentuk beda posisi siku
   (elbowX/elbowY), tekukan jari kepalan (curl), dan posisi
   jempol (thumb); FisherRig menggerakkan lift 0..1 dengan
   pegas requestAnimationFrame, jadi bentuk berganti
   bertahap 0->49 / 49->0 mengikuti angkat-turun rod,
   tidak melompat. Tangan selalu menempel gagang karena
   lengan digambar dari bahu character ke titik genggam
   yang sama dengan pangkal rod. */
export const HAND_FORMS = Array.from({ length: 50 }, (_, i) => {
  const t = i / 49;
  return {
    index: i,
    lift: t,
    elbowX: Math.sin(t * Math.PI) * 2.2 - t * 1.4,
    elbowY: 3.4 - t * 4.6 + Math.sin(t * Math.PI) * 0.8,
    curl: 0.55 + t * 0.45,
    thumb: Math.round(t * 2),
  };
});
export function handFormForLift(lift: number) {
  const clamped = Math.max(0, Math.min(1, lift));
  return HAND_FORMS[Math.round(clamped * 49)]!;
}
const FIST_COLORS: Record<string, string> = {
  K: "#141414", /* outline hitam sprite character referensi */
  S: "#ffd7ae", /* kulit character referensi */
  s: "#d68a60", /* garis jari */
};

export function FisherRod({ start, tip, ctrl, gripCell = 3.6,
  shoulder, lift = 0.4 }: {
  start: { x: number; y: number };
  ctrl?: { x: number; y: number };
  tip: { x: number; y: number };
  gripCell?: number;
  /* Bahu kanan character + lift angkat rod 0..1: lengan
     digambar dari bahu ke gagang memakai bentuk tangan
     ke-round(lift*49) dari 50 HAND_FORMS. */
  shoulder?: { x: number; y: number };
  lift?: number;
}) {
  const handForm = handFormForLift(lift);
  const gearId = useGameSelector(
    (s) => s.gear.equipped.joran, "joran-bambu");
  const art = rodArtFor(gearId) ?? ROD_ART["joran-bambu"]!;
  const dx = tip.x - start.x;
  const dy = tip.y - start.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len, uy = dy / len;
  /* Perp tegak lurus batang: (uy,-ux) menunjuk ke atas
     (lengkung rod), lawannya ke bawah (reel + cincin). */
  const px = uy, py = -ux;
  const u = len / 250; /* satuan skala rod: beranda ~1, minigame ~0,6 */
  const c = ctrl ?? {
    x: (start.x + tip.x) / 2 + px * len * 0.05,
    y: (start.y + tip.y) / 2 + py * len * 0.05,
  };
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * c.x + t * t * tip.x,
    y: (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * c.y + t * t * tip.y,
  });
  const butt = { x: start.x - ux * 40 * u, y: start.y - uy * 40 * u };
  const gripEnd = { x: start.x + ux * 26 * u, y: start.y + uy * 26 * u };
  const rear = { x: start.x - ux * 17 * u, y: start.y - uy * 17 * u };
  const reelBase = at(0.17);
  const reel = {
    x: reelBase.x - px * 20 * u, y: reelBase.y - py * 20 * u,
  };
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;

  /* Kepalan pixel menggenggam gagang: peta sel diputar
     mengikuti sudut rod, selnya seukuran sel sprite. */
  const fist = (
    center: { x: number; y: number }, map: string[], key: string,
  ) => (
    <g key={key}
      transform={`translate(${center.x} ${center.y}) rotate(${angle})`}>
      {map.flatMap((row, r) => [...row].map((ch, col) =>
        ch === "." ? null : (
          <rect key={`${r}-${col}`}
            x={(col - 4) * gripCell} y={(r - 2.5) * gripCell}
            width={gripCell * 1.04} height={gripCell * 1.04}
            fill={FIST_COLORS[ch]} />
        )))}
    </g>
  );

  /* Batang pixel 16-bit bertangga: sel kotak sepanjang
     kurva yang sama, ukuran outline + isi menyusut ke
     ujung (bukan garis mulus), seperti rod cokelat di
     referensi Andrian. */
  const blankCells = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29;
    const p = at(t);
    return { ...p, t, out: (11 - t * 5.6) * u, fill: (7.6 - t * 4.2) * u };
  });
  /* Lengan bentuk tangan terpilih: sel pixel sepanjang
     kurva bahu -> siku -> genggam, lengan baju biru di
     paruh pertama, kulit di paruh kedua, outline hitam
     di belakangnya. Siku bergeser per bentuk (50 bentuk),
     jadi angkat-turun rod terbaca smooth, tangan tidak
     pernah lepas dari gagang. */
  const armCells = shoulder ? Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const elbow = {
      x: (shoulder.x + start.x) / 2 + handForm.elbowX * gripCell,
      y: (shoulder.y + start.y) / 2 + handForm.elbowY * gripCell,
    };
    return {
      x: (1 - t) * (1 - t) * shoulder.x + 2 * (1 - t) * t * elbow.x
        + t * t * start.x,
      y: (1 - t) * (1 - t) * shoulder.y + 2 * (1 - t) * t * elbow.y
        + t * t * start.y,
      sleeve: t < 0.55,
    };
  }) : [];
  const armSize = gripCell * 2.5;
  return (
    <g data-hand-forms="50" data-hand-form={handForm.index}>
      {armCells.map((cell, i) => (
        <rect key={`arm-o${i}`} x={cell.x - armSize / 2 - gripCell * 0.45}
          y={cell.y - armSize / 2 - gripCell * 0.45}
          width={armSize + gripCell * 0.9}
          height={armSize + gripCell * 0.9} fill="#141414" />
      ))}
      {armCells.map((cell, i) => (
        <rect key={`arm${i}`} x={cell.x - armSize / 2}
          y={cell.y - armSize / 2} width={armSize} height={armSize}
          fill={cell.sleeve ? "#106eeb" : "#ffd5aa"} />
      ))}
      {/* Batang melengkung meruncing bertangga pixel:
          sel outline gelap, sel warna joran, kilau sel
          kecil di sisi atas. */}
      {blankCells.map((cell, i) => (
        <rect key={`o${i}`} x={cell.x - cell.out / 2}
          y={cell.y - cell.out / 2}
          width={cell.out} height={cell.out} fill="#141414" />
      ))}
      {blankCells.map((cell, i) => (
        <rect key={`f${i}`} x={cell.x - cell.fill / 2}
          y={cell.y - cell.fill / 2}
          width={cell.fill} height={cell.fill} fill={art.blank} />
      ))}
      {blankCells.filter((_, i) => i % 2 === 0).map((cell, i) => (
        <rect key={`h${i}`}
          x={cell.x + px * cell.fill * 0.22 - 1.1 * u}
          y={cell.y + py * cell.fill * 0.22 - 1.1 * u}
          width={2.2 * u} height={2.2 * u}
          fill="#ffffff" opacity="0.35" />
      ))}
      {/* Balutan aksen di sambungan ruas batang. */}
      {[0.28, 0.52, 0.74].map((t) => {
        const p = at(t);
        return (
          <line key={`w${t}`}
            x1={p.x + px * 4.5 * u} y1={p.y + py * 4.5 * u}
            x2={p.x - px * 4.5 * u} y2={p.y - py * 4.5 * u}
            stroke={art.accent} strokeWidth={2.6 * u}
            strokeLinecap="round" />
        );
      })}
      {/* Cincin senar di bawah batang. */}
      {[0.42, 0.62, 0.82].map((t) => {
        const p = at(t);
        const gx = p.x - px * 9 * u, gy = p.y - py * 9 * u;
        return (
          <g key={t}>
            <line x1={p.x} y1={p.y} x2={gx} y2={gy}
              stroke="#1b2250" strokeWidth={2.8 * u} strokeLinecap="round" />
            <circle cx={gx} cy={gy} r={4.2 * u} fill="none"
              stroke={art.accent} strokeWidth={2.8 * u} />
            <circle cx={gx} cy={gy} r={1.6 * u} fill="none"
              stroke="#ffffff" strokeWidth={1.2 * u} opacity="0.8" />
          </g>
        );
      })}
      {/* Ornamen ujung khas joran terpasang. */}
      <polygon
        points={`${tip.x},${tip.y - 8 * u} ${tip.x + 5.5 * u},${tip.y} ${tip.x},${tip.y + 8 * u} ${tip.x - 5.5 * u},${tip.y}`}
        fill={art.accent} stroke="#1b2250" strokeWidth={2.4 * u}
        strokeLinejoin="round" />
      {/* Gagang ramping dari tutup ujung sampai depan
          kepalan utama, balutan cincin aksen di sela
          kedua kepalan + depan kepalan. */}
      {Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const hx = butt.x + (gripEnd.x - butt.x) * t;
        const hy = butt.y + (gripEnd.y - butt.y) * t;
        return (
          <rect key={`g${i}`} x={hx - 7.5 * u} y={hy - 7.5 * u}
            width={15 * u} height={15 * u} fill="#141414" />
        );
      })}
      {Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const hx = butt.x + (gripEnd.x - butt.x) * t;
        const hy = butt.y + (gripEnd.y - butt.y) * t;
        return (
          <rect key={`gh${i}`} x={hx - 5.6 * u} y={hy - 5.6 * u}
            width={11.2 * u} height={11.2 * u} fill={art.handle} />
        );
      })}
      {[-36, -9.5, 10, 16, 22].map((s) => (
        <line key={s}
          x1={start.x + (ux * s + px * 5) * u}
          y1={start.y + (uy * s + py * 5) * u}
          x2={start.x + (ux * s - px * 5) * u}
          y2={start.y + (uy * s - py * 5) * u}
          stroke={art.accent} strokeWidth={2.4 * u} strokeLinecap="round" />
      ))}
      <circle cx={butt.x} cy={butt.y} r={6 * u} fill={art.accent}
        stroke="#1b2250" strokeWidth={3 * u} />
      {/* Reel berspool di bawah batang dekat kepalan + engkol. */}
      <line x1={reelBase.x} y1={reelBase.y} x2={reel.x} y2={reel.y}
        stroke="#1b2250" strokeWidth={5 * u} strokeLinecap="round" />
      <circle cx={reel.x} cy={reel.y} r={12 * u} fill={art.accent}
        stroke="#1b2250" strokeWidth={3.6 * u} />
      <circle cx={reel.x} cy={reel.y} r={7 * u} fill={art.handle} />
      <circle cx={reel.x} cy={reel.y} r={5 * u} fill="none"
        stroke="#ffffff" strokeWidth={1.4 * u} opacity="0.55" />
      <path d={`M${reel.x - 11 * u} ${reel.y - 4 * u} Q${reel.x} ${reel.y - 17 * u} ${reel.x + 11 * u} ${reel.y - 4 * u}`}
        fill="none" stroke="#1b2250" strokeWidth={2.6 * u}
        strokeLinecap="round" />
      <circle cx={reel.x} cy={reel.y} r={3.2 * u} fill="#1b2250" />
      <line x1={reel.x} y1={reel.y}
        x2={reel.x + 11 * u} y2={reel.y + 9 * u}
        stroke="#1b2250" strokeWidth={3.6 * u} strokeLinecap="round" />
      <circle cx={reel.x + 13 * u} cy={reel.y + 11 * u} r={4 * u}
        fill="#fff3d6" stroke="#1b2250" strokeWidth={2.2 * u} />
      {/* Tangan nempel gagang: kepalan pixel belakang dulu,
          utama di start, keduanya melingkungi gagang. */}
      {fist(rear, FIST_REAR, "kepalan-belakang")}
      {fist(start, FIST_FRONT, "kepalan-utama")}
    </g>
  );
}

/* Pemancing + pet + rod + senar + pelampung merah-putih.
   Character/boat/cooler buatan builder sendiri gaya
   pixel seperti referensi Andrian, sama di 16 zona dan
   minigame. Kapal skala 0,52 dari kanvas acuan; bahu
   kanan character (366,770), gagang rod bergerak smooth
   (388..402, 808..770) mengikuti lift angkat-turun rod
   dengan 50 bentuk tangan, ujung rod ikut naik-turun
   dan melengkung mengikuti tahap lemparan. */
export function FisherRig({ waiting, castStage, reduced, pet }: {
  waiting: boolean;
  castStage: string | null;
  reduced: boolean;
  pet: { id: PetRoleId; level: number; name: string } | null;
  rim?: string;
  rimSide?: "kanan" | "kiri";
}) {
  const bend = castStage === "menarik" || castStage === "naik" ? 34
    : castStage === "menyambar" ? 26
    : castStage === "mendekat" ? 14
    : waiting ? 16 : 6;
  /* Angkat-turun rod smooth 50 bentuk tangan: lift 0..1
     bergerak pegas requestAnimationFrame menuju target
     tiap tahap (ayun/naik = rod terangkat penuh, lempar =
     rod turun ke depan), dan FisherRod memilih bentuk
     tangan ke-round(lift*49) dari 50 HAND_FORMS. Gagang
     dan ujung rod ikut lift, lengan digambar dari bahu
     character ke gagang, jadi tangan menempel terus
     selama rod naik-turun. Reduced motion: langsung
     ke target tanpa animasi. */
  const liftTarget = castStage === "ayun" || castStage === "naik" ? 1
    : castStage === "menarik" ? 0.88
    : castStage === "pamer" ? 0.8
    : castStage === "menyambar" ? 0.7
    : castStage === "mendekat" ? 0.58
    : castStage === "lempar" ? 0.08
    : waiting ? 0.45 : 0.4;
  const [lift, setLift] = useState(liftTarget);
  const liftRef = useRef(liftTarget);
  useEffect(() => {
    if (reduced) {
      liftRef.current = liftTarget;
      setLift(liftTarget);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const diff = liftTarget - liftRef.current;
      if (Math.abs(diff) < 0.001) {
        liftRef.current = liftTarget;
        setLift(liftTarget);
        return;
      }
      liftRef.current += diff * Math.min(1, dt * 0.014);
      setLift(liftRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [liftTarget, reduced]);
  const grip = { x: 382 + lift * 14, y: 826 - lift * 38 };
  const rodTip = {
    x: 612 - bend * 0.5,
    y: 772 - lift * 64 + bend * 0.7,
  };
  const sag = castStage === "menyambar" || castStage === "menarik" ? 3
    : waiting ? 14 : 42;
  return (
    <g>
      <ellipse cx="322" cy="930" rx="118" ry="14" fill="rgba(10,16,52,0.45)" />
      {/* Sampan diam, tidak bergoyang (permintaan Andrian). */}
      <g>
      <g transform="translate(320 900) scale(0.52) translate(-320 -900)">
        <FisherBoat castStage={castStage} reduced={reduced} pet={pet} />
      </g>
      </g>
      {/* Rod pixel nempel tangan character,
          senar, pelampung 55%/54% */}
      <g className={reduced ? undefined
        : castStage === "menyambar" || castStage === "menarik" || castStage === "naik"
          ? "anim-ph-rod-tension" : undefined}>
      <FisherRod start={grip} tip={rodTip}
        shoulder={{ x: 360, y: 788 }} gripCell={2.7} lift={lift} />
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
