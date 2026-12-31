/* Pixel Harbor V3+V4+V5 — versi mini pemandangan zona 1-16.
   Dipakai peta dunia, daftar zona, detail zona, kartu Zona
   Berikutnya, dan transisi pindah zona. Siluet/landmark/dasar
   air sama dengan adegan penuhnya (ZoneScenes), digambar
   ulang sederhana supaya tetap terbaca di ukuran kartu dan
   tidak menarik adegan penuh ke bundle awal. */

const MINI_ZONE_IDS = new Set([
  "kolam-desa", "sungai-jernih", "danau-kabut",
  "rawa-bakau", "pantai-karang", "laut-dalam",
  "palung-kristal", "samudra-bintang", "sungai-bawah-tanah",
  "danau-obsidian", "laut-awan", "kepulauan-kabut-abadi",
  "palung-matahari", "samudra-cermin", "gerbang-akhir-langit",
  "inti-samudra-semesta",
]);

export const hasZoneMini = (zoneId: string): boolean =>
  MINI_ZONE_IDS.has(zoneId);

/* Langit, permukaan, kedalaman per zona (satu sumber cahaya:
   matahari/bulan digambar di landmark tiap zona). */
const MINI_PALETTE: Record<string, [string, string, string, string]> = {
  "kolam-desa": ["#7a5fd0", "#ff9e5e", "#6472c1", "#024c96"],
  "sungai-jernih": ["#4fc3f7", "#fef9c3", "#35b6c9", "#0e7d8c"],
  "danau-kabut": ["#8b93b8", "#d9c7e7", "#5f7d99", "#1d4258"],
  "rawa-bakau": ["#d9a441", "#f2e394", "#5f8f4e", "#1e4d2e"],
  "pantai-karang": ["#38c8e8", "#c9f7ee", "#22b8cf", "#0369a1"],
  "laut-dalam": ["#101736", "#27356e", "#123a6e", "#020617"],
  "palung-kristal": ["#4a044e", "#a21caf", "#9333ea", "#2e1065"],
  "samudra-bintang": ["#020617", "#27356e", "#27449e", "#081636"],
  "sungai-bawah-tanah": ["#0f2a2a", "#1c4034", "#12736a", "#052e2b"],
  "danau-obsidian": ["#1a1025", "#3b1d4d", "#2c1745", "#0a0414"],
  "laut-awan": ["#2f7ee8", "#a8dcff", "#ffffff", "#3a86d8"],
  "kepulauan-kabut-abadi": ["#43565e", "#c7d8dc", "#3d7268", "#0b2b33"],
  "palung-matahari": ["#5c1503", "#e85d04", "#c1440e", "#1c0a00"],
  "samudra-cermin": ["#0f2027", "#7fb3c8", "#3d7a96", "#0a2432"],
  "gerbang-akhir-langit": ["#12042b", "#7b3fa8", "#4a2a8c", "#12042b"],
  "inti-samudra-semesta": ["#000000", "#2a0a54", "#2a0a54", "#070214"],
};

function MiniLandmarks({ zoneId }: { zoneId: string }) {
  switch (zoneId) {
    case "kolam-desa":
      return (
        <g>
          <circle cx="128" cy="46" r="11" fill="#fefbcc" />
          <polygon points="0,62 0,38 30,30 52,44 66,62" fill="#313788" />
          <rect x="6" y="36" width="26" height="26" fill="#a96246" />
          <polygon points="2,38 19,24 36,38" fill="#6b3d22" />
          <rect x="13" y="44" width="7" height="8" fill="#ffd23c" />
          <polygon points="44,62 48,36 58,36 60,62" fill="#4cc9f0" />
          <polygon points="140,62 152,44 186,46 200,62" fill="#313788" />
          <polygon points="162,46 166,24 176,24 179,46" fill="#f4f6ff" />
          <rect x="164" y="32" width="13" height="6" fill="#e83a3a" />
          <rect x="167" y="17" width="8" height="7" fill="#ffd23c" />
          <polygon points="146,58 192,58 184,66 154,66" fill="#7a4a2c" />
          <rect x="158" y="49" width="20" height="9" fill="#f4f6ff" />
          <polygon points="0,120 0,96 26,88 40,104 34,120" fill="#3a3f96" />
          <polygon points="200,120 200,100 176,94 164,110 172,120" fill="#313788" />
          <rect x="30" y="104" width="10" height="10" fill="#e85fd0" />
          <rect x="158" y="108" width="9" height="9" fill="#9b5de5" />
        </g>
      );
    case "sungai-jernih":
      return (
        <g>
          <circle cx="164" cy="24" r="10" fill="#fff7ae" />
          <polygon points="0,62 0,40 44,32 78,46 96,62" fill="#2e7d4f" />
          <polygon points="200,62 200,42 162,34 132,48 118,62" fill="#256b42" />
          {/* rumpun bambu kiri */}
          {[8, 16, 24].map((x) => (
            <g key={x}>
              <rect x={x} y="22" width="4" height="42" fill="#57a639" />
              <polygon points={`${x + 2},22 ${x - 8},34 ${x + 2},36`} fill="#2e9e4f" />
              <polygon points={`${x + 2},28 ${x + 13},38 ${x + 2},40`} fill="#7ee787" />
            </g>
          ))}
          {/* jembatan bambu melengkung */}
          <path d="M34 58 Q100 30 166 58" stroke="#c9a227" strokeWidth="6"
            fill="none" strokeLinecap="round" />
          <path d="M34 50 Q100 22 166 50" stroke="#e3c565" strokeWidth="3.5"
            fill="none" strokeLinecap="round" />
          {[52, 72, 92, 112, 132, 150].map((x, i) => (
            <line key={x} x1={x} y1={52 - Math.sin((i + 1) / 7 * Math.PI) * 13}
              x2={x} y2={60 - Math.sin((i + 1) / 7 * Math.PI) * 13}
              stroke="#8a6d1a" strokeWidth="3" />
          ))}
          {/* kincir air kanan */}
          <g stroke="#8a5a3a" strokeWidth="4" fill="none">
            <circle cx="172" cy="52" r="15" />
            <line x1="172" y1="37" x2="172" y2="67" />
            <line x1="157" y1="52" x2="187" y2="52" />
            <line x1="161" y1="41" x2="183" y2="63" />
            <line x1="183" y1="41" x2="161" y2="63" />
          </g>
          <circle cx="172" cy="52" r="4" fill="#5b3a1a" />
          {/* batu bulat bawah air */}
          <ellipse cx="34" cy="112" rx="24" ry="10" fill="#7d8a8a" />
          <ellipse cx="66" cy="116" rx="18" ry="8" fill="#95a5a5" />
          <ellipse cx="160" cy="113" rx="26" ry="10" fill="#7d8a8a" />
          <path d="M20 92 q30 -6 58 0 M96 100 q34 -6 66 0" stroke="#d9fbff"
            strokeWidth="3" fill="none" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    case "danau-kabut":
      return (
        <g>
          <circle cx="152" cy="26" r="12" fill="#f2ecff" opacity="0.9" />
          <circle cx="147" cy="23" r="10" fill="#c9c2e0" opacity="0.55" />
          <polygon points="0,62 0,44 52,38 84,52 96,62" fill="#4a5570" />
          <polygon points="200,62 200,46 158,40 128,54 116,62" fill="#3d4763" />
          {/* pohon mati kiri */}
          <g stroke="#2e2a33" strokeWidth="5" fill="none" strokeLinecap="round">
            <path d="M30 64 L34 30" />
            <path d="M33 40 L16 26 M34 34 L50 20 M34 46 L52 38" strokeWidth="3.5" />
          </g>
          {/* perahu dayung kanan */}
          <polygon points="128,60 182,60 170,70 140,70" fill="#6b4a33" />
          <rect x="146" y="54" width="20" height="6" fill="#8a5a3a" />
          <line x1="162" y1="54" x2="184" y2="70" stroke="#5b3a1a" strokeWidth="3.5" />
          <circle cx="138" cy="50" r="4" fill="#ffd23c" />
          {/* kabut berlapis */}
          <rect x="0" y="50" width="200" height="7" fill="#e8e4f5" opacity="0.5" />
          <rect x="18" y="40" width="130" height="6" fill="#e8e4f5" opacity="0.35" />
          <rect x="60" y="60" width="140" height="6" fill="#e8e4f5" opacity="0.4" />
          {/* batang tenggelam */}
          <polygon points="18,116 96,100 100,108 26,120" fill="#3a332a" />
          <polygon points="120,118 188,106 190,114 128,120" fill="#2e2a22" />
          <path d="M40 108 L34 96 M66 104 L62 92" stroke="#3a332a" strokeWidth="4"
            strokeLinecap="round" />
        </g>
      );
    case "rawa-bakau":
      return (
        <g>
          <circle cx="36" cy="30" r="11" fill="#ffe9a8" />
          <polygon points="0,62 0,46 60,40 92,54 100,62" fill="#3f5a2e" />
          <polygon points="200,62 200,44 150,38 122,52 112,62" fill="#33502a" />
          {/* pondok panggung kiri */}
          <rect x="10" y="34" width="34" height="20" fill="#8a5a3a" />
          <polygon points="4,36 27,20 50,36" fill="#5b3a1a" />
          <rect x="22" y="41" width="9" height="9" fill="#ffd23c" />
          {[14, 26, 38].map((x) => (
            <line key={x} x1={x} y1="54" x2={x - 3} y2="72" stroke="#4a3220"
              strokeWidth="3.5" />
          ))}
          {/* akar bakau raksasa kanan */}
          <rect x="164" y="18" width="9" height="30" fill="#4a3220" />
          <polygon points="138,26 168,8 198,26 186,34 150,34" fill="#2e6b34" />
          <g stroke="#4a3220" strokeWidth="4" fill="none" strokeLinecap="round">
            <path d="M168 46 Q150 58 142 72 M168 46 Q168 60 166 74 M168 46 Q186 58 194 72" />
          </g>
          {/* kunang-kunang */}
          {[[70, 44], [96, 36], [118, 50], [84, 56], [132, 40]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#eaff8a" />
          ))}
          {/* jalinan akar bawah air */}
          <g stroke="#2c2118" strokeWidth="4" fill="none" strokeLinecap="round">
            <path d="M8 82 Q30 98 26 118 M34 82 Q44 100 58 114 M170 82 Q156 100 160 118 M192 82 Q182 102 168 114" />
          </g>
          <ellipse cx="100" cy="118" rx="70" ry="8" fill="#14291c" />
        </g>
      );
    case "pantai-karang":
      return (
        <g>
          <circle cx="142" cy="22" r="11" fill="#fff7ae" />
          {/* kelapa miring kiri */}
          <path d="M26 64 Q20 40 34 24" stroke="#8a5a3a" strokeWidth="6"
            fill="none" strokeLinecap="round" />
          <g stroke="#1d9e57" strokeWidth="5" fill="none" strokeLinecap="round">
            <path d="M34 24 Q16 12 4 20 M34 24 Q30 6 18 2 M34 24 Q48 8 60 14 M34 24 Q54 20 62 30" />
          </g>
          <circle cx="30" cy="28" r="4" fill="#6b4a22" />
          <circle cx="39" cy="29" r="4" fill="#6b4a22" />
          {/* kapal layar tengah */}
          <polygon points="84,58 118,58 110,66 92,66" fill="#7a4a2c" />
          <line x1="101" y1="58" x2="101" y2="28" stroke="#5b3a1a" strokeWidth="3" />
          <polygon points="103,30 103,54 120,54" fill="#ffffff" />
          <polygon points="99,34 99,54 86,54" fill="#ffd9c4" />
          {/* gazebo kanan */}
          <polygon points="150,62 196,62 188,72 158,72" fill="#8a7a66" />
          {[158, 182].map((x) => (
            <rect key={x} x={x} y="42" width="5" height="20" fill="#a96246" />
          ))}
          <polygon points="148,44 173,28 198,44" fill="#c95f2e" />
          <rect x="156" y="52" width="34" height="5" fill="#8a5a3a" />
          {/* camar */}
          <path d="M66 22 q6 -5 12 0 q6 -5 12 0" stroke="#ffffff"
            strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* terumbu warna-warni */}
          <polygon points="0,120 0,100 30,94 44,108 38,120" fill="#7a5fa8" />
          <polygon points="200,120 200,102 172,96 158,110 166,120" fill="#5f4a96" />
          <rect x="18" y="102" width="11" height="11" fill="#ff6b9d" />
          <rect x="160" y="106" width="10" height="10" fill="#ffb703" />
          <rect x="88" y="112" width="9" height="9" fill="#06d6a0" />
          <ellipse cx="100" cy="119" rx="62" ry="7" fill="#e8d8a8" />
        </g>
      );
    case "laut-dalam":
      return (
        <g>
          {[[24, 16], [58, 10], [96, 20], [130, 12], [176, 18], [76, 30]].map(
            ([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#dbeafe" />
            ))}
          <circle cx="36" cy="28" r="9" fill="#e0e7ff" opacity="0.9" />
          {/* rig tua kanan */}
          <g stroke="#0b1026" strokeWidth="4" strokeLinecap="round">
            <line x1="150" y1="62" x2="158" y2="30" />
            <line x1="186" y1="62" x2="178" y2="30" />
            <line x1="146" y1="30" x2="192" y2="30" />
            <line x1="152" y1="48" x2="184" y2="48" />
            <line x1="168" y1="30" x2="168" y2="16" />
          </g>
          <rect x="140" y="58" width="58" height="6" fill="#0b1026" />
          <circle cx="168" cy="14" r="3.5" fill="#ff5d5d" />
          <rect x="156" y="36" width="24" height="10" fill="#1b2a4a" />
          <rect x="162" y="39" width="5" height="5" fill="#ffd23c" />
          {/* pelampung suar */}
          <polygon points="104,58 124,58 119,68 109,68" fill="#e83a3a" />
          <rect x="110" y="46" width="8" height="12" fill="#f4f6ff" />
          <circle cx="114" cy="43" r="5" fill="#ffd23c" />
          {/* palung + ubur bercahaya */}
          <polygon points="0,120 0,84 52,96 84,120" fill="#0a1830" />
          <polygon points="200,120 200,84 148,96 116,120" fill="#081426" />
          <polygon points="84,120 100,104 116,120" fill="#01040c" />
          {[[44, 96], [158, 100]].map(([x = 0, y = 0]) => (
            <g key={`${x}-${y}`}>
              <path d={`M${x - 9} ${y} a9 8 0 0 1 18 0 z`} fill="#67e8f9" opacity="0.85" />
              <path d={`M${x - 5} ${y + 2} q2 8 -1 13 M${x} ${y + 2} q2 8 -1 13 M${x + 5} ${y + 2} q2 8 -1 13`}
                stroke="#67e8f9" strokeWidth="2.4" fill="none" opacity="0.8" />
            </g>
          ))}
          {[[70, 90], [128, 92], [96, 100], [180, 88]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill="#a5f3fc" />
          ))}
        </g>
      );
    case "palung-kristal":
      return (
        <g>
          {/* gugus kristal kiri + menara kristal kanan */}
          <polygon points="2,62 14,26 28,62" fill="#c026d3" />
          <polygon points="14,26 28,62 20,62" fill="#7e22ce" />
          <polygon points="24,62 38,36 50,62" fill="#67e8f9" />
          <polygon points="146,62 166,8 188,62" fill="#d946ef" />
          <polygon points="166,8 188,62 174,62" fill="#a21caf" />
          <polygon points="128,62 142,34 154,62" fill="#a855f7" />
          <polygon points="182,62 194,38 200,62" fill="#67e8f9" />
          <line x1="166" y1="10" x2="174" y2="62" stroke="#ffffff"
            strokeWidth="2.5" opacity="0.7" />
          {[[70, 22], [104, 36], [52, 44]].map(([x = 0, y = 0]) => (
            <polygon key={`${x}-${y}`}
              points={`${x},${y - 7} ${x + 2},${y - 2} ${x + 7},${y} ${x + 2},${y + 2} ${x},${y + 7} ${x - 2},${y + 2} ${x - 7},${y} ${x - 2},${y - 2}`}
              fill="#ffffff" opacity="0.9" />
          ))}
          {/* dasar permata */}
          <polygon points="0,120 0,96 30,88 44,106 36,120" fill="#3b1470" />
          <polygon points="200,120 200,96 170,88 156,106 164,120" fill="#2e1065" />
          <polygon points="14,112 30,86 44,112" fill="#e879f9" />
          <polygon points="158,112 174,82 190,112" fill="#c026d3" />
          <polygon points="84,114 100,104 116,114 100,120" fill="#67e8f9" />
        </g>
      );
    case "samudra-bintang":
      return (
        <g>
          {[[24, 14], [58, 26], [96, 12], [130, 30], [180, 16]].map(
            ([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#dbeafe" />
            ))}
          {/* planet bercincin kanan */}
          <ellipse cx="158" cy="34" rx="40" ry="9" fill="none"
            stroke="#c9b8ff" strokeWidth="4" transform="rotate(-14 158 34)" />
          <circle cx="158" cy="30" r="19" fill="#8b7fd4" />
          <path d="M139 30 a19 19 0 0 1 38 0 z" fill="#a99ae0" />
          {/* observatorium apung kiri */}
          <polygon points="8,58 62,58 46,74 24,74" fill="#232c52" />
          <rect x="20" y="42" width="30" height="17" fill="#2b3560" />
          <path d="M17 43 a18 15 0 0 1 36 0 z" fill="#aab4d8" />
          <g transform="rotate(-32 44 36)">
            <rect x="34" y="31" width="30" height="7" rx="3" fill="#c9d2f2" />
          </g>
          <rect x="28" y="48" width="6" height="7" fill="#ffd23c" />
          {/* bintang jatuh */}
          <line x1="86" y1="40" x2="116" y2="26" stroke="#ffffff"
            strokeWidth="3" strokeLinecap="round" />
          <circle cx="84" cy="41" r="3" fill="#ffffff" />
          {/* rasi bintang bawah air */}
          <polyline points="26,92 48,84 68,94 58,108 36,106 26,92"
            stroke="#a5f3fc" strokeWidth="2" fill="none" opacity="0.85" />
          <polyline points="134,96 154,86 176,98 164,112 144,110 134,96"
            stroke="#f0abfc" strokeWidth="2" fill="none" opacity="0.85" />
          {[[26, 92], [48, 84], [68, 94], [58, 108], [36, 106],
            [134, 96], [154, 86], [176, 98], [164, 112], [144, 110]].map(
            ([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#ffffff" />
            ))}
        </g>
      );
    case "sungai-bawah-tanah":
      return (
        <g>
          {/* langit-langit + stalaktit */}
          <polygon points="0,0 200,0 200,20 150,12 100,22 50,12 0,20" fill="#0b2422" />
          {[[24, 14, 34], [64, 18, 46], [108, 14, 30], [148, 18, 42], [184, 14, 32]].map(
            ([x = 0, y = 0, h = 0], i) => (
              <polygon key={i} points={`${x - 9},${y} ${x + 9},${y} ${x},${y + h}`}
                fill={i % 2 ? "#1c4a3a" : "#245847"} />
            ))}
          {/* obor kiri */}
          <circle cx="34" cy="46" r="17" fill="#ffb26b" opacity="0.45" />
          <rect x="31" y="48" width="6" height="16" fill="#5b3a1a" />
          <polygon points="34,28 42,46 26,46" fill="#ff7a3c" />
          <polygon points="34,36 39,46 29,46" fill="#ffd23c" />
          {/* mulut terowongan + rel kanan */}
          <path d="M146 62 L146 42 a24 24 0 0 1 48 0 L194 62 Z" fill="#04120f" />
          <path d="M146 62 L146 42 a24 24 0 0 1 48 0 L194 62" fill="none"
            stroke="#4a3220" strokeWidth="5" />
          <path d="M154 62 L138 78 M186 62 L172 78" stroke="#aab4d8" strokeWidth="3" />
          <polygon points="150,58 176,58 170,70 156,70" fill="#5b3a1a" />
          <polygon points="158,58 164,46 170,58" fill="#2ec4b6" />
          {/* tetes + gema riak */}
          <path d="M108 44 q4 7 0 10 q-4 -3 0 -10" fill="#a5f3fc" />
          <ellipse cx="108" cy="68" rx="14" ry="3.5" fill="none"
            stroke="#7ef0c1" strokeWidth="2" />
          {/* jamur menyala bawah air */}
          {[[30, 108, "#2ec4b6"], [62, 114, "#f0abfc"],
            [150, 110, "#7ef0c1"], [178, 104, "#2ec4b6"]].map(
            ([x, y, color], i) => (
              <g key={i}>
                <rect x={Number(x) - 2.5} y={Number(y) - 9} width="5" height="10"
                  fill="#e8e4d8" />
                <path d={`M${Number(x) - 11} ${Number(y) - 8} a11 9 0 0 1 22 0 z`}
                  fill={String(color)} />
              </g>
            ))}
          <polygon points="0,120 0,104 36,98 50,120" fill="#0d2e28" />
          <polygon points="200,120 200,104 164,98 150,120" fill="#0a2622" />
        </g>
      );
    case "danau-obsidian":
      return (
        <g>
          <circle cx="162" cy="24" r="13" fill="#e0aaff" />
          <circle cx="162" cy="24" r="13" fill="none" stroke="#ffffff"
            strokeWidth="2" opacity="0.7" />
          {/* pilar obsidian kiri-kanan */}
          <polygon points="0,62 16,18 34,62" fill="#170b24" />
          <polygon points="16,18 34,62 24,62" fill="#2c1745" />
          <polygon points="30,62 44,32 56,62" fill="#170b24" />
          <polygon points="140,62 158,24 178,62" fill="#170b24" />
          <polygon points="158,24 178,62 166,62" fill="#2c1745" />
          <polygon points="176,62 190,38 200,62" fill="#170b24" />
          <polyline points="14,44 20,34 16,26" stroke="#ff7a3c"
            strokeWidth="2.5" fill="none" />
          <polyline points="156,48 164,38 160,30" stroke="#ff7a3c"
            strokeWidth="2.5" fill="none" />
          {/* pantulan cermin tajam */}
          <polygon points="162,64 152,92 172,92" fill="#e0aaff" opacity="0.45" />
          <polygon points="8,64 20,88 30,64" fill="#3b1d4d" opacity="0.7" />
          <polygon points="148,64 160,90 172,64" fill="#3b1d4d" opacity="0.7" />
          {/* dasar pecahan + retakan menyala */}
          <polygon points="0,120 0,98 32,92 46,120" fill="#12081f" />
          <polygon points="200,120 200,98 168,92 154,120" fill="#0d0618" />
          <polyline points="52,114 84,106 108,115 140,107" stroke="#ff7a3c"
            strokeWidth="3" fill="none" strokeLinecap="round" />
          {[[70, 96], [122, 100], [96, 88]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#ffb26b" />
          ))}
        </g>
      );
    case "laut-awan":
      return (
        <g>
          <circle cx="164" cy="22" r="12" fill="#fff3b0" />
          {/* pulau melayang kiri */}
          <polygon points="8,52 66,52 46,76 28,76" fill="#7a6a58" />
          <ellipse cx="37" cy="52" rx="31" ry="8" fill="#3fae5a" />
          <rect x="32" y="34" width="6" height="16" fill="#6b3d22" />
          <polygon points="20,38 35,22 50,38 44,44 26,44" fill="#2e9e4f" />
          {/* balon udara kanan */}
          <ellipse cx="158" cy="46" rx="17" ry="20" fill="#e83a3a" />
          <path d="M158 26 a17 20 0 0 1 0 40 a11 20 0 0 1 0 -40" fill="#ffd23c" />
          <rect x="150" y="70" width="16" height="11" rx="2" fill="#8a5a3a" />
          <path d="M148 62 L152 70 M168 62 L164 70" stroke="#5b3a1a" strokeWidth="2.5" />
          {/* burung besar */}
          <ellipse cx="104" cy="36" rx="13" ry="6" fill="#ffffff" />
          <path d="M96 34 Q76 20 58 28 Q80 38 94 40 Z" fill="#dbeafe" />
          <path d="M112 34 Q132 22 148 30 Q128 40 114 40 Z" fill="#eaf7ff" />
          <polygon points="116,34 126,37 116,40" fill="#ffb703" />
          {/* awan sebagai air + pulau kecil bawah */}
          {[16, 62, 108, 154].map((x, i) => (
            <g key={x} fill="#ffffff" opacity={0.95 - (i % 2) * 0.15}>
              <ellipse cx={x + 18} cy="66" rx="24" ry="10" />
              <ellipse cx={x + 34} cy="60" rx="17" ry="9" />
            </g>
          ))}
          <polygon points="18,104 58,104 44,120 30,120" fill="#7a6a58" />
          <ellipse cx="38" cy="104" rx="22" ry="6" fill="#3fae5a" />
          <polygon points="146,108 184,108 172,120 156,120" fill="#7a6a58" />
          <ellipse cx="165" cy="108" rx="21" ry="6" fill="#3fae5a" />
          {[70, 120].map((x) => (
            <g key={x} fill="#ffffff" opacity="0.9">
              <ellipse cx={x + 14} cy="96" rx="20" ry="8" />
              <ellipse cx={x + 28} cy="91" rx="14" ry="7" />
            </g>
          ))}
        </g>
      );
    case "kepulauan-kabut-abadi":
      return (
        <g>
          {/* pulau berbatu + mercusuar mati miring, lampu redup */}
          <polygon points="0,62 0,44 52,38 84,52 96,62" fill="#33565a" />
          <polygon points="104,62 140,44 200,50 200,62" fill="#2a4a4e" />
          <g transform="rotate(4 162 54)">
            <polygon points="150,54 156,20 168,20 172,54" fill="#c8cfc8" />
            <rect x="153" y="32" width="17" height="7" fill="#8a4a42" />
            <rect x="157" y="12" width="10" height="8" fill="#5a6a5e" />
            <circle cx="162" cy="16" r="2.6" fill="#e8e0a8" opacity="0.8" />
          </g>
          <polygon points="24,52 34,32 44,52" fill="#24444a" />
          <polygon points="52,54 62,36 72,54" fill="#24444a" />
          {/* pita kabut berlapis */}
          <rect x="0" y="42" width="200" height="7" fill="#e8f4f2" opacity="0.5" />
          <rect x="24" y="54" width="150" height="6" fill="#e8f4f2" opacity="0.42" />
          <rect x="0" y="64" width="200" height="6" fill="#e8f4f2" opacity="0.36" />
          {/* bangkai kapal bawah air */}
          <g transform="rotate(-8 70 106)">
            <polygon points="18,102 122,102 104,118 36,118" fill="#3a332a" />
            <rect x="40" y="92" width="26" height="11" fill="#463b30" />
            <line x1="96" y1="102" x2="106" y2="76" stroke="#55483a" strokeWidth="4" />
            {[48, 70, 92].map((x) => (
              <circle key={x} cx={x} cy="111" r="3.6" fill="#0b2b33"
                stroke="#84a98c" strokeWidth="1.6" />
            ))}
          </g>
          <polygon points="200,120 200,102 168,96 154,112 162,120" fill="#0e2c34" />
        </g>
      );
    case "palung-matahari":
      return (
        <g>
          <circle cx="100" cy="36" r="21" fill="#ffd166" />
          <circle cx="100" cy="36" r="21" fill="none" stroke="#fff3b0"
            strokeWidth="2.5" opacity="0.8" />
          {/* gunung berapi kiri */}
          <polygon points="0,62 22,24 38,18 56,32 72,62" fill="#431407" />
          <ellipse cx="38" cy="26" rx="11" ry="4.5" fill="#ff6d00" />
          <path d="M32 30 q-5 16 -2 30 M46 30 q6 15 3 28" stroke="#ff6d00"
            strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <ellipse cx="38" cy="13" rx="13" ry="6" fill="#5c2a1a" opacity="0.85" />
          {/* stasiun logam kanan */}
          <rect x="146" y="38" width="42" height="24" fill="#3a3f4a" />
          <polygon points="142,39 167,26 192,39" fill="#2c3038" />
          <line x1="167" y1="26" x2="167" y2="12" stroke="#565d6e" strokeWidth="3" />
          <circle cx="167" cy="10" r="3.2" fill="#ff5d5d" />
          {[152, 166, 180].map((x) => (
            <rect key={x} x={x} y="45" width="8" height="8" fill="#ffd166" />
          ))}
          {/* retakan lava bawah air */}
          <polygon points="0,120 0,100 34,94 48,120" fill="#1c0a00" />
          <polygon points="200,120 200,100 166,94 152,120" fill="#160800" />
          <polyline points="44,114 76,106 104,115 132,107 158,114"
            stroke="#ff6d00" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {[[70, 96], [122, 100], [96, 90]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#ffb26b" />
          ))}
        </g>
      );
    case "samudra-cermin":
      return (
        <g>
          {[[30, 14], [66, 24], [134, 24], [170, 14]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#dbeafe" />
          ))}
          {/* pecahan cermin simetris */}
          <polygon points="2,62 24,30 42,62" fill="#8fb8cc" />
          <polygon points="198,62 176,30 158,62" fill="#8fb8cc" />
          <polygon points="24,30 42,62 32,62" fill="#5f8aa3" />
          <polygon points="176,30 158,62 168,62" fill="#5f8aa3" />
          {/* gerbang cermin tengah */}
          <rect x="74" y="30" width="11" height="32" fill="#cfe8f2" />
          <rect x="115" y="30" width="11" height="32" fill="#cfe8f2" />
          <path d="M68 32 a32 27 0 0 1 64 0 l-9 0 a23 20 0 0 0 -46 0 Z"
            fill="#e8f4ff" />
          <polygon points="88,22 102,38 94,62 85,62 85,32" fill="#ffffff" opacity="0.45" />
          <circle cx="100" cy="14" r="6" fill="#e0fbfc" />
          {/* pantulan terbalik bawah air */}
          <g opacity="0.55">
            <rect x="78" y="68" width="9" height="26" fill="#8fb8cc" />
            <rect x="113" y="68" width="9" height="26" fill="#8fb8cc" />
            <path d="M74 96 a26 20 0 0 0 52 0 l-8 0 a18 14 0 0 1 -36 0 Z"
              fill="#bfe3ff" />
          </g>
          <polygon points="8,114 24,92 40,114" fill="#5f8aa3" />
          <polygon points="160,114 176,92 192,114" fill="#5f8aa3" />
        </g>
      );
    case "gerbang-akhir-langit":
      return (
        <g>
          {[[26, 14], [60, 26], [186, 16]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#dbeafe" />
          ))}
          {/* tangga langit kiri */}
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={6 + i * 15} y={56 - i * 8} width="24" height="6" rx="2"
                fill="#4a2a8c" />
              <rect x={6 + i * 15} y={56 - i * 8} width="24" height="2.4"
                fill="#ffd23c" />
            </g>
          ))}
          {/* gerbang raksasa kanan + cincin cahaya */}
          <rect x="118" y="28" width="13" height="34" fill="#2a1460" />
          <rect x="165" y="28" width="13" height="34" fill="#2a1460" />
          <rect x="118" y="28" width="4" height="34" fill="#ffd23c" />
          <path d="M112 30 a36 30 0 0 1 72 0 l-10 0 a26 22 0 0 0 -52 0 Z"
            fill="#3b1d6e" />
          <path d="M112 30 a36 30 0 0 1 72 0" fill="none"
            stroke="#ffd23c" strokeWidth="3" />
          <path d="M132 30 a16 14 0 0 1 32 0 l0 32 -32 0 Z"
            fill="#ffe9a8" opacity="0.6" />
          <circle cx="148" cy="42" r="13" fill="none" stroke="#ffe9a8"
            strokeWidth="3.5" strokeDasharray="9 6" />
          <circle cx="148" cy="42" r="4.5" fill="#fff7d6" />
          <circle cx="124" cy="20" r="3.4" fill="#ffd23c" />
          <circle cx="172" cy="20" r="3.4" fill="#ffd23c" />
          {/* reruntuhan pilar bawah air */}
          {[[30, 108, 26, -6], [168, 110, 30, 5]].map(
            ([x = 0, y = 0, h = 0, tilt = 0], i) => (
              <g key={i} transform={`rotate(${tilt} ${x} ${y})`}>
                <rect x={x - 8} y={y - h} width="16" height={h} fill="#2a1460" />
                <rect x={x - 12} y={y - h - 7} width="24" height="8" fill="#3b1d6e" />
                <line x1={x - 3} y1={y - h} x2={x - 3} y2={y}
                  stroke="#ffd23c" strokeWidth="2" opacity="0.6" />
              </g>
            ))}
          <rect x="76" y="112" width="52" height="9" rx="3" fill="#241058"
            transform="rotate(-4 102 116)" />
        </g>
      );
    case "inti-samudra-semesta":
      return (
        <g>
          {[[22, 14], [54, 28], [150, 20], [182, 34], [36, 44]].map(
            ([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#dbeafe" />
            ))}
          <ellipse cx="34" cy="40" rx="34" ry="16" fill="#4361ee" opacity="0.3" />
          <ellipse cx="170" cy="38" rx="32" ry="15" fill="#7209b7" opacity="0.35" />
          {/* jantung samudra raksasa */}
          <path d="M100 62 C76 46 66 34 66 24 C66 13 76 8 87 11
                   C94 13 98 17 100 21 C102 17 106 13 113 11
                   C124 8 134 13 134 24 C134 34 124 46 100 62 Z"
            fill="#c9184a" />
          <path d="M100 62 C76 46 66 34 66 24 C66 13 76 8 87 11
                   C94 13 98 17 100 21 L100 62 Z" fill="#f72585" />
          <ellipse cx="84" cy="26" rx="8" ry="12" fill="#ff8fab" opacity="0.8"
            transform="rotate(-18 84 26)" />
          <path d="M100 28 q-6 14 0 28 M100 38 q-12 8 -20 5 M100 38 q12 8 20 5"
            stroke="#ffe0ec" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse cx="100" cy="38" rx="56" ry="17" fill="none"
            stroke="#c77dff" strokeWidth="2.6" strokeDasharray="9 7" opacity="0.85" />
          {/* pusaran galaksi bawah air */}
          {[64, 48, 33, 19].map((rx, i) => (
            <ellipse key={rx} cx="100" cy="102" rx={rx} ry={rx * 0.3}
              fill="none"
              stroke={["#4361ee", "#7209b7", "#f72585", "#ff8fab"][i]}
              strokeWidth={5 - i} strokeDasharray={`${rx * 0.9} ${rx * 0.45}`}
              opacity={0.8 - i * 0.08} />
          ))}
          <ellipse cx="100" cy="102" rx="13" ry="5" fill="#fff0f6" />
          <ellipse cx="100" cy="102" rx="7" ry="3" fill="#f72585" />
        </g>
      );
    default:
      return null;
  }
}

export function ZoneMiniScene({ zoneId, className = "" }: {
  zoneId: string;
  className?: string;
}) {
  const palette = MINI_PALETTE[zoneId];
  if (!palette) return null;
  const [skyTop, skyBottom, surface, deep] = palette;
  const gid = `mini-${zoneId}`;
  return (
    <svg className={className} viewBox="0 0 200 120"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${gid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
        <linearGradient id={`${gid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={surface} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="64" fill={`url(#${gid}-sky)`} />
      <rect x="0" y="62" width="200" height="58" fill={`url(#${gid}-sea)`} />
      <MiniLandmarks zoneId={zoneId} />
      <rect x="0" y="77" width="200" height="2.5" fill="#eaf7ff" opacity="0.75" />
      {/* V6 tekstur mini: kabut biru latar, pantulan terpecah,
          bintik dasar tepi; tengah tetap lega */}
      <rect x="0" y="34" width="200" height="30" fill="#a8c4f0" opacity="0.14" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} fill="#ffffff" opacity={0.5 - i * 0.09}>
          <rect x={86 - i * 6} y={66 + i * 5} width={16 + i * 4} height="2.4" rx="1.2" />
          <rect x={108 + i * 3} y={67 + i * 5} width={12 + i * 3} height="2.4" rx="1.2" />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={`sp${i}`} x={i % 2 ? 168 + (i * 7) % 26 : (i * 11) % 30}
          y={96 + ((i * 13) % 18)} width="6" height="4"
          fill="#ffffff" opacity="0.3" />
      ))}
      {/* dua ikan kecil penanda bawah air */}
      <g fill="#ffffff" opacity="0.85">
        <polygon points="72,94 84,90 84,98" />
        <ellipse cx="90" cy="94" rx="8" ry="4.5" />
        <polygon points="128,104 118,100 118,108" />
        <ellipse cx="112" cy="104" rx="7" ry="4" />
      </g>
    </svg>
  );
}
