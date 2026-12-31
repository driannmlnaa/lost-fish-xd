/* Tes panel bawah persisten + nama Galatamax Abyss.
   Jalankan: bun sim/panel-test.ts
   Membuktikan statis: adegan tidak pernah diganti page
   penuh (selalu terpasang, menyusut jadi strip), menu
   setara di tengah dengan aktif kuning saja, panel
   bergulir sendiri di bawah menu, kontrol ringkas saat
   panel terbuka, kartu upgrade ringkas Beli/Tingkatkan,
   dan nama game tampil tanpa memenuhi HUD.
   Ini BUKAN bukti visual HP asli — itu BELUM DITES. */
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
const upgrade = read("src/screens/UpgradeScreen.tsx");
const theme = read("src/theme.css");
const settings = read("src/screens/SettingsScreen.tsx");
const indexHtml = read("index.html");
const spaceJson = read("package.json");

/* Adegan persisten: satu FishingScreen selalu dirender,
   compact saat panel terbuka; layar lain hanya di panel. */
check("adegan selalu terpasang, menyusut bukan unmount",
  (app.match(/<FishingScreen/g) ?? []).length === 1 &&
  app.includes("compact={panelOpen}") &&
  app.includes("BOTTOM_PANELS.includes(underTab)"));
check("urutan adegan -> menu -> panel",
  app.indexOf("<FishingScreen") < app.indexOf("<TabBar") &&
  app.indexOf("<TabBar") < app.indexOf("Panel ${PANEL_TITLES") &&
  app.includes("gridTemplateRows"));
check("lima menu bawah panel bawah, misi popup tengah",
  app.includes("mapOpen") && app.includes('"33dvh"') &&
  app.includes('"item", "kru", "talenta", "koleksi", "dermaga"') &&
  app.includes('panelTab === "dermaga"') &&
  app.includes('tab === "misi"') &&
  app.includes("<PopupCard") &&
  app.includes('title="Misi & Musim"') &&
  !app.includes('panelTab === "misi"'));
check("pengaturan popup card tengah, bukan panel bawah",
  app.includes("settingsOpen") &&
  app.includes("<SettingsScreen controller={controller} onClose={closeSettings}") &&
  !app.includes('panelTab === "pengaturan"') &&
  settings.includes("ph-settings-card") &&
  settings.includes("PENGATURAN") &&
  settings.includes("ph-settings-close") &&
  settings.includes("bg-black/65"));
check("popup pengaturan: pita Suara/Lainnya/Save + stepper volume",
  settings.includes("<Ribbon>Suara</Ribbon>") &&
  settings.includes("<Ribbon>Lainnya</Ribbon>") &&
  settings.includes("<Ribbon>Save</Ribbon>") &&
  settings.includes("Suara Latar") &&
  settings.includes("ph-stepper-minus") &&
  settings.includes("ph-stepper-plus") &&
  settings.includes("setVolumes({ musicVolume: next })") &&
  settings.includes("setVolumes({ sfxVolume: next })"));
check("popup pengaturan: isi digulir, X + ketuk luar menutup",
  settings.includes("overflow-y-auto") &&
  settings.includes("max-h-[calc(100dvh-2rem)]") &&
  settings.includes('aria-label="Tutup Pengaturan"') &&
  settings.includes("Escape"));
check("kepala panel: pegangan saja, tanpa judul menu/X/banner upgrade",
  app.includes('h-1.5 w-14 rounded-full bg-[#7ea6e8]/60') &&
  !app.includes("Tutup panel ${PANEL_TITLES") &&
  !app.includes("{PANEL_TITLES[panelTab]}") &&
  !app.includes("GoalBar") &&
  !read("src/components/Hud.tsx").includes("Siap dinaikkan"));
check("ketuk menu aktif lagi menutup panel ke home penuh",
  app.includes('id === panelTab && !popupTab ? "mancing" : id') &&
  tabbar.includes("Tutup panel ${label}"));
check("panel bergulir sendiri (layar h-full overflow-y-auto)",
  ["MapScreen", "UpgradeScreen", "CollectionScreen",
   "DermagaScreen", "MissionsScreen"]
    .every((name) =>
      read(`src/screens/${name}.tsx`)
        .includes("h-full") &&
      read(`src/screens/${name}.tsx`)
        .includes("overflow-y-auto")));

/* Menu setara, aktif kuning saja (koreksi pemilik). */
check("lima menu setara Item/Kru/Talenta/Koleksi/Dermaga, tanpa Beranda",
  tabbar.includes('id: "item", label: "Item"') &&
  tabbar.includes('id: "kru", label: "Kru"') &&
  tabbar.includes('id: "talenta", label: "Talenta"') &&
  tabbar.includes('id: "koleksi", label: "Koleksi"') &&
  tabbar.includes('id: "dermaga", label: "Dermaga"') &&
  !tabbar.includes('label: "Beranda"') &&
  !tabbar.includes('id: "mancing"') &&
  tabbar.indexOf('id: "item"') < tabbar.indexOf('id: "kru"') &&
  tabbar.indexOf('id: "kru"') < tabbar.indexOf('id: "talenta"') &&
  tabbar.indexOf('id: "talenta"') < tabbar.indexOf('id: "koleksi"') &&
  tabbar.indexOf('id: "koleksi"') < tabbar.indexOf('id: "dermaga"'));
check("menu setara: grid 5, tinggi/ikon/label sama",
  tabbar.includes("grid-cols-5") &&
  tabbar.includes("h-[48px]") &&
  tabbar.includes('<Icon className="h-6 w-6" />') &&
  tabbar.includes('text-[11px] font-bold') &&
  !tabbar.includes("-mt-") && !tabbar.includes("h-[84px]"));
check("aktif kuning teks gelap, tepi setara panel lain",
  theme.includes(".ph-nav-active") &&
  theme.includes("#fec52b") &&
  theme.includes("border: 2px solid #8a4d00") &&
  theme.includes("color: #5c3d00") &&
  tabbar.includes('active ? "ph-nav-active"'));

/* Strip compact: kontrol ringkas, HUD koin tetap. */
check("compact: Umpan+Lempar+Auto sebaris ringkas",
  home.includes("<BaitChip controller={controller} open={baitOpen}") &&
  home.includes("<CastButton controller={controller} compact />") &&
  home.includes("<AutoCard controller={controller} compact />"));
check("compact: HUD koin + misi + pengaturan tetap ada",
  home.includes("<CoinPill controller={controller} />") &&
  home.includes("CompactQuestButton") &&
  home.includes("IconSettings"));
check("compact: kartu besar disembunyikan, strip lega",
  home.includes("<MapIconButton") &&
  home.includes("}/dtk") && !home.includes("CoinGainCard") &&
  home.includes("scale(0.94)"));
check("minigame/reveal tetap fokus penuh saat panel terbuka",
  app.includes("<ReelOverlays") &&
  home.includes('"fixed inset-0 z-50"'));

/* Kartu upgrade ringkas seperti acuan. */
check("kartu pembantu: nama+jumlah, efek, harga, tombol Beli",
  upgrade.includes("Beli{buyAmount > 1") &&
  upgrade.includes("/detik tiap satu") &&
  upgrade.includes("ph-price-col") || upgrade.includes("RibbonCard"));
check("kartu upgrade: nama+level, efek, harga, Tingkatkan",
  upgrade.includes("[${level}]") &&
  upgrade.includes("Tingkatkan") &&
  upgrade.includes("BeforeAfter"));
check("Item/Kru/Talenta panel terpisah, bukan tab dalam satu menu",
  upgrade.includes("export function ItemScreen") &&
  upgrade.includes("export function KruScreen") &&
  upgrade.includes("export function TalentaScreen") &&
  !upgrade.includes('role="tablist"') &&
  !upgrade.includes("subTab") &&
  app.includes('panelTab === "item"') &&
  app.includes('panelTab === "kru"') &&
  app.includes('panelTab === "talenta"') &&
  app.includes('item: "Item"') && app.includes('kru: "Kru"') &&
  app.includes('talenta: "Talenta"'));
check("panel Item hanya peralatan; Kru pembantu; Talenta upgrade level",
  upgrade.slice(upgrade.indexOf("export function ItemScreen"),
    upgrade.indexOf("export function KruScreen"))
    .includes("<GearSection controller={controller} />") &&
  upgrade.slice(upgrade.indexOf("export function KruScreen"),
    upgrade.indexOf("export function TalentaScreen"))
    .includes("Pembantu Otomatis") &&
  !upgrade.slice(upgrade.indexOf("export function KruScreen"),
    upgrade.indexOf("export function TalentaScreen"))
    .includes("UpgradeCard") &&
  upgrade.slice(upgrade.indexOf("export function TalentaScreen"))
    .includes("Talenta Tanpa Batas") &&
  !upgrade.slice(upgrade.indexOf("export function TalentaScreen"))
    .includes("GeneratorCard"));
check("ikon menu Talenta satu panah ke atas, Kru armada layar",
  read("src/assets/pixel-harbor/menu-upgrade.svg")
    .match(/<path/g)?.length === 2 &&
  read("src/components/PixelIcons.tsx")
    .includes("M32 5l21 21h-11v31h-20v-31h-11Z"));
check("ikon Kru armada layar di TabBar + aset menu-crew",
  tabbar.includes("IconMenuCrew") &&
  read("src/assets/pixel-harbor/menu-crew.svg").includes("<svg"));

/* Nama game Galatamax Abyss, slug/save tidak berubah. */
check("nama Galatamax Abyss di judul, muat, pengaturan",
  indexHtml.includes("<title>Galatamax Abyss</title>") &&
  app.includes("Galatamax Abyss") &&
  settings.includes("Galatamax Abyss") &&
  spaceJson.includes('"name": "galatamax-abyss"'));
check("versi paket 1.1.1 selaras sumber versi",
  spaceJson.includes('"version": "1.1.1"'));
check("HUD Beranda tidak dipenuhi judul besar",
  !home.includes('text-2xl font-bold">Galatamax'));

/* Profil nama+map sekarang, bukan avatar + x/100. */
check("profil pill nama + map sekarang, koleksi di menu Koleksi",
  home.includes("ProfileBadge") &&
  home.includes("Galatamax Abyss") &&
  home.includes("{zone.name}") &&
  home.includes("map sekarang") &&
  !home.includes("{count}/100") &&
  read("src/screens/CollectionScreen.tsx").includes("{count}/{total}"));
check("popup tengah: bos/event/cuaca/pasar, umpan, detail i",
  read("src/components/ScenePanels.tsx").includes("<PopupCard") &&
  home.includes('<PopupCard title="Pilihan Umpan dan Latihan"') &&
  read("src/components/Ui.tsx").includes("<PopupCard") &&
  !read("src/components/Ui.tsx").includes("anim-sheet-up") &&
  read("src/components/PopupCard.tsx").includes("bg-black/65") &&
  read("src/components/PopupCard.tsx").includes("Escape"));

/* Minigame ringkas: tombol tetap, info di popup i. */
const reel = read("src/components/ReelMinigame.tsx");
check("minigame: tombol utama ukuran tetap satu baris",
  reel.includes("h-[72px]") && reel.includes("whitespace-nowrap") &&
  reel.includes('const holdLabel') &&
  reel.includes('"TAHAN"') && reel.includes('"LEPAS!"') &&
  !reel.includes("MENARIK\u2026 lepas sebelum putus") &&
  !reel.includes("translate-y-1 brightness-110"));
check("minigame: info ramai pindah ke ringkasan + popup i",
  reel.includes("pattern.desc") &&
  reel.includes("Info minigame") &&
  reel.includes("SEMPURNA") &&
  reel.includes("h-11 w-full") &&
  reel.includes("Lewati (+"));

/* Cek update GitHub Release, versi satu sumber. */
const version = read("src/data/version.ts");
check("cek update: versi satu sumber + API release publik",
  version.includes('export const GAME_VERSION = "1.1.1"') &&
  version.includes("driannmlnaa/galatamax-abyss") &&
  version.includes("releases/latest") &&
  version.includes("compareVersions") &&
  read("src/screens/SettingsScreen.tsx").includes('from "../data/version"') &&
  read("src/screens/SettingsScreen.tsx").includes("Cek Update") &&
  app.includes("Update Tersedia") &&
  app.includes("Download APK") &&
  read("src/hooks/useUpdateCheck.ts").includes("checkedRef"));

console.log(`panel-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
