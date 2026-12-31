import { memo, type ReactNode } from "react";
import type { Zone } from "../data/gameData";
import type { PetRoleId } from "../data/systems";
import {
  Cluster, FisherRig, HORIZON, PixelFish, SPLIT, Tree,
  Voxel, WeatherLayer, shade, vary,
} from "./PixelSceneParts";

/* ============================================================
   Pixel Harbor V3+V4+V5 — adegan penuh zona 2-16.
   Kerangka tata letak sama dengan Beranda zona 1 (kanvas
   941x1672, cakrawala 686, garis belah air 936, dermaga
   kiri, pemancing chibi yang sama, pelampung 518/903, HUD
   dan kontrol menempel dari PixelHarborHome), tetapi tiap
   zona pemandangan SENDIRI: langit, siluet, landmark kiri-
   kanan, bahan dermaga, dasar air, dan efek berbeda.
   Bukan ganti warna: jembatan bambu+kincir (2), perahu
   dayung+pohon mati+bulan pucat (3), pondok panggung+akar
   bakau raksasa (4), kelapa+gazebo+kapal layar (5),
   pelampung suar+rig tua (6). V4: menara kristal+dasar
   permata (7), observatorium apung+planet bercincin (8),
   gua obor+stalaktit+rel tambang (9), pilar obsidian+
   retakan menyala+pantulan cermin (10), pulau melayang+
   balon udara+awan sebagai air (11). V5 zona akhir:
   pulau berbatu+mercusuar mati+bangkai kapal (12),
   gunung berapi+stasiun logam+retakan lava (13),
   gerbang cermin simetris+pantulan terbalik (14),
   gerbang raksasa+tangga langit+reruntuhan pilar (15),
   jantung samudra raksasa+pusaran galaksi (16).
   Hanya zona aktif yang dirender; modul ini dimuat malas
   dari PixelHarborHome saat zona 2-16 pertama dibuka.
   Bayangan/cahaya 1-8 tiap zona dari SATU sumber cahaya
   (disebut di tiap adegan): kontak, jatuh searah cahaya,
   AO bawah landmark/dermaga, cahaya tepi sisi sumber,
   pantulan terpecah riak, cahaya lokal, berkas+gelap+ikan
   membayang bawah air, bayangan UI dari tema.
   Tengah bawah air dikosongkan buat ikan/bidik: dekorasi
   dasar menempel tepi kiri-kanan dan dasar, satu chip
   Umpan + ikon kecil dari kerangka Beranda.
   ============================================================ */

export interface ZoneSceneProps {
  zone: Zone;
  waiting: boolean;
  castStage: string | null;
  weather: string;
  quality: string;
  reduced: boolean;
  pet: { id: PetRoleId; level: number; name: string } | null;
}

function SceneDefs({ id, sky, surface, deep, glow }: {
  id: string;
  sky: [string, string, string, string];
  surface: [string, string];
  deep: [string, string, string];
  glow: string;
}) {
  return (
    <defs>
      <linearGradient id={`zs-${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky[0]} />
        <stop offset="0.45" stopColor={sky[1]} />
        <stop offset="0.75" stopColor={sky[2]} />
        <stop offset="1" stopColor={sky[3]} />
      </linearGradient>
      <linearGradient id={`zs-${id}-surface`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={surface[0]} />
        <stop offset="1" stopColor={surface[1]} />
      </linearGradient>
      <linearGradient id={`zs-${id}-deep`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={deep[0]} />
        <stop offset="0.45" stopColor={deep[1]} />
        <stop offset="1" stopColor={deep[2]} />
      </linearGradient>
      <radialGradient id={`zs-${id}-glow`}>
        <stop offset="0" stopColor={glow} stopOpacity="0.95" />
        <stop offset="0.4" stopColor={glow} stopOpacity="0.4" />
        <stop offset="1" stopColor={glow} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* Permukaan air + pantulan sumber cahaya terpecah riak +
   riak permukaan bergeser. sparkleX = posisi sumber cahaya. */
function Surface({ id, sparkleX, sparkleColor, rippleColor, quality, reduced }: {
  id: string;
  sparkleX: number;
  sparkleColor: string;
  rippleColor: string;
  quality: string;
  reduced: boolean;
}) {
  const sparkle = quality === "rendah" ? 10 : 26;
  return (
    <g>
      <rect x="0" y={HORIZON} width="941" height={SPLIT - HORIZON}
        fill={`url(#zs-${id}-surface)`} />
      <rect x="0" y={HORIZON} width="941" height="5" fill={sparkleColor} opacity="0.65" />
      <g className={reduced ? undefined : "anim-ph-shimmer"}>
        {Array.from({ length: sparkle }, (_, i) => {
          const y = HORIZON + 16 + i * 9;
          const w = 30 + ((i * 29) % 84);
          const cx = sparkleX + ((i * 41) % 37) - 18;
          const gap = 7 + (i % 4) * 5;
          const opacity = Math.max(0.12, 0.8 - i * 0.028);
          /* V6 pantulan terpecah riak: dua segmen bercelah */
          return (
            <g key={i}>
              <rect x={cx - w / 2} y={y} width={Math.max(8, w / 2 - gap)}
                height="6" rx="3" fill={sparkleColor} opacity={opacity} />
              <rect x={cx + gap / 2} y={y + (i % 2) * 2}
                width={Math.max(8, w / 2 - gap / 2)} height="6" rx="3"
                fill={sparkleColor} opacity={opacity * 0.85} />
            </g>
          );
        })}
      </g>
      <g className={reduced ? undefined : "anim-ph-ripple-drift"}>
        {Array.from({ length: quality === "rendah" ? 8 : 18 }, (_, i) => (
          <rect key={i} x={(i * 173) % 900} y={HORIZON + 26 + ((i * 67) % 200)}
            width={28 + (i % 4) * 15} height="5" rx="2.5"
            fill={rippleColor} opacity="0.38" />
        ))}
      </g>
    </g>
  );
}

function SplitLine({ color = "#eaf7ff" }: { color?: string }) {
  return (
    <g>
      <rect x="0" y={SPLIT - 3} width="941" height="7" fill={color} opacity="0.85" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={i * 62 + (i % 3) * 9} y={SPLIT + 6}
          width={34 + (i % 4) * 12} height="6" rx="3" fill={color} opacity="0.4" />
      ))}
    </g>
  );
}

/* Ikan penghuni zona dari data asli (warna spesies zona ini),
   menempel tepi/dasar supaya tengah bawah air lega buat
   bidik bayangan ikan. Satu ikan dekat senar di bawah
   pelampung seperti acuan. */
function FishSchool({ zone, reduced, glowAccent }: {
  zone: Zone;
  reduced: boolean;
  glowAccent?: boolean;
}) {
  const spots: [number, number, number, boolean][] = [
    [512, 1046, 19, false],
    [196, 1146, 15, true],
    [668, 1268, 16, false],
    [262, 1338, 14, false],
    [724, 1436, 15, true],
    [392, 1496, 13, true],
    [596, 1568, 14, false],
  ];
  return (
    <g>
      {spots.map(([x, y, s, flip], i) => {
        const fish = zone.fish[i % zone.fish.length]!;
        return (
          <PixelFish key={i} x={x} y={y} s={s} color={fish.color}
            accent={glowAccent ? "#a5f3fc" : shade(fish.color, -0.35)}
            flip={flip}
            cls={reduced ? "" : i % 2 ? "anim-ph-fish-rev" : "anim-ph-fish"}
            delay={`${-i * 1.7}s`} />
        );
      })}
    </g>
  );
}

function Bubbles({ quality, reduced, color = "#bfe9ff" }: {
  quality: string;
  reduced: boolean;
  color?: string;
}) {
  if (reduced) return null;
  const count = quality === "rendah" ? 2 : 6;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={280 + i * 96} cy={1260 + (i % 3) * 96}
          r={5 + (i % 3) * 2} fill="none" stroke={color} strokeWidth="2.5"
          opacity="0.65" className="anim-ph-bubble"
          style={{ animationDelay: `${i * 0.8}s` }} />
      ))}
    </g>
  );
}

/* Dermaga kiri 0-43% / 48-58% dengan bahan per zona.
   shadowDx mengikuti arah jatuh bayangan sumber cahaya. */
function Dock({ variant, shadowDx, postColor, topColor, frontColor }: {
  variant: "bambu" | "papan" | "akar" | "pasir" | "besi"
    | "kristal" | "bintang" | "rel" | "obsidian" | "awan"
    | "batu" | "logam" | "cermin" | "emas" | "inti";
  shadowDx: number;
  postColor: string;
  topColor: string;
  frontColor: string;
}) {
  return (
    <g>
      <polygon points={`${shadowDx},900 ${405 + shadowDx},852 ${405 + shadowDx},900 ${shadowDx},952`}
        fill="rgba(6,24,66,0.35)" />
      {[52, 168, 292, 372].map((x) => (
        <g key={x}>
          <rect x={x} y="856" width="26" height="330" fill={postColor} />
          <rect x={x} y={SPLIT} width="26" height="250" fill="#0a2a4a" opacity="0.45" />
          {variant === "bambu" && [900, 960, 1020, 1080].map((y) => (
            <rect key={y} x={x - 2} y={y} width="30" height="7" fill="#3f7a2e" />
          ))}
          {variant === "akar" && (
            <path d={`M${x + 13} 940 Q${x - 26} 1020 ${x - 34} 1120 M${x + 13} 940 Q${x + 44} 1030 ${x + 52} 1130`}
              stroke={postColor} strokeWidth="13" fill="none" strokeLinecap="round" />
          )}
          {variant === "besi" && (
            <path d={`M${x} 900 L${x + 26} 980 M${x + 26} 900 L${x} 980`}
              stroke="#1b2a4a" strokeWidth="7" />
          )}
        </g>
      ))}
      <polygon points="0,812 405,812 432,852 0,852" fill={topColor} />
      {variant === "bambu" && [0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="0" y={814 + i * 10} width="418" height="7" rx="3.5"
            fill={shade(topColor, vary(i * 3) + 0.08)} />
          {[70, 190, 310].map((x) => (
            <rect key={x} x={x + i * 14} y={813 + i * 10} width="6" height="9"
              fill="#3f7a2e" />
          ))}
        </g>
      ))}
      {(variant === "papan" || variant === "akar" || variant === "pasir"
        || variant === "rel" || variant === "awan"
        || variant === "batu" || variant === "emas") &&
        Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={i * 54} y1="812" x2={i * 54 + 14} y2="852"
            stroke={shade(topColor, -0.3)} strokeWidth="5" />
        ))}
      {variant === "besi" && (
        <g>
          <rect x="0" y="846" width="432" height="7" fill="#ffd23c" opacity="0.85" />
          {[30, 110, 190, 270, 350, 410].map((x) => (
            <circle key={x} cx={x} cy="830" r="4.5" fill="#aab4d8" />
          ))}
        </g>
      )}
      {variant === "pasir" && (
        <ellipse cx="70" cy="856" rx="120" ry="16" fill="#e8d8a8" opacity="0.8" />
      )}
      {variant === "kristal" && (
        <g>
          <rect x="0" y="844" width="432" height="7" fill="#f0abfc" opacity="0.9" />
          {[36, 128, 224, 322, 402].map((x, i) => (
            <polygon key={x}
              points={`${x},852 ${x + 11},${812 - (i % 3) * 9} ${x + 22},852`}
              fill={i % 2 ? "#e879f9" : "#67e8f9"} opacity="0.92" />
          ))}
        </g>
      )}
      {variant === "bintang" && (
        <g fill="#fef9c3">
          {[42, 118, 196, 276, 352, 410].map((x, i) => (
            <polygon key={x}
              points={`${x},${824 + (i % 2) * 12} ${x + 5},${834 + (i % 2) * 12} ${x + 14},${836 + (i % 2) * 12} ${x + 7},${842 + (i % 2) * 12} ${x + 9},${852 + (i % 2) * 12} ${x},${846 + (i % 2) * 12} ${x - 9},${852 + (i % 2) * 12} ${x - 7},${842 + (i % 2) * 12} ${x - 14},${836 + (i % 2) * 12} ${x - 5},${834 + (i % 2) * 12}`}
              opacity="0.95" />
          ))}
        </g>
      )}
      {variant === "rel" && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect key={i} x={8 + i * 54} y="820" width="34" height="26" rx="4"
              fill="#4a3220" />
          ))}
          <rect x="0" y="824" width="432" height="7" fill="#aab4d8" />
          <rect x="0" y="840" width="432" height="7" fill="#8a94b8" />
        </g>
      )}
      {variant === "obsidian" && (
        <g>
          <polyline points="0,848 90,838 170,850 262,840 340,852 432,842"
            stroke="#ff7a3c" strokeWidth="5" fill="none" strokeLinecap="round" />
          {[60, 200, 336].map((x) => (
            <polygon key={x} points={`${x},852 ${x + 12},818 ${x + 24},852`}
              fill="#241332" stroke="#c77dff" strokeWidth="3" />
          ))}
        </g>
      )}
      {variant === "awan" && (
        <g fill="#ffffff">
          {[30, 110, 196, 284, 368].map((x, i) => (
            <g key={x} opacity={0.92 - (i % 2) * 0.12}>
              <ellipse cx={x} cy="862" rx="52" ry="24" />
              <ellipse cx={x + 34} cy="852" rx="38" ry="20" />
            </g>
          ))}
        </g>
      )}
      {variant === "batu" && (
        <g>
          {[24, 120, 226, 336].map((x, i) => (
            <ellipse key={x} cx={x} cy={820 + (i % 2) * 16} rx="34" ry="11"
              fill="#5f7a6a" opacity="0.85" />
          ))}
          <polyline points="0,848 110,840 220,850 330,842 432,850"
            stroke="#9fc4ae" strokeWidth="5" fill="none" opacity="0.7" />
        </g>
      )}
      {variant === "logam" && (
        <g>
          <rect x="0" y="812" width="432" height="10" fill="#3a3f4a" />
          {[16, 76, 136, 196, 256, 316, 376, 418].map((x) => (
            <circle key={x} cx={x} cy="832" r="5" fill="#ffb26b" />
          ))}
          <polyline points="0,848 90,838 180,850 270,840 360,850 432,842"
            stroke="#ff6d00" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {variant === "cermin" && (
        <g>
          <rect x="0" y="812" width="432" height="12" fill="#e8f4ff" opacity="0.9" />
          {[60, 170, 280, 390].map((x) => (
            <polygon key={x} points={`${x},852 ${x + 14},816 ${x + 28},852`}
              fill="#bfe3ff" stroke="#ffffff" strokeWidth="3" />
          ))}
        </g>
      )}
      {variant === "emas" && (
        <g>
          <rect x="0" y="842" width="432" height="8" fill="#ffd23c" />
          {[48, 148, 248, 348].map((x) => (
            <circle key={x} cx={x} cy="828" r="8" fill="#ffe9a8"
              stroke="#b8860b" strokeWidth="3" />
          ))}
        </g>
      )}
      {variant === "inti" && (
        <g>
          <polyline points="0,844 80,832 160,846 240,834 320,846 432,836"
            stroke="#f72585" strokeWidth="6" fill="none" strokeLinecap="round" />
          {[70, 200, 330].map((x) => (
            <circle key={x} cx={x} cy="826" r="7" fill="#ff8fab" />
          ))}
        </g>
      )}
      <rect x="0" y="852" width="432" height="34" fill={frontColor} />
      <rect x="0" y="852" width="432" height="8" fill={shade(frontColor, 0.18)} />
      <rect x="0" y="878" width="432" height="8" fill="rgba(10,16,52,0.35)" />
      {/* V6 tekstur dermaga semua bahan: serat/bintik per papan
          + paku, mengikuti warna atas dermaga zona ini */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={`gr${i}`}>
          <rect x={i * 54 + 6} y="818" width="34" height="4"
            fill={shade(topColor, vary(i * 5) - 0.2)} opacity="0.75" />
          <rect x={i * 54 + 12} y="834" width="26" height="4"
            fill={shade(topColor, vary(i * 7) + 0.14)} opacity="0.65" />
          <circle cx={i * 54 + 10} cy="824" r="3"
            fill={shade(frontColor, -0.35)} />
          <circle cx={i * 54 + 44} cy="844" r="3"
            fill={shade(frontColor, -0.35)} />
        </g>
      ))}
      {/* kotak pendingin + ember yang sama di semua zona */}
      <ellipse cx="118" cy="818" rx="62" ry="11" fill="rgba(10,16,52,0.4)" />
      <Voxel x={66} y={758} w={104} h={56} d={14} color="#179cf1" i={3} />
      <rect x="66" y="758" width="104" height="16" fill="#eaf7ff" />
      <rect x="104" y="782" width="28" height="14" rx="4" fill="#0b5e9e" />
      <ellipse cx="356" cy="820" rx="34" ry="8" fill="rgba(10,16,52,0.4)" />
      <polygon points="330,782 382,782 374,818 338,818" fill="#313788" />
      <ellipse cx="356" cy="782" rx="26" ry="8" fill="#6472c1" />
    </g>
  );
}

function Clouds({ color, reduced, spots }: {
  color: string;
  reduced: boolean;
  spots: [number, number, number][];
}) {
  return (
    <g>
      {spots.map(([x, y, s], i) => (
        <g key={i} className={reduced ? undefined
          : i % 2 ? "anim-ph-cloud-slow" : "anim-ph-cloud"}>
          <Cluster x={x} y={y} s={s} color={color}
            rows={[[2, 4], [0, 8], [1, 6]]} />
        </g>
      ))}
    </g>
  );
}

/* ---------- Zona 2 Sungai Jernih ----------
   Pagi cerah hijau. Sumber cahaya: matahari kanan-atas
   (636,292), bayangan jatuh kiri-bawah. Landmark: jembatan
   bambu melengkung tengah-belakang + kincir air kanan,
   rumpun bambu kiri. Dermaga batang bambu. Bawah air batu
   bulat + arus bening. Efek: capung + daun hanyut. */
function SungaiJernihScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const leaves = quality === "rendah" ? 1 : 3;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="sungai"
        sky={["#38bdf8", "#7dd8f0", "#c9f2d8", "#fef9c3"]}
        surface={["#5fd3c9", "#1b9aaa"]}
        deep={["#2fbfae", "#0e7d8c", "#074a5e"]}
        glow="#fff7ae" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-sungai-sky)" />
      <circle cx="636" cy="292" r="170" fill="url(#zs-sungai-glow)" />
      <circle cx="636" cy="292" r="42" fill="#fff7ae" />
      <circle cx="636" cy="280" r="42" fill="#fffef2" opacity="0.85" />
      <Clouds color="#ffffff" reduced={reduced}
        spots={[[90, 300, 15], [420, 262, 13], [640, 396, 11]]} />
      {/* bukit hijau berlapis + siluet hutan */}
      <polygon points="0,686 0,500 120,452 260,500 380,560 440,686" fill="#57a639" />
      <polygon points="941,686 941,520 830,478 720,540 650,686" fill="#4c9440" />
      <polygon points="0,686 0,580 160,540 320,600 400,686" fill="#2e7d4f" />
      <polygon points="560,686 660,590 800,556 941,620 941,686" fill="#256b42" />
      {Array.from({ length: 26 }, (_, i) => (
        <rect key={i} x={20 + ((i * 61) % 360)} y={540 + ((i * 47) % 110)}
          width="16" height="13"
          fill={shade("#2e7d4f", vary(i * 5) + (i % 4 === 0 ? 0.22 : -0.1))} />
      ))}
      <Tree x={120} y={486} s={17} />
      <Tree x={252} y={516} s={14} dark />
      <Tree x={612} y={540} s={13} dark />
      {/* rumpun bambu kiri */}
      {[26, 52, 80, 108].map((x, i) => (
        <g key={x}>
          <rect x={x} y={392 + i * 22} width="13" height={300 - i * 22} fill="#57a639" />
          <rect x={x + 9} y={392 + i * 22} width="4" height={300 - i * 22}
            fill="rgba(255,247,174,0.55)" />
          {[0, 1, 2, 3].map((j) => (
            <rect key={j} x={x - 2} y={452 + i * 22 + j * 62} width="17" height="7"
              fill="#3f7a2e" />
          ))}
          <polygon points={`${x + 6},${396 + i * 22} ${x - 44},${446 + i * 22} ${x + 8},${452 + i * 22}`}
            fill="#2e9e4f" />
          <polygon points={`${x + 8},${410 + i * 22} ${x + 58},${452 + i * 22} ${x + 8},${462 + i * 22}`}
            fill="#7ee787" />
        </g>
      ))}
      {/* jembatan bambu melengkung (bayangan + AO bawah lengkung) */}
      <path d="M330 640 Q545 520 762 640" stroke="rgba(10,40,24,0.35)"
        strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d="M330 622 Q545 502 762 622" stroke="#c9a227" strokeWidth="22"
        fill="none" strokeLinecap="round" />
      <path d="M330 614 Q545 494 762 614" stroke="#e3c565" strokeWidth="9"
        fill="none" strokeLinecap="round" />
      <path d="M330 584 Q545 466 762 584" stroke="#a8841e" strokeWidth="9"
        fill="none" strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = 330 + 432 * t;
        const y = 622 - Math.sin(t * Math.PI) * 104;
        const tilt = Math.cos(t * Math.PI) * -26;
        return (
          <g key={i}>
            <line x1={x} y1={y - 38} x2={x} y2={y + 4} stroke="#8a6d1a"
              strokeWidth="8" strokeLinecap="round" />
            <rect x={x - 19} y={y - 13} width="38" height="13" rx="5"
              fill={i % 2 ? "#d9b45c" : "#c9a227"} stroke="#8a6d1a" strokeWidth="3"
              transform={`rotate(${tilt} ${x} ${y})`} />
            <rect x={x - 13} y={y - 6} width="26" height="8" rx="4" fill="#3f7a2e" />
          </g>
        );
      })}
      <path d="M330 600 Q545 484 762 600" stroke="#a8841e" strokeWidth="6"
        fill="none" strokeLinecap="round" opacity="0.85" />
      {[368, 724].map((x) => (
        <rect key={x} x={x} y="600" width="20" height="110" fill="#8a6d1a" />
      ))}
      <Surface id="sungai" sparkleX={636} sparkleColor="#fff7ae"
        rippleColor="#d9fbff" quality={quality} reduced={reduced} />
      {/* arus bening di permukaan: garis putus mengalir */}
      <g stroke="#ffffff" strokeWidth="6" fill="none" strokeLinecap="round"
        strokeDasharray="36 36" opacity="0.65"
        className={reduced ? undefined : "anim-ph-current"}>
        <path d="M60 760 Q320 730 620 762 T920 748" />
        <path d="M20 842 Q300 812 600 844 T930 830" />
      </g>
      {/* kincir air kanan: roda berputar pelan, cipratan di dasar */}
      <g>
        <ellipse cx="812" cy="700" rx="104" ry="14" fill="rgba(10,40,24,0.4)" />
        <polygon points="768,686 812,556 830,686" fill="#6b4a22" />
        <polygon points="856,686 812,556 800,686" fill="#54381a" />
        <g className={reduced ? undefined : "anim-ph-wheel"}>
          <circle cx="812" cy="566" r="96" fill="none" stroke="#8a5a3a" strokeWidth="17" />
          <circle cx="812" cy="566" r="96" fill="none" stroke="#c07a4e"
            strokeWidth="6" strokeDasharray="30 20" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <g key={i}>
                <line x1="812" y1="566" x2={812 + Math.cos(a) * 92}
                  y2={566 + Math.sin(a) * 92} stroke="#8a5a3a" strokeWidth="11" />
                <rect x={812 + Math.cos(a) * 92 - 17} y={566 + Math.sin(a) * 92 - 12}
                  width="34" height="24" rx="5" fill="#a96246"
                  transform={`rotate(${i * 45} ${812 + Math.cos(a) * 92} ${566 + Math.sin(a) * 92})`} />
              </g>
            );
          })}
        </g>
        <circle cx="812" cy="566" r="19" fill="#5b3a1a" stroke="#3a2018" strokeWidth="5" />
        {[756, 792, 830, 866].map((x, i) => (
          <circle key={x} cx={x} cy={682 - (i % 2) * 12} r={10 - (i % 2) * 3}
            fill="#ffffff" opacity="0.9"
            className={reduced ? undefined : "anim-ph-foam"}
            style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      </g>
      {/* daun hanyut + capung */}
      {!reduced && Array.from({ length: leaves }, (_, i) => (
        <g key={i} className="anim-ph-leaf"
          style={{ animationDelay: `${i * 4.6}s` }}>
          <ellipse cx={150 + i * 60} cy={806 + i * 44} rx="26" ry="11"
            fill={i % 2 ? "#7ee787" : "#57a639"} />
          <line x1={128 + i * 60} y1={806 + i * 44} x2={172 + i * 60}
            y2={806 + i * 44} stroke="#2e7d4f" strokeWidth="4" />
        </g>
      ))}
      {!reduced && quality !== "rendah" && [0, 1].map((i) => (
        <g key={i} className="anim-ph-dragonfly"
          style={{ animationDelay: `${i * 3.4}s` }}>
          <ellipse cx={596 + i * 130} cy={640 - i * 46} rx="5" ry="15"
            fill="#179cf1" transform={`rotate(38 ${596 + i * 130} ${640 - i * 46})`} />
          <ellipse cx={583 + i * 130} cy={628 - i * 46} rx="16" ry="5"
            fill="#bfe9ff" opacity="0.7" transform={`rotate(-24 ${583 + i * 130} ${628 - i * 46})`} />
          <ellipse cx={609 + i * 130} cy={628 - i * 46} rx="16" ry="5"
            fill="#bfe9ff" opacity="0.7" transform={`rotate(24 ${609 + i * 130} ${628 - i * 46})`} />
          <circle cx={605 + i * 130} cy={630 - i * 46} r="5.5" fill="#0b5e9e" />
        </g>
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="bambu" shadowDx={-26} postColor="#7a9a3d"
        topColor="#c9d66b" frontColor="#8aa84b" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,247,174,0.55)" />
      <SplitLine color="#d9fbff" />
      {/* bawah air: arus bening, batu bulat, pasir, alang-alang tepi */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-sungai-deep)" />
      <polygon points="640,940 730,940 820,1672 660,1672" fill="#fff7ae" opacity="0.13" />
      <polygon points="300,940 360,940 380,1672 240,1672" fill="#d9fbff" opacity="0.1" />
      <g stroke="#d9fbff" strokeWidth="7" fill="none" strokeLinecap="round"
        strokeDasharray="44 40" opacity="0.4"
        className={reduced ? undefined : "anim-ph-current"}>
        <path d="M40 1080 Q340 1040 660 1084 T930 1066" />
        <path d="M20 1240 Q360 1200 700 1244 T940 1226" />
      </g>
      <ellipse cx="470" cy="1660" rx="560" ry="90" fill="#cbb87a" />
      {[[90, 1560, 120, 52], [230, 1610, 96, 44], [720, 1580, 130, 56],
        [856, 1520, 92, 42], [610, 1630, 84, 38]].map(([x = 0, y = 0, rx = 0, ry = 0], i) => (
        <g key={i}>
          <ellipse cx={x + 14} cy={y + ry * 0.7} rx={rx} ry={ry * 0.5}
            fill="rgba(4,40,52,0.45)" />
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={i % 2 ? "#95a5a5" : "#7d8a8a"} />
          <ellipse cx={x - rx * 0.3} cy={y - ry * 0.42} rx={rx * 0.52} ry={ry * 0.4}
            fill="#c3d2d2" opacity="0.85" />
          <ellipse cx={x + rx * 0.42} cy={y + ry * 0.3} rx={rx * 0.4} ry={ry * 0.34}
            fill="rgba(20,60,60,0.35)" />
        </g>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${56 + i * 30} 1560 q-16 -110 2 -210 q18 100 10 210 z`}
          fill={i % 2 ? "#1d8a5f" : "#2e9e4f"} opacity="0.9" />
      ))}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${806 + i * 34} 1540 q-14 -96 2 -186 q16 90 9 186 z`}
          fill="#1d8a5f" opacity="0.85" />
      ))}
      <FishSchool zone={zone} reduced={reduced} />
      <Bubbles quality={quality} reduced={reduced} />
    </svg>
  );
}

/* ---------- Zona 3 Danau Kabut ----------
   Fajar abu-lavender. Sumber cahaya: bulan pucat kanan
   (748,340), cahaya lembut, bayangan samar ke kiri-bawah.
   Landmark: pohon mati kiri + perahu dayung kanan.
   Dermaga papan lapuk. Bawah air batang tenggelam.
   Kabut berlapis di horizon, tidak menutupi pemancing
   (digambar sebelum dermaga/pemancing). */
function DanauKabutScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="danau"
        sky={["#6b7396", "#9a8fc0", "#cbb8dd", "#e8d9e8"]}
        surface={["#7d93ad", "#46617e"]}
        deep={["#2c5a74", "#1d4258", "#0c2436"]}
        glow="#f2ecff" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-danau-sky)" />
      <circle cx="748" cy="340" r="150" fill="url(#zs-danau-glow)" opacity="0.8" />
      <circle cx="748" cy="340" r="46" fill="#f2ecff" opacity="0.92" />
      <circle cx="730" cy="326" r="40" fill="#c9c2e0" opacity="0.5" />
      <Clouds color="#d9d2ea" reduced={reduced}
        spots={[[120, 292, 14], [430, 348, 12], [620, 262, 11]]} />
      {/* pinus berlapis siluet jauh, makin pucat ke belakang */}
      <polygon points="0,686 0,520 200,486 380,556 450,686" fill="#7d84a8" opacity="0.75" />
      <polygon points="941,686 941,530 760,496 620,570 570,686" fill="#6e769c" opacity="0.8" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 30 + i * 52;
        const h = 90 + (i % 3) * 34;
        return (
          <g key={i} fill="#565f82" opacity="0.85">
            <polygon points={`${x},${640 - h} ${x - 26},640 ${x + 26},640`} />
            <polygon points={`${x},${606 - h} ${x - 20},${640 - h * 0.4} ${x + 20},${640 - h * 0.4}`} />
          </g>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const x = 640 + i * 46;
        const h = 84 + (i % 3) * 30;
        return (
          <g key={i} fill="#4a5274" opacity="0.9">
            <polygon points={`${x},${646 - h} ${x - 24},646 ${x + 24},646`} />
            <polygon points={`${x},${614 - h} ${x - 18},${646 - h * 0.4} ${x + 18},${646 - h * 0.4}`} />
          </g>
        );
      })}
      <polygon points="0,686 0,600 180,566 340,624 410,686" fill="#3d4763" />
      <polygon points="560,686 680,606 830,580 941,634 941,686" fill="#343e57" />
      {/* pohon mati kiri: batang bengkok + cabang telanjang */}
      <g stroke="#2e2a33" fill="none" strokeLinecap="round">
        <path d="M118 700 Q108 560 132 430" strokeWidth="30" />
        <path d="M126 520 Q70 470 34 402" strokeWidth="15" />
        <path d="M130 478 Q196 428 232 362" strokeWidth="13" />
        <path d="M132 432 Q150 372 138 316" strokeWidth="11" />
        <path d="M86 452 Q58 420 62 384 M188 404 Q224 386 246 352"
          strokeWidth="8" />
      </g>
      <path d="M132 430 Q142 560 140 700" stroke="rgba(242,236,255,0.4)"
        strokeWidth="7" fill="none" strokeLinecap="round" />
      <ellipse cx="126" cy="702" rx="86" ry="14" fill="rgba(10,16,40,0.45)" />
      {/* perahu dayung kanan + lentera + dayung */}
      <g className={reduced ? undefined : "anim-ph-ship"}
        style={{ transformBox: "fill-box", transformOrigin: "50% 85%" }}>
        <ellipse cx="706" cy="706" rx="150" ry="14" fill="rgba(10,16,40,0.45)" />
        <polygon points="566,640 846,640 792,702 616,702" fill="#7d5638" />
        <polygon points="566,640 846,640 834,660 580,660" fill="#a97c50" />
        <polygon points="772,640 846,640 792,702 756,702" fill="rgba(16,20,48,0.3)" />
        <polygon points="566,640 596,606 624,640" fill="#8a5a3a" />
        {[620, 672, 724].map((x) => (
          <rect key={x} x={x} y="624" width="38" height="16" rx="4" fill="#c07a4e" />
        ))}
        <line x1="756" y1="624" x2="852" y2="702" stroke="#5b3a1a" strokeWidth="11"
          strokeLinecap="round" />
        <ellipse cx="860" cy="708" rx="21" ry="10" fill="#a97c50"
          transform="rotate(38 860 708)" />
        <rect x="590" y="592" width="10" height="50" fill="#4a3220" />
        <rect x="574" y="560" width="42" height="38" rx="6" fill="#ffd23c"
          stroke="#4a3220" strokeWidth="5" />
        <circle cx="595" cy="579" r="62" fill="url(#zs-danau-glow)"
          className={reduced ? undefined : "anim-ph-glow"} />
      </g>
      <Surface id="danau" sparkleX={748} sparkleColor="#f2ecff"
        rippleColor="#cbb8dd" quality={quality} reduced={reduced} />
      {/* kabut berlapis horizon: pita bergeser beda kecepatan,
          pemancing digambar sesudahnya jadi tetap jernih */}
      <g fill="#e8e4f5">
        <g className={reduced ? undefined : "anim-ph-fog"}>
          <rect x="-60" y="556" width="760" height="34" rx="17" opacity="0.32" />
          <rect x="420" y="600" width="620" height="28" rx="14" opacity="0.28" />
        </g>
        <g className={reduced ? undefined : "anim-ph-fog-slow"}>
          <rect x="180" y="516" width="560" height="26" rx="13" opacity="0.24" />
          <rect x="-40" y="648" width="680" height="30" rx="15" opacity="0.3" />
        </g>
      </g>
      <WeatherLayer weather={weather} />
      <Dock variant="papan" shadowDx={-18} postColor="#5a4a3a"
        topColor="#9a8266" frontColor="#6b5540" />
      {/* tali tambat + gulungan tali di dermaga */}
      <path d="M398 828 Q500 756 590 686" stroke="#cbb8dd" strokeWidth="5"
        fill="none" opacity="0.7" strokeDasharray="12 8" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(242,236,255,0.5)" />
      <SplitLine color="#d9d2ea" />
      {/* bawah air: batang tenggelam + lumpur + alang jarang */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-danau-deep)" />
      <polygon points="680,940 760,940 840,1672 700,1672" fill="#f2ecff" opacity="0.09" />
      <polygon points="260,940 320,940 340,1672 200,1672" fill="#cbb8dd" opacity="0.07" />
      <ellipse cx="470" cy="1666" rx="560" ry="84" fill="#2c2a26" />
      <g>
        <polygon points="30,1580 380,1460 404,1506 70,1630" fill="#4a4034" />
        <polygon points="30,1580 380,1460 388,1478 48,1596" fill="#57493a" />
        <path d="M150 1524 L118 1436 M252 1492 L238 1408" stroke="#3a332a"
          strokeWidth="20" strokeLinecap="round" />
        <ellipse cx="392" cy="1484" rx="17" ry="23" fill="#8a7358"
          transform="rotate(64 392 1484)" />
        <polygon points="560,1620 900,1510 918,1554 600,1660" fill="#3d362c" />
        <polygon points="560,1620 900,1510 906,1528 580,1634" fill="#463b2e" />
        <path d="M720 1566 L700 1484" stroke="#2e2a22" strokeWidth="18"
          strokeLinecap="round" />
      </g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${70 + i * 36} 1540 q-12 -96 2 -190 q15 94 9 190 z`}
          fill="#33502a" opacity="0.85" />
      ))}
      {[0, 1].map((i) => (
        <path key={i} d={`M${830 + i * 40} 1520 q-12 -86 2 -170 q14 84 8 170 z`}
          fill="#2c4630" opacity="0.8" />
      ))}
      <FishSchool zone={zone} reduced={reduced} />
      <Bubbles quality={quality} reduced={reduced} color="#d9d2ea" />
    </svg>
  );
}

/* ---------- Zona 4 Rawa Bakau ----------
   Sore kuning-hijau. Sumber cahaya: matahari rendah kiri
   (170,540), bayangan jatuh kanan-bawah, cahaya tepi
   pemancing di sisi kiri. Landmark: pondok panggung kiri +
   akar bakau raksasa kanan. Dermaga papan berpenyangga
   akar. Bawah air jalinan akar. Efek: kunang-kunang. */
function RawaBakauScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const fireflies = quality === "rendah" ? 4 : 11;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="rawa"
        sky={["#5f8f4e", "#c9b458", "#f2d06b", "#ffe9a8"]}
        surface={["#8aa84b", "#466b34"]}
        deep={["#2e6b34", "#1e4d2e", "#0c2a1a"]}
        glow="#ffe9a8" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-rawa-sky)" />
      <circle cx="170" cy="540" r="190" fill="url(#zs-rawa-glow)" />
      <circle cx="170" cy="540" r="44" fill="#ffe9a8" />
      <Clouds color="#f2e394" reduced={reduced}
        spots={[[360, 300, 13], [640, 262, 14], [790, 380, 11]]} />
      {/* kanopi bakau jauh berlapis */}
      <polygon points="0,686 0,540 220,506 400,576 460,686" fill="#3f5a2e" />
      <polygon points="941,686 941,520 740,492 600,574 540,686" fill="#33502a" />
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={16 + ((i * 83) % 880)} y={516 + ((i * 53) % 100)}
          width="20" height="15"
          fill={shade("#3f5a2e", vary(i * 7) + (i % 4 === 0 ? 0.24 : -0.08))} />
      ))}
      <Tree x={430} y={512} s={15} dark />
      <Tree x={540} y={540} s={13} />
      {/* pondok panggung kiri: atap rumbia, dinding papan,
          jendela menyala, tiang panggung ke air */}
      <g>
        <polygon points="0,820 250,820 286,878 0,878" fill="rgba(20,36,16,0.35)" />
        {[36, 104, 172].map((x) => (
          <rect key={x} x={x} y="700" width="17" height="150" fill="#4a3220" />
        ))}
        <rect x="14" y="540" width="196" height="168" fill="#8a5a3a" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={20 + i * 24} y="540" width="20" height="168"
            fill={shade("#8a5a3a", vary(i * 3))} />
        ))}
        <rect x="14" y="540" width="18" height="168" fill="rgba(255,233,168,0.5)" />
        <polygon points="-14,548 112,436 238,548 206,548 112,476 18,548" fill="#6b5a2e" />
        <polygon points="112,436 238,548 206,548 112,476" fill="#7d6b38" />
        {[0, 1, 2].map((i) => (
          <polyline key={i}
            points={`${26 + i * 10},${534 - i * 24} 112,${458 + i * 6} ${202 - i * 8},${534 - i * 24}`}
            stroke="rgba(40,30,10,0.5)" strokeWidth="5" fill="none" />
        ))}
        <rect x="44" y="586" width="46" height="52" fill="#ffd23c"
          stroke="#4a3220" strokeWidth="6" />
        <line x1="67" y1="586" x2="67" y2="638" stroke="#4a3220" strokeWidth="5" />
        <circle cx="67" cy="612" r="54" fill="url(#zs-rawa-glow)" opacity="0.85" />
        <rect x="126" y="600" width="48" height="108" fill="#4a3220" />
        <rect x="134" y="610" width="32" height="38" fill="#ffd23c" opacity="0.9" />
        {/* balkon + AO bawahnya */}
        <rect x="4" y="678" width="216" height="13" fill="#6b4a2c" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={10 + i * 22} y="644" width="7" height="36" fill="#7d5a38" />
        ))}
        <rect x="4" y="691" width="216" height="18" fill="rgba(20,36,16,0.35)" />
      </g>
      {/* akar bakau raksasa kanan: batang, kanopi, akar
          mencengkeram air */}
      <g>
        <ellipse cx="806" cy="706" rx="126" ry="15" fill="rgba(20,36,16,0.45)" />
        <path d="M792 560 Q800 440 788 340" stroke="#4a3220" strokeWidth="34"
          fill="none" strokeLinecap="round" />
        <path d="M800 470 Q716 420 664 356 M796 430 Q872 388 918 326"
          stroke="#4a3220" strokeWidth="19" fill="none" strokeLinecap="round" />
        <Cluster x={640} y={312} s={24} color="#2e6b34" top="#7ee787"
          rows={[[3, 3], [1, 7], [0, 9], [0, 9], [1, 7], [3, 3]]} />
        <Cluster x={820} y={282} s={21} color="#256b2c" top="#a7f3b0"
          rows={[[2, 3], [0, 7], [0, 7], [1, 5], [2, 3]]} />
        <Cluster x={724} y={368} s={19} color="#35763c" top="#a7f3b0"
          rows={[[2, 3], [0, 7], [1, 5]]} />
        <g stroke="#4a3220" fill="none" strokeLinecap="round">
          <path d="M794 548 Q724 610 696 700" strokeWidth="26" />
          <path d="M794 548 Q782 624 776 706" strokeWidth="22" />
          <path d="M794 548 Q862 612 900 698" strokeWidth="26" />
          <path d="M748 596 Q716 648 712 704 M838 600 Q866 650 868 704"
            strokeWidth="12" />
        </g>
        <path d="M780 360 Q786 460 778 548" stroke="rgba(255,233,168,0.45)"
          strokeWidth="8" fill="none" strokeLinecap="round" />
      </g>
      <Surface id="rawa" sparkleX={190} sparkleColor="#ffe9a8"
        rippleColor="#eaff8a" quality={quality} reduced={reduced} />
      {/* kunang-kunang di antara akar + pantulan titiknya */}
      {Array.from({ length: fireflies }, (_, i) => {
        const x = 470 + ((i * 97) % 430);
        const y = 520 + ((i * 61) % 150);
        return (
          <g key={i} className={reduced ? undefined : "anim-ph-firefly"}
            style={{ animationDelay: `${i * 0.55}s` }}>
            <circle cx={x} cy={y} r="20" fill="url(#zs-rawa-glow)" opacity="0.9" />
            <circle cx={x} cy={y} r="6" fill="#eaff8a" />
          </g>
        );
      })}
      {Array.from({ length: fireflies }, (_, i) => (
        <rect key={i} x={470 + ((i * 97) % 430) - 9} y={716 + ((i * 43) % 160)}
          width="18" height="5" rx="2.5" fill="#eaff8a" opacity="0.4" />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="akar" shadowDx={30} postColor="#4a3220"
        topColor="#a97c50" frontColor="#6b4a2c" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,220,130,0.55)" rimSide="kiri" />
      <SplitLine color="#eaff8a" />
      {/* bawah air: jalinan akar + lumpur + cahaya kunang */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-rawa-deep)" />
      <polygon points="120,940 210,940 300,1672 140,1672" fill="#ffe9a8" opacity="0.1" />
      <ellipse cx="470" cy="1670" rx="560" ry="80" fill="#14291c" />
      <g stroke="#2c2118" fill="none" strokeLinecap="round">
        <path d="M30 940 Q90 1080 60 1260 Q44 1400 90 1560" strokeWidth="26" />
        <path d="M150 940 Q190 1100 150 1300 Q128 1440 190 1580" strokeWidth="21" />
        <path d="M60 1120 Q170 1180 260 1160 M96 1340 Q210 1400 320 1370"
          strokeWidth="15" />
        <path d="M900 940 Q850 1090 884 1280 Q904 1420 856 1560" strokeWidth="26" />
        <path d="M790 940 Q756 1110 796 1310 Q820 1450 756 1580" strokeWidth="21" />
        <path d="M884 1140 Q780 1200 690 1176 M850 1360 Q740 1420 632 1390"
          strokeWidth="15" />
        <path d="M330 1560 Q470 1490 620 1560" strokeWidth="17" />
      </g>
      <g stroke="rgba(234,255,138,0.35)" fill="none" strokeLinecap="round">
        <path d="M44 960 Q96 1090 72 1250" strokeWidth="7" />
        <path d="M886 960 Q842 1100 872 1270" strokeWidth="7" />
      </g>
      {Array.from({ length: quality === "rendah" ? 3 : 7 }, (_, i) => (
        <circle key={i} cx={300 + ((i * 113) % 380)} cy={1060 + ((i * 79) % 300)}
          r="4" fill="#eaff8a" opacity="0.55"
          className={reduced ? undefined : "anim-ph-plankton"}
          style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
      <FishSchool zone={zone} reduced={reduced} />
      <Bubbles quality={quality} reduced={reduced} color="#eaff8a" />
    </svg>
  );
}

/* ---------- Zona 5 Pantai Karang ----------
   Siang tropis toska. Sumber cahaya: matahari tinggi
   kanan (660,300), bayangan pendek ke kiri-bawah.
   Landmark: kelapa miring kiri + gazebo kanan + kapal
   layar tengah. Dermaga kayu terang + pasir. Bawah air
   terumbu warna-warni. Efek: ombak + camar. */
function PantaiKarangScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="pantai"
        sky={["#29b6e8", "#6fd8f2", "#b8f2e8", "#fef9c3"]}
        surface={["#3fd0d8", "#1288b8"]}
        deep={["#1ba8cf", "#0369a1", "#063a66"]}
        glow="#fff7ae" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-pantai-sky)" />
      <circle cx="660" cy="300" r="180" fill="url(#zs-pantai-glow)" />
      <circle cx="660" cy="300" r="46" fill="#fff7ae" />
      <circle cx="660" cy="288" r="46" fill="#fffef2" opacity="0.9" />
      <Clouds color="#ffffff" reduced={reduced}
        spots={[[150, 286, 14], [430, 340, 12], [800, 250, 13]]} />
      {/* pulau jauh rendah kiri-kanan */}
      <polygon points="0,686 0,620 150,596 300,640 360,686" fill="#1d8a7a" />
      <polygon points="941,686 941,626 820,602 700,646 650,686" fill="#177a6e" />
      {/* kelapa miring kiri */}
      <g>
        <ellipse cx="96" cy="712" rx="96" ry="14" fill="rgba(6,58,66,0.4)" />
        <path d="M84 700 Q64 540 128 420" stroke="#8a5a3a" strokeWidth="30"
          fill="none" strokeLinecap="round" />
        <path d="M96 690 Q80 548 138 430" stroke="rgba(255,247,174,0.5)"
          strokeWidth="8" fill="none" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${76 - i * 2} ${640 - i * 52} q22 8 40 2`}
            stroke="#6b4a22" strokeWidth="7" fill="none" />
        ))}
        <g stroke="#1d9e57" fill="none" strokeLinecap="round">
          <path d="M128 420 Q52 356 -16 396" strokeWidth="17" />
          <path d="M128 420 Q92 330 24 306" strokeWidth="15" />
          <path d="M128 420 Q176 332 252 322" strokeWidth="15" />
          <path d="M128 420 Q214 388 268 438" strokeWidth="16" />
          <path d="M128 420 Q130 336 176 292" strokeWidth="13" />
        </g>
        <g stroke="#7ee787" fill="none" strokeLinecap="round" opacity="0.8">
          <path d="M128 414 Q60 358 0 392 M128 414 Q182 340 244 330" strokeWidth="6" />
        </g>
        <circle cx="112" cy="438" r="15" fill="#6b4a22" />
        <circle cx="140" cy="442" r="15" fill="#7d5a2c" />
      </g>
      {/* kapal layar tengah-kanan */}
      <g className={reduced ? undefined : "anim-ph-ship"}
        style={{ transformBox: "fill-box", transformOrigin: "50% 85%" }}>
        <ellipse cx="618" cy="694" rx="104" ry="12" fill="rgba(6,58,66,0.45)" />
        <polygon points="520,640 716,640 678,688 556,688" fill="#7a4a2c" />
        <polygon points="520,640 716,640 706,656 532,656" fill="#a96246" />
        <line x1="618" y1="640" x2="618" y2="440" stroke="#5b3a1a" strokeWidth="9" />
        <polygon points="626,452 626,626 706,626" fill="#ffffff" />
        <polygon points="626,452 706,626 626,626" fill="rgba(18,136,184,0.18)" />
        <polygon points="610,478 610,626 540,626" fill="#ffd9c4" />
        <polygon points="618,440 652,452 618,466" fill="#e83a3a" />
        <rect x="586" y="612" width="64" height="28" fill="#f4f6ff" />
      </g>
      {/* gazebo kanan di atas karang */}
      <g>
        <polygon points="726,700 941,676 941,730 760,736" fill="#8a7a66" />
        <polygon points="726,700 941,676 941,696 748,716" fill="#a89478" />
        <ellipse cx="838" cy="690" rx="104" ry="13" fill="rgba(6,58,66,0.4)" />
        {[762, 902].map((x) => (
          <rect key={x} x={x} y="540" width="17" height="150" fill="#a96246" />
        ))}
        <rect x="902" y="540" width="6" height="150" fill="rgba(255,247,174,0.55)" />
        <rect x="750" y="616" width="176" height="15" fill="#8a5a3a" />
        {[766, 806, 846, 886].map((x) => (
          <rect key={x} x={x} y="578" width="8" height="40" fill="#a96246" />
        ))}
        <polygon points="724,548 838,446 952,548 916,548 838,482 760,548" fill="#c95f2e" />
        <polygon points="838,446 952,548 916,548 838,482" fill="#e07a3e" />
        <polyline points="838,446 952,548" stroke="#ffe9a8" strokeWidth="6" fill="none" />
        <circle cx="838" cy="440" r="11" fill="#ffd23c" stroke="#8a4d00" strokeWidth="4" />
        <rect x="812" y="560" width="52" height="42" rx="6" fill="#ffd23c"
          stroke="#8a5a3a" strokeWidth="5" />
        <circle cx="838" cy="581" r="46" fill="url(#zs-pantai-glow)" opacity="0.8"
          className={reduced ? undefined : "anim-ph-glow"} />
      </g>
      <Surface id="pantai" sparkleX={660} sparkleColor="#fff7ae"
        rippleColor="#d9fbff" quality={quality} reduced={reduced} />
      {/* ombak: puncak busa bergeser + busa di karang */}
      <g stroke="#ffffff" fill="none" strokeLinecap="round"
        className={reduced ? undefined : "anim-ph-wave"}>
        {[724, 788, 856].map((y, i) => (
          <path key={y} d={`M${40 + i * 60} ${y} q60 -20 120 0 q60 20 120 0`}
            strokeWidth="8" opacity={0.75 - i * 0.14} />
        ))}
        <path d="M560 820 q56 -18 112 0 q56 18 112 0" strokeWidth="8" opacity="0.6" />
      </g>
      {[748, 806, 868, 920].map((x, i) => (
        <circle key={x} cx={x} cy={724 - (i % 2) * 10} r={11 - (i % 2) * 3}
          fill="#ffffff" opacity="0.92"
          className={reduced ? undefined : "anim-ph-foam"}
          style={{ animationDelay: `${i * 0.32}s` }} />
      ))}
      {/* camar dua lintasan */}
      <g className={reduced ? undefined : "anim-ph-bird"} stroke="#ffffff"
        strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M380 430 q17 -14 34 0 q17 -14 34 0" />
        <path d="M470 478 q13 -11 26 0 q13 -11 26 0" />
      </g>
      <g className={reduced ? undefined : "anim-ph-bird-slow"} stroke="#eaf7ff"
        strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M250 500 q12 -10 24 0 q12 -10 24 0" />
      </g>
      <WeatherLayer weather={weather} />
      <Dock variant="pasir" shadowDx={-20} postColor="#8a6a4a"
        topColor="#d9b078" frontColor="#a97c50" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,247,174,0.6)" />
      <SplitLine color="#d9fbff" />
      {/* bawah air: terumbu warna-warni tepi + pasir tengah */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-pantai-deep)" />
      <polygon points="560,940 660,940 760,1672 580,1672" fill="#fff7ae" opacity="0.14" />
      <polygon points="240,940 310,940 330,1672 180,1672" fill="#d9fbff" opacity="0.1" />
      <ellipse cx="470" cy="1664" rx="560" ry="86" fill="#e8d8a8" />
      <Voxel x={-16} y={1220} w={170} h={150} d={28} color="#7a5fa8" i={2} />
      <Voxel x={70} y={1120} w={120} h={120} d={22} color="#8a6fc0" i={4} />
      <Voxel x={-24} y={1400} w={220} h={190} d={30} color="#5f4a96" i={6} />
      <Voxel x={756} y={1240} w={200} h={170} d={28} color="#6b55a8" i={3} />
      <Voxel x={830} y={1130} w={130} h={130} d={24} color="#7a5fa8" i={5} />
      <Cluster x={120} y={1180} s={19} color="#ff6b9d" rows={[[1, 2], [0, 4], [0, 4], [1, 2]]} />
      <Cluster x={40} y={1360} s={21} color="#ffb703" rows={[[1, 2], [0, 4], [1, 3]]} />
      <Cluster x={180} y={1460} s={17} color="#06d6a0" rows={[[1, 2], [0, 4], [0, 3]]} />
      <Cluster x={700} y={1360} s={19} color="#ff8fab" rows={[[1, 2], [0, 4], [0, 4], [1, 2]]} />
      <Cluster x={812} y={1470} s={18} color="#4cc9f0" rows={[[1, 2], [0, 4], [1, 3]]} />
      <Cluster x={640} y={1520} s={15} color="#ffd23c" rows={[[1, 2], [0, 3], [1, 2]]} />
      {/* bintang laut + anemon di pasir */}
      <g fill="#fb923c">
        <polygon points="330,1580 342,1606 370,1608 348,1624 356,1650 330,1634 304,1650 312,1624 290,1608 318,1606" />
      </g>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${520 + i * 18} 1600 q-8 -44 4 -78 q10 36 6 78 z`}
          fill={i % 2 ? "#ff6b9d" : "#ff8fab"} opacity="0.9" />
      ))}
      <FishSchool zone={zone} reduced={reduced} />
      <Bubbles quality={quality} reduced={reduced} />
    </svg>
  );
}

/* ---------- Zona 6 Laut Dalam ----------
   Malam biru pekat. Sumber cahaya: pelampung suar kanan
   (800,806) + bulan kecil kiri jauh; cahaya tepi pemancing
   cyan dari suar/lampu dermaga. Landmark: rig tua kanan-
   belakang + pelampung suar kanan-depan, tebing kiri.
   Dermaga platform besi berlampu. Bawah air palung +
   ubur bercahaya. Efek: plankton berkelip. */
function LautDalamScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const plankton = quality === "rendah" ? 10 : 28;
  const stars = quality === "rendah" ? 18 : 42;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="laut"
        sky={["#070d2b", "#101736", "#1d2a5e", "#27356e"]}
        surface={["#1d3a6e", "#0c2248"]}
        deep={["#0a2a52", "#04142e", "#01040c"]}
        glow="#ffd23c" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-laut-sky)" />
      {Array.from({ length: stars }, (_, i) => (
        <circle key={i} cx={(i * 173) % 930} cy={240 + ((i * 97) % 300)}
          r={i % 5 === 0 ? 3.4 : 2} fill="#dbeafe"
          opacity={0.35 + (i % 4) * 0.16}
          className={reduced ? undefined : "anim-ph-plankton"}
          style={{ animationDelay: `${i * 0.23}s` }} />
      ))}
      <circle cx="150" cy="330" r="96" fill="url(#zs-laut-glow)" opacity="0.35" />
      <circle cx="150" cy="330" r="34" fill="#e0e7ff" opacity="0.92" />
      <circle cx="136" cy="320" r="30" fill="#27356e" opacity="0.55" />
      <Clouds color="#2c3a6e" reduced={reduced}
        spots={[[330, 300, 13], [600, 262, 12]]} />
      {/* tebing kiri + siluet jauh */}
      <polygon points="0,686 0,500 110,462 220,540 300,686" fill="#111c3a" />
      <polygon points="0,686 0,590 140,556 260,624 320,686" fill="#0b142c" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={14 + ((i * 47) % 240)} y={520 + ((i * 59) % 130)}
          width="15" height="12"
          fill={shade("#111c3a", vary(i * 5) + (i % 4 === 0 ? 0.3 : -0.06))} />
      ))}
      {/* rig tua kanan-belakang: kaki, dek, menara bor, derek,
          lampu merah + jendela menyala, AO bawah dek */}
      <g>
        <ellipse cx="800" cy="702" rx="150" ry="14" fill="rgba(2,6,20,0.6)" />
        <g stroke="#0b1026" strokeLinecap="round">
          <line x1="700" y1="690" x2="728" y2="540" strokeWidth="17" />
          <line x1="900" y1="690" x2="872" y2="540" strokeWidth="17" />
          <line x1="800" y1="690" x2="800" y2="540" strokeWidth="13" />
          <line x1="712" y1="616" x2="888" y2="616" strokeWidth="10" />
          <line x1="716" y1="616" x2="884" y2="690" strokeWidth="8" />
          <line x1="884" y1="616" x2="716" y2="690" strokeWidth="8" />
        </g>
        <rect x="676" y="506" width="264" height="38" fill="#131f42" />
        <rect x="676" y="506" width="264" height="9" fill="#2c3a6e" />
        <rect x="676" y="538" width="264" height="12" fill="rgba(2,6,20,0.55)" />
        <g stroke="#0b1026" strokeLinecap="round">
          <line x1="756" y1="506" x2="788" y2="352" strokeWidth="13" />
          <line x1="844" y1="506" x2="812" y2="352" strokeWidth="13" />
          <line x1="768" y1="452" x2="832" y2="452" strokeWidth="9" />
          <line x1="780" y1="402" x2="820" y2="402" strokeWidth="8" />
          <line x1="800" y1="352" x2="800" y2="318" strokeWidth="8" />
          <line x1="872" y1="506" x2="940" y2="420" strokeWidth="11" />
          <line x1="940" y1="420" x2="940" y2="486" strokeWidth="6" />
        </g>
        <circle cx="800" cy="312" r="9" fill="#ff5d5d"
          className={reduced ? undefined : "anim-ph-lighthouse"} />
        <circle cx="800" cy="312" r="34" fill="url(#zs-laut-glow)" opacity="0.5"
          className={reduced ? undefined : "anim-ph-lighthouse"} />
        <rect x="692" y="462" width="74" height="46" fill="#1b2a4a" />
        {[704, 728].map((x) => (
          <rect key={x} x={x} y="476" width="15" height="15" fill="#ffd23c" />
        ))}
        <rect x="848" y="470" width="58" height="38" fill="#16223e" />
        <rect x="862" y="482" width="13" height="13" fill="#ffd23c" />
        <rect x="886" y="482" width="13" height="13" fill="#a5f3fc" />
      </g>
      <Surface id="laut" sparkleX={704} sparkleColor="#ffd23c"
        rippleColor="#67e8f9" quality={quality} reduced={reduced} />
      {/* pantulan bulan kiri terpecah riak */}
      <g className={reduced ? undefined : "anim-ph-shimmer"}>
        {Array.from({ length: quality === "rendah" ? 5 : 11 }, (_, i) => (
          <rect key={i} x={150 - (26 + i * 4) / 2 + ((i * 31) % 25) - 12}
            y={HORIZON + 18 + i * 17} width={26 + i * 4} height="5" rx="2.5"
            fill="#e0e7ff" opacity={0.55 - i * 0.04} />
        ))}
      </g>
      {/* pelampung suar kanan-depan: badan merah-putih, lampu
          berkedip + berkas, bergoyang di ombak */}
      <g transform="translate(-96 34)"><g className={reduced ? undefined : "anim-ph-buoy"}>
        <ellipse cx="800" cy="902" rx="92" ry="13" fill="rgba(2,6,20,0.55)" />
        <polygon points="736,846 864,846 832,902 768,902" fill="#e83a3a" />
        <polygon points="736,846 864,846 854,868 746,868" fill="#f4f6ff" />
        <polygon points="820,846 864,846 832,902 806,902" fill="rgba(10,16,48,0.3)" />
        <rect x="782" y="776" width="36" height="72" fill="#f4f6ff" />
        <rect x="782" y="776" width="36" height="18" fill="#e83a3a" />
        <rect x="806" y="776" width="12" height="72" fill="rgba(255,210,60,0.45)" />
        <polygon points="770,778 800,738 830,778" fill="#c22e2e" />
        <circle cx="800" cy="806" r="17" fill="#ffd23c" stroke="#8a4d00" strokeWidth="5" />
        <circle cx="800" cy="806" r="74" fill="url(#zs-laut-glow)"
          className={reduced ? undefined : "anim-ph-lighthouse"} />
        <polygon points="818,796 941,756 941,856 820,820" fill="#ffe9a8" opacity="0.14"
          className={reduced ? undefined : "anim-ph-beam"} />
        <ellipse cx="800" cy="908" rx="70" ry="10" fill="none" stroke="#67e8f9"
          strokeWidth="4" opacity="0.6"
          className={reduced ? undefined : "anim-ph-ripple"} />
      </g></g>
      <WeatherLayer weather={weather} />
      <Dock variant="besi" shadowDx={-24} postColor="#2c3a6e"
        topColor="#3a4a7e" frontColor="#1b2a4a" />
      {/* lampu dermaga: cahaya lokal menghangatkan pemancing */}
      <g>
        <rect x="146" y="664" width="10" height="150" fill="#131f42" />
        <path d="M151 664 Q186 640 214 652" stroke="#131f42" strokeWidth="9"
          fill="none" strokeLinecap="round" />
        <circle cx="218" cy="660" r="15" fill="#ffd23c" stroke="#8a4d00" strokeWidth="4" />
        <circle cx="218" cy="660" r="66" fill="url(#zs-laut-glow)" opacity="0.85"
          className={reduced ? undefined : "anim-ph-glow"} />
      </g>
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(103,232,249,0.55)" />
      <SplitLine color="#67e8f9" />
      {/* bawah air: palung tengah, dinding batu tepi, ubur
          bercahaya, plankton */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-laut-deep)" />
      <polygon points="720,940 800,940 880,1672 740,1672" fill="#ffd23c" opacity="0.08" />
      <polygon points="120,940 180,940 220,1672 90,1672" fill="#e0e7ff" opacity="0.06" />
      <polygon points="0,1672 0,1080 180,1180 330,1400 420,1672" fill="#0a1830" />
      <polygon points="941,1672 941,1080 760,1180 610,1400 520,1672" fill="#081426" />
      <polygon points="420,1672 470,1460 520,1672" fill="#01040c" />
      {Array.from({ length: 22 }, (_, i) => (
        <rect key={i}
          x={i % 2 ? 700 + ((i * 53) % 220) : 16 + ((i * 47) % 220)}
          y={1120 + ((i * 71) % 420)} width="17" height="13"
          fill={shade("#0a1830", vary(i * 7) + (i % 4 === 0 ? 0.5 : 0.08))} />
      ))}
      <polyline points="180,1180 330,1400 420,1672" stroke="rgba(103,232,249,0.35)"
        strokeWidth="7" fill="none" />
      <polyline points="760,1180 610,1400 520,1672" stroke="rgba(103,232,249,0.3)"
        strokeWidth="7" fill="none" />
      {[[196, 1220, 1, "#67e8f9"], [748, 1300, 1.2, "#f0abfc"],
        [660, 1090, 0.8, "#7ef0c1"]].map(([x, y, s, color], i) => (
        <g key={i} className={reduced ? undefined : "anim-ph-jelly"}
          style={{ animationDelay: `${i * 1.4}s` }}>
          <circle cx={Number(x)} cy={Number(y)} r={64 * Number(s)}
            fill="url(#zs-laut-glow)" opacity="0.35" />
          <path d={`M${Number(x) - 46 * Number(s)} ${y} a${46 * Number(s)} ${40 * Number(s)} 0 0 1 ${92 * Number(s)} 0 z`}
            fill={String(color)} opacity="0.82" />
          <path d={`M${Number(x) - 46 * Number(s)} ${y} a${46 * Number(s)} ${40 * Number(s)} 0 0 1 ${92 * Number(s)} 0`}
            fill="none" stroke="#ffffff" strokeWidth="5" opacity="0.65" />
          {[-28, -10, 8, 26].map((dx) => (
            <path key={dx}
              d={`M${Number(x) + dx * Number(s)} ${Number(y) + 4} q${10 * Number(s)} ${44 * Number(s)} ${-4 * Number(s)} ${84 * Number(s)}`}
              stroke={String(color)} strokeWidth="7" fill="none"
              strokeLinecap="round" opacity="0.8" />
          ))}
          <circle cx={Number(x) - 16 * Number(s)} cy={Number(y) - 18 * Number(s)}
            r={6 * Number(s)} fill="#ffffff" opacity="0.9" />
        </g>
      ))}
      {Array.from({ length: plankton }, (_, i) => (
        <circle key={i} cx={60 + ((i * 149) % 820)} cy={1000 + ((i * 113) % 560)}
          r={i % 4 === 0 ? 4 : 2.6} fill="#a5f3fc"
          className={reduced ? undefined : "anim-ph-plankton"}
          style={{ animationDelay: `${i * 0.31}s` }} />
      ))}
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#a5f3fc" />
    </svg>
  );
}

/* ---------- pembantu V4 (dipakai ulang antar zona) ---------- */

function CrystalShard({ x, y, w, h, color, lean = 0 }: {
  x: number; y: number; w: number; h: number; color: string; lean?: number;
}) {
  return (
    <g>
      <polygon points={`${x},${y} ${x + w / 2 + lean},${y - h} ${x + w},${y}`}
        fill={color} />
      <polygon points={`${x + w / 2 + lean},${y - h} ${x + w},${y} ${x + w / 2},${y}`}
        fill={shade(color, -0.32)} />
      <polygon points={`${x},${y} ${x + w / 2 + lean},${y - h} ${x + w / 2},${y}`}
        fill={shade(color, 0.28)} opacity="0.85" />
      <line x1={x + w / 2 + lean} y1={y - h} x2={x + w / 2} y2={y}
        stroke="#ffffff" strokeWidth="3" opacity="0.65" />
    </g>
  );
}

function PrismSparkles({ reduced, spots }: {
  reduced: boolean;
  spots: [number, number, number][];
}) {
  return (
    <g fill="#ffffff">
      {spots.map(([x, y, s], i) => (
        <polygon key={i}
          points={`${x},${y - s} ${x + s * 0.28},${y - s * 0.28} ${x + s},${y} ${x + s * 0.28},${y + s * 0.28} ${x},${y + s} ${x - s * 0.28},${y + s * 0.28} ${x - s},${y} ${x - s * 0.28},${y - s * 0.28}`}
          className={reduced ? undefined : "anim-ph-prism"}
          style={{ animationDelay: `${i * 0.55}s` }} opacity="0.9" />
      ))}
    </g>
  );
}

function StarField({ count, reduced, y0 = 240, span = 330 }: {
  count: number; reduced: boolean; y0?: number; span?: number;
}) {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={(i * 173 + 40) % 920} cy={y0 + ((i * 97) % span)}
          r={i % 6 === 0 ? 3.6 : 2.1} fill="#e0e7ff"
          opacity={0.35 + (i % 4) * 0.16}
          className={reduced ? undefined : "anim-ph-plankton"}
          style={{ animationDelay: `${i * 0.27}s` }} />
      ))}
    </g>
  );
}

function Torch({ x, y, reduced, glowId }: {
  x: number; y: number; reduced: boolean; glowId: string;
}) {
  return (
    <g>
      <circle cx={x} cy={y - 34} r="86" fill={`url(#zs-${glowId}-glow)`}
        opacity="0.9" className={reduced ? undefined : "anim-ph-glow"} />
      <rect x={x - 6} y={y} width="12" height="58" rx="5" fill="#5b3a1a" />
      <polygon points={`${x - 17},${y + 4} ${x + 17},${y + 4} ${x + 9},${y - 22} ${x - 9},${y - 22}`}
        fill="#3a2a1a" />
      <g className={reduced ? undefined : "anim-ph-torch"}>
        <polygon points={`${x},${y - 78} ${x + 19},${y - 26} ${x - 19},${y - 26}`}
          fill="#ff7a3c" />
        <polygon points={`${x},${y - 58} ${x + 11},${y - 26} ${x - 11},${y - 26}`}
          fill="#ffd23c" />
        <polygon points={`${x},${y - 40} ${x + 6},${y - 26} ${x - 6},${y - 26}`}
          fill="#fff3b0" />
      </g>
    </g>
  );
}

function GlowMushrooms({ reduced, spots }: {
  reduced: boolean;
  spots: [number, number, number, string][];
}) {
  return (
    <g>
      {spots.map(([x, y, s, color], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y + 4} rx={34 * s} ry={8 * s}
            fill="rgba(2,18,15,0.55)" />
          <rect x={x - 6 * s} y={y - 26 * s} width={12 * s} height={28 * s}
            rx={5 * s} fill="#e8e4d8" />
          <path d={`M${x - 30 * s} ${y - 22 * s} a${30 * s} ${24 * s} 0 0 1 ${60 * s} 0 z`}
            fill={color} className={reduced ? undefined : "anim-ph-mushroom"}
            style={{ animationDelay: `${i * 0.7}s` }} />
          <circle cx={x - 12 * s} cy={y - 36 * s} r={4.5 * s} fill="#ffffff" opacity="0.9" />
          <circle cx={x + 10 * s} cy={y - 30 * s} r={3.5 * s} fill="#ffffff" opacity="0.8" />
        </g>
      ))}
    </g>
  );
}

function ObsidianPillar({ x, y, w, h, crack = "#ff7a3c" }: {
  x: number; y: number; w: number; h: number; crack?: string;
}) {
  return (
    <g>
      <polygon points={`${x},${y} ${x + w * 0.42},${y - h} ${x + w},${y}`}
        fill="#241332" />
      <polygon points={`${x + w * 0.42},${y - h} ${x + w},${y} ${x + w * 0.58},${y}`}
        fill="#3b1d4d" />
      <polyline points={`${x + w * 0.42},${y - h} ${x + w * 0.58},${y}`}
        stroke="#c77dff" strokeWidth="5" fill="none" opacity="0.9" />
      <polyline
        points={`${x + w * 0.3},${y - h * 0.22} ${x + w * 0.48},${y - h * 0.42} ${x + w * 0.36},${y - h * 0.62}`}
        stroke={crack} strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function FloatingIsland({ x, y, s, reduced, delay = "0s" }: {
  x: number; y: number; s: number; reduced: boolean; delay?: string;
}) {
  return (
    <g className={reduced ? undefined : "anim-ph-float-island"}
      style={{ animationDelay: delay }}>
      <ellipse cx={x} cy={y + 118 * s} rx={86 * s} ry={13 * s}
        fill="rgba(29,78,137,0.3)" />
      <polygon points={`${x - 96 * s},${y} ${x + 96 * s},${y} ${x + 34 * s},${y + 104 * s} ${x - 20 * s},${y + 118 * s} ${x - 58 * s},${y + 62 * s}`}
        fill="#7a6a58" />
      <polygon points={`${x - 96 * s},${y} ${x + 96 * s},${y} ${x + 34 * s},${y + 104 * s} ${x + 6 * s},${y + 40 * s}`}
        fill="#5f5244" />
      <ellipse cx={x} cy={y} rx={100 * s} ry={24 * s} fill="#3fae5a" />
      <ellipse cx={x - 26 * s} cy={y - 8 * s} rx={62 * s} ry={18 * s} fill="#57c46e" />
      <Cluster x={x - 108 * s} y={y + 6 * s} s={13 * s} color="#ffffff"
        rows={[[1, 3], [0, 5], [1, 4]]} />
      <Cluster x={x + 44 * s} y={y + 10 * s} s={11 * s} color="#eaf7ff"
        rows={[[1, 3], [0, 5], [1, 3]]} />
    </g>
  );
}

/* ---------- Zona 7 Palung Kristal ----------
   Magenta-ungu. Sumber cahaya: menara kristal kanan
   (806,430), bayangan jatuh kiri-bawah, rim magenta.
   Landmark: gugus kristal kiri + menara kristal kanan.
   Dermaga kristal ungu. Bawah air dasar permata berfaset.
   Efek: kilau prisma menyapu faset. */
function PalungKristalScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const shards = quality === "rendah" ? 5 : 9;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="kristal"
        sky={["#2a0640", "#4a044e", "#701a75", "#a21caf"]}
        surface={["#9333ea", "#4c1d95"]}
        deep={["#6d28d9", "#3b1470", "#12042a"]}
        glow="#f0abfc" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-kristal-sky)" />
      <circle cx="806" cy="430" r="210" fill="url(#zs-kristal-glow)" opacity="0.8" />
      <StarField count={quality === "rendah" ? 10 : 22} reduced={reduced} span={260} />
      {/* tebing palung kiri-kanan berfaset */}
      <polygon points="0,686 0,470 130,430 250,540 310,686" fill="#3b1470" />
      <polygon points="941,686 941,500 850,452 720,560 660,686" fill="#2e1065" />
      {Array.from({ length: 18 }, (_, i) => (
        <rect key={i} x={i % 2 ? 700 + ((i * 53) % 220) : 14 + ((i * 47) % 240)}
          y={500 + ((i * 61) % 150)} width="16" height="13"
          fill={shade("#4a1d8f", vary(i * 7) + (i % 4 === 0 ? 0.35 : 0.05))} />
      ))}
      {/* gugus kristal kiri */}
      <ellipse cx="110" cy="690" rx="130" ry="15" fill="rgba(18,4,42,0.6)" />
      <CrystalShard x={8} y={688} w={74} h={196} color="#c026d3" lean={-12} />
      <CrystalShard x={66} y={690} w={92} h={268} color="#e879f9" lean={8} />
      <CrystalShard x={146} y={688} w={62} h={158} color="#67e8f9" lean={16} />
      <CrystalShard x={196} y={690} w={46} h={104} color="#a855f7" lean={10} />
      {/* menara kristal kanan: inti tinggi + anak kristal + prisma */}
      <ellipse cx="812" cy="692" rx="140" ry="16" fill="rgba(18,4,42,0.65)" />
      <CrystalShard x={742} y={690} w={128} h={392} color="#d946ef" lean={6} />
      <CrystalShard x={700} y={690} w={72} h={216} color="#a855f7" lean={-16} />
      <CrystalShard x={848} y={690} w={76} h={248} color="#67e8f9" lean={18} />
      <CrystalShard x={902} y={690} w={44} h={132} color="#f0abfc" lean={8} />
      <polygon points="806,298 700,560 912,560" fill="#f0abfc" opacity="0.14" />
      <PrismSparkles reduced={reduced}
        spots={[[806, 330, 30], [724, 470, 20], [884, 452, 22], [110, 452, 20], [176, 548, 15]]} />
      {/* serpihan kristal melayang */}
      {Array.from({ length: shards }, (_, i) => (
        <polygon key={i}
          points={`${300 + i * 52},${330 + ((i * 67) % 190)} ${314 + i * 52},${356 + ((i * 67) % 190)} ${300 + i * 52},${382 + ((i * 67) % 190)} ${286 + i * 52},${356 + ((i * 67) % 190)}`}
          fill={i % 2 ? "#e879f9" : "#67e8f9"} opacity="0.75"
          className={reduced ? undefined : "anim-ph-float-island"}
          style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
      <Surface id="kristal" sparkleX={806} sparkleColor="#f0abfc"
        rippleColor="#e879f9" quality={quality} reduced={reduced} />
      {/* pantulan menara kristal di permukaan */}
      <polygon points="806,690 756,930 856,930" fill="#d946ef" opacity="0.28"
        className={reduced ? undefined : "anim-ph-mirror"} />
      <WeatherLayer weather={weather} />
      <Dock variant="kristal" shadowDx={-26} postColor="#3b1470"
        topColor="#5b21b6" frontColor="#2e1065" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(240,171,252,0.55)" />
      <SplitLine color="#f0abfc" />
      {/* bawah air: dasar permata berfaset, berkas prisma */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-kristal-deep)" />
      <polygon points="760,940 830,940 900,1672 720,1672" fill="#f0abfc" opacity="0.12" />
      <polygon points="120,940 180,940 260,1672 60,1672" fill="#67e8f9" opacity="0.1" />
      <polygon points="0,1672 0,1180 190,1280 300,1672" fill="#2e1065" />
      <polygon points="941,1672 941,1180 750,1280 640,1672" fill="#240a4d" />
      <CrystalShard x={-10} y={1500} w={110} h={300} color="#a21caf" lean={-14} />
      <CrystalShard x={86} y={1560} w={84} h={220} color="#e879f9" lean={10} />
      <CrystalShard x={176} y={1620} w={60} h={140} color="#67e8f9" lean={14} />
      <CrystalShard x={760} y={1540} w={96} h={260} color="#c026d3" lean={12} />
      <CrystalShard x={850} y={1600} w={76} h={190} color="#a855f7" lean={-10} />
      <CrystalShard x={692} y={1640} w={56} h={120} color="#67e8f9" lean={-14} />
      {/* permata dasar tengah-tepi: faset segi enam */}
      {[[330, 1546, "#e879f9"], [612, 1566, "#67e8f9"], [470, 1592, "#f0abfc"]].map(
        ([x, y, color], i) => (
          <g key={i}>
            <polygon points={`${Number(x) - 44},${y} ${Number(x) - 20},${Number(y) - 30} ${Number(x) + 20},${Number(y) - 30} ${Number(x) + 44},${y} ${Number(x)},${Number(y) + 34}`}
              fill={String(color)} opacity="0.9" />
            <polyline points={`${Number(x) - 44},${y} ${Number(x) + 44},${y} ${Number(x)},${Number(y) + 34} ${Number(x) - 20},${Number(y) - 30}`}
              stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.55" />
          </g>
        ))}
      <PrismSparkles reduced={reduced}
        spots={[[150, 1220, 18], [800, 1240, 20], [250, 1420, 14], [700, 1440, 15]]} />
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#f0abfc" />
    </svg>
  );
}

/* ---------- Zona 8 Samudra Bintang ----------
   Angkasa nila. Sumber cahaya: planet bercincin kanan-atas
   (762,386), bayangan jatuh kiri-bawah, rim emas pucat.
   Landmark: observatorium apung kiri + planet kanan.
   Dermaga bertatah bintang. Bawah air rasi bintang.
   Efek: bintang jatuh sesekali. */
function SamudraBintangScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const stars = quality === "rendah" ? 22 : 52;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="bintang"
        sky={["#020617", "#0b1030", "#1e2a6e", "#27356e"]}
        surface={["#27449e", "#0d2160"]}
        deep={["#16295e", "#081636", "#01040f"]}
        glow="#fef9c3" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-bintang-sky)" />
      {/* nebula tipis, tidak memucatkan */}
      <ellipse cx="330" cy="380" rx="260" ry="90" fill="#7c3aed" opacity="0.16" />
      <ellipse cx="620" cy="520" rx="220" ry="76" fill="#0e7490" opacity="0.15" />
      <StarField count={stars} reduced={reduced} />
      <circle cx="748" cy="404" r="190" fill="url(#zs-bintang-glow)" opacity="0.55" />
      {/* planet bercincin kanan */}
      <g transform="translate(-14 18)">
        <ellipse cx="762" cy="408" rx="196" ry="42" fill="none"
          stroke="#c9b8ff" strokeWidth="17" opacity="0.75"
          transform="rotate(-14 762 408)" />
        <circle cx="762" cy="386" r="96" fill="#8b7fd4" />
        <path d="M666 386 a96 96 0 0 1 192 0 z" fill="#a99ae0" />
        <path d="M672 352 q90 -34 180 0 M680 420 q82 30 164 0" stroke="#6d5fc0"
          strokeWidth="15" fill="none" opacity="0.75" />
        <ellipse cx="724" cy="344" rx="30" ry="17" fill="#d9d2ff" opacity="0.85" />
        <ellipse cx="762" cy="408" rx="196" ry="42" fill="none"
          stroke="#e6defc" strokeWidth="9" opacity="0.9"
          strokeDasharray="430 820" transform="rotate(-14 762 408)" />
        <circle cx="618" cy="282" r="17" fill="#e0e7ff" />
        <circle cx="612" cy="276" r="14" fill="#27356e" opacity="0.5" />
      </g>
      {/* bintang jatuh */}
      {!reduced && quality !== "rendah" && (
        <g className="anim-ph-shoot">
          <line x1="560" y1="300" x2="668" y2="252" stroke="#ffffff"
            strokeWidth="6" strokeLinecap="round" />
          <line x1="560" y1="300" x2="640" y2="264" stroke="#a5f3fc"
            strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <circle cx="556" cy="302" r="8" fill="#ffffff" />
        </g>
      )}
      {/* observatorium apung kiri: pulau batu, kubah, teleskop */}
      <g transform="translate(0 26)"><g className={reduced ? undefined : "anim-ph-float-island"}>
        <ellipse cx="118" cy="700" rx="128" ry="14" fill="rgba(1,4,15,0.6)" />
        <polygon points="6,624 236,624 168,706 84,720 36,668" fill="#232c52" />
        <polygon points="6,624 236,624 168,706 110,640" fill="#171f3e" />
        <ellipse cx="120" cy="624" rx="118" ry="22" fill="#313c6e" />
        <rect x="52" y="540" width="118" height="84" fill="#2b3560" />
        <rect x="52" y="540" width="118" height="14" fill="#46538c" />
        <path d="M44 544 a67 58 0 0 1 134 0 z" fill="#aab4d8" />
        <path d="M44 544 a67 58 0 0 1 67 -58 l0 58 z" fill="#e6ebff" />
        <rect x="102" y="486" width="20" height="34" fill="#313c6e" />
        <g transform="rotate(-32 150 500)">
          <rect x="118" y="486" width="118" height="27" rx="12" fill="#c9d2f2" />
          <rect x="214" y="482" width="26" height="35" rx="8" fill="#8a94b8" />
          <rect x="118" y="486" width="20" height="27" fill="#46538c" />
        </g>
        {[72, 104, 136].map((x) => (
          <rect key={x} x={x} y="574" width="17" height="21" fill="#ffd23c" />
        ))}
        <circle cx="196" cy="560" r="7" fill="#ff5d5d"
          className={reduced ? undefined : "anim-ph-lighthouse"} />
      </g></g>
      {/* pulau batu kecil kanan-bawah planet */}
      <polygon points="700,686 760,628 852,640 900,686" fill="#1b2450" />
      <polygon points="760,628 852,640 820,686 740,686" fill="#121a3e" />
      <Surface id="bintang" sparkleX={748} sparkleColor="#fef9c3"
        rippleColor="#a5b4fc" quality={quality} reduced={reduced} />
      {/* bintang terpantul sebagai titik riak */}
      {Array.from({ length: quality === "rendah" ? 8 : 18 }, (_, i) => (
        <circle key={i} cx={70 + ((i * 149) % 800)} cy={712 + ((i * 67) % 190)}
          r="3.2" fill="#e0e7ff" opacity="0.75"
          className={reduced ? undefined : "anim-ph-plankton"}
          style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="bintang" shadowDx={-24} postColor="#232c52"
        topColor="#313c6e" frontColor="#171f3e" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(254,249,195,0.5)" />
      <SplitLine color="#a5b4fc" />
      {/* bawah air: rasi bintang menyala, nebula dalam */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-bintang-deep)" />
      <ellipse cx="240" cy="1240" rx="240" ry="130" fill="#7c3aed" opacity="0.13" />
      <ellipse cx="720" cy="1420" rx="230" ry="120" fill="#0e7490" opacity="0.12" />
      <polygon points="740,940 800,940 860,1672 700,1672" fill="#fef9c3" opacity="0.07" />
      <g className={reduced ? undefined : "anim-ph-constellation"}>
        <polyline points="120,1080 210,1020 300,1090 268,1190 168,1210 120,1080"
          stroke="#a5f3fc" strokeWidth="4" fill="none" opacity="0.8" />
        <polyline points="596,1140 680,1066 764,1148 728,1256 636,1244 596,1140"
          stroke="#f0abfc" strokeWidth="4" fill="none" opacity="0.8" />
        <polyline points="150,1440 238,1380 322,1452 286,1546 190,1558"
          stroke="#fef9c3" strokeWidth="4" fill="none" opacity="0.7" />
        {[[120, 1080], [210, 1020], [300, 1090], [268, 1190], [168, 1210],
          [596, 1140], [680, 1066], [764, 1148], [728, 1256], [636, 1244],
          [150, 1440], [238, 1380], [322, 1452], [286, 1546], [190, 1558]].map(
          ([x = 0, y = 0], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="13" fill="#a5f3fc" opacity="0.3" />
              <circle cx={x} cy={y} r="6" fill="#ffffff" />
            </g>
          ))}
      </g>
      <StarField count={quality === "rendah" ? 12 : 30} reduced={reduced}
        y0={980} span={600} />
      <polygon points="0,1672 0,1400 170,1480 280,1672" fill="#0a1430" />
      <polygon points="941,1672 941,1400 770,1480 660,1672" fill="#081026" />
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#a5b4fc" />
    </svg>
  );
}

/* ---------- Zona 9 Sungai Bawah Tanah ----------
   Gua cahaya obor. Sumber cahaya: obor kiri (132,512),
   bayangan jatuh kanan-bawah, rim hangat sisi kiri.
   Landmark: stalaktit + tiang tambang kiri, mulut terowongan
   + rel tambang + gerobak kanan. Dermaga berrel.
   Bawah air jamur menyala + kristal sungai.
   Efek: tetes gua + gema riak. */
function SungaiBawahTanahScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const drips = quality === "rendah" ? 1 : 3;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="gua"
        sky={["#08181a", "#0f2a2a", "#14332b", "#1c4034"]}
        surface={["#12736a", "#07403c"]}
        deep={["#0d4d48", "#052e2b", "#02120f"]}
        glow="#ffb26b" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-gua-sky)" />
      {/* dinding gua berlapis + bintik batu */}
      <polygon points="0,686 0,360 150,320 280,470 320,686" fill="#173a30" />
      <polygon points="941,686 941,380 820,330 700,480 650,686" fill="#123028" />
      {Array.from({ length: 22 }, (_, i) => (
        <rect key={i} x={i % 2 ? 680 + ((i * 53) % 240) : 16 + ((i * 47) % 260)}
          y={380 + ((i * 71) % 260)} width="17" height="13"
          fill={shade("#1c4a3a", vary(i * 7) + (i % 4 === 0 ? 0.3 : 0))} />
      ))}
      {/* langit-langit gua + stalaktit */}
      <polygon points="0,0 941,0 941,300 800,252 620,306 430,246 240,300 90,248 0,292"
        fill="#0b2422" />
      {[[70, 252, 150], [176, 282, 210], [292, 262, 128], [420, 252, 176],
        [548, 278, 138], [668, 262, 196], [792, 248, 150], [884, 282, 204]].map(
        ([x = 0, y = 0, h = 0], i) => (
          <g key={i}>
            <polygon points={`${x - 34},${y} ${x + 34},${y} ${x},${y + h}`}
              fill={i % 2 ? "#1c4a3a" : "#245847"} />
            <polygon points={`${x},${y} ${x + 34},${y} ${x},${y + h}`}
              fill="#123028" />
            <line x1={x} y1={y + 8} x2={x} y2={y + h - 14}
              stroke="#7ef0c1" strokeWidth="3" opacity="0.35" />
          </g>
        ))}
      {/* stalagmit tepi + kristal sungai hijau */}
      <polygon points="0,686 44,540 92,686" fill="#1c4a3a" />
      <polygon points="120,686 158,576 204,686" fill="#245847" />
      <CrystalShard x={214} y={688} w={44} h={96} color="#2ec4b6" lean={8} />
      <CrystalShard x={640} y={688} w={40} h={84} color="#7ef0c1" lean={-8} />
      {/* tiang penyangga tambang kiri + obor */}
      <g stroke="#4a3220" strokeLinecap="round">
        <line x1="66" y1="686" x2="66" y2="470" strokeWidth="22" />
        <line x1="206" y1="686" x2="206" y2="470" strokeWidth="22" />
        <line x1="44" y1="478" x2="228" y2="478" strokeWidth="20" />
        <line x1="66" y1="560" x2="206" y2="478" strokeWidth="12" />
      </g>
      <Torch x={132} y={560} reduced={reduced} glowId="gua" />
      {/* mulut terowongan kanan + rel tambang + gerobak permata */}
      <g>
        <path d="M712 686 L712 512 a104 104 0 0 1 208 0 L920 686 Z" fill="#04120f" />
        <path d="M712 686 L712 512 a104 104 0 0 1 208 0 L920 686"
          fill="none" stroke="#4a3220" strokeWidth="20" />
        <path d="M736 686 L736 524 a80 80 0 0 1 160 0 L896 686"
          fill="none" stroke="#2c1e12" strokeWidth="12" />
        <circle cx="816" cy="556" r="52" fill="url(#zs-gua-glow)" opacity="0.55" />
        <Torch x={816} y={612} reduced={reduced} glowId="gua" />
      </g>
      <Surface id="gua" sparkleX={150} sparkleColor="#ffb26b"
        rippleColor="#7ef0c1" quality={quality} reduced={reduced} />
      <g>
        {/* rel keluar terowongan ke tepi sungai */}
        <path d="M742 686 L596 826 M890 686 L756 826" stroke="#aab4d8"
          strokeWidth="8" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={720 - i * 34} y1={702 + i * 32}
            x2={866 - i * 34} y2={702 + i * 32} stroke="#4a3220" strokeWidth="13"
            strokeLinecap="round" />
        ))}
        {/* gerobak tambang berisi permata */}
        <g>
          <polygon points="606,756 710,756 690,814 626,814" fill="#5b3a1a" />
          <polygon points="606,756 710,756 702,780 614,780" fill="#7a4a22" />
          <CrystalShard x={626} y={760} w={34} h={52} color="#2ec4b6" lean={-6} />
          <CrystalShard x={660} y={762} w={30} h={42} color="#ffd23c" lean={8} />
          <circle cx="632" cy="826" r="15" fill="#232c52" stroke="#aab4d8" strokeWidth="5" />
          <circle cx="684" cy="826" r="15" fill="#232c52" stroke="#aab4d8" strokeWidth="5" />
        </g>
      </g>
      {/* tetes gua jatuh + gema riak di permukaan */}
      {!reduced && [[420, 428], [668, 458], [292, 390]].slice(0, drips).map(
        ([x = 0, y = 0], i) => (
          <g key={i}>
            <path d={`M${x} ${y} q11 20 0 30 q-11 -10 0 -30`}
              fill="#a5f3fc" className="anim-ph-drip"
              style={{ animationDelay: `${i * 1.5}s` }} />
            <ellipse cx={x} cy={714} rx="42" ry="10" fill="none"
              stroke="#7ef0c1" strokeWidth="4" className="anim-ph-echo"
              style={{ animationDelay: `${i * 1.5 + 3.6}s` }} />
          </g>
        ))}
      <GlowMushrooms reduced={reduced}
        spots={[[262, 690, 0.9, "#2ec4b6"], [612, 692, 0.8, "#f0abfc"]]} />
      <WeatherLayer weather={weather} />
      <Dock variant="rel" shadowDx={26} postColor="#4a3220"
        topColor="#6b4a2c" frontColor="#3a2818" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,178,107,0.6)" rimSide="kiri" />
      <SplitLine color="#7ef0c1" />
      {/* bawah air: dasar batu, jamur menyala, kristal hijau */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-gua-deep)" />
      <polygon points="110,940 170,940 220,1672 60,1672" fill="#ffb26b" opacity="0.09" />
      <polygon points="0,1672 0,1160 190,1260 300,1672" fill="#0d2e28" />
      <polygon points="941,1672 941,1160 750,1260 640,1672" fill="#0a2622" />
      <ellipse cx="470" cy="1664" rx="540" ry="84" fill="#123a30" />
      <CrystalShard x={30} y={1520} w={72} h={210} color="#2ec4b6" lean={-10} />
      <CrystalShard x={112} y={1580} w={56} h={150} color="#7ef0c1" lean={12} />
      <CrystalShard x={812} y={1540} w={68} h={190} color="#2ec4b6" lean={10} />
      <CrystalShard x={736} y={1610} w={50} h={124} color="#a7f3d0" lean={-12} />
      <GlowMushrooms reduced={reduced}
        spots={[[196, 1560, 1.15, "#2ec4b6"], [282, 1626, 0.9, "#f0abfc"],
          [742, 1568, 1.1, "#7ef0c1"], [654, 1632, 0.85, "#ffd23c"],
          [120, 1320, 0.8, "#7ef0c1"], [826, 1340, 0.8, "#2ec4b6"]]} />
      {!reduced && (
        <g fill="#a5f3fc">
          {Array.from({ length: quality === "rendah" ? 3 : 7 }, (_, i) => (
            <circle key={i} cx={120 + ((i * 131) % 700)} cy={1040 + ((i * 97) % 420)}
              r="3" opacity="0.8" className="anim-ph-plankton"
              style={{ animationDelay: `${i * 0.5}s` }} />
          ))}
        </g>
      )}
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#7ef0c1" />
    </svg>
  );
}

/* ---------- Zona 10 Danau Obsidian ----------
   Hitam-ungu memantul. Sumber cahaya: bulan ungu kanan-atas
   (792,368) + retakan menyala; bayangan kiri-bawah, rim
   ungu. Landmark: pilar kaca vulkanik kiri-kanan.
   Dermaga obsidian berretakan. Bawah air pecahan kaca +
   jaringan retakan menyala. Efek: bara naik + pantulan
   cermin tajam bergeser. */
function DanauObsidianScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const embers = quality === "rendah" ? 3 : 8;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="obsidian"
        sky={["#0d0618", "#1a1025", "#2c1745", "#3b1d4d"]}
        surface={["#2c1745", "#140a24"]}
        deep={["#1c0f30", "#0a0414", "#030108"]}
        glow="#c77dff" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-obsidian-sky)" />
      <StarField count={quality === "rendah" ? 10 : 24} reduced={reduced} span={280} />
      <circle cx="792" cy="368" r="170" fill="url(#zs-obsidian-glow)" opacity="0.65" />
      <circle cx="792" cy="368" r="52" fill="#e0aaff" />
      <circle cx="792" cy="368" r="52" fill="none" stroke="#ffffff" strokeWidth="4" opacity="0.7" />
      <circle cx="774" cy="352" r="10" fill="#c77dff" opacity="0.8" />
      <circle cx="808" cy="384" r="8" fill="#c77dff" opacity="0.7" />
      {/* pilar obsidian kiri */}
      <ellipse cx="120" cy="692" rx="150" ry="15" fill="rgba(3,1,8,0.7)" />
      <ObsidianPillar x={-24} y={690} w={152} h={330} />
      <ObsidianPillar x={104} y={690} w={122} h={252} crack="#c77dff" />
      <ObsidianPillar x={208} y={690} w={88} h={168} />
      {/* pilar obsidian kanan, lebih tinggi */}
      <ellipse cx="822" cy="692" rx="150" ry="15" fill="rgba(3,1,8,0.7)" />
      <ObsidianPillar x={688} y={690} w={134} h={286} crack="#c77dff" />
      <ObsidianPillar x={800} y={690} w={154} h={384} />
      <ObsidianPillar x={896} y={690} w={72} h={206} crack="#c77dff" />
      {/* pecahan melayang kecil */}
      {Array.from({ length: quality === "rendah" ? 3 : 6 }, (_, i) => (
        <polygon key={i}
          points={`${330 + i * 58},${360 + ((i * 71) % 170)} ${348 + i * 58},${392 + ((i * 71) % 170)} ${330 + i * 58},${424 + ((i * 71) % 170)} ${312 + i * 58},${392 + ((i * 71) % 170)}`}
          fill="#2c1745" stroke="#9d6bff" strokeWidth="2.5" opacity="0.85"
          className={reduced ? undefined : "anim-ph-float-island"}
          style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <Surface id="obsidian" sparkleX={792} sparkleColor="#e0aaff"
        rippleColor="#9d6bff" quality={quality} reduced={reduced} />
      {/* pantulan cermin tajam: pilar + bulan terbalik di air */}
      <g opacity="0.5" className={reduced ? undefined : "anim-ph-mirror"}>
        <polygon points="792,694 760,930 824,930" fill="#e0aaff" opacity="0.5" />
        <polygon points="40,690 92,880 140,690" fill="#3b1d4d" />
        <polygon points="748,690 792,900 838,690" fill="#3b1d4d" />
        <polygon points="852,690 896,860 932,690" fill="#2c1745" />
        <polyline points="792,700 806,790 788,880" stroke="#ff7a3c"
          strokeWidth="5" fill="none" opacity="0.8" />
      </g>
      <rect x="0" y={HORIZON - 3} width="941" height="6" fill="#e0aaff" opacity="0.75" />
      {/* bara naik dari retakan */}
      {!reduced && Array.from({ length: embers }, (_, i) => (
        <circle key={i} cx={i % 2 ? 760 + ((i * 37) % 150) : 50 + ((i * 41) % 160)}
          cy={660 - (i % 3) * 30} r={4 + (i % 3) * 1.6}
          fill={i % 2 ? "#ffb26b" : "#ff7a3c"} className="anim-ph-ember"
          style={{ animationDelay: `${i * 0.8}s` }} />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="obsidian" shadowDx={-26} postColor="#170b24"
        topColor="#241332" frontColor="#0d0618" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(199,125,255,0.55)" />
      <SplitLine color="#c77dff" />
      {/* bawah air: pecahan kaca hitam + retakan menyala */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-obsidian-deep)" />
      <polygon points="750,940 820,940 880,1672 710,1672" fill="#c77dff" opacity="0.1" />
      <polygon points="0,1672 0,1180 200,1280 310,1672" fill="#12081f" />
      <polygon points="941,1672 941,1180 740,1280 630,1672" fill="#0d0618" />
      <ObsidianPillar x={-10} y={1560} w={120} h={330} />
      <ObsidianPillar x={100} y={1620} w={88} h={220} crack="#c77dff" />
      <ObsidianPillar x={806} y={1580} w={118} h={320} crack="#c77dff" />
      <ObsidianPillar x={716} y={1640} w={80} h={196} />
      {/* jaringan retakan menyala di dasar */}
      <g stroke="#ff7a3c" strokeWidth="6" fill="none" strokeLinecap="round">
        <polyline points="240,1640 360,1600 470,1648 590,1606 700,1650" />
        <polyline points="360,1600 400,1548 470,1648" strokeWidth="4" />
        <polyline points="590,1606 556,1552 470,1648" strokeWidth="4" />
      </g>
      <g stroke="#c77dff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85">
        <polyline points="180,1520 280,1480 360,1530" />
        <polyline points="760,1520 660,1480 580,1530" />
      </g>
      {!reduced && Array.from({ length: embers }, (_, i) => (
        <circle key={i} cx={260 + ((i * 83) % 430)} cy={1580 - (i % 3) * 36}
          r={3.6 + (i % 3)} fill="#ffb26b" className="anim-ph-ember"
          style={{ animationDelay: `${i * 0.9 + 0.4}s` }} />
      ))}
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#c77dff" />
    </svg>
  );
}

/* ---------- Zona 11 Laut Awan ----------
   Langit biru-putih. Sumber cahaya: matahari kanan-atas
   (776,336), bayangan jatuh kiri-bawah, rim hangat.
   Landmark: pulau melayang berpohon kiri + balon udara
   kanan. Dermaga kayu terang di atas gumpalan awan.
   Awan sebagai air: permukaan gumpalan putih, bawahnya
   langit biru + pulau kecil. Efek: burung besar + angin. */
function LautAwanScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="awan"
        sky={["#2f7ee8", "#5aa9e6", "#a8dcff", "#e8f7ff"]}
        surface={["#ffffff", "#bfe3ff"]}
        deep={["#8fd0ff", "#3a86d8", "#1d4e89"]}
        glow="#fff3b0" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-awan-sky)" />
      <circle cx="776" cy="336" r="180" fill="url(#zs-awan-glow)" />
      <circle cx="776" cy="336" r="46" fill="#fff3b0" />
      <circle cx="776" cy="324" r="46" fill="#fffef2" opacity="0.85" />
      <Clouds color="#ffffff" reduced={reduced}
        spots={[[300, 300, 14], [520, 396, 11], [120, 452, 10]]} />
      {/* pulau melayang kiri berpohon + air terjun awan */}
      <FloatingIsland x={118} y={560} s={1.05} reduced={reduced} />
      <Tree x={66} y={452} s={19} />
      <Tree x={150} y={486} s={13} dark />
      <g fill="#ffffff" opacity="0.85">
        <polygon points="86,640 128,640 118,800 96,800" />
        <ellipse cx="107" cy="812" rx="42" ry="15" />
      </g>
      {/* pulau kecil tengah-belakang */}
      <FloatingIsland x={470} y={612} s={0.55} reduced={reduced} delay="1.2s" />
      <Tree x={442} y={540} s={10} />
      {/* balon udara kanan */}
      <g className={reduced ? undefined : "anim-ph-balloon"}>
        <ellipse cx="806" cy="560" rx="76" ry="90" fill="#e83a3a" />
        <path d="M806 470 a76 90 0 0 1 0 180 a52 90 0 0 1 0 -180" fill="#ffd23c" />
        <path d="M806 470 a76 90 0 0 0 0 180 a52 90 0 0 0 0 -180" fill="#2f7ee8" opacity="0.85" />
        <ellipse cx="776" cy="520" rx="20" ry="34" fill="#ffffff" opacity="0.55" />
        <path d="M758 628 L778 682 M854 628 L834 682" stroke="#5b3a1a" strokeWidth="6" />
        <rect x="772" y="680" width="68" height="46" rx="8" fill="#8a5a3a" />
        <rect x="772" y="680" width="68" height="13" fill="#a96246" />
        <circle cx="806" cy="706" r="9" fill="#ffd23c" />
      </g>
      {/* burung besar melintas */}
      <g className={reduced ? undefined : "anim-ph-bigbird"}>
        <ellipse cx="620" cy="452" rx="46" ry="20" fill="#ffffff" />
        <path d="M596 446 Q540 396 478 420 Q544 452 592 462 Z" fill="#dbeafe" />
        <path d="M642 446 Q700 398 756 424 Q692 454 646 462 Z" fill="#eaf7ff" />
        <circle cx="664" cy="444" r="15" fill="#ffffff" />
        <polygon points="676,440 706,448 676,456" fill="#ffb703" />
        <circle cx="668" cy="441" r="3.6" fill="#10163d" />
        <polygon points="578,452 540,438 548,466" fill="#bfe3ff" />
      </g>
      {!reduced && quality !== "rendah" && [0, 1].map((i) => (
        <path key={i} d={`M${360 + i * 90} ${520 + i * 60} q26 -16 52 0 q26 -16 52 0`}
          stroke="#ffffff" strokeWidth="7" fill="none" strokeLinecap="round"
          className="anim-ph-bird" style={{ animationDelay: `${i * 2.6}s` }} />
      ))}
      {/* angin: garis putus mengalir */}
      <g stroke="#ffffff" strokeWidth="7" fill="none" strokeLinecap="round"
        strokeDasharray="52 44" opacity="0.75"
        className={reduced ? undefined : "anim-ph-wind"}>
        <path d="M40 640 Q320 606 620 642 T930 628" />
        <path d="M120 556 Q420 526 760 558" opacity="0.6" />
      </g>
      <Surface id="awan" sparkleX={776} sparkleColor="#fff3b0"
        rippleColor="#ffffff" quality={quality} reduced={reduced} />
      {/* permukaan awan: gumpalan putih berderet di cakrawala */}
      {[40, 170, 300, 430, 560, 690, 820].map((x, i) => (
        <g key={x} className={reduced ? undefined
          : i % 2 ? "anim-ph-cloud-slow" : "anim-ph-cloud"}>
          <Cluster x={x} y={648 + (i % 3) * 14} s={17} color="#ffffff"
            rows={[[1, 4], [0, 7], [1, 5]]} />
        </g>
      ))}
      {[110, 360, 610, 850].map((x, i) => (
        <Cluster key={x} x={x} y={756 + (i % 2) * 52} s={15} color="#eaf7ff"
          rows={[[1, 3], [0, 6], [1, 4]]} />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="awan" shadowDx={-24} postColor="#a8c8e8"
        topColor="#c98a5a" frontColor="#8a5a3a" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,243,176,0.6)" />
      <SplitLine color="#ffffff" />
      {/* bawah awan: langit biru, pulau kecil, gumpalan awan */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-awan-deep)" />
      <polygon points="740,940 810,940 880,1672 700,1672" fill="#fff3b0" opacity="0.16" />
      <FloatingIsland x={128} y={1240} s={0.8} reduced={reduced} delay="0.6s" />
      <Tree x={92} y={1152} s={13} />
      <FloatingIsland x={816} y={1300} s={0.9} reduced={reduced} delay="1.8s" />
      <Tree x={778} y={1202} s={14} dark />
      <FloatingIsland x={470} y={1560} s={0.6} reduced={reduced} delay="2.4s" />
      {[60, 300, 560, 790].map((x, i) => (
        <g key={x} className={reduced ? undefined
          : i % 2 ? "anim-ph-cloud-slow" : "anim-ph-cloud"}>
          <Cluster x={x} y={1040 + (i % 3) * 120} s={16} color="#ffffff"
            rows={[[1, 4], [0, 7], [1, 5]]} />
        </g>
      ))}
      <g stroke="#ffffff" strokeWidth="7" fill="none" strokeLinecap="round"
        strokeDasharray="52 44" opacity="0.55"
        className={reduced ? undefined : "anim-ph-wind"}>
        <path d="M30 1160 Q340 1126 660 1162 T940 1148" />
        <path d="M60 1460 Q380 1426 720 1462 T940 1448" />
      </g>
      <FishSchool zone={zone} reduced={reduced} />
      <Bubbles quality={quality} reduced={reduced} color="#ffffff" />
    </svg>
  );
}

/* ---------- Zona 12 Kepulauan Kabut Abadi ----------
   Hijau-abu berkabut. Sumber cahaya: lampu redup mercusuar
   mati kanan (806,392), bayangan jatuh kiri-bawah, rim
   hijau pucat. Landmark: pulau berbatu kiri + mercusuar
   mati miring kanan. Dermaga batu berlumut. Bawah air
   bangkai kapal tenggelam. Efek: kabut berlapis + lampu
   redup berkedip lemah. Kabut hanya pita horizon. */
function KepulauanKabutScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="kabutabadi"
        sky={["#43565e", "#5b7a8c", "#8fae9e", "#c7d8dc"]}
        surface={["#3d7268", "#1d4542"]}
        deep={["#1d4a4a", "#0b2b33", "#04161c"]}
        glow="#d8e8c8" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-kabutabadi-sky)" />
      <circle cx="806" cy="392" r="150" fill="url(#zs-kabutabadi-glow)" opacity="0.55" />
      {/* pulau berbatu kiri berlapis */}
      <polygon points="0,686 0,520 90,452 190,486 268,580 300,686" fill="#33565a" />
      <polygon points="0,686 0,580 110,528 210,586 250,686" fill="#24444a" />
      <polygon points="60,520 120,452 170,520" fill="#476b62" />
      {[70, 130, 196].map((x, i) => (
        <polygon key={x} points={`${x},${560 - i * 22} ${x + 16},${486 - i * 18} ${x + 34},${560 - i * 22}`}
          fill="#1d3833" />
      ))}
      {/* pulau tengah-belakang kecil */}
      <polygon points="380,686 440,596 540,580 620,636 650,686" fill="#3d6058" opacity="0.85" />
      <polygon points="478,600 500,548 524,600" fill="#24444a" opacity="0.9" />
      {/* mercusuar mati miring kanan di pulau berbatu */}
      <polygon points="660,686 716,596 850,576 941,640 941,686" fill="#2a4a4e" />
      <polygon points="700,686 760,622 880,612 941,660 941,686" fill="#1d3833" />
      <g transform="translate(0 64) rotate(4 806 620)">
        <polygon points="762,626 776,420 836,420 850,626" fill="#c8cfc8" />
        <polygon points="768,540 844,540 848,588 764,588" fill="#8a4a42" opacity="0.85" />
        <polygon points="774,452 838,452 840,496 772,496" fill="#8a4a42" opacity="0.7" />
        <rect x="772" y="386" width="68" height="40" fill="#2c3436" />
        <polygon points="762,388 806,352 850,388" fill="#1d2628" />
        <rect x="788" y="394" width="36" height="26" fill="#5a6a5e" />
        <circle cx="806" cy="407" r="10" fill="#e8e0a8" opacity="0.75"
          className={reduced ? undefined : "anim-ph-glow"} />
        <rect x="794" y="560" width="24" height="40" fill="#1d2628" />
        <polyline points="780,626 796,560 786,500" stroke="#43565e"
          strokeWidth="5" fill="none" />
      </g>
      {/* sorot mati: berkas sangat redup menyapu kabut */}
      <polygon points="806,471 941,416 941,534" fill="#e8e0a8" opacity="0.1"
        className={reduced ? undefined : "anim-ph-beam"} />
      {/* pita kabut horizon (tidak menutupi pemancing) */}
      <g fill="#e8f4f2">
        <rect x="-40" y="470" width="620" height="34" rx="17" opacity="0.32"
          className={reduced ? undefined : "anim-ph-fog"} />
        <rect x="330" y="556" width="650" height="38" rx="19" opacity="0.38"
          className={reduced ? undefined : "anim-ph-fog-slow"} />
        <rect x="-30" y="634" width="700" height="32" rx="16" opacity="0.42"
          className={reduced ? undefined : "anim-ph-fog"} />
      </g>
      <Surface id="kabutabadi" sparkleX={806} sparkleColor="#d8e8c8"
        rippleColor="#b8d8cc" quality={quality} reduced={reduced} />
      <g fill="#e8f4f2">
        <rect x="120" y="724" width="560" height="28" rx="14" opacity="0.3"
          className={reduced ? undefined : "anim-ph-fog-slow"} />
        <rect x="420" y="806" width="540" height="26" rx="13" opacity="0.26"
          className={reduced ? undefined : "anim-ph-fog"} />
      </g>
      <WeatherLayer weather={weather} />
      <Dock variant="batu" shadowDx={-22} postColor="#33565a"
        topColor="#5f7a72" frontColor="#24444a" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(216,232,200,0.55)" />
      <SplitLine color="#c7d8dc" />
      {/* bawah air: bangkai kapal tenggelam kiri-bawah */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-kabutabadi-deep)" />
      <polygon points="770,940 830,940 890,1672 720,1672" fill="#d8e8c8" opacity="0.09" />
      <polygon points="0,1672 0,1240 170,1330 280,1672" fill="#0e2c34" />
      <polygon points="941,1672 941,1260 770,1350 660,1672" fill="#0a242c" />
      <g transform="translate(0 -190) rotate(-9 300 1520)">
        <polygon points="120,1500 480,1500 420,1596 190,1596" fill="#3a332a" />
        <polygon points="120,1500 480,1500 452,1540 150,1540" fill="#55483a" />
        <rect x="196" y="1462" width="90" height="42" fill="#463b30" />
        <rect x="216" y="1474" width="20" height="20" fill="#0b2b33" />
        <rect x="248" y="1474" width="20" height="20" fill="#0b2b33" />
        <line x1="356" y1="1500" x2="392" y2="1320" stroke="#55483a" strokeWidth="13" />
        <line x1="392" y1="1348" x2="452" y2="1396" stroke="#463b30" strokeWidth="9" />
        <polygon points="392,1348 452,1396 398,1428" fill="#8fae9e" opacity="0.55" />
        {[170, 240, 310, 380].map((x) => (
          <circle key={x} cx={x} cy="1328" r="13" fill="#0b2b33"
            stroke="#84a98c" strokeWidth="4" />
        ))}
      </g>
      {/* batu + rumput laut tepi kanan */}
      {[700, 790, 870].map((x, i) => (
        <polygon key={x} points={`${x},1672 ${x + 34},${1500 - i * 40} ${x + 72},1672`}
          fill="#12343e" />
      ))}
      <g stroke="#3d7268" strokeWidth="9" fill="none" strokeLinecap="round">
        <path d="M724 1560 q-16 -70 6 -130" />
        <path d="M884 1580 q18 -76 -4 -140" />
        <path d="M96 1420 q-14 -60 4 -112" />
      </g>
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#b8d8cc" />
    </svg>
  );
}

/* ---------- Zona 13 Palung Matahari ----------
   Merah-oranye menyala. Sumber cahaya: matahari raksasa
   rendah tengah (470,452), bayangan jatuh menjauhi tengah,
   rim oranye. Landmark: gunung berapi kiri + stasiun logam
   kanan. Dermaga logam berpaku panas. Bawah air retakan
   lava menyala. Efek: bara naik + gelombang panas. */
function PalungMatahariScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const embers = quality === "rendah" ? 4 : 10;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="matahari"
        sky={["#2a0602", "#5c1503", "#9a3412", "#e85d04"]}
        surface={["#c1440e", "#5c1503"]}
        deep={["#4a1002", "#1c0a00", "#0a0300"]}
        glow="#ffd166" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-matahari-sky)" />
      <circle cx="470" cy="452" r="240" fill="url(#zs-matahari-glow)" opacity="0.85" />
      <circle cx="470" cy="452" r="104" fill="#ffd166" />
      <circle cx="470" cy="452" r="104" fill="none" stroke="#fff3b0" strokeWidth="6" opacity="0.8" />
      <circle cx="432" cy="420" r="20" fill="#f4a261" opacity="0.7" />
      <circle cx="512" cy="486" r="15" fill="#f4a261" opacity="0.6" />
      {/* gunung berapi kiri menyembur bara */}
      <polygon points="0,686 0,612 96,492 168,432 240,492 330,612 360,686" fill="#431407" />
      <polygon points="96,492 168,432 240,492 204,522 132,522" fill="#2a0d04" />
      <ellipse cx="168" cy="474" rx="52" ry="18" fill="#ff6d00" />
      <ellipse cx="168" cy="470" rx="32" ry="11" fill="#ffd166" />
      <g stroke="#ff6d00" strokeWidth="11" fill="none" strokeLinecap="round">
        <path d="M150 486 Q128 556 142 640" />
        <path d="M196 486 Q226 552 212 632" stroke="#e85d04" />
      </g>
      <g fill="#5c2a1a" opacity="0.8">
        <ellipse cx="168" cy="404" rx="58" ry="24" />
        <ellipse cx="206" cy="378" rx="44" ry="19" />
        <ellipse cx="138" cy="374" rx="36" ry="16" />
      </g>
      {/* stasiun logam kanan */}
      <polygon points="640,686 700,616 880,600 941,646 941,686" fill="#33140a" />
      <g>
        <rect x="716" y="500" width="168" height="118" fill="#3a3f4a" />
        <rect x="716" y="500" width="168" height="18" fill="#565d6e" />
        <polygon points="700,502 800,448 900,502" fill="#2c3038" />
        <rect x="782" y="372" width="12" height="84" fill="#565d6e" />
        <circle cx="788" cy="362" r="11" fill="#ff5d5d"
          className={reduced ? undefined : "anim-ph-glow"} />
        <path d="M788 392 L730 448 M788 392 L848 448" stroke="#565d6e" strokeWidth="6" />
        {[736, 776, 816].map((x) => (
          <rect key={x} x={x} y="534" width="28" height="30" fill="#ffd166" />
        ))}
        <rect x="756" y="580" width="44" height="38" fill="#1c1f26" />
        <path d="M716 618 L884 618" stroke="#ffb26b" strokeWidth="8" />
        <path d="M884 540 q34 30 22 78" stroke="#8a94a8" strokeWidth="12"
          fill="none" strokeLinecap="round" />
        <circle cx="902" cy="626" r="14" fill="#565d6e" />
      </g>
      {/* gelombang panas bergetar di atas permukaan */}
      {!reduced && [0, 1, 2].map((i) => (
        <path key={i}
          d={`M${180 + i * 60} ${640 - i * 26} q28 -34 0 -68 q-28 -34 0 -68`}
          stroke="#ffd166" strokeWidth="7" fill="none" strokeLinecap="round"
          opacity={0.5 - i * 0.1} className="anim-ph-heat"
          style={{ animationDelay: `${i * 0.9}s` }} />
      ))}
      <Surface id="matahari" sparkleX={470} sparkleColor="#ffd166"
        rippleColor="#ffb26b" quality={quality} reduced={reduced} />
      {/* bara naik dari permukaan */}
      {!reduced && Array.from({ length: embers }, (_, i) => (
        <circle key={i} cx={90 + ((i * 83) % 760)} cy={668 - (i % 3) * 26}
          r={4 + (i % 3) * 1.8} fill={i % 2 ? "#ffd166" : "#ff6d00"}
          className="anim-ph-ember" style={{ animationDelay: `${i * 0.65}s` }} />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="logam" shadowDx={18} postColor="#2c3038"
        topColor="#4a4038" frontColor="#1c1410" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,177,107,0.65)" />
      <SplitLine color="#ffb26b" />
      {/* bawah air: retakan lava di dasar palung */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-matahari-deep)" />
      <polygon points="420,940 520,940 600,1672 340,1672" fill="#ff6d00" opacity="0.13" />
      <polygon points="0,1672 0,1200 190,1300 300,1672" fill="#1c0a00" />
      <polygon points="941,1672 941,1200 750,1300 640,1672" fill="#160800" />
      {[60, 150].map((x, i) => (
        <polygon key={x} points={`${x},1560 ${x + 40},${1400 - i * 60} ${x + 84},1560`}
          fill="#2a0d04" />
      ))}
      {[760, 850].map((x, i) => (
        <polygon key={x} points={`${x},1560 ${x + 40},${1380 - i * 50} ${x + 84},1560`}
          fill="#2a0d04" />
      ))}
      <g stroke="#ff6d00" strokeWidth="9" fill="none" strokeLinecap="round">
        <polyline points="180,1456 320,1406 470,1462 620,1410 760,1460" />
        <polyline points="320,1406 386,1336 470,1462" strokeWidth="6" />
        <polyline points="620,1410 556,1340 470,1462" strokeWidth="6" />
      </g>
      <g stroke="#ffd166" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.9">
        <polyline points="220,1376 330,1338 430,1382" />
        <polyline points="720,1376 610,1338 512,1382" />
      </g>
      <ellipse cx="470" cy="1468" rx="120" ry="20" fill="#ff6d00" opacity="0.55" />
      {!reduced && Array.from({ length: embers }, (_, i) => (
        <circle key={i} cx={240 + ((i * 67) % 470)} cy={1560 - (i % 3) * 40}
          r={3.6 + (i % 3)} fill="#ffb26b" className="anim-ph-ember"
          style={{ animationDelay: `${i * 0.8 + 0.3}s` }} />
      ))}
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#ffb26b" />
    </svg>
  );
}

/* ---------- Zona 14 Samudra Cermin ----------
   Perak-biru simetris. Sumber cahaya: gerbang cermin
   tengah (470,470), bayangan jatuh menjauhi tengah, rim
   perak. Landmark: gerbang cermin raksasa tengah + pecahan
   cermin simetris kiri-kanan. Dermaga cermin perak. Bawah
   air pantulan gerbang terbalik. Efek: kilau pantulan. */
function SamudraCerminScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const shard = (x: number, flip: boolean) => (
    <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <polygon points={`${x - 120},686 ${x - 40},470 ${x + 6},686`} fill="#8fb8cc" />
      <polygon points={`${x - 40},470 ${x + 6},686 ${x - 30},686`} fill="#5f8aa3" />
      <polygon points={`${x - 170},686 ${x - 128},540 ${x - 92},686`} fill="#bfe3ff" />
      <line x1={x - 40} y1="476" x2={x - 28} y2="680" stroke="#ffffff"
        strokeWidth="5" opacity="0.8" />
    </g>
  );
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="cermin"
        sky={["#0f2027", "#1d4258", "#2c5364", "#7fb3c8"]}
        surface={["#3d7a96", "#14384a"]}
        deep={["#1d4258", "#0a2432", "#050d12"]}
        glow="#e0fbfc" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-cermin-sky)" />
      <StarField count={quality === "rendah" ? 10 : 24} reduced={reduced} span={240} />
      <circle cx="470" cy="470" r="230" fill="url(#zs-cermin-glow)" opacity="0.6" />
      {/* pecahan cermin simetris kiri-kanan */}
      {shard(150, false)}
      {shard(791, true)}
      {/* gerbang cermin raksasa tengah */}
      <g transform="translate(0 58)">
        <rect x="356" y="420" width="44" height="266" fill="#cfe8f2" />
        <rect x="541" y="420" width="44" height="266" fill="#cfe8f2" />
        <rect x="356" y="420" width="16" height="266" fill="#ffffff" opacity="0.85" />
        <rect x="569" y="420" width="16" height="266" fill="#8fb8cc" />
        <path d="M334 430 a136 118 0 0 1 273 0 l-34 0 a102 88 0 0 0 -205 0 Z"
          fill="#e8f4ff" />
        <path d="M400 430 a70 58 0 0 1 141 0 l0 256 -141 0 Z"
          fill="#bfe3ff" opacity="0.5" />
        <polygon points="430,380 486,470 442,686 400,686 400,430" fill="#ffffff" opacity="0.4" />
        <circle cx="470" cy="330" r="26" fill="#e0fbfc" />
        <circle cx="470" cy="330" r="26" fill="none" stroke="#ffffff" strokeWidth="5" />
        {[356, 541].map((x) => (
          <polygon key={x} points={`${x - 8},420 ${x + 22},372 ${x + 52},420`}
            fill="#e8f4ff" />
        ))}
      </g>
      <PrismSparkles reduced={reduced}
        spots={[[378, 528, 20], [563, 528, 20], [470, 388, 24],
          [120, 540, 16], [821, 540, 16]]} />
      <Surface id="cermin" sparkleX={470} sparkleColor="#e0fbfc"
        rippleColor="#bfe3ff" quality={quality} reduced={reduced} />
      {/* pantulan gerbang terbalik di permukaan */}
      <g opacity="0.55" className={reduced ? undefined : "anim-ph-mirror"}>
        <rect x="356" y="690" width="44" height="190" fill="#cfe8f2" />
        <rect x="541" y="690" width="44" height="190" fill="#cfe8f2" />
        <path d="M334 886 a136 90 0 0 0 273 0 l-34 0 a102 66 0 0 1 -205 0 Z"
          fill="#e8f4ff" />
        <polygon points="470,694 436,880 504,880" fill="#e0fbfc" opacity="0.6" />
      </g>
      <WeatherLayer weather={weather} />
      <Dock variant="cermin" shadowDx={16} postColor="#5f8aa3"
        topColor="#9fc8dc" frontColor="#3d6a82" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(224,251,252,0.65)" />
      <SplitLine color="#e0fbfc" />
      {/* bawah air: pantulan terbalik + pecahan cermin dasar */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-cermin-deep)" />
      <polygon points="420,940 520,940 590,1672 350,1672" fill="#e0fbfc" opacity="0.1" />
      <g opacity="0.4">
        <rect x="386" y="1010" width="34" height="330" fill="#8fb8cc" />
        <rect x="521" y="1010" width="34" height="330" fill="#8fb8cc" />
        <path d="M368 1346 a102 84 0 0 0 205 0 l-26 0 a76 62 0 0 1 -153 0 Z"
          fill="#bfe3ff" />
      </g>
      <polygon points="0,1672 0,1260 170,1350 280,1672" fill="#0a2432" />
      <polygon points="941,1672 941,1260 770,1350 660,1672" fill="#081e2a" />
      {[70, 160].map((x, i) => (
        <polygon key={x} points={`${x},1580 ${x + 36},${1420 - i * 50} ${x + 78},1580`}
          fill="#5f8aa3" opacity="0.9" />
      ))}
      {[710, 800].map((x, i) => (
        <polygon key={x} points={`${x},1580 ${x + 36},${1420 - i * 50} ${x + 78},1580`}
          fill="#5f8aa3" opacity="0.9" />
      ))}
      <PrismSparkles reduced={reduced}
        spots={[[150, 1500, 15], [791, 1500, 15], [470, 1560, 17]]} />
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#e0fbfc" />
    </svg>
  );
}

/* ---------- Zona 15 Gerbang Akhir Langit ----------
   Ungu-emas. Sumber cahaya: cahaya gerbang kanan
   (700,452), bayangan jatuh kiri-bawah, rim emas.
   Landmark: tangga langit kiri + gerbang raksasa kanan.
   Dermaga batu ungu bertepi emas. Bawah air reruntuhan
   pilar. Efek: cincin cahaya berputar di gerbang. */
function GerbangAkhirScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="gerbang"
        sky={["#12042b", "#2a0a54", "#4a148c", "#7b3fa8"]}
        surface={["#4a2a8c", "#1e0a44"]}
        deep={["#2a1460", "#12042b", "#070214"]}
        glow="#ffe9a8" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-gerbang-sky)" />
      <StarField count={quality === "rendah" ? 12 : 30} reduced={reduced} span={280} />
      <circle cx="700" cy="452" r="220" fill="url(#zs-gerbang-glow)" opacity="0.8" />
      {/* tangga langit kiri naik ke gerbang */}
      <g>
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <rect x={30 + i * 52} y={640 - i * 38} width="86" height="20" rx="6"
              fill={i % 2 ? "#5b3a9e" : "#6d4ab8"} />
            <rect x={30 + i * 52} y={640 - i * 38} width="86" height="7" rx="3.5"
              fill="#ffd23c" opacity="0.9" />
          </g>
        ))}
        <polygon points="0,686 0,640 120,660 190,686" fill="#1e0a44" />
      </g>
      {/* gerbang raksasa kanan */}
      <g transform="translate(0 54)">
        <rect x="578" y="392" width="56" height="294" fill="#2a1460" />
        <rect x="766" y="392" width="56" height="294" fill="#2a1460" />
        <rect x="578" y="392" width="16" height="294" fill="#ffd23c" opacity="0.85" />
        <rect x="806" y="392" width="16" height="294" fill="#7b3fa8" />
        <path d="M552 402 a148 128 0 0 1 296 0 l-40 0 a108 92 0 0 0 -216 0 Z"
          fill="#3b1d6e" />
        <path d="M552 402 a148 128 0 0 1 296 0" fill="none"
          stroke="#ffd23c" strokeWidth="8" />
        <path d="M634 402 a66 56 0 0 1 132 0 l0 284 -132 0 Z"
          fill="#ffe9a8" opacity="0.55" />
        {[578, 766].map((x) => (
          <g key={x}>
            <polygon points={`${x - 10},392 ${x + 28},332 ${x + 66},392`}
              fill="#4a2a8c" />
            <circle cx={x + 28} cy="326" r="12" fill="#ffd23c" />
          </g>
        ))}
        {/* cincin cahaya berputar di tengah gerbang */}
        <g className={reduced ? undefined : "anim-ph-ring"}
          style={{ transformOrigin: "700px 500px" }}>
          <circle cx="700" cy="500" r="72" fill="none"
            stroke="#ffe9a8" strokeWidth="9" strokeDasharray="46 30" />
          <circle cx="700" cy="500" r="50" fill="none"
            stroke="#ffd23c" strokeWidth="6" strokeDasharray="26 22" opacity="0.85" />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a}
              cx={700 + 72 * Math.cos(a * Math.PI / 180)}
              cy={500 + 72 * Math.sin(a * Math.PI / 180)}
              r="10" fill="#ffffff" />
          ))}
        </g>
        <circle cx="700" cy="500" r="24" fill="#fff7d6" />
      </g>
      <PrismSparkles reduced={reduced}
        spots={[[470, 420, 18], [880, 560, 16], [300, 520, 14]]} />
      <Surface id="gerbang" sparkleX={700} sparkleColor="#ffe9a8"
        rippleColor="#c9a8ff" quality={quality} reduced={reduced} />
      {/* pantulan gerbang + anak tangga air */}
      <g opacity="0.5" className={reduced ? undefined : "anim-ph-mirror"}>
        <rect x="590" y="692" width="40" height="180" fill="#4a2a8c" />
        <rect x="770" y="692" width="40" height="180" fill="#4a2a8c" />
        <polygon points="700,694 664,872 736,872" fill="#ffe9a8" opacity="0.65" />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={120 + i * 70} y={716 + i * 44} width="110" height="12"
          rx="6" fill="#ffd23c" opacity={0.55 - i * 0.1} />
      ))}
      <WeatherLayer weather={weather} />
      <Dock variant="emas" shadowDx={-24} postColor="#2a1460"
        topColor="#4a2a8c" frontColor="#1e0a44" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,233,168,0.65)" />
      <SplitLine color="#ffe9a8" />
      {/* bawah air: reruntuhan pilar kuno */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-gerbang-deep)" />
      <polygon points="650,940 750,940 830,1672 580,1672" fill="#ffe9a8" opacity="0.1" />
      <polygon points="0,1672 0,1280 180,1370 290,1672" fill="#12042b" />
      <polygon points="941,1672 941,1280 760,1370 650,1672" fill="#0d0322" />
      {[[90, 1330, 200, -7], [210, 1400, 130, 5],
        [740, 1350, 190, 6], [850, 1420, 120, -5]].map(
        ([x = 0, y = 0, h = 0, tilt = 0], i) => (
          <g key={i} transform={`rotate(${tilt} ${x} ${y})`}>
            <rect x={x - 30} y={y - h} width="60" height={h} fill="#3d2478" />
            <rect x={x - 42} y={y - h - 24} width="84" height="26" fill="#3b1d6e" />
            <rect x={x - 42} y={y - 8} width="84" height="18" fill="#3b1d6e" />
            <line x1={x - 12} y1={y - h} x2={x - 12} y2={y}
              stroke="#ffd23c" strokeWidth="4" opacity="0.55" />
            <line x1={x + 14} y1={y - h} x2={x + 14} y2={y}
              stroke="#12042b" strokeWidth="5" opacity="0.7" />
          </g>
        ))}
      {/* pilar rebah di dasar tengah-bawah */}
      <g transform="translate(0 -150) rotate(84 470 1600)">
        <rect x="440" y="1470" width="60" height="260" fill="#241058" />
        <rect x="428" y="1446" width="84" height="26" fill="#331a72" />
      </g>
      <PrismSparkles reduced={reduced}
        spots={[[180, 1560, 14], [760, 1580, 14]]} />
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#ffe9a8" />
    </svg>
  );
}

/* ---------- Zona 16 Inti Samudra Semesta ----------
   Gelap inti menyala. Sumber cahaya: jantung samudra
   raksasa tengah (470,478), bayangan jatuh menjauhi
   tengah, rim merah muda. Landmark: jantung raksasa
   berdenyut + pembuluh cahaya kiri-kanan. Dermaga inti
   berurat cahaya. Bawah air pusaran galaksi di dasar,
   tengah lega buat ikan/bidik. Efek: denyut cahaya
   berirama (berhenti saat reduced motion/kualitas
   rendah, cahaya statis tetap). */
function IntiSamudraScene(props: ZoneSceneProps) {
  const { zone, waiting, castStage, weather, quality, reduced, pet } = props;
  const stars = quality === "rendah" ? 16 : 40;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <SceneDefs id="inti"
        sky={["#000000", "#0d0221", "#1b0640", "#2a0a54"]}
        surface={["#2a0a54", "#0d0221"]}
        deep={["#1b0640", "#070214", "#000000"]}
        glow="#f72585" />
      <rect x="0" y="0" width="941" height={HORIZON} fill="url(#zs-inti-sky)" />
      <StarField count={stars} reduced={reduced} span={360} />
      {/* nebula tipis kiri-kanan */}
      <ellipse cx="150" cy="420" rx="170" ry="90" fill="#4361ee" opacity="0.22" />
      <ellipse cx="800" cy="400" rx="160" ry="84" fill="#7209b7" opacity="0.26" />
      <circle cx="470" cy="478" r="250" fill="url(#zs-inti-glow)" opacity="0.75"
        className={reduced ? undefined : "anim-ph-pulse-core"} />
      {/* pembuluh cahaya menuju jantung */}
      <g stroke="#f72585" strokeWidth="9" fill="none" strokeLinecap="round"
        opacity="0.75">
        <path d="M60 686 Q220 580 356 520" />
        <path d="M880 686 Q720 580 584 520" />
        <path d="M150 686 Q280 620 380 566" stroke="#ff8fab" strokeWidth="6" />
        <path d="M790 686 Q660 620 560 566" stroke="#ff8fab" strokeWidth="6" />
      </g>
      {/* jantung samudra raksasa berdenyut */}
      <g className={reduced ? undefined : "anim-ph-pulse-core"}
        style={{ transformOrigin: "470px 478px" }}>
        <path d="M470 636 C360 548 306 472 306 404 C306 336 362 296 420 312
                 C448 320 464 340 470 362 C476 340 492 320 520 312
                 C578 296 634 336 634 404 C634 472 580 548 470 636 Z"
          fill="#c9184a" />
        <path d="M470 636 C360 548 306 472 306 404 C306 336 362 296 420 312
                 C448 320 464 340 470 362 L470 636 Z" fill="#f72585" opacity="0.85" />
        <ellipse cx="404" cy="396" rx="44" ry="66" fill="#ff8fab" opacity="0.75"
          transform="rotate(-18 404 396)" />
        <g stroke="#ffe0ec" strokeWidth="7" fill="none" strokeLinecap="round"
          opacity="0.85">
          <path d="M470 380 Q440 460 470 560" />
          <path d="M470 430 Q410 470 372 452" />
          <path d="M470 430 Q530 470 568 452" />
        </g>
        <path d="M420 316 q6 -44 44 -58 M520 316 q-6 -44 -44 -58"
          stroke="#ff8fab" strokeWidth="16" fill="none" strokeLinecap="round" />
      </g>
      {/* cincin orbit bintang mengelilingi jantung */}
      <g className={reduced ? undefined : "anim-ph-ring"}
        style={{ transformOrigin: "470px 478px" }}>
        <ellipse cx="470" cy="478" rx="252" ry="86" fill="none"
          stroke="#c77dff" strokeWidth="6" strokeDasharray="34 26" opacity="0.8" />
        {[0, 120, 240].map((a) => (
          <circle key={a}
            cx={470 + 252 * Math.cos(a * Math.PI / 180)}
            cy={478 + 86 * Math.sin(a * Math.PI / 180)}
            r="11" fill="#ffffff" />
        ))}
      </g>
      <Surface id="inti" sparkleX={470} sparkleColor="#ff8fab"
        rippleColor="#c77dff" quality={quality} reduced={reduced} />
      {/* pantulan denyut di permukaan */}
      <g opacity="0.6" className={reduced ? undefined : "anim-ph-mirror"}>
        <polygon points="470,694 420,884 520,884" fill="#f72585" opacity="0.55" />
        <ellipse cx="470" cy="800" rx="130" ry="20" fill="none"
          stroke="#ff8fab" strokeWidth="6" opacity="0.7" />
        <ellipse cx="470" cy="856" rx="190" ry="24" fill="none"
          stroke="#c77dff" strokeWidth="5" opacity="0.55" />
      </g>
      <WeatherLayer weather={weather} />
      <Dock variant="inti" shadowDx={16} postColor="#2a0a54"
        topColor="#3d1470" frontColor="#1b0640" />
      <FisherRig waiting={waiting} castStage={castStage} reduced={reduced}
        pet={pet} rim="rgba(255,143,171,0.7)" />
      <SplitLine color="#ff8fab" />
      {/* bawah air: pusaran galaksi di dasar, tengah lega */}
      <rect x="0" y={SPLIT + 4} width="941" height={1672 - SPLIT}
        fill="url(#zs-inti-deep)" />
      <polygon points="420,940 520,940 600,1672 340,1672" fill="#f72585" opacity="0.1" />
      <StarField count={quality === "rendah" ? 8 : 20} reduced={reduced}
        y0={1000} span={420} />
      <polygon points="0,1672 0,1300 160,1380 260,1672" fill="#0d0221" />
      <polygon points="941,1672 941,1300 780,1380 680,1672" fill="#0a0119" />
      <g className={reduced ? undefined : "anim-ph-galaxy"}
        style={{ transformOrigin: "470px 1328px" }}>
        {[252, 200, 150, 102].map((rx, i) => (
          <ellipse key={rx} cx="470" cy="1328" rx={rx} ry={rx * 0.3}
            fill="none" stroke={["#4361ee", "#7209b7", "#f72585", "#ff8fab"][i]}
            strokeWidth={13 - i * 2} strokeDasharray={`${rx * 0.9} ${rx * 0.45}`}
            opacity={0.75 - i * 0.08} />
        ))}
        {Array.from({ length: quality === "rendah" ? 8 : 16 }, (_, i) => {
          const a = i * 2.4;
          const r = 60 + (i % 5) * 52;
          return (
            <circle key={i} cx={470 + r * Math.cos(a)}
              cy={1328 + r * 0.3 * Math.sin(a)} r={3.4 + (i % 3)}
              fill="#ffffff" opacity="0.9" />
          );
        })}
      </g>
      <ellipse cx="470" cy="1328" rx="66" ry="24" fill="#fff0f6" />
      <ellipse cx="470" cy="1328" rx="38" ry="15" fill="#f72585" />
      <FishSchool zone={zone} reduced={reduced} glowAccent />
      <Bubbles quality={quality} reduced={reduced} color="#ff8fab" />
    </svg>
  );
}

const ZONE_SCENES: Record<string, (props: ZoneSceneProps) => ReactNode> = {
  "sungai-jernih": SungaiJernihScene,
  "danau-kabut": DanauKabutScene,
  "rawa-bakau": RawaBakauScene,
  "pantai-karang": PantaiKarangScene,
  "laut-dalam": LautDalamScene,
  "palung-kristal": PalungKristalScene,
  "samudra-bintang": SamudraBintangScene,
  "sungai-bawah-tanah": SungaiBawahTanahScene,
  "danau-obsidian": DanauObsidianScene,
  "laut-awan": LautAwanScene,
  "kepulauan-kabut-abadi": KepulauanKabutScene,
  "palung-matahari": PalungMatahariScene,
  "samudra-cermin": SamudraCerminScene,
  "gerbang-akhir-langit": GerbangAkhirScene,
  "inti-samudra-semesta": IntiSamudraScene,
};

/* Adegan zona aktif saja. Dimuat malas (React.lazy di
   PixelHarborHome) supaya adegan zona lain tidak ikut
   dimuat sebelum dibutuhkan. */
const ZoneScene = memo(function ZoneScene(props: ZoneSceneProps) {
  const Scene = ZONE_SCENES[props.zone.id];
  if (!Scene) return null;
  return <Scene {...props} />;
});

export default ZoneScene;
