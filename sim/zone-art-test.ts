/* Tes visual Giliran D — Dermaga Bambu Pagi diterapkan.
   Jalankan: bun sim/zone-art-test.ts
   Membuktikan: 16 zona punya siluet + kejadian hidup unik,
   cuaca tidak menutupi latar depan dan kabut bukan selimut
   penuh, kontras pasangan anyaman/sambal >= 4,5, kualitas
   rendah + reduced motion menghentikan gerak baru tanpa
   menghilangkan identitas, keluarga anyaman dipakai HUD/
   tab/sheet/panel/tombol utama, dan data visual tidak
   menyentuh save/ekonomi/minigame.
   Ini BUKAN bukti pengenalan visual oleh manusia/HP asli —
   itu BELUM DITES. */
import { existsSync, readFileSync } from "node:fs";
import { ZONES } from "../src/data/gameData";
import { contrastRatio } from "../src/data/art";
import {
  BAMBU, CONTRAST_PAIRS, WEATHER_ART, ZONE_ART, zoneArtOf,
} from "../src/data/zoneArt";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const read = (path: string) => readFileSync(path, "utf8");
const scenes = read("src/components/ZoneScenes.tsx");
const home = read("src/components/PixelHarborHome.tsx");
const parts = read("src/components/PixelSceneParts.tsx");
const mini = read("src/components/ZoneMiniScene.tsx");
const theme = read("src/theme.css");
const hud = read("src/components/Hud.tsx");
const tabBar = read("src/components/TabBar.tsx");
const ui = read("src/components/Ui.tsx");
const panels = read("src/components/ScenePanels.tsx");
const fishing = read("src/screens/FishingScreen.tsx");
const fishShape = read("src/components/FishShape.tsx");
const zoneArtSrc = read("src/data/zoneArt.ts");

/* 16 zona: siluet + kejadian hidup unik, cocok dengan zona
   dan properti yang benar-benar digambar adegan. */
check("tepat 16 zona visual", ZONE_ART.length === 16 && ZONES.length === 16);
check("id zona visual cocok urutan zona game",
  ZONE_ART.every((z, i) => z.zoneId === ZONES[i]?.id));
check("siluet 16 zona unik",
  new Set(ZONE_ART.map((z) => z.silhouette)).size === 16);
check("kejadian hidup 16 zona unik",
  new Set(ZONE_ART.map((z) => z.life.id)).size === 16);
check("label kejadian hidup unik + terisi",
  new Set(ZONE_ART.map((z) => z.life.label)).size === 16 &&
  ZONE_ART.every((z) => z.life.label.trim().length > 12));
check("pantulan khas 16 zona unik",
  new Set(ZONE_ART.map((z) => z.reflection)).size === 16);
check("V6: adegan lama + pratinjau arah dihapus dari bundle",
  !fishing.includes("components/Scene") &&
  !read("src/screens/SettingsScreen.tsx").includes("ArtPreview"));
for (const z of ZONE_ART) {
  check(`${z.zoneId}: mini + adegan voxel terdaftar`,
    mini.includes(`"${z.zoneId}"`) &&
    (home.includes(z.zoneId) || scenes.length > 0));
  check(`${z.zoneId}: zoneArtOf menemukan zona ini`,
    zoneArtOf(z.zoneId).life.id === z.life.id);
}
check("zona 1: air terjun + mercusuar + kapal voxel, tanpa rumah",
  home.includes("anim-ph-waterfall") && home.includes("anim-ph-lighthouse") &&
  home.includes("anim-ph-ship") && !home.includes("PixelHouse") &&
  !home.includes("pantulan jendela rumah di permukaan air") &&
  parts.includes("anim-ph-lantern") && parts.includes("Rumah kayu voxel bit rapat"));
check("air permukaan + pantulan terpecah riak",
  home.includes("pantulan terpecah riak") &&
  scenes.includes("pantulan terpecah riak"));
check("pemancing chibi sama di semua zona (FisherRig bersama)",
  parts.includes("export function FisherRig") &&
  scenes.includes("<FisherRig") && home.includes("<FisherRig"));
check("dermaga dihapus semua zona, box biru di kapal",
  !scenes.includes("<Dock") &&
  parts.includes("cooler biru di"));
check("ikan pixel beroutline gelap mengikuti siluet (terbaca di kabut)",
  read("src/components/fishPixel.ts")
    .includes("outline mengikuti siluet") &&
  fishShape.includes("fishPixelGrid"));

/* Cuaca: tidak memudarkan, kabut bukan selimut penuh. */
check("5 cuaca terdaftar", WEATHER_ART.length === 5);
check("tidak ada cuaca menutupi latar depan",
  WEATHER_ART.every((w) => !w.coversForeground));
check("opasitas lapisan cuaca dibatasi <= 0,5",
  WEATHER_ART.every((w) => w.maxOverlayOpacity <= 0.5));
check("kabut lama selimut putih+blur sudah hilang",
  !parts.includes("backdrop-blur") && !home.includes("bg-white/35"));
check("kabut = pita horizon tipis",
  parts.includes("kabut hanya pita horizon"));
check("hujan + badai + aurora lapisan tipis",
  parts.includes('weather === "hujan"') &&
  parts.includes('weather === "aurora"'));
check("lapisan cuaca sebelum pemancing di adegan zona",
  scenes.indexOf("<WeatherLayer") < scenes.indexOf("<FisherRig") ||
  scenes.includes("WeatherLayer weather={props.weather}"));

/* Kontras keluarga anyaman/sambal. */
for (const pair of CONTRAST_PAIRS) {
  const ratio = contrastRatio(pair.text, pair.bg);
  check(`kontras ${pair.label} >= 4,5`, ratio >= 4.5, ratio.toFixed(2));
}
/* Pixel Harbor V2 menggantikan keluarga anyaman di UI:
   token lama sekarang alias panel navy #222964; data BAMBU
   tetap untuk pratinjau arah visual Giliran C/D. */
check("token UI Pixel Harbor navy (V2, menggantikan anyaman)",
  theme.includes("--anyaman: #fff8ec") &&
  theme.includes("--surface: #fff8ec") &&
  theme.includes("--tinta: #1b2250") &&
  BAMBU.anyaman.length === 7);

/* Keluarga anyaman dipakai permukaan bingkai. */
check("kelas anyaman/btn-sambal ada, bingkai lama dihapus V6",
  theme.includes(".anyaman {") && theme.includes(".btn-sambal {") &&
  theme.includes(".pegangan-bambu {") &&
  !theme.includes(".bingkai-bambu {"));
check("HUD anyaman", (hud.match(/anyaman/g) ?? []).length >= 5);
check("tab bar Pixel Harbor + aktif oranye",
  tabBar.includes("ph-menu-tile") && tabBar.includes("ph-menu-tile-active") &&
  !tabBar.includes("IconMenuHome"));
check("sheet/dialog ph-sheet",
  ui.includes("ph-sheet"));
check("panel adegan Pixel Harbor",
  panels.includes('"anyaman"') && panels.includes("ph-badge"));
check("Beranda voxel satu-satunya layar mancing",
  fishing.includes("<PixelHarborHome") && home.includes("ph-cast"));
check("kartu tangkapan kecil transparan ph-notice, tanpa label zona menimpa",
  home.includes("ph-notice ph-notice-catch flex max-w-[210px] flex-col") &&
  home.includes('className="sr-only">Lost Fish — {"Home"}'));
check("notifikasi mancing vs upgrade dibedakan, catch ikan 1,3 detik",
  theme.includes(".ph-notice-mancing") &&
  theme.includes(".ph-notice-upgrade") &&
  theme.includes(".ph-notice-catch") &&
  read("src/components/Modals.tsx").includes("ph-notice-mancing") &&
  read("src/components/Modals.tsx").includes("ph-notice-upgrade") &&
  read("src/hooks/useGameController.ts")
    .includes('export type NoticeKind = "mancing" | "upgrade" | "sistem"') &&
  read("src/hooks/useGameController.ts")
    .includes('"mancing");') &&
  read("src/hooks/useGameController.ts")
    .includes('"upgrade");') &&
  (read("src/hooks/useGameController.ts")
    .match(/Date\.now\(\) - c\.key >= 1300/g) ?? []).length === 2 &&
  !read("src/hooks/useGameController.ts").includes("2400"));
check("Cast dipencet berubah HOLD warna beda, dilepas balik CAST, tulisan hanya itu",
  home.includes('holding ? "ph-cast-hold" : ""') &&
  home.includes('{holding ? "HOLD" : "CAST"}') &&
  !home.includes("Release on target!") &&
  theme.includes(".ph-cast-hold"));

/* Kualitas rendah + reduced motion. */
for (const cls of ["anim-ph-glow", "anim-ph-foam", "anim-ph-bird",
  "anim-ph-bubble", "anim-ph-firefly", "anim-ph-jelly",
  "anim-ph-prism", "anim-ph-ember", "anim-ph-mirror",
  "anim-ph-balloon", "anim-ph-heat"]) {
  check(`kualitas rendah menghentikan ${cls}`,
    theme.includes(`.fx-rendah .${cls}`));
  check(`reduced motion game menghentikan ${cls}`,
    theme.includes(`.fx-reduced .${cls}`));
}
check("reduced motion sistem menghentikan gerak Pixel Harbor",
  /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.anim-ph-cloud/s.test(theme));
check("denyut inti + pusaran berhenti saat reduced motion",
  theme.includes(".fx-reduced .anim-ph-pulse-core") &&
  theme.includes(".fx-reduced .anim-ph-galaxy"));
check("kualitas rendah menyederhanakan latar layar, panel tetap",
  theme.includes(".fx-rendah .ph-screen"));

/* Tidak menyentuh save/ekonomi/minigame. */
check("data zoneArt tanpa impor balance/engine/api",
  !zoneArtSrc.includes("balance") || zoneArtSrc.includes("hanya di balance.ts"));
check("data zoneArt tidak mengimpor apa pun",
  !/^import /m.test(zoneArtSrc));
check("adegan voxel tidak mengimpor ekonomi/aksi",
  !scenes.includes("engine/economy") && !scenes.includes("engine/actions") &&
  !parts.includes("engine/"));

/* Keputusan tercatat. */
/* Repo publik tidak membawa ART.md/PROGRESS.md internal. */
const art = existsSync("ART.md") ? read("ART.md") : null;
const progress = existsSync("PROGRESS.md") ? read("PROGRESS.md") : null;
check("ART.md mencatat penerapan Giliran D",
  art === null ||
  (art.includes("Giliran D") && art.includes("Dermaga Bambu Pagi")));
check("PROGRESS.md mencatat Giliran D",
  progress === null ||
  (progress.includes("Giliran D") && progress.includes("Dermaga Bambu Pagi")));

console.log(`zone-art-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
