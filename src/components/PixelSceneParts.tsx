import { useEffect, useRef, useState } from "react";
import type { PetRoleId } from "../data/systems";
import { PetShape } from "./PetShape";
import { ROD_ART, rodArtFor } from "./RodIcon";
import { useGameSelector } from "../hooks/useGameStore";
import fisherBack16 from "../assets/pixel-fisher/fisher-back-16bit.png";
import voxelBoy from "../assets/pixel-fisher/voxel-boy.png";
import fisherHull16 from "../assets/pixel-fisher/fisher-hull-16bit.png";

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

/* Character voxel/blocky (2 Jan 2027, referensi kiriman
   Andrian workspace/user/files/211264_9_lw72.jpg: gaya
   voxel/bit rapi bersih): sprite hasil
   tools/draw-voxel-boy.py — kepala kubus rambut cokelat
   blok (bidang atas lebih terang, bidang kiri lebih
   gelap), MENGHADAP KESINI ke kamera/pemain (permintaan
   Andrian 2 Jan 2027: "oke buat character menghadap
   kesini"): wajah cuman mata (dua mata hitam persegi
   vertikal kelihatan, tanpa hidung/mulut/alis),
   shadow/shading wajah tetap di sisi KIRI muka (bukan
   kanan), topi biru model cap 🧢 menutupi setengah atas
   rambut: kubah bertingkat (bukan bulat/flat saja) +
   lidah depan (brim) menjulur ke KANAN melewati sisi
   kepala (permintaan Andrian 2 Jan 2027), rambut bawah
   + poni tetap kelihatan di bawah topi, badan agak
   kurus, jaket biru terbuka
   kaos putih di tengah dada, duduk tanpa kaki di perahu kayu
   papan cokelat (hem jaket di bibir perahu),
   layar segitiga putih + tiang di belakangnya, cooler biru di
   buritan kiri (tempat box penghasilan offline) dengan
   pet aktif — kucing oranye / camar EPIC ungu / walrus
   LEGENDARY bermahkota emas dari code kiriman sebelumnya
   (tools/draw-fishing-boy.py) — duduk di atasnya.
   Tangan + rod digambar dinamis (FisherRod) mengikuti
   joran terpasang, TANPA lengan sama sekali (permintaan
   Andrian 2 Jan 2027: "hapus lengannya cuman ada tangan
   aja") — cuman dua tangan yang selalu menggenggam
   gagang persis di tengahnya, reel di bawah batang dekat
   tangan utama, ujung gagang menonjol di belakang tangan
   belakang. Warna tangan sama dengan wajah voxel.
   Satu-satunya gambar character/perahu: beranda semua
   zona (FisherRig) dan minigame tarik ikan memakai
   komponen ini persis. Koordinat lokal: sprite boy
   46x54 sel ditaruh x220 y508 w258 h304 (sel ~5,6 unit),
   bibir perahu y804, dasar lambung y934, puncak rambut
   y508. Pemanggil menskala seragam (x = y): proporsi
   sama, tidak gepeng. Character + perahu + pet diam,
   tidak goyang saat diam. */
const FISHER_OUTLINE = "#26324a";
const FISHER_SKIN = "#f6c79b";
const FISHER_SKIN_D = "#e8ae7e";

function FisherSprite({ href }: { href: string }) {
  return (
    <image href={href} x={0} y={350} width={684} height={612}
      preserveAspectRatio="none"
      style={{ imageRendering: "pixelated" }} />
  );
}

export function FisherCharacter() {
  return (
    <image href={voxelBoy} x={220} y={508} width={258} height={304}
      preserveAspectRatio="none"
      style={{ imageRendering: "pixelated" }} />
  );
}

export function FisherBoat({ castStage = null, reduced = false, pet = null }: {
  castStage?: string | null;
  reduced?: boolean;
  /* Pet aktif duduk di atas cooler buritan kiri: digambar
     sebelum lambung, kepalanya kelihatan jelas di atas
     bibir perahu. Agak sedikit besar (permintaan
     Andrian). Diam, tidak goyang. */
  pet?: { id: PetRoleId; level: number; name: string } | null;
  /* rim/rimSide: cahaya tepi zona, tidak dipakai gambar
     ini (warnanya sudah jadi); prop dipertahankan supaya
     pemanggil lama tidak berubah. */
  rim?: string;
  rimSide?: "kanan" | "kiri";
}) {
  /* Character + perahu diam, tidak bergoyang sama sekali
     (permintaan Andrian "jangan buat goyang"): tidak ada
     animasi idle/lompat pada character maupun perahu.
     Lapisan: layar+tiang+cooler, character 16-bit, pet,
     lalu lambung menutup badan bawah + dasar cooler. */
  return (
    <g>
      <FisherSprite href={fisherBack16} />
      <FisherCharacter />
      {pet && (
        <foreignObject x="96" y="592" width="168" height="168">
          <PetShape petId={pet.id} level={pet.level} size={168}
            label={`${pet.name} level ${pet.level}`} />
        </foreignObject>
      )}
      <FisherSprite href={fisherHull16} />
      {castStage === "pamer" && !reduced && (
        <g fill="#ffd23c" stroke={FISHER_OUTLINE} strokeWidth={4}>
          <polygon points="170,540 178,562 200,562 183,575 190,597 170,584 150,597 157,575 140,562 162,562" />
          <polygon points="536,580 543,597 561,597 547,608 552,626 536,615 520,626 525,608 511,597 529,597" />
        </g>
      )}
    </g>
  );
}

/* Rod buatan builder mengikuti joran terpasang: batang
   mulus meruncing ke ujung, gagang berbalut cincin aksen
   + tutup ujung, reel berspool + engkol, cincin senar —
   warna batang/gagang/aksen dari ROD_ART yang sama
   dengan ikon/kartu joran, jadi equip langsung terbaca
   di tangan character. Beranda dan minigame memakai
   komponen ini persis; yang beda hanya geometrinya
   (start = titik genggam tangan utama, tip = ujung rod,
   gripCell = satuan skala tangan: beranda 2,36,
   minigame 1,17).
   Pancing dibenarkan dari gambar statis kiriman (rod
   meleset di atas tangan, reel tertutup tangan): kedua
   tangan menggenggam gagang persis di tengahnya —
   tangan utama di start, tangan belakang di garis rod
   yang sama di belakangnya, ujung gagang + tutupnya
   menonjol keluar di belakang tangan belakang, reel
   berspool di bawah batang di depan tangan utama tidak
   tertutup tangan. Tanpa lengan (permintaan Andrian:
   cuman ada tangan aja) — hanya dua tangan pixel
   membulat warna kulit character yang menggenggam
   gagang. */
export const HAND_FORMS = Array.from({ length: 50 }, (_, i) => {
  const t = i / 49;
  return {
    index: i,
    lift: t,
    curl: 0.55 + t * 0.45,
    thumb: Math.round(t * 2),
  };
});
export function handFormForLift(lift: number) {
  const clamped = Math.max(0, Math.min(1, lift));
  return HAND_FORMS[Math.round(clamped * 49)]!;
}

export function FisherRod({ start, tip, ctrl, gripCell = 3.6,
  lift = 0.4 }: {
  start: { x: number; y: number };
  ctrl?: { x: number; y: number };
  tip: { x: number; y: number };
  gripCell?: number;
  /* Lift angkat rod 0..1: gagang + kedua tangan (tanpa
     lengan) bergerak kontinu mengikuti lift, jadi
     gerakan rod/tangan smooth; data-hand-form tetap
     melaporkan bentuk terdekat dari 50 bentuk tangan. */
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
  const u = len / 250; /* satuan skala rod: beranda ~0,9, minigame ~0,45 */
  const c = ctrl ?? {
    x: (start.x + tip.x) / 2 + px * len * 0.05,
    y: (start.y + tip.y) / 2 + py * len * 0.05,
  };
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * c.x + t * t * tip.x,
    y: (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * c.y + t * t * tip.y,
  });
  /* Tangan belakang di garis gagang yang sama, ujung
     gagang menonjol di belakangnya (tidak tertelan
     tangan): jarak butt = tangan belakang + 16u. */
  const rearDist = gripCell * 11;
  const buttDist = rearDist + 16 * u;
  const butt = { x: start.x - ux * buttDist, y: start.y - uy * buttDist };
  const gripEnd = { x: start.x + ux * 24 * u, y: start.y + uy * 24 * u };
  const rear = {
    x: start.x - ux * rearDist, y: start.y - uy * rearDist,
  };
  /* Reel di bawah batang di depan tangan utama, cukup
     jauh supaya tidak tertutup tangan. */
  const reelBase = at(0.15);
  const reel = {
    x: reelBase.x - px * 20 * u, y: reelBase.y - py * 20 * u,
  };
  /* Kotak pixel 16-bit: satu sel persegi berpusat di titik
     kurva. Posisi kurvanya kontinu (sub-sel), jadi kotak
     meluncur smooth mengikuti lift, tepinya tetap pixel. */
  const cell = (x: number, y: number, size: number, fill: string,
    key: string, opacity = 1) => (
    <rect key={key} x={x - size / 2} y={y - size / 2}
      width={size} height={size} fill={fill} opacity={opacity} />
  );
  /* Sampel kurva Catmull-Rom lewat titik-titik kontrol. */
  const sample = (
    pts: { x: number; y: number }[], step: number,
  ): { x: number; y: number; t: number }[] => {
    const out: { x: number; y: number; t: number }[] = [];
    const ext = [pts[0]!, ...pts, pts[pts.length - 1]!];
    let total = 0;
    const segLen: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.y - pts[i]!.y);
      segLen.push(l);
      total += l;
    }
    const n = Math.max(2, Math.round(total / step));
    for (let k = 0; k <= n; k++) {
      const dist = (k / n) * total;
      let seg = 0;
      let acc = 0;
      while (seg < segLen.length - 1 && acc + segLen[seg]! < dist) {
        acc += segLen[seg]!;
        seg++;
      }
      const lt = segLen[seg] ? (dist - acc) / segLen[seg]! : 0;
      const p0 = ext[seg]!, p1 = ext[seg + 1]!, p2 = ext[seg + 2]!, p3 = ext[seg + 3]!;
      const cr = (a: number, b: number, cc: number, d: number) =>
        0.5 * ((2 * b) + (-a + cc) * lt +
          (2 * a - 5 * b + 4 * cc - d) * lt * lt +
          (-a + 3 * b - 3 * cc + d) * lt * lt * lt);
      out.push({
        x: cr(p0.x, p1.x, p2.x, p3.x),
        y: cr(p0.y, p1.y, p2.y, p3.y),
        t: k / n,
      });
    }
    return out;
  };

  /* Tangan pixel: kepalan kotak 5x5 ber-shading + jempol,
     alur jari gelap di baris bawah, melingkungi gagang.
     Garis pembatas tangan-badan (permintaan Andrian
     2 Jan 2027: "tangan dan badan bedakan dengan garis
     aja buat pembatas perbedaan"): cincin outline gelap
     7x7 mengelilingi kepalan, jadi tangan selalu terbaca
     terpisah jelas dari badan di belakangnya. */
  const hand = (center: { x: number; y: number }, key: string) => {
    const s = gripCell * 1.62;
    const rows = [
      ".KKK.",
      "KSSSK",
      "KSHSK",
      "KsssK",
      ".KKK.",
    ];
    const tones: Record<string, string> = {
      K: FISHER_OUTLINE, S: FISHER_SKIN, H: "#ffe9cc", s: FISHER_SKIN_D,
    };
    const ring = [];
    for (let r = -3; r <= 3; r++) {
      for (let col = -3; col <= 3; col++) {
        if (Math.max(Math.abs(r), Math.abs(col)) !== 3) continue;
        if (Math.abs(r) === 3 && Math.abs(col) === 3) continue;
        ring.push(cell(center.x + col * s, center.y + r * s,
          s * 1.04, FISHER_OUTLINE, `${key}-ring-${r}-${col}`));
      }
    }
    return (
      <g key={key}>
        {ring}
        {cell(center.x - s * 1.7, center.y - s * 1.5, s * 1.15,
          FISHER_OUTLINE, `${key}-to`)}
        {cell(center.x - s * 1.7, center.y - s * 1.5, s * 0.8,
          FISHER_SKIN, `${key}-t`)}
        {rows.flatMap((row, r) =>
          [...row].map((ch, col) => ch === "." ? null :
            cell(center.x + (col - 2) * s, center.y + (r - 2) * s,
              s * 1.04, tones[ch]!, `${key}-${r}-${col}`)))}
      </g>
    );
  };
  /* Batang rod: kotak pixel mengikuti kurva kuadratik
     butt -> ctrl -> tip, meruncing ke ujung, highlight
     sel kecil di sisi atas, outline gelap di belakang. */
  const blankPts = sample([butt, c, tip], Math.max(2.4, 3.2 * u));
  const blankSize = (t: number) => Math.max(2.6, (9.5 - 6 * t) * u);
  const gripPts = sample([butt, gripEnd], Math.max(2.4, 3 * u));
  const reelCells = [];
  {
    const s = Math.max(2.2, 3.4 * u);
    for (let r = -3; r <= 3; r++) {
      for (let col = -3; col <= 3; col++) {
        const d = Math.hypot(col, r);
        if (d > 3.4) continue;
        const fill = d > 2.6 ? FISHER_OUTLINE
          : d > 1.7 ? art.accent
          : d > 0.8 ? art.handle : FISHER_OUTLINE;
        reelCells.push(cell(reel.x + col * s, reel.y + r * s,
          s * 1.05, fill, `reel-${r}-${col}`));
      }
    }
    reelCells.push(cell(reel.x - s * 1.6, reel.y - s * 1.6, s,
      "#ffffff", "reel-hi", 0.75));
  }
  return (
    <g data-hand-forms="50" data-hand-form={handForm.index}
      data-fisher-16bit="pixel-smooth">
      {/* tanpa lengan: cuman tangan di gagang (di bawah,
          sesudah batang/gagang/reel) */}
      {/* batang melengkung meruncing kotak pixel */}
      {blankPts.map((p, i) =>
        cell(p.x, p.y, blankSize(p.t) + 2.4 * u, FISHER_OUTLINE, `bo${i}`))}
      {blankPts.map((p, i) =>
        cell(p.x, p.y, blankSize(p.t), art.blank, `bb${i}`))}
      {blankPts.filter((_, i) => i % 2 === 0).map((p, i) =>
        cell(p.x + px * blankSize(p.t) * 0.22,
          p.y + py * blankSize(p.t) * 0.22,
          Math.max(1.4, blankSize(p.t) * 0.34), "#ffffff", `bh${i}`, 0.5))}
      {/* balutan aksen di sambungan ruas batang */}
      {[0.3, 0.54, 0.76].map((t) => {
        const p = at(t);
        return cell(p.x, p.y, blankSize(t) + 1.6 * u, art.accent, `w${t}`);
      })}
      {/* cincin senar pixel di bawah batang */}
      {[0.44, 0.64, 0.84].map((t) => {
        const p = at(t);
        const gx = p.x - px * 9 * u, gy = p.y - py * 9 * u;
        return (
          <g key={t}>
            {sample([p, { x: gx, y: gy }], 2.6 * u).map((q, i) =>
              cell(q.x, q.y, 2.6 * u, FISHER_OUTLINE, `g${t}-${i}`))}
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return cell(gx + Math.cos(a) * 4.2 * u,
                gy + Math.sin(a) * 4.2 * u, 2.7 * u, art.accent,
                `gr${t}-${i}`);
            })}
          </g>
        );
      })}
      {/* ornamen ujung khas joran terpasang */}
      {cell(tip.x, tip.y, 9 * u, FISHER_OUTLINE, "tip-o")}
      {cell(tip.x, tip.y, 6.4 * u, art.accent, "tip")}
      {cell(tip.x - 1.4 * u, tip.y - 1.4 * u, 2.2 * u, "#ffffff", "tip-h", 0.8)}
      {/* gagang kotak pixel dari tutup ujung sampai depan
          tangan utama, balutan aksen di sela kedua tangan */}
      {gripPts.map((p, i) =>
        cell(p.x, p.y, 13.5 * u, FISHER_OUTLINE, `go${i}`))}
      {gripPts.map((p, i) =>
        cell(p.x, p.y, 10.5 * u, art.handle, `gb${i}`))}
      {gripPts.filter((_, i) => i % 2 === 0).map((p, i) =>
        cell(p.x + px * 2.6 * u, p.y + py * 2.6 * u, 3 * u,
          "#ffffff", `gh${i}`, 0.35))}
      {[-38, -10, 12, 20].map((sv) =>
        cell(start.x + ux * sv * u, start.y + uy * sv * u,
          12 * u, art.accent, `ring${sv}`))}
      {cell(butt.x, butt.y, 12 * u, FISHER_OUTLINE, "butt-o")}
      {cell(butt.x, butt.y, 9 * u, art.accent, "butt")}
      {/* reel pixel berspool di bawah batang dekat tangan
          + engkol kotak pixel */}
      {sample([reelBase, reel], 2.8 * u).map((q, i) =>
        cell(q.x, q.y, 4.6 * u, FISHER_OUTLINE, `rs${i}`))}
      {reelCells}
      {sample([reel, { x: reel.x + 11 * u, y: reel.y + 9 * u }], 2.8 * u)
        .map((q, i) => cell(q.x, q.y, 3.4 * u, FISHER_OUTLINE, `rc${i}`))}
      {cell(reel.x + 13 * u, reel.y + 11 * u, 7.6 * u, FISHER_OUTLINE, "rk-o")}
      {cell(reel.x + 13 * u, reel.y + 11 * u, 5.4 * u, "#fff3d6", "rk")}
      {/* tangan nempel gagang: tangan belakang dulu, utama
          di start, keduanya melingkungi gagang */}
      {hand(rear, "tangan-belakang")}
      {hand(start, "tangan-utama")}
    </g>
  );
}

/* Pemancing + pet + rod + senar + pelampung merah-putih.
   Character voxel/blocky referensi Andrian, sama di 16 zona
   dan minigame. Perahu skala 0,52 dari kanvas acuan;
   gagang rod
   bergerak smooth (363..371, 834..808) mengikuti lift
   angkat-turun rod dengan 50 bentuk tangan, kedua
   tangan menggenggam gagang, ujung rod ikut naik-turun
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
     dan ujung rod ikut lift, cuman kedua tangan (tanpa
     lengan) yang menempel terus di gagang selama rod
     naik-turun. Reduced motion: langsung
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
  const grip = { x: 363 + lift * 8, y: 834 - lift * 26 };
  const rodTip = {
    x: 606 - bend * 0.5,
    y: 748 - lift * 58 + bend * 0.7,
  };
  const sag = castStage === "menyambar" || castStage === "menarik" ? 3
    : waiting ? 14 : 42;
  return (
    <g>
      <ellipse cx="340" cy="922" rx="170" ry="15" fill="rgba(10,16,52,0.45)" />
      {/* Perahu diam, tidak bergoyang (permintaan Andrian). */}
      <g>
      <g transform="translate(320 900) scale(0.52) translate(-320 -900)">
        <FisherBoat castStage={castStage} reduced={reduced} pet={pet} />
      </g>
      </g>
      {/* Rod nempel kedua tangan character, senar,
          pelampung 55%/54% */}
      <g className={reduced ? undefined
        : castStage === "menyambar" || castStage === "menarik" || castStage === "naik"
          ? "anim-ph-rod-tension" : undefined}>
      <FisherRod start={grip} tip={rodTip}
        gripCell={2.36} lift={lift} />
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
