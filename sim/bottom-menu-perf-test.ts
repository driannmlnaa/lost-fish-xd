/* Tes anti-lag menu bawah (video Andrian 2 Jan 2027:
   pencet Talent/Crew panel membuka/menutup terasa lag dan
   layout adegan ikut lompat). Jalankan:
   bun sim/bottom-menu-perf-test.ts
   Membuktikan statis: sheet menu+panel overlay tinggi
   tetap yang meluncur transform-only, adegan gameplay
   full-screen tidak pernah resize, posisi kontrol tidak
   berubah saat panel buka, loop bidik berhenti saat panel
   terbuka, dan kartu panel offscreen dilewati render-nya.
   Ini BUKAN bukti 60fps di HP asli — itu BELUM DITES. */
import { readFileSync } from "node:fs";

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
const app = read("src/App.tsx");
const home = read("src/components/PixelHarborHome.tsx");
const tabbar = read("src/components/TabBar.tsx");
const theme = read("src/theme.css");
const upgrade = read("src/screens/UpgradeScreen.tsx");

check("sheet meluncur transform-only 300ms, bukan animasi height",
  app.includes("const SHEET_MS = 300") &&
  app.includes("`transform ${SHEET_MS}ms ${SHEET_EASE}`") &&
  !app.includes("`height ${SHEET_MS}ms") &&
  app.includes('"translate3d(0, 0, 0)"') &&
  app.includes('"translate3d(0, var(--ph-panel-h), 0)"'));
check("adegan gameplay fixed full-screen, tidak menyusut saat panel buka",
  app.includes('<main className="absolute inset-0') &&
  !app.includes("flex-1 overflow-hidden\">\n          <FishingScreen") &&
  app.includes("ph-bottom-sheet absolute inset-x-0 bottom-0 z-40"));
check("tinggi panel tetap --ph-panel-h, tidak 0<->52%",
  theme.includes("--ph-panel-h: 52dvh") &&
  app.includes('height: "var(--ph-panel-h)"') &&
  !app.includes('height: panelOpen ? "52%" : "0px"'));
check("sheet satu layer compositor",
  theme.includes(".ph-bottom-sheet {") &&
  theme.includes("will-change: transform") &&
  theme.includes("backface-visibility: hidden"));
check("menu tinggi tetap, tanpa margin negatif/safe-area berganti",
  !theme.includes("margin-top: -92px") &&
  !theme.includes(".ph-menu-bar-bottom") &&
  !tabbar.includes("atBottom") &&
  tabbar.includes('className="ph-menu-bar pb-safe'));
check("isi panel tampil langsung, tanpa animasi fade/naik tambahan",
  !app.includes("anim-panel-swap") &&
  !theme.includes("anim-panel-swap"));
check("panel tertutup tidak bisa difokus/dipencet, isi dilepas sesudah slide",
  app.includes("inert={!panelOpen}") &&
  app.includes("SHEET_MS + 40"));
check("posisi CAST/area ketuk/bidik tidak berubah saat panel buka",
  !home.includes("translate-y-4 opacity-0") &&
  home.includes('"opacity 200ms ease"') &&
  home.includes('className="scene-tap absolute inset-x-0 top-[42%]') &&
  !home.includes('compact ? "top-[30%]"') &&
  home.includes('top: "66%"') &&
  !home.includes('compact ? "52%" : "66%"'));
check("character tetap terlihat: adegan geser naik transform seirama sheet, tanpa resize",
  home.includes('"translate3d(0, -17dvh, 0)"') &&
  home.includes('"transform 300ms cubic-bezier(0.22, 1, 0.36, 1)"'));
check("loop bidik rAF berhenti saat panel terbuka",
  home.includes("if (controller.waiting || compact) return") &&
  home.includes("if (compact) return null"));
check("kartu panel offscreen dilewati layout/paint",
  theme.includes("content-visibility: auto") &&
  theme.includes("contain-intrinsic-size: auto 96px") &&
  upgrade.includes('className="ph-lazy-card min-w-0 max-w-full"'));

console.log(`bottom-menu-perf-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
