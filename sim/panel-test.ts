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
const missions = read("src/screens/MissionsScreen.tsx");
const collection = read("src/screens/CollectionScreen.tsx");
const popupCard = read("src/components/PopupCard.tsx");
const indexHtml = read("index.html");
const spaceJson = read("package.json");

/* Adegan persisten: satu FishingScreen selalu dirender,
   compact saat panel terbuka; layar lain hanya di panel. */
check("adegan selalu terpasang utuh, bukan unmount/menyusut",
  (app.match(/<FishingScreen/g) ?? []).length === 1 &&
  app.includes("compact={panelOpen}") &&
  app.includes("BOTTOM_PANELS.includes(underTab)"));
check("urutan seperti semula: adegan -> menu -> isi panel di bawah menu",
  app.indexOf("<FishingScreen") < app.indexOf("<TabBar") &&
  app.indexOf("<TabBar") < app.indexOf('aria-label={panelOpen') &&
  app.includes('height: "var(--ph-panel-h)"') &&
  app.includes("translate3d(0, var(--ph-panel-h), 0)") &&
  !app.includes("onHandleDown") &&
  !app.includes("gridTemplateRows"));
check("panel bawah hanya lima menu, Koleksi+Misi popup tengah",
  app.includes("mapOpen") && app.includes('height: "var(--ph-panel-h)"') &&
  !app.includes("onHandleDown") &&
  app.includes("fixed inset-0") && app.includes("overscroll-none") &&
  app.includes('"joran", "item", "kru", "talenta", "dermaga"') &&
  !app.includes('"item", "kru", "talenta", "koleksi", "dermaga"') &&
  app.includes('renderedPanel === "joran"') &&
  app.includes('renderedPanel === "dermaga"') &&
  !app.includes('panelTab === "koleksi"') &&
  app.includes('tab === "misi" || tab === "koleksi"') &&
  app.includes("<PopupCard") &&
  app.includes('"Fish Collection"') &&
  app.includes('"Missions & Season"') &&
  app.includes("<CollectionScreen />") &&
  !app.includes('panelTab === "misi"'));
check("popup index Koleksi biru kayak menu, palet disesuaikan, Misi tetap krem",
  app.includes('blueGlass={popupTab === "koleksi"}') &&
  popupCard.includes("ph-index-card") &&
  popupCard.includes("ph-index-close") &&
  theme.includes(".ph-index-card {") &&
  theme.includes("linear-gradient(180deg, #8fd8ff 0%, #35a9f2 42%, #1673d8 100%)") &&
  theme.includes(".ph-index-section {") &&
  theme.includes("background: rgba(8, 72, 150, 0.38)") &&
  collection.includes("ph-index-section") &&
  !collection.includes("bg-black/35") &&
  !collection.includes("bg-[#fffdf7]") &&
  collection.includes("RARITY_CARD[fish.rarityId]") &&
  collection.includes("blueGlass>"));
check("pengaturan popup card tengah, bukan panel bawah",
  app.includes("settingsOpen") &&
  app.includes("<SettingsScreen controller={controller} onClose={closeSettings}") &&
  !app.includes('panelTab === "pengaturan"') &&
  settings.includes("ph-settings-card") &&
  settings.includes("SETTINGS") &&
  settings.includes("ph-settings-close") &&
  settings.includes("bg-black/65"));
check("popup pengaturan: pita Sound/Other/Save + stepper volume, tanpa pemilih bahasa",
  settings.includes('{"Sound"}') &&
  settings.includes('{"Other"}') &&
  !settings.includes("setLanguage") &&
  !settings.includes('"Indonesia"') &&
  settings.includes('{"Backup Slot"}') &&
  tabbar.includes('label: "Rod"') &&
  tabbar.includes('label: "Dock"') &&
  settings.includes("<Ribbon>Save</Ribbon>") &&
  settings.includes('label={"Music"}') &&
  settings.includes("ph-stepper-minus") &&
  settings.includes("ph-stepper-plus") &&
  settings.includes("setVolumes({ musicVolume: next })") &&
  settings.includes("setVolumes({ sfxVolume: next })"));
check("bahasa English layar utama: CAST/HOLD/Mission/Skill/Boss/Event + judul popup",
  home.includes('{holding ? "HOLD" : "CAST"}') &&
  home.includes('{"Skill"}') &&
  home.includes('{"Mission"}') &&
  home.includes('label={"Boss"}') &&
  home.includes('label="Event"') &&
  !home.includes('"Lempar!"') &&
  app.includes('"Fish Collection"') &&
  app.includes('"Missions & Season"'));
check("pengaturan suara bersih: tanpa deskripsi, tanpa mute utama",
  !settings.includes("Piano lembut") &&
  !settings.includes("Efek cipratan") &&
  !settings.includes("Mute utama") &&
  !settings.includes("toggleSound"));
check("credit copyright paling bawah di bawah nama, diketuk membuka popup",
  settings.indexOf("driannmlnaa") <
    settings.indexOf('"View copyright"') &&
  settings.includes("<Copyright") &&
  settings.includes('title="Copyright"') &&
  settings.includes("First Light Particles") &&
  settings.includes("CC0 1.0"));
check("popup pengaturan: isi digulir, X + ketuk luar menutup",
  settings.includes("overflow-y-auto") &&
  settings.includes("ph-popup-max-h") &&
  settings.includes('"Close Settings"') &&
  settings.includes("Escape"));
check("popup pengaturan: buka dari atas, box text tidak auto-fokus",
  settings.includes("onFocusCapture") &&
  settings.includes("tapRef") &&
  settings.includes("allowFocusRef.current = true") &&
  settings.includes("scrollRef.current.scrollTop = 0") &&
  !settings.includes("autoFocus") &&
  !read("src/components/ImportSaveBox.tsx").includes("autoFocus"));
check("kepala panel: menu di atas isi panel, tanpa pegangan/judul menu/X/banner upgrade",
  !app.includes('h-1.5 w-14') &&
  !app.includes("aria-expanded={expanded}") &&
  !app.includes("Tutup panel ${PANEL_TITLES") &&
  !app.includes("{PANEL_TITLES[panelTab]}") &&
  !app.includes("GoalBar") &&
  !read("src/components/Hud.tsx").includes("Siap dinaikkan"));
check("ketuk menu aktif lagi menutup panel ke home penuh",
  app.includes('id === panelTab && !popupTab ? "mancing" : id') &&
  tabbar.includes("Close ${label} panel"));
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
  tabbar.includes('id: "joran", label: "Rod"') &&
  tabbar.includes('id: "item", label: "Item"') &&
  tabbar.includes('id: "kru", label: "Crew"') &&
  tabbar.includes('id: "talenta", label: "Talent"') &&
  !tabbar.includes('id: "koleksi"') &&
  tabbar.includes('id: "dermaga", label: "Dock"') &&
  !tabbar.includes('label: "Home"') &&
  !tabbar.includes('id: "mancing"') &&
  tabbar.indexOf('id: "joran"') < tabbar.indexOf('id: "item"') &&
  tabbar.indexOf('id: "item"') < tabbar.indexOf('id: "kru"') &&
  tabbar.indexOf('id: "kru"') < tabbar.indexOf('id: "talenta"') &&
  tabbar.indexOf('id: "talenta"') < tabbar.indexOf('id: "dermaga"') &&
  !home.includes('aria-label={"Open Market popup"}') &&
  home.indexOf('controller.setTab("pet")') >= 0 &&
  home.indexOf('controller.setTab("pet")') <
    home.indexOf('data-tutorial="tab-koleksi"'));
check("menu setara: grid 5, tinggi/ikon/label sama",
  tabbar.includes("grid-cols-5") &&
  tabbar.includes("h-[54px]") &&
  tabbar.includes('<Icon className="h-12 w-12" />') &&
  tabbar.includes('text-[11px] font-bold') &&
  !tabbar.includes("-mt-") && !tabbar.includes("h-[84px]"));
/* Menu aktif (2 Jan 2027): outline tetap hitam/navy tile
   biasa, badan tombol biru jadi kuning glossy, label navy
   gelap — bukan lagi outline/bingkai kuning. */
const menuTileActiveBlock = theme.slice(
  theme.indexOf(".ph-menu-tile-active {"),
  theme.indexOf("}", theme.indexOf(".ph-menu-tile-active {")));
check("button menu solid, card background dihapus, pasir menyambung panel, aktif kuning outline hitam",
  theme.includes(".ph-menu-sand") &&
  theme.includes("background: transparent") &&
  !theme.includes(".ph-menu-sand-strip") &&
  theme.includes(".ph-menu-tile") &&
  theme.includes("border: 2.5px solid #102a52") &&
  menuTileActiveBlock.includes(
    "linear-gradient(180deg, #ffe27a 0%, #fec52b 55%, #fe9f07 100%)") &&
  !menuTileActiveBlock.includes("border:") &&
  !menuTileActiveBlock.includes("border-") &&
  !menuTileActiveBlock.includes("#ffd23c") &&
  theme.includes(".ph-menu-tile-active .font-game { color: #1b2250; }") &&
  !theme.includes("clip-path: polygon") &&
  !theme.includes("#123a7a") &&
  tabbar.includes("ph-menu-sand") &&
  tabbar.includes("-top-6") &&
  tabbar.includes('active ? "ph-menu-tile-active"'));
/* Ikon menu jangan dihilangkan (2 Jan 2027): ikon besar
   Joran/Item/Kru/Talenta/Dermaga selalu tampil, di home
   maupun panel terbuka; ruang ikon pt-7 tetap supaya
   tinggi menu tidak berubah. Ikon scene samping hilang
   saat panel; header atas tetap ada. */
check("ikon menu selalu tampil, home maupun panel terbuka",
  tabbar.includes('<Icon className="h-12 w-12" />') &&
  !tabbar.includes("{!panelOpen && (") &&
  !tabbar.includes("panelOpen") &&
  tabbar.includes("justify-end overflow-visible px-0.5 pb-1.5") &&
  tabbar.includes('px-2 pt-7"') &&
  home.includes("pointer-events-none opacity-0") &&
  home.includes("<SidePanelIcons controller={controller}"));
/* Button menu tidak transparan, cukup card background
   di belakangnya yang dihapus (koreksi 2 Jan 2027): tile
   biru glossy solid, adegan tembus di belakang barisan
   menu, pasir garis outline tipis saja. */
check("button menu solid, card background dihapus, pasir menyambung panel tanpa celah",
  theme.includes("button menu jangan") &&
  theme.includes("linear-gradient(180deg, #8fd8ff 0%, #35a9f2 42%, #1673d8 100%)") &&
  theme.includes("border: 2.5px solid #102a52") &&
  theme.includes(".ph-menu-sand") &&
  theme.includes(".ph-bottom-sheet {") &&
  !theme.includes("margin-top: -92px") &&
  !theme.includes(".ph-menu-sand-strip") &&
  tabbar.includes("ph-menu-sand") &&
  tabbar.includes("-ml-6") && !tabbar.includes("-translate-x-1/2"));
/* Popup di atas menu + pasir (bug Fishing Cat 2 Jan 2027):
   semua PopupCard + ConfirmDialog portal ke body, tidak
   terkurung stacking panel bawah. */
check("semua popup/detail portal ke body di atas menu bawah",
  popupCard.includes("Portal ke body untuk SEMUA popup") &&
  (popupCard.match(/createPortal\(/g) ?? []).length >= 2 &&
  !popupCard.includes("pb-[84px]") &&
  read("src/components/Ui.tsx").includes("createPortal(") &&
  read("src/components/Ui.tsx").includes("document.body"));
/* Semua badge alert tanda seru, bukan angka: menu bawah
   (termasuk Dermaga 2), Misi, Bos, Event, panel
   adegan. Jumlahnya tetap di aria-label. */
check("semua badge alert tanda seru bukan angka",
  !tabbar.includes('badge === 1 ? "!" : badge') &&
  tabbar.includes('ph-badge absolute -right-1 -top-5') &&
  tabbar.includes('z-20 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">!</span>') &&
  !home.includes("{claimable}\n        </span>") &&
  !home.includes("{badge}\n        </span>") &&
  (home.match(/ph-badge/g) ?? []).length >= 2 &&
  !read("src/components/Hud.tsx")
    .includes("{claimable}\n          </span>") &&
  !read("src/components/ScenePanels.tsx")
    .includes("{badge}\n        </span>"));
/* Saldo koin muat penuh: dua baris (saldo + /dtk), profil
   kiri atas diperpanjang DAN dilebarin ke bawah (90px,
   margin bawah negatif supaya baris HUD tidak terdorong)
   supaya dua baris nama+zona muat utuh, Peta dari profil
   itu, kartu Peta kanan dihapus. */
check("saldo koin dua baris muat, banner preview map kiri atas lebar ke bawah, tanpa kartu kanan",
  home.includes("MapBanner") &&
  home.includes("min-w-0 flex-1 self-stretch") &&
  home.includes("w-[222px] shrink-0") &&
  home.includes("min-[360px]:w-[232px]") &&
  home.includes("min-[390px]:w-[248px]") &&
  home.includes("min-[412px]:w-[264px]") &&
  home.includes("h-12 w-[98px] shrink-0 min-[412px]:w-[108px]") && !home.includes("-mb-6") &&
  home.includes("banner preview map lokasi sekarang") &&
  home.includes("flex min-w-0 flex-1 flex-col justify-center gap-0.5") &&
  home.includes("const cpsText = `+${fmt(cps, notation)}/sec`;") &&
  !home.includes("block truncate whitespace-nowrap text-[13px]") &&
  !home.includes("block truncate whitespace-nowrap text-[9.5px]") &&
  theme.includes(".btn-sambal:disabled, .btn-jual:disabled,") &&
  theme.includes("filter: saturate(0.15);") &&
  !home.includes("MapIconButton") &&
  home.includes("current location") &&
  home.includes('controller.setTab("peta")'));
/* Scene turun mentok alas pasir, tanpa gap laut-pasir:
   adegan memenuhi barisnya sampai belakang menu+pasir
   (tanpa padding bawah 100px), kontrol Lempar digeser
   naik setinggi menu (offset bawah 106/108px). */
check("menu seperti semula + layout terkunci fixed",
  app.includes("Menu seperti semula") &&
  app.includes("fixed inset-0") && app.includes("overscroll-none") &&
  app.indexOf("<TabBar") < app.indexOf('aria-label={panelOpen') &&
  tabbar.includes("pt-7") &&
  home.includes("calc(var(--ph-menu-h) + 8px)") &&
  home.includes("calc(var(--ph-menu-h) + 64px)"));

/* Panel terbuka: adegan utuh, HUD penuh, CAST ukuran
   penuh memudar di belakang sheet (bukan strip sempit). */
check("panel terbuka: CAST+Auto ukuran penuh memudar, bukan ringkas sempit",
  home.includes("<BaitChip controller={controller} open={baitOpen}") &&
  home.includes("<CastButton controller={controller} />") &&
  home.includes("<AutoCard controller={controller} />") &&
  !home.includes("<CastButton controller={controller} compact />"));
check("panel terbuka: HUD penuh koin+misi+skill+pengaturan tetap ada",
  home.includes("<CoinPill controller={controller} />") &&
  home.includes("<MissionButton controller={controller} wide />") &&
  home.includes("<SkillButton controller={controller} wide />") &&
  home.includes("IconSettings"));
/* Misi diperkecil disamakan ikon header kecil di sampingnya
   (permintaan 1 Jan 2027): cuma logo + bawahnya tulisan
   Misi, ukuran persis TopIcon, tanpa kartu misi harian
   lebar; satu tombol yang sama di mode penuh dan compact. */
check("misi kartu kecil logo+label seperti ikon header",
  home.includes('{"Mission"}') &&
  home.includes('<IconQuest className="h-6 w-6" />') &&
  !home.includes("QuestCard") &&
  home.includes("const HEADER_BOX =") &&
  home.includes('wide ? "min-w-0 w-full" : "w-11"') &&
  home.includes('className="grid grid-cols-4 gap-1.5"') &&
  home.includes("<MissionButton controller={controller} wide />"));
/* Popup Misi dipisah 3 menu tab (permintaan Andrian
   1 Jan 2027): Misi Harian, Pencapaian, Musim — isi tiap
   tab sendiri, tidak lagi satu gulungan campur. */
check("popup Misi 3 menu tab Misi Harian/Pencapaian/Musim",
  missions.includes('label: "Daily Missions"') &&
  missions.includes('label: "Achievements"') &&
  missions.includes('label: "Season"') &&
  missions.includes("grid-cols-3") &&
  missions.includes('tab === "harian" && <PeriodMissions') &&
  missions.includes('tab === "pencapaian"') &&
  missions.includes("<MissionsList controller={controller} />") &&
  missions.includes('tab === "musim"') &&
  missions.includes("<PrestigeCard controller={controller} />") &&
  missions.includes("<PelayaranCard controller={controller} />") &&
  missions.includes("<SkillTrees controller={controller} />"));
check("panel terbuka: gameplay tidak resize, adegan geser naik mulus transform saja",
  !home.includes("MapIconButton") &&
  home.includes("/sec`;") && !home.includes("CoinGainCard") &&
  home.includes("Gameplay tidak pernah resize") &&
  home.includes('"translate3d(0, -17dvh, 0)"') &&
  !home.includes("translateY(-15%)") &&
  !home.includes("translateY(-19%)"));
/* Popup Bos dibenerin (1 Jan 2027): arena ikan bos besar,
   chip hadiah singkat, tombol Tantang lebar penuh — bukan
   kartu sempit teks bertumpuk tombol melayang. */
check("popup Bos: arena ikan besar + chip hadiah + Tantang penuh",
  read("src/components/WorldSections.tsx")
    .includes("speciesId={`bos-${zone.id}`}") &&
  read("src/components/WorldSections.tsx")
    .includes("h-14 w-full items-center justify-center") &&
  read("src/components/WorldSections.tsx")
    .includes("Three fight phases") &&
  !read("src/components/WorldSections.tsx")
    .includes("bg-red-500/10"));
check("minigame/reveal tetap fokus penuh saat panel terbuka",
  app.includes("<ReelOverlays") &&
  home.includes('"fixed inset-0 z-50"'));

/* Kartu upgrade ringkas seperti acuan. */
check("kartu pembantu: nama+jumlah, efek, harga, tombol Beli",
  upgrade.includes("Buy{buyAmount > 1") &&
  upgrade.includes("/sec") &&
  upgrade.includes("ph-price-col") || upgrade.includes("RibbonCard"));
check("kartu upgrade: nama+level/500, efek, harga, Tingkatkan",
  upgrade.includes("[${level}/${LEVEL_CAP}]") &&
  upgrade.includes("Level Up") &&
  upgrade.includes("upgradeShort") && upgrade.includes("shortBuff(option.mods)"));
check("Joran/Item/Kru/Talenta panel terpisah, bukan tab dalam satu menu",
  upgrade.includes("export function JoranScreen") &&
  upgrade.includes("export function ItemScreen") &&
  upgrade.includes("export function KruScreen") &&
  upgrade.includes("export function TalentaScreen") &&
  !upgrade.includes('role="tablist"') &&
  !upgrade.includes("subTab") &&
  app.includes('renderedPanel === "joran"') &&
  app.includes('renderedPanel === "item"') &&
  app.includes('renderedPanel === "kru"') &&
  app.includes('renderedPanel === "talenta"') &&
  app.includes('joran: "Rod"') &&
  app.includes('item: "Item"') && app.includes('kru: "Crew"') &&
  app.includes('talenta: "Talent"'));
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
check("urutan Kru: pemilih jumlah, kartu buff singkat (tanpa deskripsi header)",
  !kruSlice.includes("Tanpa batas level") &&
  kruSlice.indexOf("<BuyAmtSelector") <
    kruSlice.indexOf("<GeneratorCard"));
check("urutan Talenta: pemilih jumlah, kartu buff singkat (tanpa deskripsi header)",
  !talentaSlice.includes("Tanpa batas level") &&
  talentaSlice.indexOf("<BuyAmtSelector") <
    talentaSlice.indexOf("<UpgradeCard"));
/* Menu Item ada menu lagi (permintaan Andrian 1 Jan
   2027): Reel, Line, Special Bait, Hook, Boat — bar tab
   mentok kiri-kanan-atas garis bawah saja, isi hanya slot
   terpilih, badge ! slot terjangkau. Nama slot dari
   GEAR_SLOTS (Reel/Line/Special Bait/Hook/Boat). */
check("menu Item ada menu lagi Reel/Line/Special Bait/Hook/Boat",
  upgrade.includes('aria-label="Item menu"') &&
  upgrade.includes("grid-cols-5") &&
  upgrade.includes("ITEM_SLOTS.map") &&
  upgrade.includes("Open the ${x.name} item menu") &&
  upgrade.includes("gearOptionsForSlot(slot.id)") &&
  read("src/data/gear.ts").includes('name: "Reel"') &&
  read("src/data/gear.ts").includes('name: "Line"') &&
  read("src/data/gear.ts").includes('name: "Special Bait"') &&
  read("src/data/gear.ts").includes('name: "Hook"') &&
  read("src/data/gear.ts").includes('name: "Boat"'));
/* Skill menu sendiri di header (permintaan Andrian 1 Jan
   2027), bukan di dalam menu Talent lagi: ikon Skill
   sejajar Mission/Boss/Event (compact sejajar Mission),
   popup Skill isinya Season+Voyage, pohonnya popup layar
   penuh sendiri-sendiri. Talent tinggal upgrade level. */
check("Skill di header, bukan di menu Talent lagi",
  home.includes("function SkillButton") &&
  home.includes('{"Skill"}') &&
  home.includes('controller.setTab("skill")') &&
  home.includes("<SkillButton controller={controller} wide />") &&
  read("src/components/PixelIcons.tsx").includes("IconTopSkill") &&
  app.includes('tab === "skill"') &&
  app.includes("<SkillTrees controller={controller} topPad={false} />") &&
  !talentaSlice.includes("SkillTreeMenuButton") &&
  !talentaSlice.includes("openSkillLayer") &&
  !upgrade.includes("function SkillTreeMenuButton"));
check("Musim & Pelayaran masing-masing popup layar penuh sendiri",
  (() => {
    const map = read("src/components/SkillTreeMap.tsx");
    const popup = read("src/components/PopupCard.tsx");
    return map.includes('<SkillTreeButton layer="musim"') &&
      map.includes('<SkillTreeButton layer="pelayaran"') &&
      map.includes('openLayer === "musim" ? "Season Skills" : "Voyage Skills"') &&
      map.includes("fullscreen zClass=") &&
      map.includes("layer={openLayer}") &&
      popup.includes("fullscreen?: boolean") &&
      popup.includes("h-full w-full") &&
      /* Portal ke body: tanpa ini fixed terkurung card
         induk bertransform dan Season Skills kepotong. */
      popup.includes("createPortal(") &&
      popup.includes("document.body");
  })());
check("versi disamakan ke Release terbit 1.1.1, bukan naik versi baru",
  read("src/data/version.ts").includes('GAME_VERSION = "1.1.1"'));
/* Tampil berurutan: terkunci jauh tidak ditampilkan semua,
   hanya yang dimiliki/terbuka plus satu berikutnya. */
check("tampil berurutan Kru/Talenta/Item + petunjuk sisa opsi",
  read("src/engine/economy.ts").includes("visibleGenerators") &&
  read("src/engine/economy.ts").includes("visibleUpgrades") &&
  read("src/engine/economy.ts").includes("visibleGearOptions") &&
  kruSlice.includes("r.owned > 0 || r.index === nextIndex") &&
  talentaSlice.includes("r.level > 0 || r.index === nextIndex") &&
  upgrade.includes("visibleIds.has(option.id)") &&
  upgrade.includes("more crew") && upgrade.includes("more talents"));
/* Menu Joran pengecualian (permintaan Andrian 31 Des 2026
   malam): 16 rod tampil sekaligus, terang penuh termasuk
   yang terkunci — tanpa saringan visibleGearOptions dan
   tanpa redup opacity/saturate di kartunya. */
const joranSlice = upgrade.slice(
  upgrade.indexOf("export function JoranScreen"),
  upgrade.indexOf("export function KruScreen"));
check("menu Joran: 16 rod sekaligus terang penuh, tidak disaring/digelapkan",
  joranSlice.includes("{rods.map((option) => (") &&
  joranSlice.includes("<RodCard") &&
  !joranSlice.includes("visibleGearOptions") &&
  !joranSlice.includes("Masih ada") &&
  !joranSlice.includes("opacity-80") &&
  !joranSlice.includes("saturate-50"));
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
  spaceJson.includes("Lost Fish"));
check("nama paket tidak berubah agar save aman",
  spaceJson.includes('"name": "galatamax-abyss"'));
check("HUD Beranda tidak dipenuhi judul besar",
  !home.includes('text-2xl font-bold">Lost Fish'));

/* Banner preview map lokasi sekarang + nama lokasi,
   bukan profil/avatar + x/100. */
check("banner peta kiri atas nama lokasi sekarang, koleksi di menu Koleksi",
  home.includes("MapBanner") && !home.includes("ProfileBadge") &&
  home.includes("{zone.name}") &&
  home.includes("current location") &&
  !home.includes("{count}/100") &&
  read("src/screens/CollectionScreen.tsx").includes("{count}/{total}"));
check("popup tengah: bos/event/cuaca/pasar, umpan, detail i",
  read("src/components/ScenePanels.tsx").includes("<PopupCard") &&
  home.includes('"Bait Options & Practice"') &&
  read("src/components/Ui.tsx").includes("<PopupCard") &&
  !read("src/components/Ui.tsx").includes("anim-sheet-up") &&
  read("src/components/PopupCard.tsx").includes("bg-black/65") &&
  read("src/components/PopupCard.tsx").includes("Escape"));

/* Minigame ringkas: tombol tetap, info di popup i. */
const reel = read("src/components/ReelMinigame.tsx");
check("minigame: tombol utama ukuran tetap satu baris",
  reel.includes("h-[72px]") && reel.includes("whitespace-nowrap") &&
  reel.includes('const holdLabel') &&
  reel.includes('"HOLD"') && reel.includes('"RELEASE!"') &&
  !reel.includes("MENARIK\u2026 lepas sebelum putus") &&
  !reel.includes("translate-y-1 brightness-110"));
check("minigame: info ramai pindah ke ringkasan + popup i",
  reel.includes("pattern.desc") &&
  reel.includes("Minigame info") &&
  reel.includes("PERFECT") &&
  reel.includes("h-11 w-full") &&
  reel.includes("Skip (+"));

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
    .includes("<FisherRod start={grip}"));
check("tanpa dermaga semua zona, cooler pixel di boat, sprite kiriman Andrian",
  !read("src/components/ZoneScenes.tsx").includes("<Dock") &&
  !read("src/components/ZoneScenes.tsx").includes("function Dock") &&
  read("src/components/PixelHarborHome.tsx")
    .includes("Tanpa dermaga (dihapus semua zona)") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("cooler biru di") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("scale(0.52)") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("wajah cuman mata") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("layar segitiga") &&
  read("src/components/PixelSceneParts.tsx")
    .includes("cooler biru di") &&
  !read("src/components/PixelSceneParts.tsx")
    .includes("assets/pixel-fisher/rod.png"));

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
  read("src/screens/SettingsScreen.tsx").includes("Check Update") &&
  app.includes("Update Available") &&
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
  controller.includes("retry: true") &&
  controller.includes("retryDelay") &&
  controller.includes("loadSlow: loadFailures >= 2") &&
  controller.includes('window.addEventListener("online", retryNow)') &&
  app.includes("btn-krem-loading") &&
  app.includes("Connection is slow, the game is retrying on its own") &&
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

check("tanda dropdown expandable + tutorial tidak brojol + ikon misi clipboard",
  theme.includes("details > summary::after") &&
  theme.includes("details[open] > summary::after") &&
  upgrade.includes("Filter &amp; sort crew") &&
  upgrade.includes("Filter &amp; sort talents") &&
  read("src/screens/CollectionScreen.tsx")
    .includes("Filter &amp; sort collection") &&
  home.includes("<ChevronDown") &&
  read("src/screens/MapScreen.tsx").includes("<BookOpen") &&
  read("src/components/ReelMinigame.tsx").includes("<ChevronDown") &&
  read("src/components/Modals.tsx").includes("Details") &&
  read("src/components/Modals.tsx").includes("<ChevronRight") &&
  read("src/components/Guides.tsx")
    .includes("max-w-[min(28rem,calc(100dvw-1.5rem))]") &&
  read("src/components/Guides.tsx").includes("anim-fade-in") &&
  read("src/components/Guides.tsx")
    .includes("missions pay gems") &&
  !read("src/components/Guides.tsx").includes("trophy icon"));

check("popup skill tanpa saldo kurung/baris Status, tombol aktif-nonaktif",
  !read("src/components/SkillTreeMap.tsx").includes("(saldo ") &&
  !read("src/components/SkillTreeMap.tsx").includes(">Status</span>") &&
  read("src/components/SkillTreeMap.tsx").includes("hover:brightness-110") &&
  read("src/components/SkillTreeMap.tsx").includes("cursor-not-allowed"));

check("UI Dermaga: bar tab bukan card, mentok kiri-kanan-atas garis bawah saja, label tank putih, slot maks tanpa panah naik",
  !read("src/screens/DermagaScreen.tsx")
    .includes("bg-[var(--bg)]/95") &&
  read("src/screens/DermagaScreen.tsx")
    .includes('className="sticky top-0 z-10 mt-3 grid grid-cols-3 gap-1.5 border-b-2 border-[#8fa3e8] bg-[#fff6e3] px-3 py-2"') &&
  read("src/screens/DermagaScreen.tsx")
    .includes('width: "calc(100% + 24px)", marginLeft: -12, maxWidth: "none"') &&
  read("src/screens/DermagaScreen.tsx")
    .includes("onClick={() => pickSection(def.id)}") &&
  read("src/screens/DermagaScreen.tsx")
    .includes('<div className="mt-3">') &&
  read("src/screens/DermagaScreen.tsx")
    .includes("ph-on-dark relative h-52") &&
  read("src/screens/DermagaScreen.tsx")
    .includes("systems.aquarium.level >= G8.aquarium.maxLevel") &&
  theme.includes(".ph-on-dark .text-white") &&
  theme.includes('.ph-on-dark [class~="bg-black/30"]') &&
  !read("src/components/Ui.tsx")
    .includes('className="ph-panel rounded-3xl p-4 text-center"'));

console.log(`panel-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
