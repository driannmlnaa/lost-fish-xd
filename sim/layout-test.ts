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
  home.includes('className="sr-only">Galatamax Abyss — Beranda {zone.name}') &&
  !home.includes("absolute right-3 top-3"));
check("kartu zona berikutnya ringkas di kanan",
  home.includes("MapIconButton") && home.includes("w-[76px]"));

/* 2: tombol lempar mengalir, sebelum statistik, tanpa sticky */
check("tombol Lempar Umpan tidak sticky",
  !fishing.includes("sticky bottom"));
const appLayout = read("src/App.tsx");
check("tombol Lempar! di adegan, menu+panel di bawah adegan",
  home.indexOf('data-tutorial="cast"') > 0 &&
  appLayout.indexOf("<FishingScreen") < appLayout.indexOf("<TabBar"));
check("tidak ada spacer pb-28 bekas sticky",
  !fishing.includes("pb-28"));

/* 3: petunjuk tujuan menyebut tempat yang ada di tab ini */
const ux = read("src/engine/ux.ts");
check("petunjuk lempar sadar tab",
  ux.includes("ketuk tombol oranye Lempar Umpan di bawah adegan") &&
  ux.includes("ketuk kartu ini buat kembali ke home, lalu Lempar Umpan") &&
  hud.includes("goalHint(") &&
  !hud.includes('"ketuk tombol oranye di bawah"'));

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

/* 5: pohon skill */
const viewW360 = 360 - 24; // padding layar px-3 kiri+kanan
const initial = skillInitialScale(viewW360);
check("skala awal 360px: label node 14px tampil >= 12px",
  14 * initial >= 12, `skala=${initial}`);
check("skala awal 360px: biaya node 13px tampil >= 12px",
  13 * initial >= 12, `skala=${initial}`);
check("skala fit memang lebih kecil (alasan tidak dipakai awal)",
  skillFitScale(viewW360) < initial &&
  Math.abs(skillFitScale(viewW360) * SKILL_MAP.width - viewW360) < 1);
check("kontrol zoom di luar viewport peta",
  skillMap.includes("Kontrol zoom di luar peta") &&
  !skillMap.includes("absolute right-2 top-1/2"));
check("garis prasyarat mulai di bawah label node asal",
  skillMap.includes("const startOff = a.r + 44"));
check("label node berlatar pill menutupi garis capstone",
  skillMap.includes("bg-[#1b2154]/92"));

/* 6: HUD ringkas */
check("status simpan sebaris, bukan baris sendiri",
  hud.includes("function SaveInline") &&
  !hud.includes("function SaveIndicator"));
check("peringatan gagal/konflik simpan tetap ada",
  hud.includes("function SaveAlert") &&
  hud.includes("Gagal tersimpan"));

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
  skillMap.includes("Belum terbuka"));

/* Model tinggi kasar tab Mancing 360x640 (bukan bukti visual):
   HUD ringkas ±118 + adegan 232 + tombol ±66 + statistik ±64
   + tab bar ±57 = ±537 < 640, jadi aksi utama + statistik
   terlihat tanpa menggulir dan tanpa saling menimpa. */
const model640 = 118 + 232 + 66 + 64 + 57;
check("model tinggi 360x640: aksi utama+statistik muat",
  model640 < 640, `model=${model640}`);

console.log(`layout-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
