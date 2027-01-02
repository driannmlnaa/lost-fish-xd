import {
  Suspense, lazy, memo, useEffect, useRef, useState,
  type ComponentType,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, CircleHelp, Cloud, Info, Lock, PawPrint, X } from "lucide-react";
import { BAITS, baitById } from "../data/baits";
import { G6, G7, G8, GF } from "../data/balance";
import {
  ZONES, mutationById, rarityById, zoneById, type Zone,
} from "../data/gameData";
import { dailyKeyAt, missionTemplateById, weatherAt } from "../data/world";
import { missionProgress } from "../engine/actions";
import {
  autoCastUnlocked, bossStatus, claimableAchievements,
  cpsOf, skillStatus,
} from "../engine/economy";
import { fmt } from "../engine/format";
import { aimMarkerXPct, aimTargetXPct } from "../engine/skillCast";
import { SKILLS } from "../data/skills";
import { FORGOTTEN_PNG } from "../data/forgottenArt";
import { forgottenQuestById } from "../data/forgottenQuests";
import {
  pelayaranTreeUnlocked, tabUnlock, type ScenePanelId,
} from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { PETS, petById, type PetRoleId } from "../data/systems";
import {
  petAdoptCost, petLevelUpCost, systemUnlocked,
} from "../engine/systemEconomy";
import { AlertBadge } from "./AlertBadge";
import { FishShape } from "./FishShape";
import {
  IconCastRod, IconCoin, IconGem, IconMenuCollection,
  IconQuest, IconSettings, IconTopBoss, IconTopEvent,
  IconTopSkill,
  type PixelIconProps,
} from "./PixelIcons";
import { OfflineEarningBox } from "./Modals";
import { PetShape } from "./PetShape";
import { PopupCard } from "./PopupCard";
import { SceneOverlays } from "./ScenePanels";
import {
  Cluster, FisherRig, HORIZON, PixelFish, SPLIT, Tree,
  Voxel, WeatherLayer, shade, vary,
} from "./PixelSceneParts";
import { ZoneMiniScene } from "./ZoneMiniScene";
import { MapScreen } from "../screens/MapScreen";

/* Adegan penuh zona 2-11 dimuat malas saat pertama dibutuhkan;
   hanya zona aktif yang dirender. Mini pemandangan (peta,
   transisi zona) terpisah dan ringan. */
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

      {/* Lapisan 5: pohon di tepi kiri belakang, berjarak
          dari sampan character. Rumah zona 1 dihapus
          (permintaan Andrian) beserta pantulan jendelanya. */}
      <Tree x={-26} y={516} s={18} />
      <Tree x={188} y={612} s={12} dark />

      {/* Tanpa dermaga (dihapus semua zona): box biru
          pendingin ada di kapal (FisherBoat), bukan di
          dermaga belakang avatar. */}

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
      {/* ikan penghuni: menempel tepi/dasar, jalur bidik
          tengah bawah air (y~1100) bersih tidak bertumpuk */}
      <PixelFish x={700} y={1024} s={15} color="#f4f6ff" accent="#f97316"
        cls={reduced ? "" : "anim-ph-fish"} />
      <PixelFish x={238} y={1252} s={14} color="#4cc9f0" accent="#1d5fc4" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-2s" />
      <PixelFish x={520} y={1290} s={15} color="#ffc93c" accent="#f28c04"
        cls={reduced ? "" : "anim-ph-fish"} delay="-4s" />
      <PixelFish x={706} y={1380} s={14} color="#fb923c" accent="#ffffff" flip
        cls={reduced ? "" : "anim-ph-fish-rev"} delay="-1s" />
      <PixelFish x={772} y={1150} s={13} color="#9b5de5" accent="#5a2ea6"
        cls={reduced ? "" : "anim-ph-fish"} delay="-6s" />
      <PixelFish x={806} y={1006} s={13} color="#2f6fd0" accent="#1b4a8a" flip shadow={false} />
      <PixelFish x={236} y={1400} s={13} color="#ff8fab" accent="#e85fd0"
        cls={reduced ? "" : "anim-ph-fish"} delay="-3s" />
      <PixelFish x={640} y={1500} s={13} color="#4cc9f0" accent="#ffffff"
        cls={reduced ? "" : "anim-ph-fish"} delay="-2.5s" />
      <PixelFish x={372} y={1530} s={12} color="#f97316" accent="#ffffff" flip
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


/* ---------- HUD atas: banner peta lokasi, koin, permata, gerigi ----------
   Kiri atas banner preview map lokasi sekarang (permintaan
   Andrian 1 Jan 2027, menggantikan pill profil Lost Fish):
   mini pemandangan zona aktif memenuhi banner tanpa logo
   peta di pojok kiri atas dan tanpa tulisan Map, nama
   lokasi satu baris di strip gelap bawahnya. Ketuk banner membuka
   popup Peta. Banner meregang setinggi dua baris header di
   kanannya, jadi tepi atas/bawahnya sejajar rapi. Di strip compact
   tingginya sama dengan baris HUD (48px, tidak menjorok
   ke bawah menimpa pemancing) dan lebarnya dipersempit
   supaya saldo koin tetap utuh sejajar Mission+Skill+
   gerigi, nama lokasi tetap terbaca.
   Di Beranda penuh banner yang flex menyerap sisa lebar
   header (permintaan Andrian 1 Jan 2027: map dikananin
   lagi buat ngisi space kosong), kolom kanan lebarnya
   tetap bertingkat mengikuti layar supaya pill
   koin/permata/gerigi dan Mission/Skill/Boss/Event tidak
   kepotong; ruang kosong yang dulu menganga di pill koin
   sekarang jadi lebar banner map. Layar lebar banner
   dibatasi 248px dan kolom kanan yang meregang, supaya
   mini pemandangan tidak terpotong gepeng. */

function MapBanner({ controller, zone, compact = false }: {
  controller: GameController;
  zone: Zone;
  compact?: boolean;
}) {
  const zoneNumber = ZONES.findIndex((z) => z.id === zone.id) + 1;
  const onMap = controller.tab === "peta";
  return (
    <button type="button" data-guide="tab-peta" data-tutorial="tab-peta"
      aria-pressed={onMap}
      aria-label={`Map, current location ${zone.name}, zone ${zoneNumber}. Tap to open the Map.`}
      onClick={() => controller.setTab("peta")}
      className={`ph-panel-soft ph-btn relative z-10 overflow-hidden p-0 text-left ${
        compact
          ? "h-12 w-[98px] shrink-0 min-[412px]:w-[108px]"
          : "min-w-0 flex-1 self-stretch min-[520px]:max-w-[248px]"}`}>
      {/* Preview map lokasi sekarang: mini pemandangan zona
          aktif yang sama dengan kartu di popup Peta. */}
      <ZoneMiniScene zoneId={zone.id}
        className="absolute inset-0 block h-full w-full" />
      {/* Strip gelap bawah supaya nama lokasi terbaca di
          zona terang maupun gelap. */}
      <span aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#0b1038]/90 via-[#0b1038]/45 to-transparent" />
      {/* Tanpa logo peta di kiri atas (dihapus permintaan
          Andrian); nama zona di atas pita biru di bawah
          banner (permintaan Andrian): pita gradasi biru
          dengan ujung lipatan segitiga di kedua sisi. */}
      <span aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 ${compact ? "pb-1" : "pb-1.5"}`}>
        <span className="relative mx-1 block bg-gradient-to-b from-[#4cc9f0] via-[#2f7fe0] to-[#1d5fc4] px-3 py-0.5 shadow-[0_2px_5px_rgba(9,11,38,0.55)] [clip-path:polygon(0_0,100%_0,calc(100%-7px)_50%,100%_100%,0_100%,7px_50%)]">
          <span className={`font-game block truncate text-center font-bold leading-[1.2] text-white [text-shadow:0_1px_2px_rgba(9,11,38,0.85)] ${compact || zone.name.length > 16 ? "text-[10.5px]" : "text-[12px]"}`}>
            {zone.name}
          </span>
        </span>
      </span>
    </button>
  );
}

function CoinPill({ controller }: { controller: GameController }) {
  const coins = useGameSelector((s) => s.coins, 0);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const cps = useGameSelector((s) => cpsOf(s), 0);
  const { saveStatus, lastSavedAt } = controller;
  const saveText = saveStatus === "menyimpan" ? "saving…"
    : saveStatus === "gagal" ? "save failed, tap Settings to retry"
    : saveStatus === "konflik" ? "another session is newer"
    : lastSavedAt
      ? `saved at ${new Date(lastSavedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`
      : "not saved yet";
  const saveMark = saveStatus === "menyimpan" ? "…"
    : saveStatus === "gagal" || saveStatus === "konflik" ? "!"
    : lastSavedAt ? "✓" : "•";
  const coinsText = fmt(coins, notation);
  const cpsText = `+${fmt(cps, notation)}/sec`;
  return (
    <div data-coin-target className="ph-panel-soft relative flex h-10 min-w-0 items-center gap-1 px-1.5"
      role="status"
      aria-label={`Coins ${coinsText}, idle income ${fmt(cps, notation)} per second, ${saveText}`}>
      <IconCoin className="h-4 w-4 shrink-0" />
      {/* Dua baris: saldo penuh di atas, penghasilan/dtk di
          bawahnya, TANPA truncate/ellipsis (bug 2 Jan 2027:
          "30.7..." + "+332B/..." kepotong di HP). Kolom
          kanan header dilebarkan (banner map yang menyusut)
          dan huruf mengecil sendiri untuk angka terpanjang,
          jadi saldo +/sec selalu tampil utuh tanpa menimpa
          permata/gerigi di sebelahnya. */}
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
        <span className={`font-game block whitespace-nowrap font-bold leading-none tabular-nums text-[#1b2250] ${coinsText.length > 6 ? "text-[11.5px]" : "text-[13px]"}`}>
          {coinsText}
        </span>
        <span className={`block whitespace-nowrap font-semibold leading-none tabular-nums text-[#46538a] ${cpsText.length > 10 ? "text-[8.5px]" : "text-[9.5px]"}`}>
          {cpsText}
        </span>
      </span>
      <span aria-hidden="true"
        className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full text-[9px] font-bold ${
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
    <div className="ph-panel-soft flex h-10 shrink-0 items-center gap-1 px-1.5"
      title={showPearls ? `Gems ${fmt(gems)}, pearls ${fmt(pearls)}` : `Gems ${fmt(gems)}`}
      aria-label={`Gems ${fmt(gems)}${showPearls ? `, pearls ${fmt(pearls)}` : ""}`}>
      {/* Ikon 20px sama dengan ikon koin; glyph berlian di
          viewBox-nya berpusat sedikit di bawah tengah, jadi
          dinaikkan 1px supaya optiknya sejajar ikon koin. */}
      <IconGem className="h-[18px] w-[18px] shrink-0 -translate-y-px" />
      <span className="flex min-w-0 flex-col justify-center gap-0.5">
        <span className="font-game block whitespace-nowrap text-[13px] font-bold leading-none tabular-nums text-[#1b2250]">
          {fmt(gems)}
        </span>
        {showPearls && (
          <span className="block whitespace-nowrap text-[9.5px] font-semibold leading-none tabular-nums text-[#a21caf]">
            ◆{fmt(pearls)}
          </span>
        )}
      </span>
    </div>
  );
}

/* Kotak header Mission/Skill/Boss/Event: satu kelas bersama
   persis (tinggi tetap h-12, ikon 24px, label 11px) dan di
   Beranda penuh satu grid 4 kolom sama lebar — presisi sama,
   tidak ada yang 3px lebih sempit gara-gara gap bersarang
   (dulu Boss/Event di dalam flex sendiri). */
const HEADER_BOX =
  "ph-panel-soft ph-btn relative flex h-12 shrink-0 flex-col items-center justify-center px-0.5 py-1";
const HEADER_BOX_LABEL =
  "font-game h-[11px] whitespace-nowrap text-[9px] font-bold leading-[11px] text-[#1b2250]";

/* ---------- kartu Misi kecil seperti ikon header ----------
   Permintaan Andrian 1 Jan 2027: kartu misi diperkecil dan
   disamakan kayak ikon header kecil di sampingnya
   (Bos/Event): cuma logo di atas dan
   bawahnya tulisan "Misi", tanpa kartu misi harian lebar.
   Ukuran persis TopIcon (w-11, logo 24px, label 9px) di
   Beranda penuh maupun strip compact panel terbuka; badge
   tanda seru hadiah siap klaim tetap, detail misi harian
   tetap di aria-label dan di dalam popup Misi. */
function MissionButton({ controller, wide = false }: { controller: GameController; wide?: boolean }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const mission = useGameSelector((s) => {
    const entry = s.missions.daily.find((e) => !e.claimed) ?? s.missions.daily[0];
    if (!entry) return null;
    const template = missionTemplateById(entry.templateId);
    const progress = missionProgress(s, entry);
    return {
      name: (template?.name ?? "Daily mission").replace("{n}", String(entry.target)),
      current: Math.min(progress.current, entry.target),
      target: entry.target,
      reward: entry.rewardCoins,
    };
  }, null);
  const claimable = useGameSelector((s) =>
    [...s.missions.daily, ...s.missions.weekly, ...s.missions.carryover]
      .filter((e) => !e.claimed && missionProgress(s, e).done).length
    + claimableAchievements(s).length, 0);
  const onMisi = controller.tab === "misi";
  const claimText = claimable > 0
    ? ` ${claimable} rewards ready to claim.`
    : "";
  return (
    <button type="button" data-tutorial="hud-misi" data-guide="hud-misi"
      aria-pressed={onMisi}
      aria-label={onMisi
        ? "Close Missions popup"
        : (mission
          ? `Daily mission: ${mission.name}, progress ${mission.current} of ${mission.target}, reward ${fmt(mission.reward, notation)} coins. Tap to open Missions.`
          : `Daily missions locked, unlock in Zone ${G7.missions.unlockZone} ${ZONES[G7.missions.unlockZone - 1]?.name ?? ""}. Tap to open Missions.`) + claimText}
      onClick={() => onMisi ? controller.goBack() : controller.setTab("misi")}
      className={`${HEADER_BOX} ${wide ? "min-w-0 w-full" : "w-10"}`}>
      <IconQuest className="h-6 w-6" />
      <span className={HEADER_BOX_LABEL}>
        {"Mission"}
      </span>
      {claimable > 0 && (
        <AlertBadge />
      )}
    </button>
  );
}


/* ---------- menu Skill di header ----------
   Permintaan Andrian 1 Jan 2027: header tambah menu
   Skill, jadi Skill bukan di dalam menu Talent lagi.
   Bentuk persis ikon header lain (w-11, logo 24px, label
   9px), sejajar Mission/Boss/Event di Beranda penuh dan
   sejajar Mission di strip compact panel terbuka.
   Dipencet membuka popup Skill (Season Skills + Voyage
   Skills); badge ! kalau ada skill siap diambil. */
function SkillButton({ controller, wide = false }: { controller: GameController; wide?: boolean }) {
  const ready = useGameSelector((s) =>
    SKILLS.filter((def) =>
      (def.layer === "musim" || pelayaranTreeUnlocked(s)) &&
      skillStatus(s, def) === "available").length, 0);
  const onSkill = controller.tab === "skill";
  return (
    <button type="button" data-guide="hud-skill"
      aria-pressed={onSkill}
      aria-label={onSkill
        ? "Close Skill popup"
        : `Open Skill menu, Season Skills and Voyage Skills.${ready > 0 ? ` ${ready} skills ready to take now.` : ""}`}
      onClick={() => onSkill ? controller.goBack() : controller.setTab("skill")}
      className={`${HEADER_BOX} ${wide ? "min-w-0 w-full" : "w-10"}`}>
      <IconTopSkill className="h-6 w-6" />
      <span className={HEADER_BOX_LABEL}>
        {"Skill"}
      </span>
      {ready > 0 && (
        <AlertBadge />
      )}
    </button>
  );
}

/* ---------- 2 ikon atas: Bos, Event ----------
   Tombol Pelayaran/Musim dan Hadiah di header dihapus
   (permintaan Andrian 1 Jan 2027): bertiga sama Misi
   membuka popup Misi & Musim yang sama persis, dobel.
   Pindah Musim/Pelayaran/Achievement tetap di dalam Misi,
   badge hadiah siap klaimnya digabung ke tombol Misi.
   Bos dan Event popupnya beda isi, tetap. */

function TopIcon({ label, Icon, badge, dim, onClick, ariaLabel, wide = false, guide }: {
  label: string;
  Icon: ComponentType<PixelIconProps>;
  badge?: number;
  dim?: boolean;
  onClick: () => void;
  ariaLabel: string;
  wide?: boolean;
  guide?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel}
      data-guide={guide}
      className={`${HEADER_BOX} ${wide ? "min-w-0 w-full" : "w-11"} ${dim ? "opacity-70 saturate-50" : ""}`}>
      <Icon className="h-6 w-6" />
      <span className={HEADER_BOX_LABEL}>
        {label}
      </span>
      {!!badge && badge > 0 && (
        <AlertBadge />
      )}
    </button>
  );
}

function TopIcons({ onOpenPanel, wide = false }: {
  onOpenPanel: (id: ScenePanelId) => void;
  wide?: boolean;
}) {
  const bossReady = useGameSelector(
    (s) => bossStatus(s, s.zoneId, dailyKeyAt(s.clockMs)).canFight, false);
  const bossName = useGameSelector((s) => zoneById(s.zoneId).boss.name, "");
  const eventState = useGameSelector((s) => ({
    offer: s.event.offerId !== "" && s.clockMs < s.event.offerExpiresAt,
    active: s.event.activeId !== "" && s.clockMs < s.event.activeUntil,
  }), { offer: false, active: false });
  const hasEvent = eventState.offer || eventState.active;
  return (
    /* wide: wrapper contents, Boss+Event langsung jadi dua
       kolom grid header yang sama persis dengan
       Mission+Skill (bukan flex bersarang yang bikin
       Boss/Event lebih sempit). */
    <div className={wide ? "contents" : "flex shrink-0 items-start justify-end gap-1.5"} role="group"
      aria-label={"Boss and Event"}>
      <TopIcon wide={wide} guide="hud-boss" label={"Boss"} Icon={IconTopBoss} badge={bossReady ? 1 : 0}
        ariaLabel={bossReady
          ? `Zone boss ${bossName} can be challenged. Tap to open the Boss popup.`
          : `Open zone boss ${bossName} popup`}
        onClick={() => onOpenPanel("bos")} />
      <TopIcon wide={wide} guide="hud-event" label="Event" Icon={IconTopEvent} dim={!hasEvent}
        badge={eventState.offer ? 1 : 0}
        ariaLabel={eventState.offer
          ? "An event is waiting for your decision. Tap to open the Event popup."
          : hasEvent
            ? "An event is running. Tap to open the Event popup."
            : "No event yet. Tap to open the Event popup."}
        onClick={() => onOpenPanel("event")} />
    </div>
  );
}

/* Kartu Peta di kanan dihapus (permintaan Andrian): Peta
   dari banner preview map kiri atas saja. Zona berikutnya, harga,
   dan Ekspedisi Akhir Langit tetap ada di popup Peta itu. */

/* ---------- bidik bayangan ikan (mekanik Giliran F, tampilan saja) ---------- */

function PixelAim({ controller, compact = false }: { controller: GameController; compact?: boolean }) {
  const baitId = useGameSelector((s) => s.baitId, "dasar");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    /* Panel menu terbuka: bayangan bidik tertutup sheet,
       hentikan loop rAF-nya supaya GPU/CPU fokus ke
       gerakan sheet + scroll panel. Posisi bidik tidak
       pernah berubah (gameplay fixed, tidak lompat). */
    if (controller.waiting || compact) return;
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
  }, [controller.waiting, compact]);
  if (compact) return null;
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
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${targetX}%`, top: "66%" }}>
        <span className="absolute left-1/2 top-1/2 h-9 w-14 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed border-white/70" />
        <div className="opacity-60" style={{ transform: "scaleX(-1)" }}>
          <FishShape color="#10222e" size={44} />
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
   lembar; Cuaca/Pet/Koleksi hanya ikon kecil di tepi kiri.
   Ikon Market di atas Index dihapus (permintaan Andrian;
   Market-nya sendiri tetap ada di Dermaga), diganti Pet
   tepat di atas Index/Koleksi: dipencet membuka Dermaga
   bagian Pet. Koleksi pindah dari menu bawah ke ikon buku
   indeks ikan; karena bukan menu bawah lagi, dipencet
   membuka popup card Koleksi di tengah layar (X/ketuk luar
   menutup), bukan panel tarik dari bawah.
   Terkunci sebelum tangkapan pertama: bergembok, ketukan
   menjelaskan syaratnya. Kolom tepi kiri tidak menutupi
   character/perahu (tengah), bobber (kanan), atau HUD (atas). */

function SidePanelIcons({ controller, onOpenPanel, onOpenGuides }: {
  controller: GameController;
  onOpenPanel: (id: ScenePanelId) => void;
  onOpenGuides?: () => void;
}) {
  const unlockKey = useGameSelector((s) => {
    const u = tabUnlock(s, "koleksi");
    return u.unlocked ? "1|" : `0|${u.reason}`;
  }, "1|");
  const locked = unlockKey.startsWith("0|");
  const reason = locked ? unlockKey.slice(2) : "";
  const active = controller.tab === "koleksi";
  const activePet = useGameSelector((s) => s.systems.pet.activeId
    ? {
        id: s.systems.pet.activeId,
        level: s.systems.pet.owned[s.systems.pet.activeId]?.level ?? 1,
        name: petById(s.systems.pet.activeId).name,
      }
    : null, null);
  /* Alert Pet sama aturan menu lain: hanya bila ada pet yang
     bisa diadopsi atau dinaikkan levelnya dengan koin
     sekarang (dulu alert adopsi nempel di Dock). */
  const petAlert = useGameSelector((s) =>
    systemUnlocked(s, "pet") && PETS.some((def) => {
      const progress = s.systems.pet.owned[def.id];
      return progress
        ? progress.level < G8.pet.maxLevel &&
          s.coins >= petLevelUpCost(s, def.id)
        : s.coins >= petAdoptCost(s);
    }), false);
  /* Dijangkar dari bawah, bukan persen dari atas: tombol
     Koleksi (paling bawah) selalu utuh terlihat di atas
     chip Umpan (bottom 160 + tinggi 44 + jeda 8 = 212),
     tidak ketimpa chip di tinggi layar berapa pun. */
  return (
    <div className="absolute left-[2%] z-20 flex flex-col gap-1"
      style={{ bottom: "calc(var(--ph-menu-h) + 112px)" }}
      role="group" aria-label={"Guides, weather, pet, and collection"}>
          {/* Guides: menu topik tersendiri, bisa dibuka lagi
              kapan pun dari Beranda (juga dari Settings).
              Ikon tanda tanya (permintaan Andrian 2 Jan
              2027: "logo guide mending tanda tanya"),
              bukan topi wisuda. */}
          <button type="button" data-guide="guides"
            onClick={() => onOpenGuides?.()}
            aria-label={"Open Guides menu, pick a topic to learn"}
            title={"Guides"}
            className="ph-panel-soft ph-btn grid h-9 w-9 place-items-center opacity-95">
            <CircleHelp size={20} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <button type="button" data-guide="weather" onClick={() => onOpenPanel("cuaca")}
            aria-label={"Open Weather popup"} title={"Weather"}
            className="ph-panel-soft ph-btn grid h-9 w-9 place-items-center opacity-95">
            <Cloud size={18} />
          </button>
          {/* Pet tepat di atas Index (ikon Market di sini
              dihapus; Market tetap di Dermaga). Logo pet
              tepat di tengah tombol (permintaan Andrian
              2 Jan 2027): pembungkus inset-0 grid
              place-items-center + PetShape centered yang
              menggeser sprite sesuai kotak gambar aslinya
              (sprite di kanvasnya tidak di tengah), atau
              paw bila belum ada pet. */}
          <button type="button" data-guide="pet"
            onClick={() => controller.setTab("pet")}
            aria-label={(activePet
              ? `Open Pet, active pet ${activePet.name} level ${activePet.level}`
              : "Open Pet") +
              (petAlert ? ", a pet upgrade is affordable now" : "")}
            title={"Pet"}
            className="ph-panel-soft ph-btn relative h-9 w-9 opacity-95">
            <span className="absolute inset-0 grid place-items-center"
              data-pet-icon-centered="true">
              {activePet
                ? <PetShape petId={activePet.id} level={activePet.level}
                    size={26} label="" centered />
                : <PawPrint size={18} aria-hidden="true" />}
            </span>
            {petAlert && <AlertBadge />}
          </button>
      <button type="button"
        onClick={() => (locked
          ? controller.showNotice(reason)
          : controller.setTab("koleksi"))}
        aria-pressed={active}
        aria-disabled={locked || undefined}
        aria-label={locked
          ? `Collection menu locked. ${reason}`
          : "Open Fish Collection popup"}
        title={"Collection — Fish Index"}
        data-tutorial="tab-koleksi" data-guide="tab-koleksi"
        className={`ph-btn relative grid h-9 w-9 place-items-center ${
          active ? "ph-nav-active"
          : locked ? "ph-panel-soft opacity-70 saturate-50"
          : "ph-panel-soft opacity-95"}`}>
        <IconMenuCollection className="h-[26px] w-[26px]" />
        {locked && (
          <Lock size={13} aria-hidden="true"
            className="absolute -bottom-1 -right-1 rounded-full bg-[#12163d] p-0.5 text-[#ffd23c]" />
        )}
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
    <button type="button" data-guide="bait" onClick={onToggle} aria-expanded={open}
      aria-label={`Active bait ${baitById(baitId).name}, perfect streak ${streak} of ${GF.bite.streakCap}. Tap to change bait or practice.`}
      className="ph-panel-soft ph-btn font-game flex h-9 shrink-0 items-center gap-1 px-2 text-[11px] font-bold text-[#1b2250]">
      {"Bait"}: {baitById(baitId).short}
      <span className="text-[#9a6200]">★{streak}/{GF.bite.streakCap}</span>
      <ChevronDown size={15} aria-hidden="true"
        className={`shrink-0 text-[#46538a] transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

/* Chip mekanik zona 9-16: status tumpukan yang dulu hanya
   ada di strip layar lama (tidak terjangkau sejak Beranda
   voxel). Kecil, sebaris dengan chip Umpan di tepi kiri
   bawah, tengah bawah air tetap lega. Ketuk = rincian. */
function MechanicChip({ zone }: {
  controller: GameController;
  zone: Zone;
}) {
  const status = useGameSelector((s) => {
    const m = s.mechanic;
    switch (zone.mechanic?.id) {
      case "gema": return `${m.gema}/${G6.zoneMechanics.gema.maxStacks}`;
      case "pantulan": return m.pantulan >= G6.zoneMechanics.pantulan.every - 1
        ? "Reflection ready!" : `Reflection ${m.pantulan}/${G6.zoneMechanics.pantulan.every}`;
      case "angin-awan": return m.awan < G6.zoneMechanics.anginAwan.window
        ? `Rising wind: ${G6.zoneMechanics.anginAwan.window - m.awan} left`
        : `Wind ${m.awan}/${G6.zoneMechanics.anginAwan.cycle}`;
      case "jejak-kabut": return `Trail ${m.jejak}/${G6.zoneMechanics.jejakKabut.max}`;
      case "surya": return `Heat ${m.surya}/${G7.zoneMechanics.surya.maxStacks}`;
      case "cermin": return m.cermin ? "Mirror ready!" : "Mirror empty";
      case "gerbang": return m.gerbang < 2 ? "Gate: rarity up"
        : m.gerbang < 4 ? "Gate: mutation up" : "Gate: value up";
      case "inti": return `Pulse ${m.inti}/${G7.zoneMechanics.inti.maxStacks}`;
      default: return "";
    }
  }, "");
  const [open, setOpen] = useState(false);
  const mechanic = zone.mechanic;
  if (!mechanic || !status) return null;
  /* Chip Blessing tanpa tulisan "Blessing": cukup angka
     sekian/10 (permintaan Andrian); dipencet baru muncul
     popup Blessing berisi nama + rincian mekaniknya.
     Chip mekanik zona lain sama: ketuk = popup. */
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        aria-haspopup="dialog" aria-expanded={open}
        aria-label={`Zone mechanic ${mechanic.name}, ${status}. Tap to open the ${mechanic.name} popup.`}
        className="ph-panel-soft ph-btn font-game flex h-9 min-w-0 items-center px-2 text-[11px] font-bold">
        <span className="truncate text-[#1d7a16]">{status}</span>
      </button>
      {open && (
        <PopupCard title={mechanic.name} onClose={() => setOpen(false)} scroll>
          <p className="font-game pb-2 text-center text-3xl font-bold text-[#1d7a16]">
            {status}
          </p>
          <p className="text-center text-sm leading-relaxed">
            {mechanic.desc}
          </p>
        </PopupCard>
      )}
    </>
  );
}

function BaitSheet({ controller, onClose }: {
  controller: GameController;
  onClose: () => void;
}) {
  const baitId = useGameSelector((s) => s.baitId, "dasar");
  const streak = useGameSelector((s) => s.perfectStreak, 0);
  const best = useGameSelector((s) => s.skillStats.bestStreak, 0);
  const [infoId, setInfoId] = useState<string | null>(null);
  return (
    <PopupCard title={"Bait Options & Practice"} onClose={onClose} scroll>
      <p className="font-game pb-2 text-center text-sm font-bold">
        {"Perfect streak"} {streak}/{GF.bite.streakCap}
        <span className="text-[#46538a]"> ({"best"} {best})</span>
      </p>
      <div className="flex flex-col gap-1.5" role="group" aria-label={"Bait options"}>
        {BAITS.map((bait) => (
          <div key={bait.id} className="flex flex-col gap-1">
            <div className="flex items-stretch gap-1.5">
              <button type="button" aria-pressed={baitId === bait.id}
                aria-label={`Use ${bait.name}: ${bait.buff}`}
                onClick={() => { controller.setBait(bait.id); onClose(); }}
                className={`ph-btn min-w-0 flex-1 rounded-xl border-2 px-3 py-2 text-left ${
                  baitId === bait.id
                    ? "border-[#8a4d00] bg-gradient-to-b from-[#fec52b] to-[#fe9f07] text-[#5c3d00]"
                    : "border-[#12163d] bg-[#2b3378] text-white"}`}>
                <span className="font-game block text-[14px] font-bold leading-tight">
                  {bait.name}{baitId === bait.id ? " ✓" : ""}
                </span>
                <span className="block text-[12px] font-bold leading-snug">{bait.buff}</span>
              </button>
              <button type="button" aria-label={`Info ${bait.name}`}
                aria-expanded={infoId === bait.id}
                onClick={() => setInfoId(infoId === bait.id ? null : bait.id)}
                className="ph-btn grid w-11 shrink-0 place-items-center rounded-xl border-2 border-[#12163d] bg-[#2b3378] text-white">
                <Info size={18} aria-hidden="true" />
              </button>
            </div>
            {infoId === bait.id && (
              <p className="px-1 text-[12px] leading-snug text-[#46538a]">{bait.desc}</p>
            )}
          </div>
        ))}
      </div>
      <p className="pt-2 text-[12px] leading-snug text-[#46538a]">
        {"Hold Cast!, release right on the fish shadow = aim bonus."}
      </p>
      <button type="button" onClick={() => { onClose(); controller.setPracticeOpen(true); }}
        aria-label={"Open reel practice"}
        className="ph-btn font-game mt-2 min-h-11 rounded-full border-2 border-[#12163d] bg-[#179cf1] px-4 py-2 text-[14px] font-bold text-white shadow-[0_3px_0_#12163d]">
        {"Reel Practice"}
      </button>
    </PopupCard>
  );
}

/* ---------- joran, Lempar!, Auto ---------- */

function AutoCard({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const unlocked = useGameSelector((s) => autoCastUnlocked(s), false);
  const on = useGameSelector((s) => s.automation.autoCast, false);
  const box = compact
    ? "ph-panel ph-btn flex h-11 shrink-0 flex-col items-center justify-center gap-0 px-2"
    : "ph-panel ph-btn flex w-[18%] min-w-[60px] flex-col items-center justify-center gap-0.5 p-1";
  if (!unlocked) {
    return (
      <button type="button"
        aria-label={"Auto-cast locked. Unlock it with the Auto Cast skill in the Season tree, in the Skill menu."}
        onClick={() => controller.showNotice("Auto-cast locked: unlock the Auto Cast skill in the Season tree (Skill menu in the header).")}
        className={`${box} opacity-75 saturate-50`}>
        <span className="font-game text-[12px] font-bold leading-tight text-[#1b2250]">Auto</span>
        <Lock size={compact ? 13 : 15} />
      </button>
    );
  }
  return (
    <button type="button" aria-pressed={on}
      aria-label={on
        ? "Turn off auto-cast"
        : "Turn on auto-cast"}
      onClick={() => controller.setAutomation({ autoCast: !on })}
      className={box}>
      {/* Tanpa tulisan NYALA/MATI (permintaan Andrian):
          saklar hijau/abu sudah menunjukkan statusnya;
          keadaan tetap terbaca lewat aria-pressed. */}
      <span className="font-game text-[12px] font-bold leading-tight text-[#1b2250]">
        Auto
      </span>
      <span className={`relative block h-5 w-10 rounded-full border-2 border-[#12163d] transition-colors ${on ? "bg-[#08b322]" : "bg-[#12163d]/70"}`}
        aria-hidden="true">
        <span className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow transition-all ${on ? "left-[20px]" : "left-[1px]"}`} />
      </span>
    </button>
  );
}

function CastButton({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const suppressClickRef = useRef(0);
  /* Dipencet/ditahan: label berubah Hold + warna beda
     (ph-cast-hold teal); dilepas balik Cast oranye. */
  const [pressed, setPressed] = useState(false);
  const holding = pressed || controller.aiming;
  return (
    <button type="button"
      aria-pressed={holding}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); suppressClickRef.current = Date.now(); setPressed(true); controller.aimStart(); }}
      onPointerUp={() => { suppressClickRef.current = Date.now(); setPressed(false); controller.aimRelease(); }}
      onPointerCancel={() => { setPressed(false); controller.aimCancel(); }}
      onBlur={() => setPressed(false)}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault(); suppressClickRef.current = Date.now(); setPressed(true); controller.aimStart();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault(); suppressClickRef.current = Date.now(); setPressed(false); controller.aimRelease();
        }
      }}
      onClick={() => {
        if (Date.now() - suppressClickRef.current < 600) return;
        controller.cast();
      }}
      aria-label={controller.waiting
        ? (controller.castStageLabel ?? "Waiting for a bite")
        : controller.aiming
          ? "Release to cast at the fish shadow"
          : "Cast bait. Tap for a normal cast, hold then release to aim at the fish shadow"}
      data-tutorial="cast" data-guide="cast"
      className={`ph-cast ${holding ? "ph-cast-hold" : ""} font-game flex min-w-0 flex-1 touch-none select-none items-center justify-center gap-1.5 px-2 ${compact ? "h-11 py-1" : "py-1"}`}>
      <IconCastRod className={`${compact ? "h-6 w-6" : "h-8 w-8"} shrink-0`} />
      {/* Tulisannya hanya CAST - HOLD - CAST. */}
      <span className={`ph-text truncate font-bold leading-tight ${compact ? "text-[16px]" : "text-[22px]"}`}>
        {holding ? "HOLD" : "CAST"}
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
            Zone {index + 1}
          </span>
          {zone.name}
        </p>
      </div>
    </div>
  );
}

/* ---------- Beranda utuh ----------
   compact = panel menu terbuka (sheet overlay naik dari
   bawah): adegan tetap utuh sepenuh layar, tidak pernah
   menyusut/resize — lapisan adegan hanya bergeser naik
   mulus seirama sheet; HUD tetap penuh,
   character/boat/pelampung tetap terlihat di atas sheet,
   kontrol CAST/Auto dan ikon samping memudar di tempat
   di belakang sheet. Tidak ada strip sempit yang
   memencet layout dan tidak ada lompatan posisi. */

export function PixelHarborHome({ controller, zone, compact = false, mapOpen = false, onCloseMap, onOpenGuides }: {
  controller: GameController;
  zone: Zone;
  onOpenGuides?: () => void;
  compact?: boolean;
  /* Panel expandable hampir penuh: gameplay tetap fixed,
     prop dipertahankan untuk pemanggil. */
  expanded?: boolean;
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
    if (compact) {
      setPanel(null);
      setBaitOpen(false);
    }
  }, [compact]);
  const last = controller.lastCatch;
  const reveal = controller.reveal;
  /* Popup kemenangan Forgotten: ikan Forgotten-nya sendiri
     (PNG asli di tile hitam-abu), bukan sprite generik +
     label rarity dasarnya. */
  const revealForgottenPng = reveal
    ? FORGOTTEN_PNG[reveal.fishId] : undefined;
  const revealQuest = reveal?.forgottenQuestId
    ? forgottenQuestById(reveal.forgottenQuestId) : undefined;
  /* Semua ikan Forgotten pakai popup hitam-abu PNG asli +
     label Forgotten, bukan popup rarity dasarnya. */
  const revealForgotten = !!revealForgottenPng;
  return (
    <div className="relative h-full overflow-hidden bg-gradient-to-b from-[#1b2a7a] via-[#024c96] to-[#012a5e]">
      {/* Gameplay tidak pernah resize/menyusut saat panel
          menu membuka. Lapisan adegan saja yang bergeser
          naik 17dvh dengan transform seirama sheet (300ms,
          GPU) supaya character/perahu tetap terlihat di
          atas menu — geser mulus, bukan lompat, dan HUD/
          kontrol tidak ikut bergerak. Box offline + bidik
          di lapisan ini tetap menempel cooler/air. */}
      <div className="pointer-events-none absolute inset-0"
        style={{
          transform: compact
            ? "translate3d(0, -17dvh, 0)"
            : "translate3d(0, 0, 0)",
          transition: reduced
            ? undefined
            : "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: "transform",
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
                  {"Preparing"} {zone.name}…
                </p>
              </div>
            </div>
          )}>
            <ZoneScene zone={zone} waiting={controller.waiting}
              castStage={controller.castFx?.stage ?? null}
              weather={weather} quality={quality} reduced={reduced} pet={pet} />
          </Suspense>
        )}
        <OfflineEarningBox controller={controller} />
        <PixelAim controller={controller} compact={compact} />
      </div>
      <ZoneTransition zone={zone} reduced={reduced} />
      {/* ketuk air = lempar biasa (di bawah semua UI) */}
      <button type="button" aria-label={"Tap the water to cast bait"}
        onClick={() => controller.cast()}
        className="scene-tap absolute inset-x-0 top-[42%] z-[5] cursor-pointer"
        style={{ bottom: "calc(var(--ph-menu-h) + 128px)" }} />
      {/* Penghasilan offline: box freezer di buritan sampan,
          di belakang character, tanpa tanda — bukan
          popup/kartu. Dirender DI LUAR div adegan
          ber-transform dan di atas lapisan ketuk air
          (z-20 > z-[5]) supaya pencetan box tidak memicu
          lempar. Uang baru masuk saat box dipencet. */}

      {/* HUD atas rapi dua kolom: banner peta kiri
          meregang setinggi header, kanan dua baris sejajar
          tepi — koin/permata/gerigi di atas, Mission/
          Skill/Boss/Event sama lebar di bawahnya. Jarak
          antar kotak seragam 6px, margin kiri-kanan sama. */}
      <div className="absolute inset-x-0 top-0 z-20 px-2"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 6px)" }}>
        <div className="flex items-start gap-1.5">
          <MapBanner controller={controller} zone={zone} />
          {/* Kolom kanan Beranda penuh lebar tetap: banner
              map di kirinya yang meregang ke kanan mengisi
              sisa ruang header. Compact kolom ini yang
              meregang karena bannernya sempit tetap. */}
          <div className="flex w-[222px] shrink-0 flex-col gap-1.5 min-[360px]:w-[232px] min-[390px]:w-[248px] min-[412px]:w-[264px] min-[520px]:w-auto min-[520px]:min-w-0 min-[520px]:flex-1">
            <div className="flex items-center gap-1.5">
              <div className="min-w-0 flex-1">
                <CoinPill controller={controller} />
              </div>
              <GemPill />
              {/* Nama gerigi tetap: "Close Settings" hanya
                  tombol X popup-nya, supaya X itu yang
                  terjangkau (popup hilang kalau di X). */}
              <button type="button" data-guide="settings"
                aria-label="Open Settings & Save"
                aria-pressed={controller.tab === "pengaturan"}
                onClick={() => controller.tab === "pengaturan"
                  ? controller.goBack()
                  : controller.setTab("pengaturan")}
                className="ph-panel-soft ph-btn grid h-10 w-9 shrink-0 place-items-center">
                <IconSettings className="h-6 w-6" />
              </button>
            </div>
            {/* Mission/Skill/Boss/Event: grid 4 kolom sama
                lebar persis, gap seragam 6px. HUD tetap
                utuh saat panel terbuka (adegan tidak lagi
                menyusut jadi strip sempit). */}
            <div className="grid grid-cols-4 gap-1.5">
              <MissionButton controller={controller} wide />
              <SkillButton controller={controller} wide />
              <TopIcons onOpenPanel={setPanel} wide />
            </div>
          </div>
        </div>
      </div>

      {/* Panel terbuka: ikon scene di atas menu (samping
          Cuaca/Pasar/Koleksi) langsung hilang, header atas
          + kontrol Lempar + ikon menu yang tetap ada. */}
      {/* Ikon samping + chip umpan/mekanik memudar keluar
          saat sheet naik (tetap terpasang, tidak pop). */}
      <div aria-hidden={compact}
        className={compact
          ? "pointer-events-none opacity-0 transition-opacity duration-300"
          : "opacity-100 transition-opacity duration-300"}>
        <SidePanelIcons controller={controller} onOpenPanel={setPanel} onOpenGuides={onOpenGuides} />
        <div className="absolute left-[2%] z-20 flex max-w-[72%] items-center gap-1.5"
          style={{ bottom: "calc(var(--ph-menu-h) + 64px)" }}>
          <BaitChip controller={controller} open={baitOpen}
            onToggle={() => setBaitOpen(!baitOpen)} />
          <MechanicChip controller={controller} zone={zone} />
        </div>
      </div>
      {baitOpen && (
        <BaitSheet controller={controller}
          onClose={() => setBaitOpen(false)} />
      )}

      <h1 className="sr-only">Lost Fish — {"Home"} {zone.name}</h1>

      {controller.golden && (
        <button type="button" aria-label={"Catch the Golden Fish for a coin bonus"}
          onClick={controller.catchGolden}
          className={`anim-glow absolute z-20 cursor-pointer rounded-full p-2 ${compact ? "left-[52%] top-[46%]" : "left-[46%] top-[68%]"}`}>
          <span className="anim-bob block">
            <FishShape color="#ffd700" size={compact ? 44 : 64} speciesId="ikan-emas-bonus" animated={!reduced} />
          </span>
          <span className="ph-text-sm font-game block text-center text-xs font-bold text-[#ffe082]">
            {"GOLDEN FISH!"}
          </span>
        </button>
      )}

      {last && !reveal && (
        <div key={last.key}
          className="anim-pop-in pointer-events-none absolute left-1/2 top-[24%] z-20 -translate-x-1/2">
          {/* Notifikasi catch ikan: gaya mancing teal
              (ph-notice-catch, beda dari notifikasi upgrade
              emas), tampil 1,3 detik. Ikan tetap di dalam
              card — tanpa animasi lompat keluar. */}
          <div className="ph-notice ph-notice-catch pointer-events-none flex max-w-[210px] flex-col items-center overflow-hidden rounded-2xl px-3 py-1.5">
            <div className="flex h-[42px] items-center overflow-hidden">
              {/* Ikan Forgotten tampil sebagai PNG aslinya,
                  sama dengan popup kemenangan + Index/Misi,
                  bukan sprite generik FishShape. */}
              {FORGOTTEN_PNG[last.fishId] ? (
                <img src={FORGOTTEN_PNG[last.fishId]} alt=""
                  aria-hidden="true" width={512} height={512}
                  decoding="async" draggable={false}
                  className="h-[42px] w-[42px] select-none object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]" />
              ) : (
                <FishShape color={last.color} size={42} shape={last.shape}
                  mutation={last.mutationId} speciesId={last.fishId}
                  animated={!reduced} />
              )}
            </div>
            <div className="font-game max-w-full truncate text-sm font-bold leading-tight">{last.name}</div>
            <div className="rounded-full bg-[#12163d]/55 px-2 py-px text-[10px] font-bold"
              style={{
                color: FORGOTTEN_PNG[last.fishId]
                  ? "#e4e4e7" : rarityById(last.rarityId).color,
              }}>
              {FORGOTTEN_PNG[last.fishId]
                ? "◆ FORGOTTEN"
                : `${rarityById(last.rarityId).symbol} ${rarityById(last.rarityId).name}`}
              {last.isNew ? " • NEW!" : ""}{last.crit ? " • CRITICAL!" : ""}
            </div>
            {last.mutationId && (
              <div className="font-game mt-0.5 rounded-full bg-[#8a5a00]/80 px-2 py-px text-[10px] font-bold text-[#fff3d6]">
                {mutationById(last.mutationId).symbol} {"Mutation"} {mutationById(last.mutationId).name} ×{mutationById(last.mutationId).valueMult}
              </div>
            )}
            <div className="whitespace-nowrap text-[10.5px] font-bold leading-tight text-white">
              {last.weightKg.toFixed(1)} kg • {Math.round(last.lengthCm)} cm
              {last.isRecord ? " • NEW RECORD!" : ""}
              {last.mechanicLabel ? ` • ${last.mechanicLabel}` : ""}
            </div>
            {last.outcomeLabel && (
              <div className="font-game whitespace-nowrap text-[10px] font-bold leading-tight text-[#7ef0c1]">{last.outcomeLabel}</div>
            )}
            <div className="font-game flex items-center gap-1 whitespace-nowrap text-sm font-bold leading-tight text-[#ffd23c]">
              <IconCoin className="h-4 w-4" />
              {last.stored
                ? `${"Backpack"} • ${fmt(last.value, notation)}`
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
          open={panel} onOpenChange={setPanel} />
      )}

      {/* kontrol bawah menempel. Penuh: Lempar!, Auto.
          Compact: Umpan, Lempar!, Auto sebaris ringkas di
          dasar strip, tidak menimpa kepala/joran/pelampung. */}
      {/* CAST+Auto ukuran + posisi penuh selalu; saat sheet
          naik keduanya hanya memudar di tempat di belakang
          sheet — tidak bergeser, tidak menyusut, gameplay
          tidak lompat. */}
      <div aria-hidden={compact}
        className={`absolute inset-x-[2%] z-20 flex h-[50px] items-stretch gap-1.5 ${
          compact
            ? "pointer-events-none opacity-0"
            : "opacity-100"}`}
        style={{
          /* Adegan memanjang sampai belakang menu transparan,
             jadi CAST duduk tepat di atas menu seperti semula. */
          bottom: "calc(var(--ph-menu-h) + 8px)",
          transition: reduced ? undefined : "opacity 200ms ease",
        }}>
        <CastButton controller={controller} />
        <AutoCard controller={controller} />
      </div>


      {/* Popup Map di-portal ke body seperti popup lain:
          fixed di dalam adegan bisa terkurung ancestor
          bertransform/overflow dan kalah dari menu bawah.
          Header X terkunci di atas, isi peta digulir di
          dalam card, card maks setinggi viewport HP. */}
      {mapOpen && createPortal(
        <div className="anim-fade-in fixed inset-0 z-[55] grid grid-cols-[minmax(0,1fr)] place-items-center bg-[#0b0620]/70 ph-popup-shell"
          role="dialog" aria-modal="true" aria-label={"Waters map"}
          onClick={onCloseMap}>
          <div className="ph-sheet anim-pop-in relative flex ph-popup-max-h w-full min-w-0 max-w-[420px] flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}>
            {/* Header popup lega: tanpa tulisan Map,
                cuma tombol X di pojok kanan atas. */}
            <div className="relative h-12 shrink-0">
              <h2 className="sr-only">{"Map"}</h2>
              <button type="button" onClick={onCloseMap} aria-label={"Close Map"}
                className="ph-settings-close absolute right-2.5 top-2 z-30 grid h-11 w-11 place-items-center rounded-full">
                <X size={20} strokeWidth={3.5} />
              </button>
            </div>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-3 [&>*]:min-h-0 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:flex-1">
              <MapScreen controller={controller} onClose={onCloseMap} />
            </div>
          </div>
        </div>,
        document.body,
      )}
      {reveal && (
        <button key={reveal.key} type="button" onClick={controller.dismissReveal}
          aria-label={revealForgotten
            ? `${reveal.name}, Forgotten fish caught${revealQuest ? ", quest complete" : ""}, in your backpack. Tap to close.`
            : `${reveal.name}, rarity ${rarityById(reveal.rarityId).name}. Tap to close the reveal.`}
          className={`${compact ? "fixed inset-0 z-50" : "absolute inset-0 z-30"} grid cursor-pointer place-items-center ${revealForgotten ? "bg-black/80" : "bg-[#0b0620]/72"} px-4`}>
          {revealForgotten ? (
            /* Menang minigame Forgotten: popup yang keluar
               ikan Forgotten-nya — PNG asli kiriman Andrian
               besar di tile hitam-abu (sama kayak card Index
               + tab Misi, jangan biru), label nomor misinya,
               dan keterangan quest selesai masuk backpack.
               Bukan +koin: ikan Forgotten disimpan ke
               backpack, koinnya memang tidak diberikan. */
            <span className="anim-pop-in relative flex w-full max-w-[360px] flex-col items-center overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#3f3f46_0%,#27272a_42%,#131315_100%)] px-6 pb-5 pt-4 text-center ring-2 ring-[#d4d4d8]">
              <span className="anim-reveal-rays pointer-events-none absolute left-1/2 top-[46%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
                style={{
                  background: "repeating-conic-gradient(from 0deg, #d4d4d855 0deg 9deg, transparent 9deg 22deg)",
                  maskImage: "radial-gradient(circle, black 0%, transparent 68%)",
                  WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 68%)",
                }} aria-hidden="true" />
              <span className="font-game relative text-sm font-bold tracking-[0.3em] text-[#e4e4e7]">
                ◆ FORGOTTEN{revealQuest
                  ? ` ${["I", "II", "III", "IV"][revealQuest.order - 1]}` : ""} ◆
              </span>
              <span className="anim-reveal-pop relative block py-1">
                <img src={revealForgottenPng} alt={reveal.name}
                  width={512} height={512} decoding="async"
                  draggable={false}
                  className="h-[min(54vw,238px)] w-[min(54vw,238px)] select-none object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)]" />
              </span>
              <span className="font-game relative text-[28px] font-bold leading-tight text-[#f4f4f5]"
                style={{ textShadow: "0 2px 0 rgba(0,0,0,0.9)" }}>
                {reveal.name}
              </span>
              {reveal.mutationId && (
                <span className="font-game relative mt-1.5 rounded-full bg-[#ffd700]/25 px-3 py-0.5 text-sm font-bold text-[#ffe082] ring-1 ring-[#ffd700]/70">
                  {mutationById(reveal.mutationId).symbol} {"Mutation"} {mutationById(reveal.mutationId).name}
                </span>
              )}
              <span className="relative pt-1.5 text-sm font-semibold text-white/85">
                {reveal.weightKg.toFixed(1)} kg • {Math.round(reveal.lengthCm)} cm
              </span>
              <span className="font-game relative mt-2.5 rounded-full bg-white/10 px-4 py-1.5 text-base font-bold text-[#f4f4f5] ring-1 ring-[#d4d4d8]/70">
                {revealQuest ? "Quest complete • " : ""}In your backpack
              </span>
              <span className="relative pt-2.5 text-xs font-semibold text-white/60">
                Tap to keep fishing
              </span>
            </span>
          ) : (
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
              <FishShape color={reveal.color}
                size={reveal.rarityId === "iconic" ? 190 : 124}
                shape={reveal.shape}
                mutation={reveal.mutationId} speciesId={reveal.fishId}
                animated={!reduced} />
            </span>
            <span className="ph-text font-game relative text-2xl font-bold leading-tight">
              {reveal.name}
            </span>
            {reveal.mutationId && (
              <span className="font-game relative mt-1 rounded-full bg-[#ffd700]/25 px-3 py-0.5 text-sm font-bold text-[#ffe082] ring-1 ring-[#ffd700]/70">
                {mutationById(reveal.mutationId).symbol} {"Mutation"} {mutationById(reveal.mutationId).name}
              </span>
            )}
            <span className="relative pt-1 text-sm font-semibold text-white/85">
              {reveal.weightKg.toFixed(1)} kg • {Math.round(reveal.lengthCm)} cm
            </span>
            <span className="font-game relative flex items-center gap-1 pt-1 text-2xl font-bold text-[#ffc93c]">
              <IconCoin className="h-6 w-6" /> +{fmt(reveal.value, notation)}
            </span>
            <span className="relative pt-2 text-xs font-semibold text-white/60">
              Tap to keep fishing
            </span>
          </span>
          )}
        </button>
      )}
    </div>
  );
}
