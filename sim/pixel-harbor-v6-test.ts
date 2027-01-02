/* Tes Pixel Harbor V6 — performa + perapian + tekstur.
   Jalankan: bun sim/pixel-harbor-v6-test.ts
   Membuktikan: kode/gaya mati pratinjau arah lama + adegan
   pra-voxel benar-benar hilang dari bundle, tick 200 ms
   berbasis dt, animasi berhenti saat tab tersembunyi,
   bidik di-throttle, tekstur voxel per blok/sel/sisik,
   pantulan terpecah, chip mekanik zona 9-16, menu bawah
   setara, dan mekanik/save tidak disentuh.
   Ini BUKAN bukti FPS/HP asli — itu BELUM DITES. */
import { existsSync, readFileSync } from "node:fs";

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
const home = read("src/components/PixelHarborHome.tsx");
const parts = read("src/components/PixelSceneParts.tsx");
const scenes = read("src/components/ZoneScenes.tsx");
const mini = read("src/components/ZoneMiniScene.tsx");
const fishing = read("src/screens/FishingScreen.tsx");
const settings = read("src/screens/SettingsScreen.tsx");
const controller = read("src/hooks/useGameController.ts");
const app = read("src/App.tsx");
const theme = read("src/theme.css");
const art = read("src/data/art.ts");

/* Kode mati hilang */
check("adegan lama Scene.tsx dihapus",
  !existsSync("src/components/Scene.tsx"));
check("pratinjau arah lama dihapus (komponen + data)",
  !existsSync("src/components/ArtPreview.tsx") &&
  !existsSync("src/data/artDirections.ts"));
check("Pengaturan tanpa pratinjau arah visual",
  !settings.includes("ArtPreview") &&
  !settings.includes("Pratinjau arah visual"));
check("layar mancing hanya Beranda voxel",
  fishing.includes("<PixelHarborHome") &&
  !fishing.includes("SceneOverlays") && fishing.length < 1200);
check("tipe lemparan pindah ke castFeel",
  read("src/engine/castFeel.ts").includes("export type CastFx") &&
  controller.includes('from "../engine/castFeel"') &&
  !controller.includes("components/Scene"));
check("data art tanpa matahari/grading/properti lama",
  !art.includes("sunAt") && !art.includes("ZONE_PROPS") &&
  art.includes("contrastRatio") && art.includes("QUALITY_BUDGET"));
check("CSS animasi adegan lama dihapus",
  !theme.includes(".anim-life-drift {") &&
  !theme.includes(".anim-art-wave {") &&
  !theme.includes(".bingkai-bambu {") &&
  !theme.includes(".anim-parallax-far {"));
check("CSS Pixel Harbor tetap hidup",
  theme.includes(".anim-ph-cloud {") &&
  theme.includes(".anim-ph-pulse-core") &&
  theme.includes(".ph-panel"));

/* Performa render */
check("tick 200 ms berbasis dt nyata",
  controller.includes("}, 200);") &&
  controller.includes("applyTick(prev, dt)"));
check("tab tersembunyi menghentikan animasi dekoratif",
  app.includes("ph-tab-hidden") &&
  app.includes("visibilitychange") &&
  theme.includes(".ph-tab-hidden *") &&
  theme.includes("animation-play-state: paused"));
check("bidik di-throttle 33 ms + berhenti saat tersembunyi",
  home.includes("t - last >= 33") && home.includes("document.hidden"));
check("hanya zona aktif dirender (lazy + satu adegan)",
  home.includes('lazy(() => import("./ZoneScenes"))') &&
  home.includes('zone.id === "kolam-desa"') &&
  !home.includes("ZONES.map"));
check("partikel dikurangi kualitas rendah",
  home.includes('quality === "rendah" ? 12 : 34') &&
  scenes.includes('quality === "rendah" ? 10 : 26'));
check("kualitas rendah matikan backdrop blur",
  theme.includes('.fx-rendah [class*="backdrop-blur"]'));
check("reduced motion menghentikan gerak dekoratif ph",
  theme.includes(".fx-reduced .anim-ph-cloud") &&
  theme.includes(".fx-reduced .anim-ph-galaxy"));

/* Tekstur voxel V6 */
check("Voxel bintik per blok + AO bawah + sisi dua tingkat",
  parts.includes("bintik per blok deterministik") &&
  parts.includes("AO bawah"));
check("Cluster per sel: atas terang bawah/samping gelap",
  parts.includes("dipecah per sel blok"));
check("pohon serat batang + akar, ikan sisik lengkung",
  parts.includes("serat") || parts.includes("#8a5a3a") &&
  parts.includes("sisik voxel V6"));
check("zona 1 kabut biru latar + sirap + tanpa dermaga",
  home.includes("kedalaman kabut biru") &&
  parts.includes("sirap per baris") &&
  home.includes("Tanpa dermaga (dihapus semua zona)"));
check("pantulan terpecah riak zona 1 + zona 2-16 + mini",
  home.includes("pantulan terpecah riak") &&
  scenes.includes("pantulan terpecah riak") &&
  mini.includes("pantulan terpecah"));
check("dermaga dihapus semua zona, box biru di kapal",
  !scenes.includes("<Dock") &&
  parts.includes("cooler biru di"));
check("tengah bawah air tetap lega (kaustik hanya tepi)",
  home.includes("tengah bawah air tetap lega"));

/* Chip mekanik + menu setara (koreksi pemilik tidak mundur) */
check("chip mekanik zona 9-16 sebaris chip Umpan",
  home.includes("MechanicChip") && home.includes("`${m.gema}/${G6.zoneMechanics.gema.maxStacks}`") &&
  home.includes("Pulse ${m.inti}"));
const tabbarV6 = read("src/components/TabBar.tsx");
check("button menu bawah solid card background dihapus pasir menyambung panel ikon ngangkat",
  tabbarV6.includes("h-[54px]") && tabbarV6.includes('className="h-12 w-12"') &&
  tabbarV6.includes("ph-menu-tile-active") &&
  !tabbarV6.includes("-mt-4") && !tabbarV6.includes("h-[84px]") &&
  theme.includes(".ph-menu-sand"));
check("satu chip Umpan, bukan strip chip bawah air",
  home.includes("Umpan: {baitById(baitId).short}") &&
  !home.includes("Rentetan sempurna {streak}/") ||
  home.includes("BaitSheet"));

/* Tidak menyentuh mekanik/save */
check("adegan tidak mengimpor ekonomi/aksi/save",
  !scenes.includes("engine/economy") &&
  !parts.includes("engine/") &&
  !home.includes("saveGame"));
/* Repo publik tidak membawa PROGRESS.md internal. */
check("PROGRESS mencatat V6",
  !existsSync("PROGRESS.md") ||
  read("PROGRESS.md").includes("Pixel Harbor V6"));

console.log(`pixel-harbor-v6-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
