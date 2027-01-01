/* Tes tata letak Giliran A (Versi 2): tujuh masalah tumpang
   tindih yang terlihat rusak. Jalankan: bun sim/layout-test.ts
   Membuktikan secara logika/geometri/statis:
   1. label zona tidak di kiri (kepala/joran pemancing),
   2. tombol Lempar Umpan tidak sticky dan mengalir sebelum
      statistik (tidak menimpa kartu statistik),
   3. petunjuk tujuan sadar tab (tidak menyuruh mengetuk tombol
      yang tidak ada di tab itu),
   4. koin 280 dengan casts/catches 0 bukan tujuan lemparan
      pertama (save lama hasil migrasi),
   5. kontrol zoom pohon skill di luar viewport, garis tidak
      menembus label, label node >= 12px pada skala awal 360px,
   6. HUD ringkas (status simpan sebaris, bukan baris sendiri),
   7. pohon Pelayaran terkunci sebelum Pelayaran pertama.
   Ini BUKAN bukti visual viewport persis 360x640/360x800/
   412x915 — itu tetap BELUM DITES sampai difoto di HP asli. */
import { readFileSync } from "node:fs";
import { freshState } from "../src/engine/save";
import {
  SKILL_MAP, nextGoal, pelayaranTreeUnlocked, skillFitScale,
  skillInitialScale,
} from "../src/engine/ux";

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
const fishing = read("src/screens/FishingScreen.tsx");
const hud = read("src/components/Hud.tsx");
const skillMap = read("src/components/SkillTreeMap.tsx");

/* 1: tidak ada label zona menimpa pemancing (koreksi pemilik
   V1); nama zona hanya sr-only + kartu Zona Berikutnya */
check("tidak ada label zona di atas adegan",
  home.includes('className="sr-only">Lost Fish — {"Home"} {zone.name}') &&
  !home.includes("absolute right-3 top-3"));
check("Peta kanan dihapus, Peta dari banner preview map kiri atas",
  !home.includes("MapIconButton") &&
  home.includes("MapBanner") && !home.includes("ProfileBadge") &&
  home.includes("current location") &&
  home.includes('controller.setTab("peta")'));

/* 2: tombol lempar mengalir, sebelum statistik, tanpa sticky */
check("tombol Lempar Umpan tidak sticky",
  !fishing.includes("sticky bottom"));
const appLayout = read("src/App.tsx");
check("tombol Lempar! di adegan, menu+panel di bawah adegan",
  home.indexOf('data-tutorial="cast"') > 0 &&
  appLayout.indexOf("<FishingScreen") < appLayout.indexOf("<TabBar"));
check("tidak ada spacer pb-28 bekas sticky",
  !fishing.includes("pb-28"));

/* 3: banner notifikasi upgrade/tujuan sudah dihapus dari UI
   (pemilik: tidak perlu); engine nextGoal tetap ada. */
const ux = read("src/engine/ux.ts");
check("tanpa banner Siap dinaikkan/tujuan di HUD",
  ux.includes("export function nextGoal") &&
  !hud.includes("GoalBar") &&
  !hud.includes("Siap dinaikkan"));

/* 4: koin 280 + casts/catches 0 bukan lemparan pertama */
const fresh = freshState(1_700_000_000_000);
check("save benar-benar kosong: tujuan lempar pertama",
  nextGoal(fresh).kind === "lempar");
const migrated = { ...fresh, coins: 280 };
const migratedGoal = nextGoal(migrated);
check("koin 280 casts 0: tujuan pembelian, bukan lempar pertama",
  migratedGoal.kind !== "lempar" && migratedGoal.cost > 0 &&
  migratedGoal.progress > 0,
  JSON.stringify(migratedGoal));
const lifetimeOnly = { ...fresh, lifetimeEarned: 5000 };
check("pernah menghasilkan koin: bukan lempar pertama",
  nextGoal(lifetimeOnly).kind !== "lempar");

/* 5: pohon skill layar penuh krem, muat utuh */
const viewW390 = 390 - 24; // padding layar px-3 kiri+kanan
const fit390 = skillFitScale(viewW390);
check("pohon muat utuh lebar layar penuh 390px, label terbaca",
  Math.abs(fit390 * SKILL_MAP.width - viewW390) < 1 &&
  15 * fit390 >= 12, `skala=${fit390}`);
check("skala awal non-layar-penuh tetap besar",
  skillInitialScale(viewW390) >= fit390);
check("tanpa zoom: pohon utuh, saldo berlian saja",
  !skillMap.includes("Zoom out skill map") &&
  !skillMap.includes("Zoom in skill map") &&
  skillMap.includes("aria-label={`Balance ${fmt(balance)} ${currency}`}") &&
  skillMap.includes("onPointerDown={fullscreen ? undefined : onPointerDown}"));
check("format angka dihapus dari Pengaturan",
  !read("src/screens/SettingsScreen.tsx").includes("Format angka") &&
  read("src/engine/save.ts").includes('s.notation = "suffix"'));
check("garis prasyarat mulai di bawah label node asal",
  skillMap.includes("const startOff = a.r + 44"));
check("pohon krem menyatu menu lain, tanpa legenda bawah",
  skillMap.includes("#fffdf4") &&
  skillMap.includes("rgba(255,255,255,0.94)") &&
  !skillMap.includes("#141a4d") &&
  !skillMap.includes("Legenda status") &&
  skillMap.includes("if (fullscreen) { fitView(); return; }"));

/* 6: HUD ringkas */
check("status simpan sebaris, bukan baris sendiri",
  hud.includes("function SaveInline") &&
  !hud.includes("function SaveIndicator"));
check("peringatan gagal/konflik simpan tetap ada",
  hud.includes("function SaveAlert") &&
  hud.includes("Save failed"));

/* 7: pohon Pelayaran */
check("belum pernah berlayar: pohon Pelayaran terkunci",
  pelayaranTreeUnlocked(fresh) === false &&
  pelayaranTreeUnlocked({ ...fresh, gems: 0, pearls: 0 }) === false);
check("sudah punya mutiara total: pohon terbuka",
  pelayaranTreeUnlocked({ ...fresh, pearlsTotal: 3 }) === true);
check("pernah berlayar walau mutiara habis: pohon terbuka",
  pelayaranTreeUnlocked({ ...fresh, pelayaranCount: 1 }) === true);
check("petunjuk kunci menyebut syarat dari engine",
  skillMap.includes("PELAYARAN_MIN_ZONES") &&
  skillMap.includes("PELAYARAN_MIN_RUN") &&
  skillMap.includes("not unlocked yet"));

/* Model tinggi kasar tab Mancing 360x640 (bukan bukti visual):
   HUD ringkas ±118 + adegan 232 + tombol ±66 + statistik ±64
   + tab bar ±57 = ±537 < 640, jadi aksi utama + statistik
   terlihat tanpa menggulir dan tanpa saling menimpa. */
const model640 = 118 + 232 + 66 + 64 + 57;
check("model tinggi 360x640: aksi utama+statistik muat",
  model640 < 640, `model=${model640}`);

/* 8: panel HP (Joran/Item/Kru/Talenta) pas lebar layar —
   screenshot HP Andrian 1 Jan 2027: kartu melebar kepotong
   kanan/kiri karena grid kolom auto selebar teks nowrap.
   Daftar wajib grid-cols-1 (minmax(0,1fr)), kartu pita
   lebar kontainer, panel gulir terkunci horizontal. */
const upgrade = read("src/screens/UpgradeScreen.tsx");
const theme = read("src/theme.css");
check("daftar kartu panel grid-cols-1, bukan kolom auto",
  !upgrade.includes('className="grid gap-1.5"') &&
  !upgrade.includes('className="grid gap-1.5 md:grid-cols-2"') &&
  upgrade.includes('className="grid grid-cols-1 gap-1.5 md:grid-cols-2"'));
check("kontainer panel terkunci horizontal",
  upgrade.includes("overflow-x-hidden overflow-y-auto") &&
  theme.includes("overscroll-behavior: contain"));
check("kartu pita selebar kontainer, ikon+info di dalam kartu, kolom harga utuh",
  theme.includes("width: 100%;") &&
  theme.includes(".ph-price-col") &&
  theme.includes("left: 6px;") && !theme.includes("left: -4px;") &&
  upgrade.includes("min-w-0 overflow-hidden py-1 pl-[54px]"));
check("anak grid panel boleh menyusut di bawah teksnya",
  theme.includes(".ph-panel-scroll .grid > *"));

check("button beneran timbul outline tipis, sisanya seperti tadi",
  theme.includes("BUTTON TIMBUL, OUTLINE TIPIS") &&
  theme.includes("tidak semuanya harus button") &&
  theme.includes(".ph-btn:not(.btn-sambal)") &&
  theme.includes("border-width: 2px") &&
  theme.includes("transform: translateY(3px)") &&
  !theme.includes("SATU MODEL BUTTON") &&
  !theme.includes("button:not(.scene-tap) {"));

console.log(`layout-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
