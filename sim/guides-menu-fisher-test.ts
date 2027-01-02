/* Guides interaktif + menu transparan pasir menyambung panel +
   pemancing 16-bit rasa 3D (2 Jan 2027).
   Jalankan: bun sim/guides-menu-fisher-test.ts
   Statis: menu topik tersendiri bisa dibuka lagi kapan
   pun, langkah meng-highlight tombol asli dan menekan
   tombol asli melanjutkan guide; belakang/muka tombol
   menu transparan tanpa background ungu/biru, pasir
   hanya outline; character sprite pixel 16-bit topi biru
   logo ikan wajah cuman dua mata duduk tanpa kaki tidak
   goyang, rod/tangan kotak pixel gerak smooth.
   Ini BUKAN bukti visual HP asli — itu BELUM DITES. */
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
const app = read("src/App.tsx");
const guides = read("src/components/Guides.tsx");
const home = read("src/components/PixelHarborHome.tsx");
const tabbar = read("src/components/TabBar.tsx");
const theme = read("src/theme.css");
const settings = read("src/screens/SettingsScreen.tsx");
const parts = read("src/components/PixelSceneParts.tsx");
const version = read("src/data/version.ts");

/* Guides: menu tersendiri + daftar topik loncat langsung. */
check("Guides menu tersendiri daftar topik",
  guides.includes("GUIDE_TOPICS") &&
  guides.includes("export function GuidesMenu") &&
  guides.includes('title="Guides"') &&
  guides.includes("onPick(topic.id)") &&
  (guides.match(/id: "/g) ?? []).length >= 12 &&
  guides.includes('"getting-started"') &&
  guides.includes('"crew"') && guides.includes('"dock"') &&
  guides.includes('"boss-event"'));
check("Guides bisa dibuka lagi kapan pun (ikon tanda tanya tepi kiri + Settings)",
  home.includes('data-guide="guides"') &&
  home.includes("<CircleHelp") &&
  !home.includes("GraduationCap") &&
  guides.includes("<CircleHelp") &&
  !guides.includes("GraduationCap") &&
  guides.includes("question-mark button") &&
  home.includes("Open Guides menu, pick a topic to learn") &&
  settings.includes("onOpenGuides") &&
  settings.includes("pick a topic, tap the real button") &&
  app.includes("<GuidesMenu") && app.includes("pickGuideTopic"));
check("Guides interaktif: outline kuning saja tanpa panah/label, tekan tombol asli lanjut",
  guides.includes("guide-highlight") &&
  !guides.includes("guide-pointer") &&
  !guides.includes("ArrowUp") && !guides.includes("ArrowDown") &&
  guides.includes('el.addEventListener("click", onClick)') &&
  guides.includes("Next anyway") &&
  theme.includes(".guide-highlight") &&
  theme.includes("outline: 4px solid #ffd23c") &&
  !theme.includes(".guide-pointer"));
check("anchor tombol asli navbar/HUD/adegan lengkap",
  tabbar.includes("data-guide={`tab-${id}`}") &&
  home.includes('data-guide="cast"') &&
  home.includes('data-guide="tab-peta"') &&
  home.includes('data-guide="hud-misi"') &&
  home.includes('data-guide="hud-skill"') &&
  home.includes('guide="hud-boss"') &&
  home.includes('guide="hud-event"') &&
  home.includes('data-guide="tab-koleksi"') &&
  home.includes('data-guide="pet"') &&
  guides.includes('menuStep("tab-kru", "Crew"') &&
  guides.includes("bottom menu, middle button"));
check("tutorial pemain baru = Getting Started, selesai 99",
  app.includes('topic: "getting-started"') &&
  app.includes("tutorialStep < 5") &&
  app.includes("controller.setTutorial(99)") &&
  !app.includes("components/Tutorial"));

/* Button menu solid, card background dihapus, pasir menyambung panel tanpa celah. */
check("button menu solid biru, card background belakang dihapus",
  theme.includes(".ph-menu-bar {") &&
  theme.includes(".ph-bottom-sheet {") &&
  !theme.includes("margin-top: -92px") &&
  theme.includes("button menu jangan") &&
  theme.includes("linear-gradient(180deg, #8fd8ff 0%, #35a9f2 42%, #1673d8 100%)") &&
  theme.includes("border: 2.5px solid #102a52") &&
  (theme.match(/background: transparent/g) ?? []).length >= 3 &&
  !theme.includes(".ph-menu-sand-strip") &&
  tabbar.includes("ph-menu-sand") &&
  theme.includes(".ph-menu-sand {") &&
  theme.includes("height: 24px") &&
  theme.includes("margin-top: -14px"));
check("adegan memanjang belakang menu, kontrol di atas menu",
  theme.includes("--ph-menu-h: calc(92px") &&
  home.includes("calc(var(--ph-menu-h) + 8px)") &&
  home.includes("calc(var(--ph-menu-h) + 112px)"));

/* Character voxel/blocky referensi Andrian + companion pet. */
check("sprite voxel-boy + tiga companion ada",
  existsSync("src/assets/pixel-fisher/voxel-boy.png") &&
  existsSync("src/assets/pixel-fisher/pet-cat-16bit.png") &&
  existsSync("src/assets/pixel-fisher/pet-seagull-epic.png") &&
  existsSync("src/assets/pixel-fisher/pet-walrus-legendary.png") &&
  existsSync("tools/draw-voxel-boy.py") &&
  parts.includes("voxel-boy.png") &&
  parts.includes('imageRendering: "pixelated"'));
check("character voxel menghadap kesini: rambut cokelat blok, jaket biru kaos putih, wajah cuman mata dua-duanya kelihatan, duduk di perahu, cuman tangan, diam",
  parts.includes("211264_9_lw72.jpg") &&
  parts.includes("MENGHADAP KESINI") &&
  read("tools/draw-voxel-boy.py").includes("Facing the viewer") &&
  read("tools/draw-voxel-boy.py").includes("both black vertical-rectangle eyes") &&
  read("tools/draw-voxel-boy.py").includes("face = eyes only") &&
  read("tools/draw-voxel-boy.py").includes("NO arms and NO hands") &&
  read("tools/draw-voxel-boy.py").includes("Blue cap") &&
  read("tools/draw-voxel-boy.py").includes("upper half of the hair") &&
  !parts.includes("shoulder") &&
  parts.includes("tanpa lengan") &&
  parts.includes('hand(rear, "tangan-belakang")') &&
  parts.includes('hand(start, "tangan-utama")') &&
  parts.includes("gripCell={2.36}") &&
  parts.includes("rambut cokelat") &&
  parts.includes("jaket biru terbuka") &&
  parts.includes("kaos putih") &&
  parts.includes("wajah cuman mata") &&
  parts.includes("duduk tanpa") &&
  parts.includes("tidak goyang") &&
  parts.includes("menggenggam gagang persis di tengahnya") &&
  parts.includes("buttDist = rearDist + 16 * u"));
check("rod/tangan kotak pixel gerak smooth kontinu, tanpa lengan cuman tangan",
  parts.includes('data-fisher-16bit="pixel-smooth"') &&
  parts.includes("cuman ada tangan aja") &&
  !parts.includes("lengan-kiri") && !parts.includes("lengan-kanan") &&
  !parts.includes("elbow") &&
  parts.includes("HAND_FORMS") &&
  parts.includes("length: 50"));
check("logo pet tepi kiri tepat di tengah tombol",
  home.includes('data-pet-icon-centered="true"') &&
  home.includes("absolute inset-0 grid place-items-center") &&
  home.includes("centered />") &&
  read("src/components/PetShape.tsx").includes("PET_BBOX_CENTER") &&
  read("src/components/PetShape.tsx").includes("centered = false"));

/* Versi tidak naik, tidak ada push dari sini. */
check("versi game disamakan ke Release terbit 1.1.1",
  version.includes('GAME_VERSION = "1.1.1"'));

console.log(`guides-menu-fisher-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
