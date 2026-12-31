import {
  Suspense, lazy, memo, useEffect, useRef, useState,
  type ComponentType,
} from "react";
import { ChevronRight, Cloud, Lock, Store, X } from "lucide-react";
import { BAITS, baitById } from "../data/baits";
import { G6, G7, GF } from "../data/balance";
import { gearById } from "../data/gear";
import {
  ZONES, mutationById, rarityById, zoneById, type Zone,
} from "../data/gameData";
import { dailyKeyAt, missionTemplateById, weatherAt } from "../data/world";
import { missionProgress } from "../engine/actions";
import {
  autoCastUnlocked, bossStatus, claimableAchievements, collectionCount,
  cpsOf, nextZone, pelayaranGain, prestigeGain,
} from "../engine/economy";
import { fmt, fmtFull } from "../engine/format";
import { aimMarkerXPct, aimTargetXPct } from "../engine/skillCast";
import { tabUnlock, type ScenePanelId } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { petById, type PetRoleId } from "../data/systems";
import { FishShape } from "./FishShape";
import {
  IconCastAnchor, IconCoin, IconGem, IconQuest,
  IconRod, IconSettings, IconTopEvent, IconTopPrestige, IconTopRewards,
  IconTopTournament, type PixelIconProps,
} from "./PixelIcons";
import { SceneOverlays } from "./ScenePanels";
import {
  Cluster, FisherRig, HORIZON, PixelFish, SPLIT, Tree,
  Voxel, WeatherLayer, shade, vary,
} from "./PixelSceneParts";
import { ZoneMiniScene, hasZoneMini } from "./ZoneMiniScene";
import { MapScreen } from "../screens/MapScreen";

/* Adegan penuh zona 2-11 dimuat malas saat pertama dibutuhkan;
   hanya zona aktif yang dirender. Mini pemandangan (peta,
   kartu zona berikutnya, transisi) terpisah dan ringan. */
const ZoneScene = lazy(() => import("./ZoneScenes"));

/* ============================================================
   Pixel Harbor V1 + V3 + V4 + V5 — Beranda zona 1-16.
   Adegan dibangun ulang berlapis SVG voxel (kanvas acuan
   941x1672, posisi persen sesuai prompt pemilik), BUKAN PNG
   acuan ditempel. HUD/kartu/kontrol/nav menempel; hanya
   pemandangan yang memanjang/terpotong (slice). Semua angka
   dari data game asli; mekanik/ekonomi/minigame/save tidak
   diubah — komponen ini hanya tampilan + jalan pintas ke
   fitur yang sudah ada. Zona 1 adegan senja di file ini;
   zona 2-16 pemandangan sendiri di ZoneScenes (dimuat
   malas), kerangka HUD/kontrol/nav yang sama.
   ============================================================ */


/* Adegan voxel Kolam Desa. Bayangan satu sumber cahaya:
   matahari di kanan-tengah (598,552), jadi bayangan jatuh ke
   kiri-bawah; cahaya tepi hangat di sisi kanan benda. */
const PixelScene = memo(function PixelScene({ waiting, castStage, weather, quality, reduced, pet }: {
  waiting: boolean;
  castStage: string | null;
  weather: string;
  quality: string;
  reduced: boolean;
  pet: { id: PetRoleId; level: number; name: string } | null;
}) {
  const sparkle = quality === "rendah" ? 12 : 34;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f4ad9" />
          <stop offset="0.42" stopColor="#7a5fd0" />
          <stop offset="0.68" stopColor="#d08dc4" />
          <stop offset="0.88" stopColor="#ff9e5e" />
          <stop offset="1" stopColor="#ffd27a" />
        </linearGradient>
        <linearGradient id="ph-surface" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a7fd6" />
          <stop offset="0.25" stopColor="#6472c1" />
          <stop offset="1" stopColor="#2f6fd0" />
        </linearGradient>
        <linearGradient id="ph-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b7fd4" />
          <stop offset="0.4" stopColor="#024c96" />
          <stop offset="1" stopColor="#012a5e" />
        </linearGradient>
        <radialGradient id="ph-sun-glow">
          <stop offset="0" stopColor="#fefbcc" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffe9a8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9e5e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ph-lamp">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#ffc93c" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffc93c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ph-fall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe9ff" />
          <stop offset="1" stopColor="#4cc9f0" />
        </linearGradient>
      </defs>

      {/* Lapisan 1: langit, matahari, awan, burung */}
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#ph-sky)" />
      <circle cx="598" cy="552" r="190" fill="url(#ph-sun-glow)" />
      <ellipse cx="598" cy="552" rx="46" ry="40" fill="#fefbcc" />
      <ellipse cx="598" cy="540" rx="46" ry="28" fill="#fffef2" />
      <g className={reduced ? undefined : "anim-ph-cloud-slow"}>
        <Cluster x={430} y={250} s={14} color="#f2b8dd" rows={[[2, 3], [0, 7], [1, 5]]} />
        <Cluster x={250} y={390} s={12} color="#ffd9c4" rows={[[1, 3], [0, 6], [1, 4]]} />
      </g>
      <g className={reduced ? undefined : "anim-ph-cloud"}>
        <Cluster x={70} y={300} s={17} color="#f6c8e8" rows={[[2, 4], [0, 8], [1, 6]]} />
        <Cluster x={700} y={290} s={15} color="#f6c8e8" rows={[[2, 4], [0, 8], [1, 6]]} />
        <Cluster x={790} y={410} s={11} color="#ffd9c4" rows={[[1, 3], [0, 5]]} />
      </g>
      <g className={reduced ? undefined : "anim-ph-bird"} stroke="#313788"
        strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M470 470 q14 -12 28 0 q14 -12 28 0" />
      </g>
      <g className={reduced ? undefined : "anim-ph-bird-slow"} stroke="#313788"
        strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M690 500 q11 -10 22 0 q11 -10 22 0" />
      </g>

      {/* Lapisan 2: pegunungan/tebing jauh + air terjun */}
      <polygon points="0,686 0,470 90,430 170,470 250,440 340,500 420,560 470,686"
        fill="#4a4fa8" />
      <polygon points="941,686 941,500 860,470 790,520 720,560 660,620 630,686"
        fill="#4a4fa8" />
      {/* kedalaman kabut biru: pegunungan jauh memudar ke langit */}
      <rect x="0" y="430" width="941" height="256" fill="#7a9ae8" opacity="0.16" />
      <rect x="0" y="560" width="941" height="126" fill="#a8c4f0" opacity="0.12" />
      <polygon points="120,686 150,520 250,470 360,530 430,610 460,686" fill="#313788" />
      <polygon points="560,686 620,580 730,540 850,580 941,640 941,686" fill="#313788" />
      {Array.from({ length: 44 }, (_, i) => (
        <rect key={i} x={132 + (i % 10) * 32} y={520 + Math.floor(i / 10) * 38}
          width="28" height="24" fill={shade("#313788", vary(i * 5) + (i % 7 === 0 ? 0.14 : -0.08))} />
      ))}
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={632 + (i % 8) * 38} y={566 + Math.floor(i / 8) * 34}
          width="33" height="22" fill={shade("#313788", vary(i * 7) + (i % 6 === 0 ? 0.14 : -0.08))} />
      ))}
      {Array.from({ length: 36 }, (_, i) => (
        <rect key={`sp${i}`} x={140 + ((i * 53) % 300)} y={500 + ((i * 71) % 170)}
          width="13" height="10"
          fill={shade("#313788", vary(i * 11) + (i % 5 === 0 ? 0.2 : -0.14))} />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={`sq${i}`} x={640 + ((i * 61) % 280)} y={556 + ((i * 67) % 120)}
          width="13" height="10"
          fill={shade("#313788", vary(i * 13) + (i % 5 === 0 ? 0.2 : -0.14))} />
      ))}
      <polygon points="420,610 460,686 430,686 400,630" fill="rgba(255,170,90,0.35)" />
      <polygon points="850,580 941,640 941,686 880,640" fill="rgba(255,170,90,0.3)" />
      {/* air terjun 27-37% / 28-40% */}
      <polygon points="252,686 262,452 356,452 366,686" fill="#262b6e" />
      <polygon points="284,468 324,468 340,674 268,674" fill="url(#ph-fall)" opacity="0.94" />
      {[292, 306, 320].map((x) => (
        <line key={x} x1={x} y1="472" x2={x - 6} y2="668" stroke="#ffffff"
          strokeWidth="8" strokeDasharray="34 24" opacity="0.9"
          className={reduced ? undefined : "anim-ph-waterfall"} />
      ))}
      {[299, 313].map((x) => (
        <line key={`f${x}`} x1={x} y1="472" x2={x - 6} y2="668" stroke="#bfe9ff"
          strokeWidth="5" strokeDasharray="18 30" opacity="0.85"
          className={reduced ? undefined : "anim-ph-waterfall-fast"} />
      ))}
      {[520, 576, 632].map((y) => (
        <path key={y} d={`M272 ${y} q32 -12 64 0`} stroke="#eaf7ff"
          strokeWidth="7" fill="none" opacity="0.75" strokeLinecap="round" />
      ))}
      <polygon points="252,686 268,560 284,686" fill="#313788" />
      <polygon points="340,686 330,540 362,686" fill="#313788" />
      <rect x="262" y="452" width="94" height="18" fill="#3a3f96" />
      <rect x="262" y="452" width="94" height="6" fill="#7ee787" opacity="0.7" />
      <ellipse cx="304" cy="682" rx="58" ry="14" fill="#eaf7ff" opacity="0.9" />
      <ellipse cx="304" cy="690" rx="80" ry="12" fill="#bfe9ff" opacity="0.55" />
      {[262, 286, 310, 334, 352].map((x, i) => (
        <circle key={x} cx={x} cy={672 - (i % 3) * 9} r={11 - (i % 3) * 2}
          fill="#ffffff" opacity="0.92"
          className={reduced ? undefined : "anim-ph-foam"}
          style={{ animationDelay: `${i * 0.28}s` }} />
      ))}
      <ellipse cx="304" cy="650" rx="66" ry="20" fill="#eaf7ff" opacity="0.35" />
      {/* tekstur air terjun: kolom buih pecah + tepi basah gelap */}
      {[486, 548, 610].map((y, r) => (
        <g key={y}>
          {[278, 300, 322].map((x, c) => (
            <rect key={x} x={x + ((r + c) % 2) * 7} y={y}
              width={13 - c * 2} height="26" rx="6" fill="#ffffff"
              opacity={0.5 - r * 0.1} />
          ))}
        </g>
      ))}
      <polygon points="284,468 294,468 282,674 268,674" fill="rgba(10,40,90,0.35)" />
      <polygon points="314,468 324,468 340,674 328,674" fill="rgba(10,40,90,0.28)" />
      <Tree x={196} y={428} s={17} />
      <Tree x={356} y={452} s={15} dark />
      <Tree x={96} y={400} s={19} />
      <Tree x={640} y={500} s={14} dark />
      <Tree x={716} y={478} s={16} />

      {/* Lapisan 3: mercusuar 79-88% / 22-33% di tebing kanan */}
      <polygon points="700,686 740,560 850,540 920,600 941,686" fill="#3a3f96" />
      <ellipse cx="788" cy="560" rx="70" ry="13" fill="rgba(10,16,52,0.4)" />
      <g>
        <polygon points="752,552 762,430 814,430 824,552" fill="#f4f6ff" />
        <polygon points="758,500 818,500 822,552 754,552" fill="#e83a3a" />
        <polygon points="764,452 812,452 814,478 762,478" fill="#e83a3a" />
        <polygon points="800,430 814,430 824,552 808,552" fill="rgba(20,24,70,0.22)" />
        <rect x="756" y="414" width="64" height="16" fill="#313788" />
        <rect x="766" y="380" width="44" height="34" fill="#ffd23c" />
        <rect x="766" y="380" width="44" height="34" fill="none"
          stroke="#8a4d00" strokeWidth="5" />
        <polygon points="758,380 788,348 818,380" fill="#c22e2e" />
        <rect x="782" y="512" width="14" height="26" fill="#313788" />
        <circle cx="788" cy="397" r="58" fill="url(#ph-lamp)"
          className={reduced ? undefined : "anim-ph-lighthouse"} />
        <polygon points="810,390 941,350 941,440 812,408" fill="#ffe9a8" opacity="0.16"
          className={reduced ? undefined : "anim-ph-beam"} />
      </g>
      <Tree x={676} y={516} s={14} />

      {/* Lapisan 4: permukaan air + pantulan terpecah riak */}
      <rect x="0" y={HORIZON} width="941" height={SPLIT - HORIZON} fill="url(#ph-surface)" />
      <rect x="0" y={HORIZON} width="941" height="5" fill="#ffe9a8" opacity="0.8" />
      <g className={reduced ? undefined : "anim-ph-shimmer"}>
        {Array.from({ length: sparkle }, (_, i) => {
          const y = HORIZON + 14 + i * 9;
          const w = 34 + ((i * 29) % 92);
          const cx = 598 + ((i * 41) % 37) - 18;
          const gap = 8 + (i % 4) * 5;
          const fill = i % 3 ? "#ffd27a" : "#fefbcc";
          const opacity = Math.max(0.18, 0.85 - i * 0.02);
          /* pantulan terpecah riak: dua segmen bercelah,
             bukan garis utuh */
          return (
            <g key={i}>
              <rect x={cx - w / 2} y={y} width={Math.max(8, w / 2 - gap)}
                height="6" rx="3" fill={fill} opacity={opacity} />
              <rect x={cx + gap / 2} y={y + (i % 2) * 2}
                width={Math.max(8, w / 2 - gap / 2)} height="6" rx="3"
                fill={fill} opacity={opacity * 0.85} />
            </g>
          );
        })}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={`lh${i}`} x={762 + (i % 2) * 16} y={HORIZON + 16 + i * 34}
            width={44 - i * 4} height="7" rx="3"
            fill={i % 2 ? "#f4f6ff" : "#ff8a7a"} opacity={0.5 - i * 0.06} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <rect key={`hs${i}`} x={30 + i * 34} y={HORIZON + 60 + i * 40}
            width="54" height="7" rx="3" fill="#ffc93c" opacity={0.4 - i * 0.07} />
        ))}
      </g>
      <g className={reduced ? undefined : "anim-ph-ripple-drift"}>
        {Array.from({ length: quality === "rendah" ? 10 : 22 }, (_, i) => (
          <rect key={`rp${i}`} x={(i * 173) % 900} y={HORIZON + 22 + ((i * 67) % 210)}
            width={30 + (i % 4) * 16} height="5" rx="2.5"
            fill="#bfe9ff" opacity="0.4" />
        ))}
      </g>

      {/* Kapal 75-99% / 33-41%, bayangan + AO bawah lambung */}
      <g transform="translate(-58 6) scale(1.08)">
      <g className={reduced ? undefined : "anim-ph-ship"}
        style={{ transformBox: "fill-box", transformOrigin: "50% 85%" }}>
        <ellipse cx="822" cy="690" rx="118" ry="13" fill="rgba(10,16,52,0.45)" />
        <polygon points="712,640 932,640 902,686 748,686" fill="#7a4a2c" />
        <polygon points="712,640 932,640 924,656 722,656" fill="#a96246" />
        <polygon points="880,640 932,640 902,686 876,686" fill="rgba(20,24,70,0.25)" />
        <rect x="770" y="588" width="104" height="54" fill="#f4f6ff" />
        <rect x="770" y="588" width="104" height="14" fill="#e86a2e" />
        {[786, 816, 846].map((x) => (
          <rect key={x} x={x} y="612" width="18" height="16" fill="#ffd23c"
            stroke="#313788" strokeWidth="3" />
        ))}
        <rect x="796" y="552" width="52" height="38" fill="#fff" />
        <rect x="796" y="552" width="52" height="10" fill="#c22e2e" />
        <rect x="886" y="500" width="7" height="142" fill="#5b3a1a" />
        <line x1="890" y1="506" x2="930" y2="640" stroke="#2b2350" strokeWidth="3" />
        <line x1="890" y1="506" x2="790" y2="588" stroke="#2b2350" strokeWidth="3" />
        <circle cx="890" cy="498" r="17" fill="url(#ph-lamp)"
          className={reduced ? undefined : "anim-ph-glow"} />
      </g>
      </g>
      {[0, 1, 2, 3].map((i) => (
        <rect key={`sh${i}`} x={748 + i * 12} y={700 + i * 26}
          width={150 - i * 26} height="7" rx="3" fill="#a96246"
          opacity={0.42 - i * 0.08} />
      ))}

      {/* Lapisan 5: rumah kayu 0-22% / 25-48% */}
      <g>
        <polygon points="0,820 210,820 240,880 0,880" fill="rgba(10,16,52,0.35)" />
        <rect x="18" y="560" width="178" height="252" fill="#a96246" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={18 + i * 20} y="560" width="17" height="252"
            fill={shade("#a96246", vary(i * 3))} />
        ))}
        <rect x="176" y="560" width="20" height="252" fill="rgba(20,24,70,0.28)" />
        <polygon points="-8,566 104,452 224,566 196,566 104,486 20,566" fill="#6b3d22" />
        <polygon points="104,452 224,566 196,566 104,486" fill="#7d4a28" />
        <polyline points="104,452 224,566" stroke="#ffb26b" strokeWidth="6" fill="none" />
        {[0, 1, 2, 3].map((i) => (
          <polyline key={i} points={`${28 + i * 8},${548 - i * 22} 104,${470 + i * 4} ${196 - i * 6},${548 - i * 22}`}
            stroke="rgba(30,16,8,0.45)" strokeWidth="5" fill="none" />
        ))}
        {/* sirap atap per blok + serat dinding kayu */}
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={`sh${i}`} x={30 + (i % 6) * 28} y={500 + Math.floor(i / 6) * 20}
            width="20" height="9"
            fill={shade("#6b3d22", vary(i * 3) + (i % 4 === 0 ? 0.16 : -0.06))}
            opacity="0.75" />
        ))}
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={`gr${i}`} x={26 + ((i * 37) % 158)} y={574 + ((i * 53) % 226)}
            width="16" height="4" fill="rgba(60,32,14,0.4)" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1="18" y1={600 + i * 44} x2="196" y2={600 + i * 44}
            stroke="rgba(60,32,14,0.35)" strokeWidth="4" />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={`kn${i}`} x={28 + ((i * 47) % 150)} y={576 + ((i * 59) % 220)}
            width="9" height="7" fill={shade("#a96246", vary(i * 7) - 0.22)} />
        ))}
        <rect x="150" y="470" width="26" height="52" fill="#8a5a3a" />
        <rect x="44" y="600" width="44" height="52" fill="#ffd23c"
          stroke="#5b3a1a" strokeWidth="6" />
        <line x1="66" y1="600" x2="66" y2="652" stroke="#5b3a1a" strokeWidth="5" />
        <rect x="118" y="600" width="44" height="52" fill="#ffd23c"
          stroke="#5b3a1a" strokeWidth="6" />
        <line x1="140" y1="600" x2="140" y2="652" stroke="#5b3a1a" strokeWidth="5" />
        <circle cx="66" cy="626" r="52" fill="url(#ph-lamp)" opacity="0.8" />
        <circle cx="140" cy="626" r="52" fill="url(#ph-lamp)" opacity="0.8" />
        <rect x="82" y="716" width="50" height="96" fill="#5b3a1a" />
        <rect x="90" y="726" width="34" height="40" fill="#ffd23c" opacity="0.9" />
        {/* balkon + AO bawahnya */}
        <rect x="8" y="688" width="198" height="14" fill="#7d4a28" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={14 + i * 20} y="652" width="7" height="38" fill="#8a5a3a" />
        ))}
        <rect x="8" y="702" width="198" height="20" fill="rgba(10,16,52,0.3)" />
        {/* lentera gantung bergoyang dari titik gantung */}
        <g className={reduced ? undefined : "anim-ph-lantern"}>
          <line x1="206" y1="640" x2="206" y2="676" stroke="#2b2350" strokeWidth="4" />
          <rect x="190" y="672" width="32" height="42" rx="6" fill="#ffd23c"
            stroke="#5b3a1a" strokeWidth="4.5" />
          <line x1="206" y1="672" x2="206" y2="714" stroke="#5b3a1a" strokeWidth="4" />
          <polygon points="186,672 226,672 216,658 196,658" fill="#6b3d22" />
          <circle cx="206" cy="694" r="46" fill="url(#ph-lamp)"
            className={reduced ? undefined : "anim-ph-glow"} />
        </g>
      </g>
      <Tree x={-16} y={600} s={22} />
      <Tree x={150} y={640} s={18} dark />

      {/* Lapisan 6: dermaga 0-43% / 48-58% + tiang ke bawah air */}
      <polygon points="0,900 405,852 405,900 0,952" fill="rgba(6,24,66,0.4)" />
      {[52, 168, 292, 372].map((x) => (
        <g key={x}>
          <rect x={x} y="856" width="26" height="330" fill="#5b3a1a" />
          <rect x={x} y={SPLIT} width="26" height="250" fill="#123a6e" opacity="0.75" />
          <rect x={x + 19} y="856" width="7" height="330" fill="rgba(255,178,107,0.35)" />
        </g>
      ))}
      <polygon points="0,812 405,812 432,852 0,852" fill="#c07a4e" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={i * 54} y1="812" x2={i * 54 + 14} y2="852"
          stroke="#8a5a3a" strokeWidth="5" />
      ))}
      <rect x="0" y="852" width="432" height="34" fill="#8a5a3a" />
      <rect x="0" y="852" width="432" height="8" fill="#a96246" />
      <rect x="0" y="878" width="432" height="8" fill="rgba(10,16,52,0.35)" />
      {/* serat papan dermaga + paku + lumut tepi air */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={`pl${i}`}>
          <rect x={i * 54 + 6} y="818" width="34" height="4"
            fill={shade("#c07a4e", vary(i * 5) - 0.18)} opacity="0.8" />
          <rect x={i * 54 + 12} y="834" width="26" height="4"
            fill={shade("#c07a4e", vary(i * 7) + 0.12)} opacity="0.7" />
          <circle cx={i * 54 + 10} cy="824" r="3" fill="#5b3a1a" />
          <circle cx={i * 54 + 44} cy="844" r="3" fill="#5b3a1a" />
        </g>
      ))}
      <rect x="0" y="884" width="432" height="5" fill="#2e9e4f" opacity="0.45" />
      {/* kotak pendingin + bayangan kontak */}
      <ellipse cx="118" cy="818" rx="62" ry="11" fill="rgba(10,16,52,0.4)" />
      <Voxel x={66} y={758} w={104} h={56} d={14} color="#179cf1" i={3} />
      <rect x="66" y="758" width="104" height="16" fill="#eaf7ff" />
      <rect x="104" y="782" width="28" height="14" rx="4" fill="#0b5e9e" />
      {/* ember */}
      <ellipse cx="356" cy="820" rx="34" ry="8" fill="rgba(10,16,52,0.4)" />
      <polygon points="330,782 382,782 374,818 338,818" fill="#313788" />
      <ellipse cx="356" cy="782" rx="26" ry="8" fill="#6472c1" />

      <FisherRig waiting={waiting} castStage={castStage}
        reduced={reduced} pet={pet} />

      {/* Lapisan 8: garis belah air */}
      <rect x="0" y={SPLIT - 3} width="941" height="7" fill="#eaf7ff" opacity="0.9" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={i * 62 + (i % 3) * 9} y={SPLIT + 6}
          width={34 + (i % 4) * 12} height="6" rx="3" fill="#bfe9ff" opacity="0.55" />
      ))}

      {/* Lapisan 9: bawah air, berkas cahaya, karang, ikan */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT} fill="url(#ph-deep)" />
      <polygon points="470,940 560,940 640,1672 430,1672" fill="#bfe9ff" opacity="0.13" />
      <polygon points="620,940 680,940 820,1672 700,1672" fill="#ffe9a8" opacity="0.1" />
      <polygon points="240,940 300,940 300,1672 150,1672" fill="#bfe9ff" opacity="0.09" />
      <polygon points="0,940 432,940 360,1240 0,1300" fill="rgba(6,24,66,0.35)" />
      {/* karang/batu voxel kiri + kanan depan */}
      <g>
        <Voxel x={-10} y={1180} w={150} h={120} d={26} color="#4a4fa8" i={1} />
        <Voxel x={60} y={1090} w={120} h={110} d={22} color="#5a5fc0" i={2} />
        <Voxel x={-20} y={1330} w={210} h={180} d={30} color="#313788" i={3} />
        <Voxel x={120} y={1260} w={130} h={150} d={24} color="#3a3f96" i={4} />
        <Voxel x={30} y={1040} w={76} h={64} d={16} color="#2e9e4f" i={6} />
        <Cluster x={150} y={1180} s={17} color="#e85fd0" rows={[[1, 2], [0, 4], [0, 4], [1, 2]]} />
        <Cluster x={60} y={1420} s={19} color="#ff8fab" rows={[[1, 2], [0, 4], [1, 3]]} />
        <Voxel x={760} y={1400} w={200} h={190} d={28} color="#313788" i={7} />
        <Voxel x={830} y={1290} w={140} h={140} d={24} color="#3a3f96" i={8} />
        <Cluster x={700} y={1330} s={18} color="#9b5de5" rows={[[1, 2], [0, 4], [0, 4], [1, 2]]} />
        <Cluster x={856} y={1180} s={15} color="#e85fd0" rows={[[1, 2], [0, 3], [1, 2]]} />
        <Voxel x={180} y={1420} w={150} h={130} d={24} color="#3a3f96" i={9} />
        <Cluster x={250} y={1340} s={16} color="#ff8fab" rows={[[1, 2], [0, 4], [0, 3]]} />
        <Cluster x={96} y={1240} s={15} color="#9b5de5" rows={[[1, 2], [0, 3], [0, 3]]} />
        <Voxel x={660} y={1520} w={170} h={120} d={26} color="#262b6e" i={10} />
        <Cluster x={590} y={1420} s={15} color="#e85fd0" rows={[[1, 2], [0, 3], [1, 2]]} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${210 + i * 26} 1500 q-14 -70 4 -130 q16 60 8 130 z`}
            fill={i % 2 ? "#1d8a5f" : "#2e9e4f"} opacity="0.9" />
        ))}
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${640 + i * 30} 1560 q-12 -60 4 -110 q14 52 7 110 z`}
            fill="#1d8a5f" opacity="0.85" />
        ))}
      </g>
      {/* ikan: koi dekat senar + penghuni zona 1 */}
      <PixelFish x={500} y={1030} s={21} color="#f4f6ff" accent="#f97316"
        cls={reduced ? "" : "anim-ph-fish"} />
      <PixelFish x={320} y={1110} s={16} color="#4cc9f0" accent="#1d5fc4" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-2s" />
      <PixelFish x={450} y={1240} s={17} color="#ffc93c" accent="#f28c04"
        cls={reduced ? "" : "anim-ph-fish"} delay="-4s" />
      <PixelFish x={600} y={1350} s={15} color="#fb923c" accent="#ffffff" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-1s" />
      <PixelFish x={690} y={1130} s={14} color="#9b5de5" accent="#5a2ea6"
        cls={reduced ? "" : "anim-ph-fish"} delay="-6s" />
      <PixelFish x={760} y={1010} s={15} color="#2f6fd0" accent="#1b4a8a" flip shadow={false} />
      <PixelFish x={240} y={1370} s={15} color="#ff8fab" accent="#e85fd0"
        cls={reduced ? "" : "anim-ph-fish"} delay="-3s" />
      <PixelFish x={420} y={1080} s={12} color="#7ee787" accent="#1d8a5f" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-5s" />
      <PixelFish x={660} y={1460} s={14} color="#4cc9f0" accent="#ffffff"
        cls={reduced ? "" : "anim-ph-fish"} delay="-2.5s" />
      <PixelFish x={380} y={1500} s={13} color="#f97316" accent="#ffffff" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-4.5s" />
      {!reduced && [0, 1, 2, 3, 4, 5].slice(0, quality === "rendah" ? 2 : 6).map((i) => (
        <circle key={i} cx={300 + i * 90} cy={1280 + (i % 3) * 90} r={5 + (i % 3) * 2}
          fill="none" stroke="#bfe9ff" strokeWidth="2.5" opacity="0.7"
          className="anim-ph-bubble" style={{ animationDelay: `${i * 0.8}s` }} />
      ))}

      {/* vinyet kedalaman + kilau kaustik di tepi dasar;
          tengah bawah air tetap lega */}
      <rect x="0" y="1500" width="941" height="172" fill="rgba(1,16,44,0.35)" />
      {Array.from({ length: quality === "rendah" ? 6 : 14 }, (_, i) => (
        <rect key={`ca${i}`}
          x={i % 2 ? 700 + ((i * 53) % 220) : (i * 47) % 240}
          y={1180 + ((i * 97) % 420)} width={22 + (i % 3) * 12} height="5"
          rx="2.5" fill="#7ee8fa" opacity="0.28" />
      ))}
      <WeatherLayer weather={weather} />
    </svg>
  );
});


/* Wajah avatar HUD: sama dengan pemancing di adegan (topi
   biru-putih berlogo ikan, rambut hitam berlapis, dua mata,
   pipi) supaya satu karakter yang sama. */
function FisherFace() {
  /* Wajah voxel chibi yang sama dengan pemancing di adegan:
     kepala kubus (atas terang, samping gelap), rambut hitam
     berlapis, topi biru-putih berblok logo ikan, dua mata
     besar berkilau, pipi kemerahan, jaket teal + kaos. */
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="9" fill="#8fc4ff" />
      <polygon points="16,52 48,52 52,64 12,64" fill="#17808a" stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="26" y="52" width="12" height="12" fill="#f4f6ff" />
      <rect x="26" y="52" width="12" height="5" fill="#2f7ee8" />
      <polygon points="15,20 20,15 54,15 49,20" fill="#ffe3c2" stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points="49,20 54,15 54,45 49,50" fill="#e8a878" stroke="#1b2250" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="15" y="20" width="34" height="30" fill="#ffcf9e" stroke="#1b2250" strokeWidth="2.5" />
      <rect x="15" y="20" width="7" height="30" fill="#3a2018" />
      <polygon points="20,20 27,20 24,29 20,26" fill="#3a2018" />
      <polygon points="27,20 34,20 32,30 28,27" fill="#3a2018" />
      <polygon points="34,20 41,20 40,29 36,26" fill="#3a2018" />
      <polygon points="41,20 49,20 48,28 43,25" fill="#3a2018" />
      <rect x="17" y="12" width="30" height="9" fill="#2f7ee8" stroke="#1b2250" strokeWidth="2.5" />
      <rect x="22" y="6" width="20" height="8" fill="#2f7ee8" stroke="#1b2250" strokeWidth="2.5" />
      <rect x="22" y="6" width="10" height="15" fill="#f4f6ff" />
      <rect x="44" y="18" width="15" height="5" fill="#1d5fc4" stroke="#1b2250" strokeWidth="2" />
      <ellipse cx="27" cy="14" rx="4.6" ry="3.2" fill="#179cf1" stroke="#fff" strokeWidth="1.4" />
      <circle cx="29" cy="13.4" r="0.9" fill="#fff" />
      <path d="M22 33 q3.4 -2.2 6.8 0 M36 33 q3.4 -2.2 6.8 0" stroke="#3a2018" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="24" y="35" width="5" height="7" rx="2.4" fill="#10163d" />
      <rect x="38" y="35" width="5" height="7" rx="2.4" fill="#10163d" />
      <circle cx="26" cy="37" r="1.3" fill="#fff" />
      <circle cx="40" cy="37" r="1.3" fill="#fff" />
      <ellipse cx="21" cy="44" rx="3.6" ry="2.2" fill="#ff9d8a" />
      <ellipse cx="45" cy="44" rx="3.6" ry="2.2" fill="#ff9d8a" />
      <path d="M29 45 q3.6 3 7.2 0" stroke="#b5632e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- HUD atas: avatar+koleksi, koin, permata, gerigi ---------- */

function CollectionBadge({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const count = useGameSelector((s) => collectionCount(s), 0);
  const unlockKey = useGameSelector((s) => {
    const u = tabUnlock(s, "koleksi");
    return u.unlocked ? "1|" : `0|${u.reason}`;
  }, "1|");
  const locked = unlockKey.startsWith("0|");
  const pct = Math.min(100, count);
  return (
    <button type="button"
      aria-label={locked
        ? `Koleksi ikan ${count} dari 100. ${unlockKey.slice(2)}`
        : `Koleksi ikan ${count} dari 100. Ketuk untuk membuka Koleksi.`}
      onClick={() => locked
        ? controller.showNotice(unlockKey.slice(2))
        : controller.setTab("koleksi")}
      className="ph-btn flex w-full min-w-0 items-center gap-1.5 text-left">
      <span className={`ph-panel block shrink-0 overflow-hidden p-0.5 ${compact ? "h-10 w-10" : "h-11 w-11"}`}>
        <FisherFace />
      </span>
      <span className="min-w-0 flex-1">
        {!compact && (
          <span className="ph-text-sm font-game block text-[10px] font-bold uppercase leading-tight tracking-wide text-[#3d4a7d]">
            Koleksi
          </span>
        )}
        <span className="ph-text font-game block whitespace-nowrap text-[17px] font-bold leading-tight">
          {count}/100
        </span>
        {!compact && (
        <span className="mt-0.5 block h-3 overflow-hidden rounded-full border-2 border-[#12163d] bg-[#12163d]/80"
          role="progressbar" aria-label={`Progres koleksi ${count} dari 100`}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <span className="block h-full rounded-full bg-gradient-to-r from-[#179cf1] to-[#4cc9f0]"
            style={{ width: `${pct}%` }} />
        </span>
        )}
      </span>
    </button>
  );
}

function CoinPill({ controller }: { controller: GameController }) {
  const coins = useGameSelector((s) => s.coins, 0);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const cps = useGameSelector((s) => cpsOf(s), 0);
  const { saveStatus, lastSavedAt } = controller;
  const saveText = saveStatus === "menyimpan" ? "menyimpan…"
    : saveStatus === "gagal" ? "gagal tersimpan, ketuk Pengaturan untuk mencoba lagi"
    : saveStatus === "konflik" ? "sesi lain lebih baru"
    : lastSavedAt
      ? `tersimpan pukul ${new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
      : "belum tersimpan";
  const saveMark = saveStatus === "menyimpan" ? "…"
    : saveStatus === "gagal" || saveStatus === "konflik" ? "!"
    : lastSavedAt ? "✓" : "•";
  return (
    <div className="ph-panel-soft relative flex min-w-0 items-center gap-1 px-1.5 py-1.5"
      role="status"
      aria-label={`Koin ${fmt(coins, notation)}, penghasilan otomatis ${fmt(cps, notation)} per detik, ${saveText}`}>
      <IconCoin className="h-7 w-7 shrink-0" />
      <span className="ph-text-sm font-game min-w-0 truncate text-[16px] font-bold leading-tight">
        {fmt(coins, notation)}
      </span>
      <span aria-hidden="true"
        className={`absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full border border-[#12163d] text-[10px] font-bold ${
          saveMark === "!" ? "bg-[#e81f2e] text-white" : "bg-[#08b322] text-white"}`}>
        {saveMark}
      </span>
    </div>
  );
}

function GemPill() {
  const gems = useGameSelector((s) => s.gems, 0);
  const pearls = useGameSelector((s) => s.pearls, 0);
  const showPearls = useGameSelector((s) => s.pearlsTotal > 0, false);
  return (
    <div className="ph-panel-soft flex min-w-0 items-center gap-1 px-1.5 py-1"
      aria-label={`Permata ${fmtFull(gems)}${showPearls ? `, mutiara ${fmtFull(pearls)}` : ""}`}>
      <IconGem className="h-7 w-7 shrink-0" />
      <span className="min-w-0 leading-tight">
        <span className="ph-text-sm font-game block truncate text-[15px] font-bold">
          {fmtFull(gems)}
        </span>
        {showPearls && (
          <span className="block truncate text-[10px] font-semibold text-[#ffd6f2]">
            mutiara {fmtFull(pearls)}
          </span>
        )}
      </span>
    </div>
  );
}

/* ---------- kartu misi harian asli + tujuan berikutnya ---------- */

function QuestCard({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const mission = useGameSelector((s) => {
    const entry = s.missions.daily.find((e) => !e.claimed) ?? s.missions.daily[0];
    if (!entry) return null;
    const template = missionTemplateById(entry.templateId);
    const progress = missionProgress(s, entry);
    return {
      name: (template?.name ?? "Misi harian").replace("{n}", String(entry.target)),
      current: Math.min(progress.current, entry.target),
      target: entry.target,
      reward: entry.rewardCoins,
      claimed: entry.claimed,
      done: progress.done,
    };
  }, null);
  const claimable = useGameSelector((s) => [...s.missions.daily, ...s.missions.weekly, ...s.missions.carryover]
    .filter((e) => !e.claimed && missionProgress(s, e).done).length, 0);
  return (
    <button type="button" data-tutorial="hud-misi"
      onClick={() => controller.setTab("misi")}
      aria-label={mission
        ? `Misi harian: ${mission.name}, progres ${mission.current} dari ${mission.target}. Ketuk untuk membuka Misi.`
        : `Misi harian terkunci, terbuka di zona ${G7.missions.unlockZone} ${ZONES[G7.missions.unlockZone - 1]?.name ?? ""}. Ketuk untuk membuka Misi.`}
      className="ph-panel ph-btn relative w-[42%] max-w-[184px] p-1.5 text-left">
      <span className="flex items-start gap-1.5">
        <IconQuest className="h-7 w-7 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="ph-text-sm font-game block whitespace-nowrap text-[13px] font-bold leading-tight text-[#ffd23c]">
            Misi Harian
          </span>
          <span className="block text-[12px] font-semibold leading-tight">
            {mission ? mission.name
              : `Zona ${G7.missions.unlockZone} • ${ZONES[G7.missions.unlockZone - 1]?.name ?? ""}`}
          </span>
        </span>
        <ChevronRight size={16} className="mt-1 shrink-0 text-[#bfe9ff]" />
      </span>
      {mission && (
        <span className="mt-1 flex items-center gap-2 pl-1 text-[12px] font-bold">
          <span>{mission.claimed ? "Selesai ✓" : `${fmt(mission.current, notation)} / ${fmt(mission.target, notation)}`}</span>
          <span className="flex items-center gap-0.5 text-[#ffd23c]">
            <IconCoin className="h-4 w-4" /> {fmt(mission.reward, notation)}
          </span>
        </span>
      )}
      {claimable > 0 && (
        <span className="ph-badge font-game absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-bold">
          {claimable}
        </span>
      )}
    </button>
  );
}

/* Tombol Misi ringkas di strip adegan (panel terbuka):
   kartu misi penuh disembunyikan supaya pemancing lega,
   tapi Misi & badge hadiah tetap satu ketuk. */
function CompactQuestButton({ controller }: { controller: GameController }) {
  const claimable = useGameSelector((s) => [...s.missions.daily, ...s.missions.weekly, ...s.missions.carryover]
    .filter((e) => !e.claimed && missionProgress(s, e).done).length, 0);
  const onMisi = controller.tab === "misi";
  return (
    <button type="button" data-tutorial="hud-misi"
      aria-pressed={onMisi}
      aria-label={onMisi
        ? "Tutup panel Misi"
        : claimable > 0
          ? `Buka panel Misi, ${claimable} hadiah siap diklaim`
          : "Buka panel Misi"}
      onClick={() => onMisi ? controller.goBack() : controller.setTab("misi")}
      className="ph-btn relative grid h-11 w-11 shrink-0 place-items-center">
      <IconQuest className="h-10 w-10 drop-shadow-[0_3px_0_rgba(9,11,38,0.55)]" />
      {claimable > 0 && (
        <span className="ph-badge font-game absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-bold">
          {claimable}
        </span>
      )}
    </button>
  );
}

/* ---------- 4 ikon atas: Bos, Hadiah, Musim/Pelayaran, Event ---------- */

function TopIcon({ label, Icon, badge, dim, onClick, ariaLabel }: {
  label: string;
  Icon: ComponentType<PixelIconProps>;
  badge?: number;
  dim?: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel}
      className={`ph-btn relative flex w-[13.5vw] min-w-11 max-w-[60px] flex-col items-center ${dim ? "opacity-55 saturate-50" : ""}`}>
      <Icon className="h-11 w-11 drop-shadow-[0_3px_0_rgba(9,11,38,0.55)]" />
      <span className="ph-text-sm font-game -mt-0.5 text-[11px] font-bold leading-tight">
        {label}
      </span>
      {!!badge && badge > 0 && (
        <span className="ph-badge font-game absolute -right-0.5 -top-1 grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-bold">
          {badge}
        </span>
      )}
    </button>
  );
}

function TopIcons({ controller, onOpenPanel }: {
  controller: GameController;
  onOpenPanel: (id: ScenePanelId) => void;
}) {
  const bossReady = useGameSelector(
    (s) => bossStatus(s, s.zoneId, dailyKeyAt(s.clockMs)).canFight, false);
  const bossName = useGameSelector((s) => zoneById(s.zoneId).boss.name, "");
  const rewards = useGameSelector((s) => claimableAchievements(s).length, 0);
  const prestige = useGameSelector((s) => ({
    visible: prestigeGain(s) > 0 || s.gems > 0 || s.prestigeCount > 0 ||
      pelayaranGain(s) > 0 || s.pearlsTotal > 0,
    pelayaran: pelayaranGain(s) > 0 || s.pearlsTotal > 0,
    gain: prestigeGain(s),
  }), { visible: false, pelayaran: false, gain: 0 });
  const eventState = useGameSelector((s) => ({
    offer: s.event.offerId !== "" && s.clockMs < s.event.offerExpiresAt,
    active: s.event.activeId !== "" && s.clockMs < s.event.activeUntil,
  }), { offer: false, active: false });
  const hasEvent = eventState.offer || eventState.active;
  return (
    <div className="flex items-start justify-end gap-0.5" role="group"
      aria-label="Bos, Hadiah, Musim, dan Event">
      <TopIcon label="Bos" Icon={IconTopTournament} badge={bossReady ? 1 : 0}
        ariaLabel={bossReady
          ? `Bos zona ${bossName} bisa ditantang. Ketuk untuk membuka panel Bos.`
          : `Buka panel Bos zona ${bossName}`}
        onClick={() => onOpenPanel("bos")} />
      <TopIcon label="Hadiah" Icon={IconTopRewards} badge={rewards}
        ariaLabel={rewards > 0
          ? `Hadiah pencapaian, ${rewards} bisa diklaim. Ketuk untuk membuka Misi.`
          : "Hadiah pencapaian. Ketuk untuk membuka Misi."}
        onClick={() => controller.setTab("misi")} />
      {prestige.visible && (
        <TopIcon label={prestige.pelayaran ? "Pelayaran" : "Musim"}
          Icon={IconTopPrestige}
          ariaLabel={prestige.pelayaran
            ? "Buka Pelayaran di layar Misi"
            : `Buka Pindah Musim di layar Misi${prestige.gain > 0 ? `, siap dapat ${prestige.gain} permata` : ""}`}
          onClick={() => controller.setTab("misi")} />
      )}
      <TopIcon label="Event" Icon={IconTopEvent} dim={!hasEvent}
        badge={eventState.offer ? 1 : 0}
        ariaLabel={eventState.offer
          ? "Event menunggu keputusanmu. Ketuk untuk membuka panel Event."
          : hasEvent
            ? "Event sedang berjalan. Ketuk untuk membuka panel Event."
            : "Belum ada event. Ketuk untuk membuka panel Event."}
        onClick={() => onOpenPanel("event")} />
    </div>
  );
}

/* ---------- kartu +koin dan zona berikutnya ---------- */

function CoinGainCard({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const cps = useGameSelector((s) => cpsOf(s), 0);
  const last = controller.lastCatch;
  return (
    <div className="ph-panel-soft pointer-events-none absolute right-[2%] top-[45.5%] z-20 flex items-center gap-1 px-2 py-1 opacity-90"
      aria-hidden="true">
      <IconCoin className="h-5 w-5" />
      <span className="ph-text-sm font-game text-[13px] font-bold leading-tight">
        {last ? `+${fmt(last.value, notation)} koin` : `+${fmt(cps, notation)}/dtk`}
      </span>
    </div>
  );
}

function MapIconButton({ controller, compact = false }: { controller: GameController; compact?: boolean }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const next = useGameSelector((s) => {
    const zone = nextZone(s);
    return zone
      ? { id: zone.id, name: zone.name, cost: zone.cost, sky: zone.sky, water: zone.water, hill: zone.hill, sun: zone.sun, afford: s.coins >= zone.cost }
      : null;
  }, null);
  return (
    <button type="button" onClick={() => controller.setTab("peta")}
      aria-label={next
        ? `Zona berikutnya ${next.name}, terkunci, harga ${fmt(next.cost, notation)} koin. Ketuk untuk membuka Peta.`
        : "Semua zona terbuka. Ekspedisi Akhir Langit tersedia di Peta. Ketuk untuk membuka Peta."}
      className={`ph-panel ph-btn absolute right-[2%] z-20 w-[76px] p-1 text-center ${compact ? "bottom-[56px]" : "bottom-[80px]"}`}>
      <span className="font-game block text-[11px] font-bold leading-tight text-[#1b2250]">
        Peta{next ? "" : " • Tamat"}
      </span>
      {next ? (
        <>
          <span className="relative mt-0.5 block h-9 overflow-hidden rounded-lg border-2 border-[#4a74b8]"
            style={{ background: `linear-gradient(180deg, ${next.sky[0]} 0%, ${next.sky[1]} 52%, ${next.water[0]} 53%, ${next.water[1]} 100%)` }}>
            {hasZoneMini(next.id) ? (
              <ZoneMiniScene zoneId={next.id}
                className="absolute inset-0 h-full w-full" />
            ) : (
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 60"
                preserveAspectRatio="none" aria-hidden="true">
                <circle cx="72" cy="20" r="8" fill={next.sun} />
                <polygon points="0,60 0,34 26,20 48,32 70,24 100,38 100,60" fill={next.hill} opacity="0.85" />
                <polygon points="0,60 0,46 34,38 66,46 100,42 100,60" fill={next.water[1]} opacity="0.7" />
              </svg>
            )}
            <span className="absolute inset-0 grid place-items-center">
              <Lock size={20} className="text-white drop-shadow-[0_2px_0_rgba(18,22,61,0.9)]" />
            </span>
          </span>
          <span className="font-game block truncate pt-0.5 text-[11px] font-bold leading-tight text-[#1b2250]">
            {next.name}
          </span>
          <span className={`flex items-center justify-center gap-0.5 text-[11px] font-bold ${next.afford ? "text-[#1d7a16]" : "text-[#9a6200]"}`}>
            <IconCoin className="h-4 w-4" /> {fmt(next.cost, notation)}
          </span>
        </>
      ) : (
        <>
          <span className="relative mt-1 block h-12 overflow-hidden rounded-lg border-2 border-[#12163d] [@media(max-height:700px)]:h-8">
            <ZoneMiniScene zoneId="inti-samudra-semesta"
              className="absolute inset-0 h-full w-full" />
          </span>
          <span className="ph-text-sm font-game block pt-1 text-[12px] font-bold leading-tight">
            Semua zona terbuka ✓
          </span>
          <span className="block text-[11px] font-bold leading-tight text-[#ffd23c]">
            Ekspedisi Akhir Langit di Peta
          </span>
        </>
      )}
    </button>
  );
}

/* ---------- bidik bayangan ikan (mekanik Giliran F, tampilan saja) ---------- */

function PixelAim({ controller, compact = false }: { controller: GameController; compact?: boolean }) {
  const baitId = useGameSelector((s) => s.baitId, "dasar");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (controller.waiting) return;
    /* V6: penanda bidik digambar ulang maks ~30x/detik
       (bukan 60x) dan berhenti saat tab tersembunyi;
       penilaian bidik tetap memakai cap waktu asli di
       controller, jadi akurasi tidak berubah. */
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (!document.hidden && t - last >= 33) {
        last = t;
        setNow(performance.now());
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [controller.waiting]);
  if (controller.waiting) {
    return controller.bitePrompt ? (
      <div className="pointer-events-none absolute left-[55%] top-[54%] z-[12] -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true">
        <span className={`block h-16 w-16 rounded-full border-4 border-[#ffe082] ${reduced ? "" : "anim-bite-ring"}`} />
      </div>
    ) : null;
  }
  const targetX = aimTargetXPct(now, baitId, reduced);
  const markerX = controller.aiming && controller.aimStartedAt !== null
    ? aimMarkerXPct(now - controller.aimStartedAt, baitId, reduced)
    : null;
  return (
    <div className="pointer-events-none absolute inset-0 z-[12]" aria-hidden="true">
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${targetX}%`, top: compact ? "86%" : "66%" }}>
        <span className="absolute left-1/2 top-1/2 h-12 w-20 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-white/80" />
        <div className="opacity-70" style={{ transform: "scaleX(-1)" }}>
          <FishShape color="#10222e" size={compact ? 38 : 58} />
        </div>
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe082]" />
      </div>
      {markerX !== null && (
        <div className="absolute bottom-[20%] top-[56%] -translate-x-1/2" style={{ left: `${markerX}%` }}>
          <span className="block h-full w-1.5 rounded bg-[#ff5d5d] shadow-[0_0_0_2px_rgba(255,255,255,0.85)]" />
          <span className="absolute -top-1 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-[#ff5d5d]" />
        </div>
      )}
    </div>
  );
}

/* ---------- umpan ringkas: satu chip + lembar pilihan ----------
   Bawah air harus lega seperti acuan: pilihan umpan, rentetan,
   dan latihan masuk satu chip kecil "Umpan: X" yang membuka
   lembar; Cuaca/Pasar hanya ikon kecil di tepi kiri. */

function SidePanelIcons({ onOpenPanel }: {
  onOpenPanel: (id: ScenePanelId) => void;
}) {
  return (
    <div className="absolute left-[2%] top-[57%] z-20 flex flex-col gap-1.5"
      role="group" aria-label="Panel cuaca dan pasar">
      <button type="button" onClick={() => onOpenPanel("cuaca")}
        aria-label="Buka panel Cuaca" title="Cuaca"
        className="ph-panel-soft ph-btn grid h-10 w-10 place-items-center opacity-90">
        <Cloud size={18} />
      </button>
      <button type="button" onClick={() => onOpenPanel("pasar")}
        aria-label="Buka panel Pasar" title="Pasar"
        className="ph-panel-soft ph-btn grid h-10 w-10 place-items-center opacity-90">
        <Store size={18} />
      </button>
    </div>
  );
}

function BaitChip({ open, onToggle }: {
  controller: GameController;
  open: boolean;
  onToggle: () => void;
}) {
  const baitId = useGameSelector((s) => s.baitId, "dasar");
  const streak = useGameSelector((s) => s.perfectStreak, 0);
  return (
    <button type="button" onClick={onToggle} aria-expanded={open}
      aria-label={`Umpan aktif ${baitById(baitId).name}, rentetan sempurna ${streak} dari ${GF.bite.streakCap}. Ketuk untuk mengganti umpan atau latihan.`}
      className="ph-panel-soft ph-btn font-game flex h-11 shrink-0 items-center gap-1.5 px-2.5 text-[12px] font-bold opacity-95">
      Umpan: {baitById(baitId).short}
      <span className="text-[#ffd23c]">★{streak}/{GF.bite.streakCap}</span>
    </button>
  );
}

/* Chip mekanik zona 9-16: status tumpukan yang dulu hanya
   ada di strip layar lama (tidak terjangkau sejak Beranda
   voxel). Kecil, sebaris dengan chip Umpan di tepi kiri
   bawah, tengah bawah air tetap lega. Ketuk = rincian. */
function MechanicChip({ controller, zone }: {
  controller: GameController;
  zone: Zone;
}) {
  const status = useGameSelector((s) => {
    const m = s.mechanic;
    switch (zone.mechanic?.id) {
      case "gema": return `Gema ${m.gema}/${G6.zoneMechanics.gema.maxStacks}`;
      case "pantulan": return m.pantulan >= G6.zoneMechanics.pantulan.every - 1
        ? "Pantulan siap!" : `Pantulan ${m.pantulan}/${G6.zoneMechanics.pantulan.every}`;
      case "angin-awan": return m.awan < G6.zoneMechanics.anginAwan.window
        ? `Angin naik ${G6.zoneMechanics.anginAwan.window - m.awan} lagi`
        : `Angin ${m.awan}/${G6.zoneMechanics.anginAwan.cycle}`;
      case "jejak-kabut": return `Jejak ${m.jejak}/${G6.zoneMechanics.jejakKabut.max}`;
      case "surya": return `Panas ${m.surya}/${G7.zoneMechanics.surya.maxStacks}`;
      case "cermin": return m.cermin ? "Cermin siap!" : "Cermin kosong";
      case "gerbang": return m.gerbang < 2 ? "Gerbang: rarity naik"
        : m.gerbang < 4 ? "Gerbang: mutasi naik" : "Gerbang: nilai naik";
      case "inti": return `Denyut ${m.inti}/${G7.zoneMechanics.inti.maxStacks}`;
      default: return "";
    }
  }, "");
  const mechanic = zone.mechanic;
  if (!mechanic || !status) return null;
  return (
    <button type="button"
      onClick={() => controller.showNotice(
        `${mechanic.name}: ${mechanic.desc}`)}
      aria-label={`Mekanik zona ${mechanic.name}, ${status}. Ketuk untuk rincian.`}
      className="ph-panel-soft ph-btn font-game flex h-10 min-w-0 items-center px-2.5 text-[12px] font-bold opacity-95">
      <span className="truncate text-[#7ef0c1]">{status}</span>
    </button>
  );
}

function BaitSheet({ controller, onClose, compact = false }: {
  controller: GameController;
  onClose: () => void;
  compact?: boolean;
}) {
  const baitId = useGameSelector((s) => s.baitId, "dasar");
  const streak = useGameSelector((s) => s.perfectStreak, 0);
  const best = useGameSelector((s) => s.skillStats.bestStreak, 0);
  return (
    <section role="dialog" aria-label="Pilihan umpan dan latihan"
      className={compact
        ? "anim-pop-in ph-sheet fixed inset-x-2 bottom-2 z-50 mx-auto max-h-[72dvh] w-auto max-w-[544px] overflow-y-auto p-3"
        : "anim-pop-in ph-sheet absolute inset-x-2 bottom-[84px] z-30 max-h-[calc(100%-220px)] overflow-y-auto p-3"}>
      <div className="flex items-center justify-between gap-2 pb-1">
        <h3 className="ph-text-sm font-game text-base font-bold">
          Umpan • Rentetan sempurna {streak}/{GF.bite.streakCap}
          <span className="text-[#bfe9ff]"> (terbaik {best})</span>
        </h3>
        <button type="button" onClick={onClose} aria-label="Tutup pilihan umpan"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/25 ring-1 ring-white/30">
          ×
        </button>
      </div>
      <div className="flex flex-col gap-1.5" role="group" aria-label="Pilihan umpan">
        {BAITS.map((bait) => (
          <button key={bait.id} type="button" aria-pressed={baitId === bait.id}
            aria-label={`Pakai ${bait.name}. ${bait.desc}`}
            onClick={() => { controller.setBait(bait.id); onClose(); }}
            className={`ph-btn rounded-xl border-2 px-3 py-2 text-left ${
              baitId === bait.id
                ? "border-[#8a4d00] bg-gradient-to-b from-[#fec52b] to-[#fe9f07] text-[#5c3d00]"
                : "border-[#12163d] bg-[#2b3378] text-white"}`}>
            <span className="font-game block text-[14px] font-bold leading-tight">
              {bait.name}{baitId === bait.id ? " ✓" : ""}
            </span>
            <span className="block text-[12px] leading-snug opacity-90">{bait.desc}</span>
          </button>
        ))}
      </div>
      <p className="pt-2 text-[12px] leading-snug text-[#bfe9ff]">
        Tahan tombol Lempar! lalu lepas saat penanda merah pas di bayangan
        ikan untuk bonus bidik. Auto-cast memakai umpan ini tanpa bonus
        bidik/sambaran sempurna dan memutus rentetan.
      </p>
      <button type="button" onClick={() => { onClose(); controller.setPracticeOpen(true); }}
        aria-label="Buka latihan tarik ikan"
        className="ph-btn font-game mt-2 min-h-11 rounded-full border-2 border-[#12163d] bg-[#179cf1] px-4 py-2 text-[14px] font-bold text-white shadow-[0_3px_0_#12163d]">
        Latihan Tarik Ikan
      </button>
    </section>
  );
}

/* ---------- joran, Lempar!, Auto ---------- */

function rodEffectText(mods: { manual?: number; tensionGain?: number; castFactor?: number }): string {
  const parts: string[] = [];
  if (mods.manual && mods.manual !== 1) {
    parts.push(`hasil ${mods.manual > 1 ? "+" : "−"}${Math.abs(Math.round((mods.manual - 1) * 100))}%`);
  }
  if (mods.tensionGain && mods.tensionGain !== 1) {
    parts.push(`tegangan ${mods.tensionGain > 1 ? "+" : "−"}${Math.abs(Math.round((mods.tensionGain - 1) * 100))}%`);
  }
  if (mods.castFactor && mods.castFactor !== 1) {
    parts.push(`lempar ${mods.castFactor < 1 ? "lebih cepat" : "lebih lambat"} ${Math.abs(Math.round((mods.castFactor - 1) * 100))}%`);
  }
  return parts.length ? parts.join(" • ") : "Seimbang";
}

function RodCard({ controller }: { controller: GameController }) {
  const rod = useGameSelector((s) => {
    const gear = gearById(s.gear.equipped.joran);
    return gear
      ? { name: gear.name, effect: rodEffectText(gear.mods) }
      : { name: "Joran Bambu Kakek", effect: "Seimbang" };
  }, { name: "Joran Bambu Kakek", effect: "Seimbang" });
  return (
    <button type="button" onClick={() => controller.setTab("item")}
      aria-label={`Joran terpasang ${rod.name}, efek ${rod.effect}. Ketuk untuk membuka menu Item peralatan.`}
      className="ph-panel ph-btn flex w-[28%] min-w-[94px] items-center gap-1 p-1.5 text-left">
      <IconRod className="h-9 w-9 shrink-0" />
      <span className="min-w-0">
        <span className="ph-text-sm font-game block text-[11px] font-bold leading-tight">
          {rod.name.replace(/^Joran /, "")}
        </span>
        <span className="block whitespace-nowrap text-[10px] font-semibold leading-tight tracking-tight text-[#7ef0c1]">
          {rod.effect}
        </span>
      </span>
    </button>
  );
}

function AutoCard({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const unlocked = useGameSelector((s) => autoCastUnlocked(s), false);
  const on = useGameSelector((s) => s.automation.autoCast, false);
  const box = compact
    ? "ph-panel ph-btn flex h-11 shrink-0 flex-col items-center justify-center gap-0 px-2"
    : "ph-panel ph-btn flex w-[20%] min-w-[68px] flex-col items-center justify-center gap-1 p-1.5";
  if (!unlocked) {
    return (
      <button type="button"
        aria-label="Auto-cast terkunci. Terbuka lewat skill Lempar Otomatis di pohon Musim, di layar Misi."
        onClick={() => controller.showNotice(
          "Auto-cast terkunci: buka skill Lempar Otomatis di pohon Musim (layar Misi).")}
        className={`${box} opacity-75 saturate-50`}>
        <span className="ph-text-sm font-game text-[12px] font-bold leading-tight">Auto</span>
        <Lock size={compact ? 14 : 18} />
      </button>
    );
  }
  return (
    <button type="button" aria-pressed={on}
      aria-label={on ? "Matikan auto-cast" : "Nyalakan auto-cast"}
      onClick={() => controller.setAutomation({ autoCast: !on })}
      className={box}>
      <span className="ph-text-sm font-game text-[12px] font-bold leading-tight">
        Auto{compact ? "" : on ? " NYALA" : " MATI"}
      </span>
      <span className={`relative block h-6 w-11 rounded-full border-2 border-[#12163d] transition-colors ${on ? "bg-[#08b322]" : "bg-[#12163d]/70"}`}
        aria-hidden="true">
        <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-[1px]"}`} />
      </span>
    </button>
  );
}

function CastButton({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const suppressClickRef = useRef(0);
  return (
    <button type="button"
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); suppressClickRef.current = Date.now(); controller.aimStart(); }}
      onPointerUp={() => { suppressClickRef.current = Date.now(); controller.aimRelease(); }}
      onPointerCancel={() => controller.aimCancel()}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault(); suppressClickRef.current = Date.now(); controller.aimStart();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault(); suppressClickRef.current = Date.now(); controller.aimRelease();
        }
      }}
      onClick={() => {
        if (Date.now() - suppressClickRef.current < 600) return;
        controller.cast();
      }}
      aria-label={controller.waiting
        ? (controller.castStageLabel ?? "Menunggu ikan menyambar")
        : controller.aiming
          ? "Lepas untuk melempar ke bayangan ikan"
          : "Lempar umpan. Ketuk untuk lempar biasa, tahan lalu lepas untuk membidik bayangan ikan"}
      data-tutorial="cast"
      className={`ph-cast font-game flex min-w-0 flex-1 touch-none select-none items-center justify-center gap-1.5 px-2 ${compact ? "h-11 py-1" : "py-2"}`}>
      <IconCastAnchor className={`${compact ? "h-7 w-7" : "h-9 w-9"} shrink-0`} />
      <span className={`ph-text truncate font-bold leading-tight ${compact ? "text-[17px]" : controller.waiting ? "text-[15px]" : "text-[26px]"}`}>
        {controller.waiting
          ? (controller.castStageLabel ?? "Menunggu ikan menyambar…")
          : controller.aiming
            ? "Lepas saat pas!"
            : "Lempar!"}
      </span>
    </button>
  );
}

/* Nav bawah setara semua ada di TabBar (App): menu yang
   sama persis di Beranda penuh maupun saat panel terbuka,
   aktif hanya kuning. File ini tidak lagi membawa nav
   sendiri supaya menu tidak dobel/berpindah gaya. */

/* ---------- transisi pindah zona: versi mini pemandangan
   zona tujuan + sapuan cahaya + label nama. Muncul hanya
   bila zona Beranda berubah dari kunjungan sebelumnya
   (bukan saat aplikasi pertama dibuka), berhenti di
   reduced motion, dan tidak menghalangi ketukan. ---------- */

let lastHomeZoneId: string | null = null;

function ZoneTransition({ zone, reduced }: {
  zone: Zone;
  reduced: boolean;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const changed = lastHomeZoneId !== null && lastHomeZoneId !== zone.id;
    lastHomeZoneId = zone.id;
    if (!changed || reduced) return;
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 1500);
    return () => window.clearTimeout(timer);
  }, [zone.id, reduced]);
  if (!show) return null;
  const index = ZONES.findIndex((z) => z.id === zone.id);
  return (
    <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center overflow-hidden bg-[#0b0620]/45"
      aria-hidden="true">
      <div className="anim-zone-wipe absolute inset-y-0 w-1/2"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)",
        }} />
      <div className="anim-zone-label w-[78%] max-w-[340px]">
        <div className="overflow-hidden rounded-3xl border-4 border-[#12163d] shadow-[0_6px_0_rgba(9,11,38,0.55)]">
          <ZoneMiniScene zoneId={zone.id}
            className="block aspect-[5/3] w-full" />
        </div>
        <p className="ph-sheet font-game mx-auto -mt-5 w-fit px-5 py-2.5 text-center text-xl font-bold">
          <span className="block text-[12px] font-bold uppercase tracking-wide text-[#bfe9ff]">
            Zona {index + 1}
          </span>
          {zone.name}
        </p>
      </div>
    </div>
  );
}

/* ---------- Beranda utuh ----------
   compact = panel menu terbuka: adegan jadi strip atas,
   pemancing/joran/pelampung/air/ikan tetap terlihat, HUD
   koin tetap berubah, kontrol Lempar/Auto/Umpan sebaris
   ringkas di dasar strip. Kartu besar (misi, ikon atas,
   zona berikutnya, joran) disembunyikan khusus compact
   supaya strip lega; semuanya kembali di Beranda penuh. */

export function PixelHarborHome({ controller, zone, compact = false, mapOpen = false, onCloseMap }: {
  controller: GameController;
  zone: Zone;
  compact?: boolean;
  mapOpen?: boolean;
  onCloseMap?: () => void;
}) {
  const [panel, setPanel] = useState<ScenePanelId | null>(null);
  const [baitOpen, setBaitOpen] = useState(false);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const weather = useGameSelector(
    (s) => (s.clockMs ? weatherAt(s.clockMs) : "cerah"), "cerah");
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const pet = useGameSelector((s) => s.systems.pet.activeId
    ? {
        id: s.systems.pet.activeId,
        level: s.systems.pet.owned[s.systems.pet.activeId]?.level ?? 1,
        name: petById(s.systems.pet.activeId).name,
      }
    : null, null);
  /* Lembar cuaca/event/bos/pasar hanya di Beranda penuh:
     strip compact tidak muat lembarnya, ikonnya pun
     disembunyikan, jadi tutup saat panel menu membuka. */
  useEffect(() => {
    if (compact) setPanel(null);
  }, [compact]);
  const last = controller.lastCatch;
  const reveal = controller.reveal;
  return (
    <div className="relative h-full overflow-hidden bg-gradient-to-b from-[#1b2a7a] via-[#024c96] to-[#012a5e]">
      {/* Zoom fokus pemancing saat strip menyusut: crop
          slice bawaan memusat di tengah kanvas sehingga
          kepala pemancing naik ke bawah HUD; skala+geser
          ini menaruh pemancing di antara HUD dan kontrol,
          pelampung+air+ikan tetap masuk strip. */}
      <div className="absolute inset-0"
        style={{
          transform: compact
            ? "scale(0.94) translateY(10%)"
            : "scale(1) translateY(0%)",
          transformOrigin: "40% 42%",
          transition: reduced ? undefined : "transform 0.35s ease",
        }}>
        {zone.id === "kolam-desa" ? (
          <PixelScene waiting={controller.waiting}
            castStage={controller.castFx?.stage ?? null}
            weather={weather} quality={quality} reduced={reduced} pet={pet} />
        ) : (
          <Suspense fallback={(
            <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-[#1b2a7a] via-[#024c96] to-[#012a5e]"
              aria-hidden="true">
              <div className="w-[78%] max-w-[340px]">
                <div className="overflow-hidden rounded-3xl border-4 border-[#12163d] shadow-[0_6px_0_rgba(9,11,38,0.55)]">
                  <ZoneMiniScene zoneId={zone.id}
                    className="block aspect-[5/3] w-full" />
                </div>
                <p className="ph-text-sm font-game pt-3 text-center text-sm font-bold">
                  Menyiapkan {zone.name}…
                </p>
              </div>
            </div>
          )}>
            <ZoneScene zone={zone} waiting={controller.waiting}
              castStage={controller.castFx?.stage ?? null}
              weather={weather} quality={quality} reduced={reduced} pet={pet} />
          </Suspense>
        )}
      </div>
      <ZoneTransition zone={zone} reduced={reduced} />
      {/* ketuk air = lempar biasa (di bawah semua UI) */}
      <button type="button" aria-label="Ketuk air untuk melempar umpan"
        onClick={() => controller.cast()}
        className={compact
          ? "absolute inset-x-0 bottom-[54px] top-[34%] z-[5] cursor-pointer"
          : "absolute inset-x-0 bottom-[150px] top-[42%] z-[5] cursor-pointer"} />
      <PixelAim controller={controller} compact={compact} />

      {/* HUD atas menempel, hormati safe area */}
      <div className="absolute inset-x-[2%] top-0 z-20"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 6px)" }}>
        <div className="flex items-center gap-1.5">
          <div className={compact ? "w-[26%] shrink-0" : "w-[34%] shrink-0"}>
            <CollectionBadge controller={controller} compact={compact} />
          </div>
          <div className="min-w-0 flex-1">
            <CoinPill controller={controller} />
          </div>
          {!compact && (
            <div className="w-[20%] shrink-0">
              <GemPill />
            </div>
          )}
          {compact && <CompactQuestButton controller={controller} />}
          <button type="button"
            aria-label={controller.tab === "pengaturan"
              ? "Tutup Pengaturan"
              : "Buka Pengaturan & Save"}
            aria-pressed={controller.tab === "pengaturan"}
            onClick={() => controller.tab === "pengaturan"
              ? controller.goBack()
              : controller.setTab("pengaturan")}
            className="ph-btn grid h-11 w-11 shrink-0 place-items-center">
            <IconSettings className="h-10 w-10 drop-shadow-[0_3px_0_rgba(9,11,38,0.55)]" />
          </button>
        </div>
        {!compact && (
          <div className="mt-1.5 flex items-start justify-between gap-2">
            <QuestCard controller={controller} />
            <TopIcons controller={controller} onOpenPanel={setPanel} />
          </div>
        )}
      </div>

      {!compact && <CoinGainCard controller={controller} />}
      <MapIconButton controller={controller} compact={compact} />
      {!compact && <SidePanelIcons onOpenPanel={setPanel} />}
      {!compact && (
        <div className="absolute bottom-[84px] left-[2%] z-20 flex max-w-[92%] items-center gap-1.5">
          <BaitChip controller={controller} open={baitOpen}
            onToggle={() => setBaitOpen(!baitOpen)} />
          <MechanicChip controller={controller} zone={zone} />
        </div>
      )}
      {baitOpen && (
        <BaitSheet controller={controller} compact={compact}
          onClose={() => setBaitOpen(false)} />
      )}

      <h1 className="sr-only">Galatamax Abyss — Beranda {zone.name}</h1>

      {controller.golden && (
        <button type="button" aria-label="Tangkap Ikan Emas untuk bonus koin"
          onClick={controller.catchGolden}
          className={`anim-glow absolute z-20 cursor-pointer rounded-full p-2 ${compact ? "left-[52%] top-[46%]" : "left-[46%] top-[68%]"}`}>
          <span className="anim-bob block">
            <FishShape color="#ffd700" size={compact ? 44 : 64} speciesId="ikan-emas-bonus" animated={!reduced} />
          </span>
          <span className="ph-text-sm font-game block text-center text-xs font-bold text-[#ffe082]">
            IKAN EMAS!
          </span>
        </button>
      )}

      {last && !reveal && !compact && (
        <div key={last.key}
          className="anim-pop-in pointer-events-none absolute left-1/2 top-[24%] z-20 -translate-x-1/2">
          <div className="ph-sheet flex flex-col items-center px-4 py-2.5">
            <div className="anim-jump-fish">
              <FishShape color={last.color} size={64} shape={last.shape}
                mutation={last.mutationId} speciesId={last.fishId}
                animated={!reduced} />
            </div>
            <div className="ph-text-sm font-game text-base font-bold leading-tight">{last.name}</div>
            <div className="rounded-full bg-[#12163d] px-2.5 py-0.5 text-xs font-bold"
              style={{ color: rarityById(last.rarityId).color }}>
              {rarityById(last.rarityId).symbol} {rarityById(last.rarityId).name}
              {last.isNew ? " • BARU!" : ""}{last.crit ? " • KRITIS!" : ""}
            </div>
            {last.mutationId && (
              <div className="font-game mt-1 rounded-full bg-[#8a5a00] px-2.5 py-0.5 text-xs font-bold text-[#fff3d6]">
                {mutationById(last.mutationId).symbol} Mutasi {mutationById(last.mutationId).name} ×{mutationById(last.mutationId).valueMult}
              </div>
            )}
            <div className="text-[12px] font-semibold text-[#bfe9ff]">
              {last.weightKg.toFixed(1).replace(".", ",")} kg • {Math.round(last.lengthCm)} cm
              {last.isRecord ? " • REKOR BARU!" : ""}
              {last.mechanicLabel ? ` • ${last.mechanicLabel}` : ""}
            </div>
            {last.outcomeLabel && (
              <div className="font-game text-xs font-bold text-[#7ef0c1]">{last.outcomeLabel}</div>
            )}
            <div className="font-game flex items-center gap-1 text-lg font-bold text-[#ffd23c]">
              <IconCoin className="h-5 w-5" />
              {last.stored
                ? `Masuk keranjang • nilai dasar ${fmt(last.value, notation)}`
                : `+${fmt(last.value, notation)}`}
            </div>
          </div>
        </div>
      )}

      {controller.floaters.map((f) => (
        <div key={f.id}
          className="anim-float-up ph-text font-game pointer-events-none absolute z-20 text-xl font-bold"
          style={{ left: `${f.x}%`, top: compact ? "44%" : "50%", color: f.color }}>{f.text}</div>
      ))}

      {/* panel cuaca/event/bos/pasar: lembar di atas kontrol,
          tidak menimpa tombol Lempar/nav */}
      {!compact && (
        <SceneOverlays controller={controller} hideIcons
          open={panel} onOpenChange={setPanel} variant="pixel" />
      )}

      {/* kontrol bawah menempel. Penuh: joran, Lempar!, Auto.
          Compact: Umpan, Lempar!, Auto sebaris ringkas di
          dasar strip, tidak menimpa kepala/joran/pelampung. */}
      {compact ? (
        <div className="absolute inset-x-[2%] bottom-1.5 z-20 flex items-center gap-1.5">
          <BaitChip controller={controller} open={baitOpen}
            onToggle={() => setBaitOpen(!baitOpen)} />
          <CastButton controller={controller} compact />
          <AutoCard controller={controller} compact />
        </div>
      ) : (
        <div className="absolute inset-x-[2%] bottom-2 z-20 flex items-stretch gap-2">
          <RodCard controller={controller} />
          <CastButton controller={controller} />
          <AutoCard controller={controller} />
        </div>
      )}


      {mapOpen && (
        <div className="fixed inset-0 z-[55] grid place-items-center bg-[#0b0620]/70 p-3"
          role="dialog" aria-modal="true" aria-label="Peta perairan"
          onClick={onCloseMap}>
          <div className="ph-sheet relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[460px] flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}>
            <div className="relative shrink-0 px-4 pb-1 pt-3 text-center">
              <h2 className="font-game text-[26px] font-bold leading-none text-[#1b2250]">PETA</h2>
              <p className="pt-1 text-xs font-semibold text-[#46538a]">
                Ketuk sekali lihat detail • ketuk 2x zona berikutnya buat beli,
                ketuk 2x zona terbuka buat pindah
              </p>
              <button type="button" onClick={onCloseMap} aria-label="Tutup Peta"
                className="absolute -right-1 -top-1 grid h-12 w-12 place-items-center rounded-full border-[3px] border-[#8a1f1f] bg-gradient-to-b from-[#ff8a5c] to-[#e63b2e] text-white shadow-[0_3px_0_rgba(120,20,20,0.6)]">
                <X size={24} strokeWidth={3} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <MapScreen controller={controller} onClose={onCloseMap} />
            </div>
          </div>
        </div>
      )}
      {reveal && (
        <button key={reveal.key} type="button" onClick={controller.dismissReveal}
          aria-label={`${reveal.name}, rarity ${rarityById(reveal.rarityId).name}. Ketuk untuk menutup pengungkapan.`}
          className={`${compact ? "fixed inset-0 z-50" : "absolute inset-0 z-30"} grid cursor-pointer place-items-center bg-[#0b0620]/72`}>
          <span className="relative flex flex-col items-center px-6 text-center">
            <span className="anim-reveal-rays pointer-events-none absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
              style={{
                background: `repeating-conic-gradient(from 0deg, ${rarityById(reveal.rarityId).color}55 0deg 9deg, transparent 9deg 22deg)`,
                maskImage: "radial-gradient(circle, black 0%, transparent 68%)",
                WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 68%)",
              }} aria-hidden="true" />
            <span className="font-game relative text-sm font-bold tracking-[0.3em]"
              style={{ color: rarityById(reveal.rarityId).color }}>
              {rarityById(reveal.rarityId).symbol} {rarityById(reveal.rarityId).name.toUpperCase()} {rarityById(reveal.rarityId).symbol}
            </span>
            <span className="anim-reveal-pop relative block py-2">
              <FishShape color={reveal.color} size={124} shape={reveal.shape}
                mutation={reveal.mutationId} speciesId={reveal.fishId}
                animated={!reduced} />
            </span>
            <span className="ph-text font-game relative text-2xl font-bold leading-tight">
              {reveal.name}
            </span>
            {reveal.mutationId && (
              <span className="font-game relative mt-1 rounded-full bg-[#ffd700]/25 px-3 py-0.5 text-sm font-bold text-[#ffe082] ring-1 ring-[#ffd700]/70">
                {mutationById(reveal.mutationId).symbol} Mutasi {mutationById(reveal.mutationId).name}
              </span>
            )}
            <span className="relative pt-1 text-sm font-semibold text-white/85">
              {reveal.weightKg.toFixed(1).replace(".", ",")} kg • {Math.round(reveal.lengthCm)} cm
            </span>
            <span className="font-game relative flex items-center gap-1 pt-1 text-2xl font-bold text-[#ffc93c]">
              <IconCoin className="h-6 w-6" /> +{fmt(reveal.value, notation)}
            </span>
            <span className="relative pt-2 text-xs font-semibold text-white/60">
              Ketuk untuk lanjut memancing
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
