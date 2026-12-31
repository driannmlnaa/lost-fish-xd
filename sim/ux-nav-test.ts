/* Tes navigasi & unlock bertahap Giliran B (Versi 2).
   Jalankan: bun sim/ux-nav-test.ts
   Membuktikan secara logika/statis:
   1. maksimal 5 tab utama; Misi & Pengaturan dari ikon HUD,
      Pengaturan & Save terpisah dari layar Misi;
   2. unlock bertahap Koleksi/Dermaga + panel adegan, pemain
      lama/prestige tidak dikunci lagi, alasan terkunci jelas;
   3. peta ketukan fitur lama: semua <= 2 ketukan, tidak ada
      fitur hilang dari sumber UI;
   4. petunjuk kartu tujuan per layar tidak menyuruh tombol
      yang tidak ada di layar itu;
   5. ikon adegan berlabel/aria, target >= 44px, panel bisa
      ditutup dan berada di dalam adegan (tidak menimpa tombol
      lempar/statistik), strip lama tidak bertumpuk lagi;
   6. model tinggi layar mancing 360x800 muat tanpa gulir.
   Ini BUKAN bukti visual viewport persis 360x800 — itu tetap
   BELUM DITES sampai difoto di HP asli. */
import { readFileSync } from "node:fs";
import { freshState } from "../src/engine/save";
import {
  FEATURE_MAP, MAIN_TABS, fishingHeightTotal, goalHint,
  scenePanelUnlock, tabUnlock, type NextGoal, type ScreenId,
} from "../src/engine/ux";
import type { GameState } from "../src/engine/types";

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
const tabBar = read("src/components/TabBar.tsx");
const hud = read("src/components/Hud.tsx");
const fishing = read("src/screens/FishingScreen.tsx");
const home = read("src/components/PixelHarborHome.tsx");
const panels = read("src/components/ScenePanels.tsx");
const missions = read("src/screens/MissionsScreen.tsx");
const settings = read("src/screens/SettingsScreen.tsx");
const app = read("src/App.tsx");
const season = read("src/components/SeasonSections.tsx");

/* 1: lima menu bawah Joran/Item/Kru/Talenta/Dermaga; Koleksi dari
   ikon adegan di bawah Pasar; mancing=home default & peta=popup
   bukan menu bawah */
check("MAIN_TABS memuat joran paling kiri + item, tanpa menu Beranda",
  MAIN_TABS.includes("joran") && MAIN_TABS.includes("item") &&
  MAIN_TABS.includes("kru") &&
  MAIN_TABS.includes("talenta") && !MAIN_TABS.includes("upgrade" as never) &&
  MAIN_TABS.indexOf("joran") < MAIN_TABS.indexOf("item") &&
  MAIN_TABS.length === 8, MAIN_TABS.join(","));
check("tab bar grid-cols-5, Koleksi bukan menu bawah",
  tabBar.includes("grid-cols-5") && !tabBar.includes("grid-cols-4") &&
  !tabBar.includes('id: "koleksi"'));
check("ikon Koleksi di adegan di bawah Pasar, membuka popup koleksi",
  home.indexOf('aria-label="Buka popup Pasar"') >= 0 &&
  home.indexOf('aria-label="Buka popup Pasar"') <
    home.indexOf('data-tutorial="tab-koleksi"') &&
  home.includes("IconMenuCollection") &&
  home.includes('aria-label') &&
  home.includes('"Buka popup Koleksi Ikan"') &&
  home.includes('controller.setTab("koleksi")') &&
  !home.includes("Buka panel Koleksi"));
check("Misi bukan tab di bilah bawah",
  !tabBar.includes('"misi"') || tabBar.includes('type Tab = ScreenId'));
check("ikon trofi Misi + gerigi Pengaturan di HUD",
  hud.includes('data-tutorial="hud-misi"') &&
  hud.includes('aria-label="Buka Pengaturan & Save"') &&
  hud.includes("hadiah siap diklaim"));
check("Pengaturan & Save tidak lagi di layar Misi",
  !missions.includes("SettingsSection") &&
  !missions.includes("Ekspor Save") &&
  !missions.includes("Hapus save dan mulai dari nol") &&
  settings.includes("Slot Cadangan") &&
  settings.includes("Pengaturan & Save"));
check("popup Pengaturan dirender App + X/ketuk luar menutup",
  app.includes("settingsOpen") &&
  app.includes("onClose={closeSettings}") &&
  settings.includes("ph-settings-card") &&
  settings.includes('aria-label="Tutup Pengaturan"') &&
  missions.includes("controller.goBack"));

/* 2: unlock bertahap */
const fresh = freshState(0);
check("pemain baru: Mancing/Peta/Kru/Talenta terbuka",
  tabUnlock(fresh, "mancing").unlocked &&
  tabUnlock(fresh, "peta").unlocked &&
  tabUnlock(fresh, "kru").unlocked &&
  tabUnlock(fresh, "talenta").unlocked);
check("pemain baru: Koleksi terkunci dengan alasan tangkapan pertama",
  !tabUnlock(fresh, "koleksi").unlocked &&
  tabUnlock(fresh, "koleksi").reason.includes("tangkapan pertamamu"));
check("pemain baru: Dermaga terkunci menyebut zona 3 Danau Kabut",
  !tabUnlock(fresh, "dermaga").unlocked &&
  tabUnlock(fresh, "dermaga").reason.includes("zona 3") &&
  tabUnlock(fresh, "dermaga").reason.includes("Danau Kabut"));
const caught: GameState = { ...fresh, catches: 1 };
check("sesudah 1 tangkapan Koleksi terbuka",
  tabUnlock(caught, "koleksi").unlocked);
const migrated: GameState = { ...fresh, coins: 280, lifetimeEarned: 280 };
check("save migrasi berkoin tidak dikunci Koleksi",
  tabUnlock(migrated, "koleksi").unlocked);
/* Pemain lama sesudah Pindah Musim: zona musim ini 1 lagi,
   tetapi highestZoneEver tinggi — tidak dikunci lagi. */
const veteran: GameState = {
  ...fresh, unlockedZoneIds: ["kolam-desa"], highestZoneEver: 12,
  catches: 5000, prestigeCount: 3,
};
check("pemain lama/prestige: Dermaga+Koleksi tetap terbuka",
  tabUnlock(veteran, "dermaga").unlocked &&
  tabUnlock(veteran, "koleksi").unlocked);
const zone3: GameState = {
  ...fresh,
  unlockedZoneIds: ["kolam-desa", "sungai-jernih", "danau-kabut"],
  highestZoneEver: 3,
};
check("zona 3 membuka Dermaga", tabUnlock(zone3, "dermaga").unlocked);

/* Panel adegan: syarat dari balance.ts */
check("cuaca terkunci di zona 1, alasan menyebut zona 2",
  !scenePanelUnlock(fresh, "cuaca").unlocked &&
  scenePanelUnlock(fresh, "cuaca").reason.includes("zona 2"));
check("event terkunci di zona 1, alasan menyebut zona 5",
  !scenePanelUnlock(fresh, "event").unlocked &&
  scenePanelUnlock(fresh, "event").reason.includes("zona 5"));
check("pasar terkunci di zona 1, alasan menyebut zona 7",
  !scenePanelUnlock(fresh, "pasar").unlocked &&
  scenePanelUnlock(fresh, "pasar").reason.includes("zona 7"));
check("bos selalu bisa dibuka panelnya",
  scenePanelUnlock(fresh, "bos").unlocked);
const zone8: GameState = {
  ...fresh, highestZoneEver: 8,
  unlockedZoneIds: Array.from({ length: 8 }, (_, i) => `z${i}`),
};
check("zona 8: cuaca/event/pasar terbuka",
  scenePanelUnlock(zone8, "cuaca").unlocked &&
  scenePanelUnlock(zone8, "event").unlocked &&
  scenePanelUnlock(zone8, "pasar").unlocked);
check("sesudah prestige panel cuaca jujur terkunci lagi (efek mati)",
  !scenePanelUnlock(veteran, "cuaca").unlocked &&
  scenePanelUnlock(veteran, "cuaca").reason.includes("zona 2"));

/* 3: peta ketukan fitur lama */
check("semua fitur lama <= 2 ketukan",
  FEATURE_MAP.every((f) => f.taps <= 2),
  FEATURE_MAP.filter((f) => f.taps > 2).map((f) => f.feature).join(","));
check("peta ketukan mencakup >= 30 fitur", FEATURE_MAP.length >= 30,
  String(FEATURE_MAP.length));
const featureSources: [string, string][] = [
  ["Lempar umpan", home],
  ["Latihan Tarik Ikan", home],
  ["Auto-cast", home],
  ["Cuaca", panels],
  ["Event", panels],
  ["Bos", panels],
  ["Pasar", panels],
  ["Pindah Musim", missions],
  ["Pelayaran", season],
  ["Otomatisasi", season],
  ["Achievement", missions],
  ["Statistik", missions],
  ["Ekspor Save", settings],
  ["Slot Cadangan", settings],
  ["Petunjuk Menu", settings],
  ["Hapus save dan mulai dari nol", settings],
];
for (const [needle, src] of featureSources) {
  check(`fitur "${needle}" masih ada di UI`, src.includes(needle));
}

/* 4: petunjuk tujuan per layar */
const screens: ScreenId[] = [
  "mancing", "peta", "joran", "item", "kru", "talenta", "koleksi", "dermaga",
  "misi", "pengaturan",
];
const goals: NextGoal[] = [
  { kind: "lempar", label: "Lempar", cost: 0, progress: 0, etaSec: null, affordable: true, tab: "mancing" },
  { kind: "zona", label: "Buka Sungai", cost: 100, progress: 1, etaSec: 0, affordable: true, tab: "peta" },
  { kind: "upgrade", label: "Naikkan Reel", cost: 200, progress: 1, etaSec: 0, affordable: true, tab: "talenta" },
  { kind: "pembantu", label: "Beli Pembantu", cost: 500, progress: 0.5, etaSec: 600, affordable: false, tab: "kru" },
  { kind: "selesai", label: "Semua zona", cost: 0, progress: 1, etaSec: null, affordable: false, tab: "peta" },
];
let hintOk = true;
let hintDetail = "";
for (const goal of goals) {
  for (const screen of screens) {
    const hint = goalHint(goal, screen);
    /* Tombol Lempar Umpan hanya boleh disebut di tab Mancing. */
    if (screen !== "mancing" && hint.includes("tombol oranye")) {
      hintOk = false;
      hintDetail = `${goal.kind} di ${screen}: ${hint}`;
    }
    /* "di menu ini" hanya boleh di layar tujuan sendiri. */
    if (screen !== goal.tab && hint.includes("di menu ini")) {
      hintOk = false;
      hintDetail = `${goal.kind} di ${screen}: ${hint}`;
    }
    if (!hint) { hintOk = false; hintDetail = "petunjuk kosong"; }
  }
}
check("petunjuk tujuan tidak menyuruh tombol di layar lain",
  hintOk, hintDetail);
check("tujuan lempar di Misi menyuruh ketuk kartu ke Mancing",
  goalHint(goals[0]!, "misi").includes("ketuk kartu ini buat kembali ke home"));
check("tujuan talenta mampu di Pengaturan menyuruh ke menu Talenta",
  goalHint(goals[2]!, "pengaturan").includes("ketuk buat ke menu Talenta"));
check("tujuan pembantu mampu menyuruh ke menu Kru",
  goalHint({ ...goals[3]!, affordable: true, etaSec: 0 }, "pengaturan")
    .includes("ketuk buat ke menu Kru"));

/* 5: ikon adegan + panel */
check("strip cuaca/event/bos tidak lagi bertumpuk di layar mancing",
  !fishing.includes("<WeatherStrip") &&
  !fishing.includes("<EventPanel") &&
  !fishing.includes("<BossCard") &&
  !fishing.includes("<SystemsStrip"));
check("ikon adegan terpasang di dalam adegan",
  home.includes("<SceneOverlays") &&
  home.indexOf("<SceneOverlays controller") > 0 &&
  home.includes('data-tutorial="cast"') &&
  fishing.includes("<PixelHarborHome"));
check("empat ikon berlabel Cuaca/Event/Bos/Pasar",
  ["Cuaca", "Event", "Bos", "Pasar"].every((l) => panels.includes(`label: "${l}"`)));
check("ikon target >= 44px (h-[52px] w-14) + label 12px",
  panels.includes("h-[52px] w-14") && panels.includes("text-[12px]"));
check("ikon aria-expanded + aria-label keadaan terkunci/badge",
  panels.includes("aria-expanded={open}") &&
  panels.includes("terkunci, ketuk untuk melihat syaratnya") &&
  panels.includes("butuh perhatian"));
check("popup tengah bos/event/cuaca/pasar, bisa ditutup, dialog berlabel",
  panels.includes("<PopupCard") &&
  !panels.includes("absolute inset-x-2 bottom-") &&
  read("src/components/PopupCard.tsx").includes('role="dialog"'));
check("panel pasar jalan pintas ke subtab Pasar Dermaga",
  panels.includes('controller.openDermaga("pasar")'));

/* 6: model tinggi 360x800 */
check("model tinggi mancing tanpa mekanik <= 800",
  fishingHeightTotal(false) <= 800, String(fishingHeightTotal(false)));
check("model tinggi mancing dengan strip mekanik <= 800",
  fishingHeightTotal(true) <= 800, String(fishingHeightTotal(true)));

console.log(`ux-nav-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
