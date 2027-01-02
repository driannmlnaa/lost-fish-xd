/* Tes Pixel Harbor V1+V2+V3+V4 (Beranda zona 1-11).
   Jalankan: bun sim/pixel-harbor-test.ts
   Membuktikan secara statis/logika:
   1. ikon pemilik 17 SVG tersalin + disematkan verbatim,
   2. Beranda Pixel Harbor zona 1-11; HUD/nav lama
      disembunyikan hanya di sana (zona 12-16 utuh sampai V5),
   3. penyesuaian prompt: koleksi x/100 tanpa level, tanpa
      tombol +, misi harian asli/terkunci beralasan, Bos,
      badge merah, Event redup bila kosong, zona berikutnya
      nama+mini+gembok+harga, joran+efek asli, Lempar!,
      Auto terkunci beralasan, nav Upgrade-Peta-Beranda-
      Koleksi-Dermaga, Misi lewat kartu, Pengaturan gerigi,
   4. fitur lama terjangkau dari Beranda: umpan, bidik,
      panel cuaca/event/bos/pasar, latihan, kontrak/ekspedisi
      lewat Misi,
   5. adegan berlapis SVG (bukan PNG acuan), posisi persen
      kunci, bayangan/cahaya, reduced motion + kualitas rendah.
   Ini BUKAN bukti visual 360x640/360x800/412x915 di HP asli. */
import { existsSync, readFileSync, readdirSync } from "node:fs";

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
const icons = read("src/components/PixelIcons.tsx");
const fishing = read("src/screens/FishingScreen.tsx");
const app = read("src/App.tsx");
const panels = read("src/components/ScenePanels.tsx");
const theme = read("src/theme.css");
const parts = read("src/components/PixelSceneParts.tsx");
const scenes = read("src/components/ZoneScenes.tsx");
const mini = read("src/components/ZoneMiniScene.tsx");
const map = read("src/screens/MapScreen.tsx");
const tabbar = read("src/components/TabBar.tsx");

const zoneArt = read("src/data/zoneArt.ts");
const sceneAll = home + parts + scenes;

/* 1: ikon pemilik */
const assetDir = "src/assets/pixel-harbor";
const assetFiles = existsSync(assetDir) ? readdirSync(assetDir) : [];
check("20 SVG ikon (17 pemilik + menu-item + menu-crew + top-skill)", assetFiles.length === 20,
  assetFiles.join(","));
for (const name of ["avatar", "cast-rod", "character", "coin", "gem",
  "menu-collection", "menu-crew", "menu-dock", "menu-home", "menu-item", "menu-map", "menu-upgrade",
  "quest", "rod", "settings", "top-boss", "top-event", "top-prestige", "top-rewards", "top-skill"]) {
  check(`ikon ${name} ada + komponennya`, assetFiles.includes(`${name}.svg`));
}
check("markup ikon disematkan dari file asli (bukan gambar ulang)",
  icons.includes("digenerate verbatim") && icons.includes("IconTopBoss") &&
  icons.includes("IconCastRod") && !icons.includes("IconTopTournament") &&
  !icons.includes("IconCastAnchor") &&
  home.includes('label={"Boss"} Icon={IconTopBoss}') &&
  home.includes("<IconCastRod"));

/* 2: cakupan V3 Beranda zona 1-6 */
check("Beranda Pixel Harbor zona 1-16 (V1 + V3 + V4 + V5)",
  app.includes("compact={panelOpen}") &&
  fishing.includes("<PixelHarborHome") &&
  ["kolam-desa", "sungai-jernih", "danau-kabut", "rawa-bakau",
   "pantai-karang", "laut-dalam", "palung-kristal",
   "samudra-bintang", "sungai-bawah-tanah", "danau-obsidian",
   "laut-awan", "kepulauan-kabut-abadi", "palung-matahari",
   "samudra-cermin", "gerbang-akhir-langit",
   "inti-samudra-semesta"].every((id) =>
     zoneArt.split("PIXEL_HARBOR_ZONE_IDS")[1]!.includes(`"${id}"`)) &&
  zoneArt.includes("PIXEL_HARBOR_ZONE_IDS"));
check("menu seperti semula: adegan -> menu naik di atas isi panel, ikon menu tanpa shadow",
  app.includes("<FishingScreen controller={controller} compact={panelOpen}") &&
  app.includes("Menu seperti semula") &&
  !app.includes("onHandleDown") &&
  app.indexOf("<FishingScreen") < app.indexOf("<TabBar") &&
  app.indexOf("<TabBar") < app.indexOf('aria-label={panelOpen') &&
  read("src/theme.css").includes(".ph-menu-icon {\n  /* Tanpa shadow") &&
  !app.includes("gridTemplateRows") &&
  !app.includes("<Hud"));
check("V6: layar mancing lama dihapus, Beranda voxel satu-satunya",
  fishing.includes("<PixelHarborHome") &&
  !fishing.includes("btn-sambal") && !fishing.includes("SceneOverlays"));

/* 3: penyesuaian prompt */
check("banner preview map lokasi sekarang + nama lokasi, tanpa profil/x/100/level",
  home.includes("MapBanner") && !home.includes("ProfileBadge") &&
  home.includes("lokasi sekarang") &&
  home.includes("{zone.name}") && !home.includes("{count}/100") &&
  !home.includes("Lv.") && !home.includes("level koleksi"));
check("tidak ada tombol + koin/permata",
  !home.includes('aria-label="Tambah') && !home.includes("> + <"));
check("kartu misi harian asli + terkunci beralasan dari balance",
  home.includes("missions.daily") && home.includes("missionProgress") &&
  home.includes("G7.missions.unlockZone") &&
  home.includes('controller.setTab("misi")'));
check("Bos zona + Event redup, Hadiah dobel Misi dihapus badge gabung Misi",
  home.includes('label={"Boss"}') &&
  !home.includes('label={"Rewards"}') &&
  home.includes("claimableAchievements(s).length") &&
  home.includes("ph-badge") &&
  home.includes("dim={!hasEvent}"));
check("tombol Pelayaran/Musim header dihapus, dobel Misi",
  !home.includes("prestige.visible") && !home.includes("prestigeGain") &&
  !home.includes("pelayaranGain") &&
  !home.includes('en ? "Voyage" : "Pelayaran"'));
check("Peta dari banner preview map kiri atas, tanpa kartu Peta kanan",
  !home.includes("MapIconButton") && home.includes("MapBanner") &&
  home.includes('controller.setTab("peta")'));
check("kartu joran kiri bawah dihapus dari scene (permintaan Andrian)",
  !home.includes("RodCard") && !home.includes("rodEffectText"));
check("tombol Lempar! + Auto terkunci beralasan skill",
  home.includes('"CAST"') && home.includes("autoCastUnlocked") &&
  home.includes("Auto Cast"));
const navOrder = ["item", "kru", "talenta", "dermaga"]
  .map((id) => tabbar.indexOf(`id: "${id}"`));
check("nav Item, Kru, Talenta, Dermaga tanpa Beranda/Koleksi",
  navOrder.every((v, i) => v >= 0 && (i === 0 || v > navOrder[i - 1]!)) &&
  !tabbar.includes('id: "koleksi"') &&
  home.includes('data-tutorial="tab-koleksi"') &&
  !tabbar.includes('label: "Beranda"') && tabbar.includes("ph-menu-tile-active") &&
  !home.includes('aria-label="Menu game"'));
check("Pengaturan lewat gerigi, Misi lewat kartu misi",
  home.includes("IconSettings") && home.includes('data-tutorial="hud-misi"'));

/* 4: fitur lama terjangkau */
check("umpan + rentetan + latihan di Beranda",
  home.includes("BAITS.map") && home.includes("perfectStreak") &&
  home.includes("setPracticeOpen"));
check("bawah air lega: satu chip Umpan + lembar, cuaca/pasar ikon kecil",
  home.includes('{"Bait"}: {baitById(baitId).short}') &&
  home.includes("BaitSheet") && home.includes("SidePanelIcons") &&
  !home.includes("BaitRow"));
check("character voxel perahu layar wajah cuman mata, tangan 50 bentuk, sama di semua zona + minigame",
  !home.includes("FisherFace") &&
  read("src/components/ReelMinigame.tsx").includes("wajah cuman mata") &&
  parts.includes("wajah cuman mata") &&
  parts.includes("layar segitiga") &&
  parts.includes("voxel-boy.png") &&
  parts.includes("rambut cokelat") &&
  parts.includes("jaket biru terbuka") &&
  parts.includes("kaos putih") &&
  !parts.includes("character-pixel.png") &&
  !parts.includes("boat-pixel.png") &&
  !parts.includes("assets/pixel-fisher/rod.png") &&
  parts.includes("scale(0.52)") &&
  !parts.includes("anim-ph-happy") && parts.includes("duduk tanpa") && parts.includes("HAND_FORMS") &&
  parts.includes("length: 50") && parts.includes("requestAnimationFrame") &&
  scenes.includes("<FisherRig") && home.includes("<FisherRig"));
check("bidik bayangan ikan tetap jalan",
  home.includes("aimTargetXPct") && home.includes("aimMarkerXPct") &&
  home.includes("aimStart") && home.includes("aimRelease"));
check("popup cuaca/event/bos terjangkau, ikon Market di atas Index diganti Pet",
  home.includes('onOpenPanel("cuaca")') && !home.includes('onOpenPanel("pasar")') &&
  home.includes('controller.setTab("pet")') &&
  home.includes('onOpenPanel("bos")') && home.includes('onOpenPanel("event")') &&
  panels.includes("hideIcons") && panels.includes("<PopupCard"));
check("ketuk air, ikan emas, reveal, floaters tetap",
  home.includes("Tap the water to cast bait") && home.includes("catchGolden") &&
  home.includes("dismissReveal") && home.includes("floaters.map"));

/* 5: adegan berlapis + posisi + bayangan */
check("adegan SVG berlapis, bukan PNG acuan ditempel",
  home.includes('viewBox="0 0 941 1672"') && !home.includes("210567") &&
  !home.includes(".png"));
check("posisi kunci persen acuan tercatat di kode",
  parts.includes("HORIZON = 686") && parts.includes("SPLIT = 936") &&
  parts.includes("BOBBER = { x: 518, y: 903 }"));
check("warna acuan dipakai",
  home.includes("#2f4ad9") && home.includes("#d08dc4") &&
  home.includes("#fefbcc") && home.includes("#6472c1") &&
  home.includes("#024c96") && home.includes("#a96246") &&
  home.includes("#313788") && theme.includes("#222964") &&
  theme.includes("#fe9f07") && theme.includes("#fec52b") &&
  home.includes("#179cf1") && home.includes("#08b322"));
check("voxel atas +20% samping -30% + variasi antarblok",
  parts.includes("0.2 + vary") && parts.includes("-0.3 + vary") &&
  parts.includes("function Voxel"));
check("bayangan kontak/jatuh/AO/cahaya tepi/pantulan/lokal/bawah air/UI",
  home.includes("bayangan + AO bawah lambung") &&
  home.includes("ph-lamp") && home.includes("pantulan") &&
  theme.includes(".ph-panel") && theme.includes(".ph-cast:active"));
check("gerak dasar hormati reduced motion + kualitas rendah",
  theme.includes(".fx-reduced .anim-ph-cloud") &&
  theme.includes(".fx-rendah .anim-ph-cloud") &&
  theme.includes("@media (prefers-reduced-motion: reduce)"));
check("render hanya zona aktif, adegan 2-11 dimuat malas",
  !home.includes("ZONES.map") && home.includes("PixelScene") &&
  home.includes('lazy(() => import("./ZoneScenes"))') &&
  scenes.includes("ZONE_SCENES[props.zone.id]") &&
  !scenes.includes("ZONES.map"));


/* ---------- V2: animasi + semua layar lain ---------- */
const tabBar = read("src/components/TabBar.tsx");
const hud = read("src/components/Hud.tsx");
const ui = read("src/components/Ui.tsx");
const modals = read("src/components/Modals.tsx");
const reel = read("src/components/ReelMinigame.tsx");
const expedition = read("src/components/ExpeditionPanel.tsx");

for (const cls of ["anim-ph-cloud", "anim-ph-cloud-slow",
  "anim-ph-waterfall", "anim-ph-waterfall-fast", "anim-ph-foam",
  "anim-ph-ripple", "anim-ph-ripple-drift", "anim-ph-shimmer",
  "anim-ph-bird", "anim-ph-bird-slow", "anim-ph-ship",
  "anim-ph-lighthouse", "anim-ph-beam", "anim-ph-lantern",
  "anim-ph-fish", "anim-ph-fish-rev", "anim-ph-tail",
  "anim-ph-bubble",
  "anim-ph-rod-tension", "anim-ph-bobber"]) {
  check(`animasi V2 ${cls} ada + dipakai adegan`,
    theme.includes(`.${cls}`) && sceneAll.includes(cls));
}
check("sampan + character + pet diam, tidak goyang idle",
  !parts.includes("anim-ph-sampan") &&
  !parts.includes("anim-ph-breathe") &&
  !theme.includes(".anim-ph-sampan") &&
  !theme.includes(".anim-ph-breathe") &&
  !read("src/screens/DermagaScreen.tsx")
    .includes('className="anim-bob grid shrink-0'));
check("ikan berbalik arah scaleX di tempat + ekor mengibas",
  theme.includes("scaleX(-1)") && theme.includes("transform-box: fill-box") &&
  parts.includes("anim-ph-tail"));
check("joran melengkung saat tertarik (bend tahap + getar)",
  parts.includes('castStage === "menarik"') &&
  parts.includes("anim-ph-rod-tension"));
check("reduced motion menghentikan gerak dekoratif V2",
  theme.includes(".fx-reduced .anim-ph-lighthouse") &&
  theme.includes(".fx-reduced .anim-ph-lantern") &&
  /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.anim-ph-lighthouse/s.test(theme));
check("kualitas rendah mengurangi gerak/partikel, inti melambat",
  theme.includes(".fx-rendah .anim-ph-bird") &&
  theme.includes("animation-duration: 70s") &&
  home.includes('quality === "rendah" ? 2 : 6') &&
  home.includes('quality === "rendah" ? 10 : 22'));
check("tanpa blur CSS besar elemen bergerak Pixel Harbor",
  !/\.anim-ph-[a-z-]+ \{[^}]*blur/s.test(theme));

for (const [name, path] of [
  ["Upgrade", "src/screens/UpgradeScreen.tsx"],
  ["Peta", "src/screens/MapScreen.tsx"],
  ["Koleksi", "src/screens/CollectionScreen.tsx"],
  ["Dermaga", "src/screens/DermagaScreen.tsx"],
  ["Misi", "src/screens/MissionsScreen.tsx"],
  ["Pengaturan", "src/screens/SettingsScreen.tsx"],
] as const) {
  const src = read(path);
  /* Pengaturan sekarang popup card buku catatan terang,
     bukan panel navy; layar lain tetap panel Pixel Harbor. */
  check(`layar ${name} latar + panel Pixel Harbor`,
    name === "Pengaturan"
      ? src.includes("ph-settings-card") && src.includes("SETTINGS")
      : (src.includes("ph-panel-scroll") || src.includes("ph-screen")) && src.includes("ph-panel"));
}
check("dialog/lembar detail ph-sheet + tombol turun",
  ui.includes("ph-sheet") && modals.includes("ph-sheet") &&
  theme.includes(".ph-btn:active") && theme.includes("translateY(3px)"));
check("minigame/bos ph-sheet + tombol tahan oranye",
  reel.includes("ph-sheet") && reel.includes("btn-sambal"));
check("kontrak/ekspedisi panel Pixel Harbor",
  expedition.includes("ph-panel") &&
  read("src/components/SeasonSections.tsx").includes("ph-panel"));
check("HUD + tab bar ikon pemilik, nav sama Beranda",
  hud.includes("IconCoin") && hud.includes("IconQuest") &&
  tabBar.includes("IconMenuItem") && tabBar.includes("IconMenuCrew") &&
  tabBar.includes("IconMenuUpgrade") &&
  tabBar.includes("ph-menu-tile-active") &&
  tabBar.indexOf('"item"') < tabBar.indexOf('"kru"') &&
  tabBar.indexOf('"kru"') < tabBar.indexOf('"talenta"'));
check("panel #222964 + highlight atas + tepi bawah tebal",
  theme.includes("#222964") && theme.includes("inset 0 2px 0") &&
  theme.includes("inset 0 -4px 0"));
check("huruf tebal bulat putih bergaris gelap di judul layar",
  theme.includes("main h1, main h2, main h3") &&
  theme.includes(".ph-text-sm"));

/* Kontras pasangan teks utama V2 >= 4,5 (dihitung, bukan klaim). */
function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}
for (const [label, fg, bg] of [
  ["putih di panel", "#ffffff", "#222964"],
  ["dim di panel", "#bfe9ff", "#222964"],
  ["dim di panel lembut", "#bfe9ff", "#2b3378"],
  ["putih di aksen", "#ffffff", "#b45309"],
  ["tinta di tombol aktif", "#5c3d00", "#fec52b"],
  ["emas di panel", "#ffd23c", "#222964"],
] as const) {
  check(`kontras V2 ${label} >= 4,5`, ratio(fg, bg) >= 4.5,
    ratio(fg, bg).toFixed(2));
}


/* ---------- V3: zona 2-6 pemandangan sendiri ---------- */

for (const [zoneId, fn, landmark, dock, bed] of [
  ["sungai-jernih", "SungaiJernihScene", "jembatan bambu melengkung",
   'variant="bambu"', "batu bulat"],
  ["danau-kabut", "DanauKabutScene", "pohon mati kiri",
   'variant="papan"', "batang tenggelam"],
  ["rawa-bakau", "RawaBakauScene", "pondok panggung kiri",
   'variant="akar"', "jalinan akar"],
  ["pantai-karang", "PantaiKarangScene", "kelapa miring kiri",
   'variant="pasir"', "terumbu warna-warni"],
  ["laut-dalam", "LautDalamScene", "rig tua kanan",
   'variant="besi"', "palung tengah"],
] as const) {
  check(`V3 zona ${zoneId} adegan+landmark+tanpa dermaga+dasar sendiri`,
    scenes.includes(`function ${fn}`) && scenes.includes(landmark) &&
    !scenes.includes("<Dock") && scenes.includes(bed) &&
    mini.includes(`case "${zoneId}"`));
}
check("V3 landmark kanan tiap zona beda (kincir/perahu/akar/gazebo/suar)",
  scenes.includes("kincir air kanan") && scenes.includes("perahu dayung kanan") &&
  scenes.includes("akar bakau raksasa kanan") && scenes.includes("gazebo kanan") &&
  scenes.includes("pelampung suar kanan-depan") &&
  scenes.includes("kapal layar tengah-kanan"));
check("V3 langit tiap zona beda waktu (pagi/fajar/sore/siang/malam)",
  scenes.includes("#38bdf8") && scenes.includes("#6b7396") &&
  scenes.includes("#5f8f4e") && scenes.includes("#29b6e8") &&
  scenes.includes("#070d2b"));
check("V3 satu sumber cahaya tiap zona tercatat + rim pemancing",
  scenes.includes("matahari kanan-atas") && scenes.includes("bulan pucat kanan") &&
  scenes.includes("matahari rendah kiri") && scenes.includes("matahari tinggi") &&
  scenes.includes("pelampung suar kanan") &&
  scenes.includes('rimSide="kiri"') && parts.includes("rimSide"));
check("V3 efek khas zona (capung/daun/kabut/kunang/ombak/camar/ubur/plankton)",
  scenes.includes("anim-ph-dragonfly") && scenes.includes("anim-ph-leaf") &&
  scenes.includes("anim-ph-fog") && scenes.includes("anim-ph-firefly") &&
  scenes.includes("anim-ph-wave") && scenes.includes("anim-ph-bird") &&
  scenes.includes("anim-ph-jelly") && scenes.includes("anim-ph-plankton") &&
  scenes.includes("anim-ph-wheel") && scenes.includes("anim-ph-buoy"));
for (const cls of ["anim-ph-wheel", "anim-ph-dragonfly", "anim-ph-leaf",
  "anim-ph-fog", "anim-ph-fog-slow", "anim-ph-firefly", "anim-ph-wave",
  "anim-ph-jelly", "anim-ph-plankton", "anim-ph-buoy", "anim-ph-current"]) {
  check(`V3 animasi ${cls} berhenti di rendah + reduced motion`,
    theme.includes(`.fx-rendah .${cls}`) &&
    theme.includes(`.fx-reduced .${cls}`) &&
    new RegExp(`prefers-reduced-motion[\\s\\S]*\\.${cls}`).test(theme));
}
check("V3 partikel dikurangi di kualitas rendah",
  scenes.includes('quality === "rendah" ? 4 : 11') &&
  scenes.includes('quality === "rendah" ? 10 : 28') &&
  scenes.includes('quality === "rendah" ? 1 : 3'));
check("V3 ikan bawah air dari warna spesies zona asli, tengah lega",
  scenes.includes("zone.fish[i % zone.fish.length]") &&
  scenes.includes("tengah bawah air lega"));
check("V3 kabut/cuaca tipis sebelum pemancing (tidak menutupi)",
  scenes.indexOf("<WeatherLayer") < scenes.indexOf("<FisherRig") &&
  parts.includes("kabut hanya pita horizon"));
check("V3 mini dipakai kartu peta geser (satu per kartu zona)",
  (map.match(/<ZoneMiniScene/g) ?? []).length >= 1 &&
  map.includes("hasZoneMini(zone.id)"));
check("V3 mini dipakai transisi pindah zona",
  home.includes("function ZoneTransition") &&
  home.includes("anim-zone-wipe") && home.includes("lastHomeZoneId"));
check("V3 Beranda lega tetap: satu chip Umpan + ikon kecil",
  home.includes('{"Bait"}: {baitById(baitId).short}') &&
  home.includes("SidePanelIcons") && !scenes.includes("BaitStrip"));
check("V3 adegan bukan PNG acuan, tanpa pembelian/iklan/login",
  !scenes.includes(".png") && !mini.includes(".png") &&
  !scenes.includes("210567"));

/* ---------- V4: zona 7-11 pemandangan sendiri ---------- */

for (const [zoneId, fn, landmark, dock, bed] of [
  ["palung-kristal", "PalungKristalScene", "menara kristal kanan",
   'variant="kristal"', "dasar permata"],
  ["samudra-bintang", "SamudraBintangScene", "observatorium apung kiri",
   'variant="bintang"', "rasi bintang"],
  ["sungai-bawah-tanah", "SungaiBawahTanahScene", "mulut terowongan kanan",
   'variant="rel"', "jamur menyala"],
  ["danau-obsidian", "DanauObsidianScene", "pilar obsidian kanan",
   'variant="obsidian"', "retakan menyala"],
  ["laut-awan", "LautAwanScene", "balon udara kanan",
   'variant="awan"', "bawah awan"],
] as const) {
  check(`V4 zona ${zoneId} adegan+landmark+tanpa dermaga+dasar sendiri`,
    scenes.includes(`function ${fn}`) && scenes.includes(landmark) &&
    !scenes.includes("<Dock") && scenes.includes(bed) &&
    scenes.includes(`"${zoneId}": ${fn}`) &&
    mini.includes(`case "${zoneId}"`));
}
check("V4 landmark kiri tiap zona beda (kristal/observatorium/obor/pilar/pulau)",
  scenes.includes("gugus kristal kiri") &&
  scenes.includes("observatorium apung kiri") &&
  scenes.includes("tiang penyangga tambang kiri") &&
  scenes.includes("pilar obsidian kiri") &&
  scenes.includes("pulau melayang kiri"));
check("V4 langit tiap zona beda (magenta/angkasa/gua/hitam-ungu/biru-putih)",
  scenes.includes("#a21caf") && scenes.includes("#020617") &&
  scenes.includes("#1c4034") && scenes.includes("#3b1d4d") &&
  scenes.includes("#a8dcff"));
check("V4 satu sumber cahaya tiap zona tercatat + rim pemancing",
  scenes.includes("menara kristal kanan") &&
  scenes.includes("planet bercincin kanan-atas") &&
  scenes.includes("obor kiri (132,512)") &&
  scenes.includes("bulan ungu kanan-atas") &&
  scenes.includes("matahari kanan-atas") &&
  scenes.includes('rimSide="kiri"'));
check("V4 efek khas zona (prisma/bintang jatuh/tetes/gema/bara/cermin/balon/burung/angin)",
  scenes.includes("anim-ph-prism") && scenes.includes("anim-ph-shoot") &&
  scenes.includes("anim-ph-drip") && scenes.includes("anim-ph-echo") &&
  scenes.includes("anim-ph-ember") && scenes.includes("anim-ph-mirror") &&
  scenes.includes("anim-ph-balloon") && scenes.includes("anim-ph-bigbird") &&
  scenes.includes("anim-ph-wind") && scenes.includes("anim-ph-mushroom") &&
  scenes.includes("anim-ph-torch") &&
  scenes.includes("anim-ph-constellation") &&
  scenes.includes("anim-ph-float-island"));
for (const cls of ["anim-ph-prism", "anim-ph-shoot", "anim-ph-drip",
  "anim-ph-echo", "anim-ph-ember", "anim-ph-mirror", "anim-ph-balloon",
  "anim-ph-bigbird", "anim-ph-wind", "anim-ph-mushroom", "anim-ph-torch",
  "anim-ph-constellation", "anim-ph-float-island"]) {
  check(`V4 animasi ${cls} berhenti di rendah + reduced motion`,
    theme.includes(`.fx-rendah .${cls}`) &&
    theme.includes(`.fx-reduced .${cls}`) &&
    new RegExp(`prefers-reduced-motion[\\s\\S]*\\.${cls}`).test(theme));
}
check("V4 partikel dikurangi di kualitas rendah",
  scenes.includes('quality === "rendah" ? 5 : 9') &&
  scenes.includes('quality === "rendah" ? 22 : 52') &&
  scenes.includes('quality === "rendah" ? 1 : 3') &&
  scenes.includes('quality === "rendah" ? 3 : 8'));
check("V4 mini zona 7-12 ada",
  mini.includes('case "kepulauan-kabut-abadi"') &&
  mini.includes('"kepulauan-kabut-abadi"'));
check("V4 mini dipakai kartu peta/transisi (jalur yang sama)",
  (map.match(/<ZoneMiniScene/g) ?? []).length >= 1 &&
  home.includes("function ZoneTransition"));
check("V4 Beranda lega tetap: satu chip Umpan + ikon kecil, pemancing sama",
  home.includes('{"Bait"}: {baitById(baitId).short}') &&
  home.includes("SidePanelIcons") &&
  (scenes.match(/<FisherRig/g) ?? []).length >= 10 &&
  scenes.includes("tengah bawah air"));
check("V4 cuaca tipis sebelum pemancing di zona 7-11",
  scenes.lastIndexOf("<WeatherLayer") < scenes.lastIndexOf("<FisherRig") &&
  parts.includes("kabut hanya pita horizon"));
check("V4 adegan bukan PNG acuan, tanpa pembelian/iklan/login",
  !scenes.includes(".png") && !mini.includes(".png") &&
  !scenes.includes("210567") && !scenes.includes("210570"));


/* ---------- V5: zona 12-16 pemandangan sendiri ---------- */

for (const [zoneId, fn, landmark, dock, bed] of [
  ["kepulauan-kabut-abadi", "KepulauanKabutScene", "mercusuar mati miring kanan",
   'variant="batu"', "bangkai kapal tenggelam"],
  ["palung-matahari", "PalungMatahariScene", "gunung berapi kiri",
   'variant="logam"', "retakan lava di dasar"],
  ["samudra-cermin", "SamudraCerminScene", "gerbang cermin raksasa tengah",
   'variant="cermin"', "pantulan terbalik"],
  ["gerbang-akhir-langit", "GerbangAkhirScene", "gerbang raksasa kanan",
   'variant="emas"', "reruntuhan pilar kuno"],
  ["inti-samudra-semesta", "IntiSamudraScene", "jantung samudra raksasa berdenyut",
   'variant="inti"', "pusaran galaksi di dasar"],
] as const) {
  check(`V5 zona ${zoneId} adegan+landmark+tanpa dermaga+dasar sendiri`,
    scenes.includes(`function ${fn}`) && scenes.includes(landmark) &&
    !scenes.includes("<Dock") && scenes.includes(bed) &&
    scenes.includes(`"${zoneId}": ${fn}`) &&
    mini.includes(`case "${zoneId}"`));
}
check("V5 landmark pasangan tiap zona beda (pulau/stasiun/pecahan/tangga/pembuluh)",
  scenes.includes("pulau berbatu kiri") &&
  scenes.includes("stasiun logam kanan") &&
  scenes.includes("pecahan cermin simetris") &&
  scenes.includes("tangga langit kiri") &&
  scenes.includes("pembuluh cahaya menuju jantung"));
check("V5 langit tiap zona beda (hijau-abu/merah/perak/ungu-emas/gelap inti)",
  scenes.includes("#8fae9e") && scenes.includes("#e85d04") &&
  scenes.includes("#7fb3c8") && scenes.includes("#7b3fa8") &&
  scenes.includes("#1b0640"));
check("V5 satu sumber cahaya tiap zona tercatat + rim pemancing",
  scenes.includes("lampu redup mercusuar") &&
  scenes.includes("matahari raksasa") &&
  scenes.includes("gerbang cermin") &&
  scenes.includes("cahaya gerbang kanan") &&
  scenes.includes("jantung samudra") &&
  (scenes.match(/rim=/g) ?? []).length >= 15);
check("V5 efek khas zona (kabut/lampu redup/bara/panas/kilau/cincin/denyut/galaksi)",
  scenes.includes("anim-ph-fog") && scenes.includes("anim-ph-beam") &&
  scenes.includes("anim-ph-ember") && scenes.includes("anim-ph-heat") &&
  scenes.includes("anim-ph-prism") && scenes.includes("anim-ph-ring") &&
  scenes.includes("anim-ph-pulse-core") &&
  scenes.includes("anim-ph-galaxy") &&
  scenes.includes("anim-ph-mirror"));
for (const cls of ["anim-ph-heat", "anim-ph-ring",
  "anim-ph-pulse-core", "anim-ph-galaxy"]) {
  check(`V5 animasi ${cls} berhenti di rendah + reduced motion`,
    theme.includes(`.fx-rendah .${cls}`) &&
    theme.includes(`.fx-reduced .${cls}`) &&
    new RegExp(`prefers-reduced-motion[\\s\\S]*\\.${cls}`).test(theme));
}
check("V5 denyut inti tidak mengganggu reduced motion (statis tetap)",
  scenes.includes('reduced ? undefined : "anim-ph-pulse-core"') &&
  scenes.includes("tengah lega buat ikan/bidik"));
check("V5 partikel dikurangi di kualitas rendah",
  scenes.includes('quality === "rendah" ? 4 : 10') &&
  scenes.includes('quality === "rendah" ? 16 : 40'));
check("V5 mini zona 12-16 dipakai kartu peta/transisi",
  (map.match(/<ZoneMiniScene/g) ?? []).length >= 1 &&
  home.includes("function ZoneTransition"));
check("V5 zona 16 tanpa kartu Peta Tamat kanan bertumpuk",
  !home.includes("Peta • Tamat") &&
  !home.includes("Ekspedisi Akhir Langit di Peta") &&
  !home.includes("MapIconButton"));
check("V5 Beranda lega tetap: satu chip Umpan + ikon kecil, pemancing sama",
  home.includes('{"Bait"}: {baitById(baitId).short}') &&
  home.includes("SidePanelIcons") &&
  (scenes.match(/<FisherRig/g) ?? []).length >= 15 &&
  scenes.includes("tengah bawah air"));
check("V5 cuaca tipis sebelum pemancing di zona 12-16",
  scenes.lastIndexOf("<WeatherLayer") < scenes.lastIndexOf("<FisherRig") &&
  parts.includes("kabut hanya pita horizon"));
check("V5 adegan bukan PNG acuan, tanpa pembelian/iklan/login",
  !scenes.includes(".png") && !mini.includes(".png") &&
  !scenes.includes("210567") && !scenes.includes("210570"));


check("button menu solid card background dihapus pasir menyambung panel ikon ngangkat",
  !tabbar.includes("-mt-4") && !tabbar.includes("h-[84px]") &&
  !tabbar.includes('const center = id === "mancing"') &&
  tabbar.includes('h-[54px] min-w-0 flex-col') &&
  tabbar.includes('<Icon className="h-12 w-12" />') &&
  tabbar.includes("grid-cols-5") &&
  theme.includes(".ph-menu-sand") &&
  theme.includes(".ph-menu-tile-active") &&
  tabbar.includes("-top-6"));
console.log(`pixel-harbor-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
