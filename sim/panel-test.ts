/* Tes panel bawah persisten + nama Lost Fish.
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
check("panel bawah hanya lima menu, Koleksi+Misi popup tengah",
  app.includes("mapOpen") && app.includes('"33dvh"') &&
  app.includes('"joran", "item", "kru", "talenta", "dermaga"') &&
  !app.includes('"item", "kru", "talenta", "koleksi", "dermaga"') &&
  app.includes('panelTab === "joran"') &&
  app.includes('panelTab === "dermaga"') &&
  !app.includes('panelTab === "koleksi"') &&
  app.includes('tab === "misi" || tab === "koleksi"') &&
  app.includes("<PopupCard") &&
  app.includes('"Koleksi Ikan"') &&
  app.includes('"Misi & Musim"') &&
  app.includes("<CollectionScreen />") &&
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
check("pengaturan suara bersih: tanpa deskripsi, tanpa mute utama",
  !settings.includes("Piano lembut") &&
  !settings.includes("Efek cipratan") &&
  !settings.includes("Mute utama") &&
  !settings.includes("toggleSound"));
check("credit copyright paling bawah di bawah nama, diketuk membuka popup",
  settings.indexOf("oleh driannmlnaa") <
    settings.indexOf('aria-label="Lihat copyright"') &&
  settings.includes("<Copyright") &&
  settings.includes('title="Copyright"') &&
  settings.includes("First Light Particles") &&
  settings.includes("CC0 1.0"));
check("popup pengaturan: isi digulir, X + ketuk luar menutup",
  settings.includes("overflow-y-auto") &&
  settings.includes("max-h-[calc(100dvh-2rem)]") &&
  settings.includes('aria-label="Tutup Pengaturan"') &&
  settings.includes("Escape"));
check("popup pengaturan: buka dari atas, box text tidak auto-fokus",
  settings.includes("onFocusCapture") &&
  settings.includes("tapRef") &&
  settings.includes("allowFocusRef.current = true") &&
  settings.includes("scrollRef.current.scrollTop = 0") &&
  !settings.includes("autoFocus") &&
  !read("src/components/ImportSaveBox.tsx").includes("autoFocus"));
check("kepala panel: tanpa garis pegangan/judul menu/X/banner upgrade",
  !app.includes('h-1.5 w-14') &&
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
check("lima menu setara Joran/Item/Kru/Talenta/Dermaga, Koleksi ikon adegan, tanpa Beranda",
  tabbar.includes('id: "joran", label: "Joran"') &&
  tabbar.includes('id: "item", label: "Item"') &&
  tabbar.includes('id: "kru", label: "Kru"') &&
  tabbar.includes('id: "talenta", label: "Talenta"') &&
  !tabbar.includes('id: "koleksi"') &&
  tabbar.includes('id: "dermaga", label: "Dermaga"') &&
  !tabbar.includes('label: "Beranda"') &&
  !tabbar.includes('id: "mancing"') &&
  tabbar.indexOf('id: "joran"') < tabbar.indexOf('id: "item"') &&
  tabbar.indexOf('id: "item"') < tabbar.indexOf('id: "kru"') &&
  tabbar.indexOf('id: "kru"') < tabbar.indexOf('id: "talenta"') &&
  tabbar.indexOf('id: "talenta"') < tabbar.indexOf('id: "dermaga"') &&
  home.indexOf('aria-label="Buka popup Pasar"') <
    home.indexOf('data-tutorial="tab-koleksi"'));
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
check("Joran/Item/Kru/Talenta panel terpisah, bukan tab dalam satu menu",
  upgrade.includes("export function JoranScreen") &&
  upgrade.includes("export function ItemScreen") &&
  upgrade.includes("export function KruScreen") &&
  upgrade.includes("export function TalentaScreen") &&
  !upgrade.includes('role="tablist"') &&
  !upgrade.includes("subTab") &&
  app.includes('panelTab === "joran"') &&
  app.includes('panelTab === "item"') &&
  app.includes('panelTab === "kru"') &&
  app.includes('panelTab === "talenta"') &&
  app.includes('joran: "Joran"') &&
  app.includes('item: "Item"') && app.includes('kru: "Kru"') &&
  app.includes('talenta: "Talenta"'));
check("panel Item hanya peralatan; Kru pembantu; Talenta upgrade level",
  upgrade.slice(upgrade.indexOf("export function ItemScreen"),
    upgrade.indexOf("export function KruScreen"))
    .includes("<GearSection controller={controller} />") &&
  upgrade.slice(upgrade.indexOf("export function KruScreen"),
    upgrade.indexOf("export function TalentaScreen"))
    .includes("BuyAmtSelector") &&
  !upgrade.slice(upgrade.indexOf("export function KruScreen"),
    upgrade.indexOf("export function TalentaScreen"))
    .includes("Pembantu Otomatis") &&
  !upgrade.slice(upgrade.indexOf("export function KruScreen"),
    upgrade.indexOf("export function TalentaScreen"))
    .includes("UpgradeCard") &&
  !upgrade.slice(upgrade.indexOf("export function TalentaScreen"))
    .includes("Talenta Tanpa Batas") &&
  !upgrade.slice(upgrade.indexOf("export function TalentaScreen"))
    .includes("GeneratorCard"));
/* Urutan isi Kru & Talenta: deskripsi singkat di atas,
   pilihan x1/x10/x100/Max di bawahnya, baru daftar kartu. */
const kruSlice = upgrade.slice(upgrade.indexOf("export function KruScreen"),
  upgrade.indexOf("export function TalentaScreen"));
const talentaSlice = upgrade.slice(
  upgrade.indexOf("export function TalentaScreen"));
check("urutan Kru: deskripsi, pemilih jumlah, kartu",
  kruSlice.includes(
    "Tanpa batas level • milestone ×1,38 • ketuk kartu buat detail") &&
  kruSlice.indexOf("Tanpa batas level") <
    kruSlice.indexOf("<BuyAmtSelector") &&
  kruSlice.indexOf("<BuyAmtSelector") <
    kruSlice.indexOf("<GeneratorCard"));
check("urutan Talenta: deskripsi, pemilih jumlah, kartu",
  talentaSlice.includes(
    "Tanpa batas level • efek naik tiap level • ketuk kartu buat detail") &&
  talentaSlice.indexOf("Tanpa batas level") <
    talentaSlice.indexOf("<BuyAmtSelector") &&
  talentaSlice.indexOf("<BuyAmtSelector") <
    talentaSlice.indexOf("<UpgradeCard"));
/* Pohon skill di menu Talenta: tombol Skill Musim dan
   Skill Pelayaran paling atas, UI kartu ribbon sama gaya
   menu lain, dipencet Buka pohonnya muncul popup layar
   penuh sendiri-sendiri (tidak memenuhi panel sebelum
   dipencet). Di menu Misi juga dua tombol pohon. */
check("tombol Skill Musim & Pelayaran di atas Talenta, gaya kartu menu lain, popup layar penuh",
  talentaSlice.includes('<SkillTreeMenuButton layer="musim"') &&
  talentaSlice.includes('<SkillTreeMenuButton layer="pelayaran"') &&
  talentaSlice.indexOf('<SkillTreeMenuButton layer="musim"') <
    talentaSlice.indexOf("Tanpa batas level") &&
  upgrade.includes('name="skill-tree"') &&
  read("src/components/GameIcon.tsx").includes('"skill-tree"') &&
  upgrade.includes("function SkillTreeMenuButton") &&
  upgrade.includes("<RibbonCard") &&
  talentaSlice.includes("{openSkillLayer && (") &&
  talentaSlice.includes('openSkillLayer === "musim"') &&
  talentaSlice.includes("fullscreen zClass=") &&
  talentaSlice.includes("layer={openSkillLayer}") &&
  talentaSlice.includes("embedded fullscreen") &&
  talentaSlice.includes("onClose={() => setOpenSkillLayer(null)}") &&
  !talentaSlice.includes("SkillTrees"));
check("Musim & Pelayaran masing-masing popup layar penuh sendiri",
  (() => {
    const map = read("src/components/SkillTreeMap.tsx");
    const popup = read("src/components/PopupCard.tsx");
    return map.includes('<SkillTreeButton layer="musim"') &&
      map.includes('<SkillTreeButton layer="pelayaran"') &&
      map.includes('openLayer === "musim" ? "Skill Musim" : "Skill Pelayaran"') &&
      map.includes("fullscreen zClass=") &&
      map.includes("layer={openLayer}") &&
      popup.includes("fullscreen?: boolean") &&
      popup.includes("h-full w-full");
  })());
check("versi paket 1.1.1 (release publik)",
  read("src/data/version.ts").includes('GAME_VERSION = "1.1.1"'));
/* Tampil berurutan: terkunci jauh tidak ditampilkan semua,
   hanya yang dimiliki/terbuka plus satu berikutnya. */
check("tampil berurutan Kru/Talenta/Item + petunjuk sisa opsi",
  read("src/engine/economy.ts").includes("visibleGenerators") &&
  read("src/engine/economy.ts").includes("visibleUpgrades") &&
  read("src/engine/economy.ts").includes("visibleGearOptions") &&
  kruSlice.includes("r.owned > 0 || r.index === nextIndex") &&
  talentaSlice.includes("r.level > 0 || r.index === nextIndex") &&
  upgrade.includes("visibleBySlot.get(slot.id)?.has(option.id)") &&
  upgrade.includes("muncul berurutan setelah"));
/* Menu Joran pengecualian (permintaan Andrian 31 Des 2026
   malam): 16 rod tampil sekaligus, terang penuh termasuk
   yang terkunci — tanpa saringan visibleGearOptions dan
   tanpa redup opacity/saturate di kartunya. */
const joranSlice = upgrade.slice(
  upgrade.indexOf("export function JoranScreen"),
  upgrade.indexOf("export function KruScreen"));
check("menu Joran: 16 rod sekaligus terang penuh, tidak disaring/digelapkan",
  joranSlice.includes("{rods.map((option) => (") &&
  joranSlice.includes("bright") &&
  !joranSlice.includes("visibleGearOptions") &&
  !joranSlice.includes("Masih ada") &&
  upgrade.includes("locked={!bright && !unlocked && !owned}"));
check("ikon menu Talenta satu panah ke atas, Kru armada layar",
  read("src/assets/pixel-harbor/menu-upgrade.svg")
    .match(/<path/g)?.length === 2 &&
  read("src/components/PixelIcons.tsx")
    .includes("M32 5l21 21h-11v31h-20v-31h-11Z"));
check("ikon Kru armada layar di TabBar + aset menu-crew",
  tabbar.includes("IconMenuCrew") &&
  read("src/assets/pixel-harbor/menu-crew.svg").includes("<svg"));

/* Nama game Lost Fish, slug/save tidak berubah. */
check("nama Lost Fish di judul, muat, pengaturan",
  indexHtml.includes("<title>Lost Fish</title>") &&
  app.includes("Lost Fish") &&
  settings.includes("Lost Fish") &&
  spaceJson.includes('"name": "galatamax-abyss"'));
check("versi paket 1.1.1 selaras sumber versi",
  spaceJson.includes('"version": "1.1.1"'));
check("HUD Beranda tidak dipenuhi judul besar",
  !home.includes('text-2xl font-bold">Lost Fish'));

/* Profil nama+map sekarang, bukan avatar + x/100. */
check("profil pill nama + map sekarang, koleksi di menu Koleksi",
  home.includes("ProfileBadge") &&
  home.includes("Lost Fish") &&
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

check("minigame: avatar+sampan+joran sama persis beranda, tidak gepeng",
  reel.includes(
    'import { FisherBoat, FisherRod } from "./PixelSceneParts"') &&
  reel.includes("<FisherBoat") &&
  reel.includes("<FisherRod") &&
  reel.includes("scale(0.27) translate(-330 -936)") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("export function FisherBoat") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("export function FisherRod") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("<FisherBoat castStage={castStage}") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("<FisherRod start={{ x: 336, y: 856 }}"));
check("tanpa dermaga semua zona, box biru di kapal, kapal besar orang kecil",
  !read("src/components/ZoneScenes.tsx").includes("<Dock") &&
  !read("src/components/ZoneScenes.tsx").includes("function Dock") &&
  read("src/components/PixelHarborHome.tsx")
    .includes("Tanpa dermaga (dihapus semua zona)") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("box biru pendingin di kapal") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("scale(0.52)") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("scale(0.74)"));

check("koin terbang: sampai bar koin langsung hilang, tidak freeze",
  read("src/theme.css").includes(
    "scale(0.4); opacity: 0; }") &&
  !read("src/theme.css").includes("scale(0.55); opacity: 0.15") &&
  app.includes("doneKey === fxKey") &&
  app.includes("setDoneKey(fxKey)"));

/* Cek update GitHub Release, versi satu sumber. */
const version = read("src/data/version.ts");
check("cek update: versi satu sumber + API release publik",
  version.includes('export const GAME_VERSION = "1.1.1"') &&
  version.includes("driannmlnaa/lost-fish-xd") &&
  version.includes("releases/latest") &&
  version.includes("compareVersions") &&
  read("src/screens/SettingsScreen.tsx").includes('from "../data/version"') &&
  read("src/screens/SettingsScreen.tsx").includes("Cek Update") &&
  app.includes("Update Tersedia") &&
  app.includes("Download APK") &&
  read("src/hooks/useUpdateCheck.ts").includes("checkedRef"));
check("loading ringan: splash statis, font async, progres mulus, tanpa black screen",
  read("index.html").includes("boot-splash") &&
  !read("src/theme.css").includes("@import url('https://fonts.googleapis.com") &&
  read("src/main.tsx").includes("@fontsource-variable/fredoka") &&
  app.includes("LoadingScreen") &&
  app.includes("requestAnimationFrame") &&
  app.includes("LOADING_MS") &&
  read("src/hooks/useGameController.ts").includes("nextFrame") &&
  read("src/hooks/useGameController.ts").includes("setLoadProgress(90)") &&
  read("src/hooks/useUpdateCheck.ts").includes("2500"));
/* Bar lurus mulus (bukan ruas patah-patah baterai) di splash
   statis + loading React, tanpa angka. */
check("bar loading putih satu garis lurus mulus, tanpa ruas/angka, penuh baru masuk",
  !app.includes("repeating-linear-gradient") &&
  !read("index.html").includes("boot-bar::after") &&
  read("index.html").includes("border-radius: 999px") &&
  read("index.html").includes("background: #ffffff") &&
  app.includes("rounded-full border border-white/80 bg-white/30") &&
  app.includes('className="h-full rounded-full bg-white"') &&
  app.includes("!controller.ready || !minElapsed || !barFull") &&
  !app.includes(">Gagal memuat<"));
/* Muat save tidak jalan buntu: timeout per percobaan, retry
   otomatis terus, online/visible langsung coba, tombol krem
   hanya mempercepat. */
const controller = read("src/hooks/useGameController.ts");
check("muat save retry otomatis terus, bukan gagal memuat jalan buntu",
  controller.includes("load-timeout") &&
  controller.includes("loadTimerRef") &&
  controller.includes("Math.min(6000") &&
  controller.includes("loadSlow: loadFailures >= 2") &&
  controller.includes('window.addEventListener("online", retryNow)') &&
  app.includes("btn-krem-loading") &&
  app.includes("Koneksi lagi lambat, game nyoba sendiri") &&
  theme.includes(".btn-krem-loading") &&
  !app.includes("bg-[var(--accent)] px-5 py-2"));

check("loading screen bertumpuk rapi, slot teks+tombol dicadangkan",
  app.includes("m-auto flex w-full max-w-[440px] flex-col items-center gap-7") &&
  app.includes("min-h-[112px] shrink-0 flex-col items-center") &&
  app.includes("max-h-[24dvh]") &&
  read("index.html").includes("boot-inner") &&
  read("index.html").includes("boot-slot"));
check("satu desain loading: logo tertanam sejak frame pertama, tanpa kedip",
  read("index.html").includes('class="boot-logo" src="data:image/webp;base64,') &&
  !read("index.html").includes("<b>Lost Fish</b>") &&
  app.includes("BOOT_LOGO_SRC") &&
  app.includes('querySelector<HTMLImageElement>(".boot-logo")') &&
  app.includes("src={BOOT_LOGO_SRC}"));

console.log(`panel-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
