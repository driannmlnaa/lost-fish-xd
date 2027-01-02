/* Tes audit semua popup viewport Android/HP.
   Jalankan: bun sim/popup-android-test.ts
   Permintaan Andrian 2 Jan 2027: rapikan SEMUA popup di
   Android — tidak kepotong, tidak overflow, header dan
   tombol X terkunci di atas tidak ketutup scroll, isi
   scroll di dalam popup, padding bawah cukup, Season
   Skills dan Voyage Skills full screen pohonnya kelihatan
   semua. Tanpa push GitHub, tanpa naik versi.
   Membuktikan shell bersama (PopupCard/BottomSheet/
   ConfirmDialog) dan pengecualian lama (Settings, Map,
   Guides runner, minigame, modal save/notation) semuanya
   mengikuti aturan yang sama, plus matematika skala fit
   pohon skill di layar pendek/sempit. */
import { readFileSync } from "node:fs";
import {
  SKILL_MAP, skillFullscreenFitScale,
} from "../src/engine/ux";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? ` (${detail})` : ""}`);
  }
}

const src = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/* --- Pohon skill full screen muat utuh di HP mana pun --- */
for (const [w, h, label] of [
  [366, 729, "HP portrait 390x844"],
  [336, 560, "HP kecil 360x640"],
  [780, 260, "landscape pendek"],
  [220, 420, "layar sangat sempit"],
  [736, 900, "tablet portrait"],
] as const) {
  const scale = skillFullscreenFitScale(w, h);
  check(`pohon muat utuh ${label}`,
    SKILL_MAP.width * scale <= w + 0.01 &&
    SKILL_MAP.height * scale <= h + 0.01,
    `skala=${scale.toFixed(3)}`);
}
check("skala fit tidak membesar berlebihan di layar lebar",
  skillFullscreenFitScale(2000, 2000) <= 2.4);

const skillMap = src("src/components/SkillTreeMap.tsx");
check("Season + Voyage Skills popup fullscreen portal",
  skillMap.includes("fullscreen zClass=") &&
  skillMap.includes('openLayer === "musim" ? "Season Skills" : "Voyage Skills"'));
check("pohon refit saat viewport berubah (ResizeObserver)",
  skillMap.includes("new ResizeObserver") &&
  skillMap.includes("skillFullscreenFitScale("));

/* --- Shell bersama PopupCard --- */
const popup = src("src/components/PopupCard.tsx");
check("PopupCard portal ke body dua varian",
  (popup.match(/createPortal\(/g) ?? []).length >= 2 &&
  popup.includes("document.body"));
check("card popup maks setinggi viewport, isi terpotong rapi",
  popup.includes("ph-popup-max-h") && popup.includes("ph-popup-shell") &&
  popup.includes("flex-col overflow-hidden"));
check("header judul terkunci di luar area gulir, membungkus",
  popup.includes("min-w-0 shrink-0 break-words px-14"));
check("X popup z-30 dua varian (tidak ketutup scroll)",
  (popup.match(/z-30 grid h-12 w-12/g) ?? []).length === 2);
check("isi scroll di dalam card, padding bawah lega",
  popup.includes(
    "overflow-x-hidden overflow-y-auto overscroll-contain break-words px-4 pb-6"));
check("isi anak bawa gulir sendiri tetap padding bawah",
  popup.includes("flex-col overflow-hidden pb-3"));
check("fullscreen: isi sisa tinggi + padding bawah aman",
  popup.includes("mx-auto mb-3") &&
  popup.includes("flex-1 flex-col overflow-hidden px-3"));

/* --- ConfirmDialog: judul/tombol terkunci, body scroll --- */
const ui = src("src/components/Ui.tsx");
check("ConfirmDialog maks setinggi viewport + portal",
  ui.includes("ph-popup-max-h") && ui.includes("ph-popup-shell") &&
  ui.includes("createPortal("));
check("ConfirmDialog body digulir, tombol terkunci bawah",
  ui.includes("overflow-y-auto overscroll-contain break-words pt-2") &&
  ui.includes("flex shrink-0 flex-wrap gap-2 pt-4"));
check("BottomSheet lewat PopupCard scroll z-60",
  ui.includes("<PopupCard title={title} onClose={onClose} scroll"));

/* --- Pengecualian lama mengikuti aturan sama --- */
const settings = src("src/screens/SettingsScreen.tsx");
check("Settings X z-30, isi scroll di dalam, padding bawah",
  settings.includes("z-30 grid h-14 w-14") &&
  settings.includes(
    "overflow-x-hidden overflow-y-auto overscroll-contain break-words px-4 pb-6") &&
  settings.includes("ph-popup-max-h") && settings.includes("ph-popup-shell"));

const home = src("src/components/PixelHarborHome.tsx");
check("popup Map portal ke body, header X terkunci z-30",
  home.includes("mapOpen && createPortal(") &&
  home.includes("z-30 grid h-11 w-11") &&
  home.includes("ph-popup-max-h") && home.includes("ph-popup-shell"));

const map = src("src/screens/MapScreen.tsx");
check("isi Map scroll di dalam tanpa overflow-x",
  map.includes(
    "overflow-x-hidden overflow-y-auto overscroll-contain pb-4"));

const guides = src("src/components/Guides.tsx");
check("kartu Guides dibatasi tinggi viewport, tombol terkunci",
  guides.includes("maxHeight: \"calc(100dvh") &&
  guides.includes("flex min-w-0 shrink-0 flex-wrap gap-2 pt-3") &&
  guides.includes("overflow-y-auto overscroll-contain break-words pt-1"));
check("menu Guides lewat PopupCard scroll",
  guides.includes('<PopupCard title="Guides" onClose={onClose} scroll>'));

const modals = src("src/components/Modals.tsx");
check("modal notation + konflik save portal, maks viewport, scroll",
  (modals.match(/createPortal\(/g) ?? []).length >= 2 &&
  (modals.match(/ph-popup-max-h/g) ?? []).length >= 2 && (modals.match(/ph-popup-shell/g) ?? []).length >= 2 &&
  modals.includes("z-[60]"));

const reel = src("src/components/ReelMinigame.tsx");
check("minigame + info scroll terkandung tanpa overflow-x",
  reel.includes(
    "overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl p-3 pb-4") &&
  reel.includes("max-h-[46%] overflow-x-hidden overflow-y-auto overscroll-contain"));

const missions = src("src/screens/MissionsScreen.tsx");
check("isi Misi scroll di dalam, menu terkunci di luar gulir",
  missions.includes("overscroll-contain px-3 pb-4") &&
  missions.indexOf('aria-label="Missions popup menu"') <
    missions.indexOf("ref={scrollRef}"));

const collection = src("src/screens/CollectionScreen.tsx");
check("isi Koleksi scroll di dalam tanpa overflow-x",
  collection.includes(
    "overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-4"));

const app = src("src/App.tsx");
check("wrapper Skill/Pet scroll terkandung",
  (app.match(/overscroll-contain px-4 pb-4 pt-1/g) ?? []).length === 2);

/* Margin aman popup (screenshot Settings/Missions 2 Jan):
   token 44px+safe-area atas/bawah, shell+max-h memakainya,
   tidak ada shell popup lama py-4/100dvh-2rem tersisa. */
const themeCss = src("src/theme.css");
check("margin aman popup 44px+safe-area atas-bawah",
  themeCss.includes("--ph-popup-margin-top: calc(env(safe-area-inset-top, 0px) + 44px)") &&
  themeCss.includes("--ph-popup-margin-bottom: calc(env(safe-area-inset-bottom, 0px) + 44px)") &&
  themeCss.includes(".ph-popup-shell") &&
  themeCss.includes(".ph-popup-max-h") &&
  guides.includes("var(--ph-popup-margin-bottom)") &&
  reel.includes("ph-popup-shell"));

/* Aturan pemilik: versi tidak dinaikkan untuk edit ini. */
check("versi disamakan ke Release terbit 1.1.1",
  src("src/data/version.ts").includes('GAME_VERSION = "1.1.1"'));

console.log(`popup-android-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
