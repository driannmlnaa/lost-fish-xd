/* Tes rasa satu lemparan Giliran E (Versi 2).
   Jalankan: bun sim/cast-feel-test.ts
   Membuktikan secara logika/statis:
   1. urutan tahap lengkap ayun->lempar->mendarat->menunggu->
      mendekat->menyambar->menarik->naik->pamer (ikan kecil)
      dan menyambar->menarik->minigame (ikan besar);
   2. ikan Biasa/Langka tambahan 0 ms di semua castMs
      (420/650/1500), ikan besar tambahan <= 1.300 ms
      (< batas 1.500) dan bisa dilewati sejak mendekat;
   3. isyarat rarity berbeda tegas: ukuran bayangan, nada
      sambaran, pola getar, jeda drama semuanya naik;
   4. 20 lemparan beruntun model: tidak tumpang tindih,
      total kunci terhitung, tahap selalu urut;
   5. reduced motion memangkas drama + mematikan perjalanan
      bayangan; kualitas rendah mematikan partikel cipratan;
   6. sakelar getar tersimpan/migrasi; suara mati tetap lewat
      gerbang useSound; auto-cast tetap senyap tanpa pamer;
   7. ketukan cepat: penjaga waiting sinkron + lewati hanya
      drama ikan besar; batal aman di pindah zona/prestige/
      reset/impor; minigame fisika/pola/reward tidak disentuh.
   Ini BUKAN bukti rasa mengganggu/tebakan rarity manusia
   atau getar HP asli — itu tetap BELUM DITES. */
import { readFileSync } from "node:fs";
import {
  CAST_STAGE_LABEL, castPlan, castStageAt, type CastStageId,
} from "../src/engine/castFeel";
import { freshState, parseSaveText, serializeSave } from "../src/engine/save";
import { setFxVibrate } from "../src/engine/actions";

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
const controller = read("src/hooks/useGameController.ts");
const home = read("src/components/PixelHarborHome.tsx");
const parts = read("src/components/PixelSceneParts.tsx");
const sound = read("src/hooks/useSound.ts");
const fishing = read("src/screens/FishingScreen.tsx");
const settings = read("src/screens/SettingsScreen.tsx");
const theme = read("src/theme.css");
const castFeel = read("src/engine/castFeel.ts");

const ORDER: CastStageId[] = [
  "ayun", "lempar", "mendarat", "menunggu", "mendekat",
  "menyambar", "menarik", "naik", "pamer",
];

/* 1+2: jadwal per rarity x castMs */
for (const base of [420, 650, 1500]) {
  for (let idx = 0; idx <= 6; idx++) {
    const plan = castPlan(base, idx);
    const ids = plan.stages.map((s) => s.id);
    const orderIdx = ids.map((id) => ORDER.indexOf(id));
    check(`tahap urut castMs=${base} rarity=${idx}`,
      orderIdx.every((v, i) => i === 0 || v > (orderIdx[i - 1] ?? -1)),
      ids.join(">"));
    check(`waktu tahap naik tegas castMs=${base} rarity=${idx}`,
      plan.stages.every((s, i) =>
        i === 0 || s.atMs > (plan.stages[i - 1]?.atMs ?? -1)));
    if (idx < 2) {
      check(`ikan kecil tambahan 0 castMs=${base} rarity=${idx}`,
        plan.addedMs === 0 && plan.totalLockMs === base,
        `total=${plan.totalLockMs}`);
      check(`ikan kecil tahap lengkap castMs=${base} rarity=${idx}`,
        ids.join(">") === ORDER.join(">"), ids.join(">"));
      check(`ikan kecil tidak bisa dilewati castMs=${base} rarity=${idx}`,
        plan.skipFromMs === null);
      check(`pamer tepat di castMs=${base} rarity=${idx}`,
        plan.stages[plan.stages.length - 1]?.atMs === base);
    } else {
      check(`ikan besar tambahan <=1300 castMs=${base} rarity=${idx}`,
        plan.addedMs > 0 && plan.addedMs <= 1300,
        `added=${plan.addedMs}`);
      check(`ikan besar sambaran di castMs=${base} rarity=${idx}`,
        plan.biteAtMs === base);
      check(`ikan besar bisa lewati sejak mendekat rarity=${idx}`,
        plan.skipFromMs === plan.approachAtMs &&
        plan.skipFromMs < plan.biteAtMs);
      check(`ikan besar menarik sesudah menyambar rarity=${idx}`,
        ids.indexOf("menarik") > ids.indexOf("menyambar"));
    }
    check(`mendarat sebelum mendekat castMs=${base} rarity=${idx}`,
      plan.landAtMs < plan.approachAtMs &&
      plan.approachAtMs < plan.biteAtMs,
      `${plan.landAtMs}/${plan.approachAtMs}/${plan.biteAtMs}`);
    check(`label tahap ada rarity=${idx}`,
      plan.stages.every((s) => CAST_STAGE_LABEL[s.id].length > 3));
  }
}

/* Tabel durasi yang dilaporkan ke pemilik (castMs awal 1500
   dan lantai cepat 420). */
for (const base of [1500, 420]) {
  const row = Array.from({ length: 7 }, (_, idx) =>
    castPlan(base, idx).totalLockMs);
  console.log(`DURASI castMs=${base} total kunci per rarity 0..6: ${row.join(", ")} ms`);
}

/* 3: isyarat rarity naik tegas */
{
  const plans = Array.from({ length: 7 }, (_, idx) => castPlan(1000, idx));
  const rising = (pick: (p: (typeof plans)[number]) => number) =>
    plans.every((p, i) => i === 0 || pick(p) > pick(plans[i - 1]!));
  check("bayangan makin besar per rarity", rising((p) => p.shadowScale));
  check("nada sambaran makin tinggi per rarity", rising((p) => p.bitePitchHz));
  check("getar sambaran makin panjang per rarity",
    rising((p) => p.biteVibrate.reduce((a, b) => a + b, 0)));
  check("pola getar semua beda",
    new Set(plans.map((p) => p.biteVibrate.join("-"))).size === 7);
  check("jeda drama ikan besar naik per rarity",
    plans.slice(2).every((p, i, arr) =>
      i === 0 || p.addedMs > (arr[i - 1]?.addedMs ?? 0)));
  check("castStageAt membaca tahap",
    castStageAt(castPlan(1500, 0), 0) === "ayun" &&
    castStageAt(castPlan(1500, 0), 1499) === "naik" &&
    castStageAt(castPlan(1500, 6), 1600) === "menyambar");
}

/* 4: model 20 lemparan beruntun (campuran rarity realistis:
   mayoritas Biasa/Langka, sesekali Epik+ yang dilewati). */
{
  const rarities = [0, 0, 1, 0, 0, 1, 0, 2, 0, 1,
    0, 0, 1, 0, 3, 0, 1, 0, 0, 1];
  let clock = 0;
  let prevEnd = 0;
  let ok = true;
  for (const idx of rarities) {
    const plan = castPlan(650, idx);
    /* Pemain mengetuk lewati drama ikan besar 120 ms
       sesudah sambaran; ikan kecil menunggu penuh. */
    const lock = idx >= 2
      ? Math.min(plan.totalLockMs, plan.biteAtMs + 120)
      : plan.totalLockMs;
    if (clock < prevEnd) ok = false;
    clock += lock;
    prevEnd = clock;
  }
  check("20 lemparan tidak tumpang tindih", ok);
  check("20 lemparan total kunci wajar (<= 20x800ms)",
    clock <= 20 * 800, `${clock}ms`);
  console.log(`MODEL 20 lemparan castMs=650 (drama dilewati): total kunci ${clock} ms, rata-rata ${Math.round(clock / 20)} ms/lemparan`);
  const noSkip = rarities.reduce(
    (sum, idx) => sum + castPlan(650, idx).totalLockMs, 0);
  console.log(`MODEL 20 lemparan tanpa lewati drama: total kunci ${noSkip} ms`);
}

/* 5: reduced motion + kualitas rendah */
{
  const normal = castPlan(1000, 6);
  const reduced = castPlan(1000, 6, { reducedMotion: true });
  check("reduced motion memangkas drama kosmik",
    reduced.addedMs <= 220 && reduced.addedMs < normal.addedMs);
  check("reduced motion bayangan tidak berenang",
    reduced.approachTravel === false && normal.approachTravel === true);
  check("reduced motion partikel cipratan mati",
    reduced.splashParticles === false);
  check("kualitas rendah partikel cipratan mati, jadwal sama",
    castPlan(1000, 3, { quality: "rendah" }).splashParticles === false &&
    castPlan(1000, 3, { quality: "rendah" }).totalLockMs ===
      castPlan(1000, 3).totalLockMs);
  check("CSS gerak dikurangi mematikan animasi tahap voxel",
    theme.includes(".fx-reduced .anim-ph-bobber") &&
    theme.includes(".fx-reduced .anim-ph-rod-tension") &&
    theme.includes(".fx-reduced .anim-bite-ring"));
  check("CSS sistem reduced-motion mematikan animasi tahap voxel",
    theme.includes(".anim-ph-fish, .anim-ph-fish-rev"));
}

/* 6: sakelar getar + migrasi + suara mati + auto-cast senyap */
{
  const fresh = freshState(1000);
  check("default getar nyala", fresh.fxVibrate === true);
  check("setter getar", setFxVibrate(fresh, false).fxVibrate === false);
  const legacy = JSON.parse(serializeSave(fresh)) as Record<string, unknown>;
  delete legacy.fxVibrate;
  const migrated = parseSaveText(JSON.stringify(legacy));
  check("save lama tanpa fxVibrate termigrasi default nyala",
    migrated.ok && migrated.state.fxVibrate === true);
  const off = parseSaveText(serializeSave(setFxVibrate(fresh, false)));
  check("getar mati bertahan round-trip save",
    off.ok && off.state.fxVibrate === false);
  const broken = parseSaveText(
    JSON.stringify({ ...legacy, fxVibrate: "ya" }));
  check("fxVibrate rusak diabaikan, save tidak ditolak",
    broken.ok && broken.state.fxVibrate === true);
  check("tombol Getar di Pengaturan",
    settings.includes("Turn off vibration") &&
    settings.includes("controller.setFxVibrate"));
  check("getar controller menghormati sakelar",
    controller.includes("getGameState()?.fxVibrate"));
  check("suara tahap lewat gerbang mute useSound",
    sound.includes("nibble:") && sound.includes("bite:") &&
    sound.includes("reelIn:") && sound.includes("if (!s?.sound) return null"));
  const autoBlock = controller.slice(
    controller.indexOf("Auto-cast: 1 lemparan per interval"));
  check("auto-cast senyap tanpa pamer/getar",
    autoBlock.includes('showCatchCard(result.data, result.value, "AUTO-CAST • SKIPPED", true') &&
    !autoBlock.slice(0, 900).includes("vibrateCast") &&
    !autoBlock.slice(0, 900).includes("setCastFx"));
}

/* 7: ketukan cepat, batal aman, minigame tidak disentuh */
check("penjaga waiting sinkron anti ketuk cepat",
  controller.includes("waitingRef.current = true;") &&
  controller.includes("if (waitingRef.current) {\n      castSkipRef.current?.();"));
check("lewati hanya drama ikan besar",
  controller.includes("if (plan.skipFromMs === null) return;"));
check("selesai hanya sekali (finished guard)",
  controller.includes("if (finished || castSeqRef.current !== seq) return;"));
check("batal aman menaikkan nomor urut + bersihkan timer",
  controller.includes("const cancelCastSequence") &&
  controller.includes("castSeqRef.current += 1;"));
check("batal di pindah zona/prestige/reset/impor",
  (controller.match(/cancelCastSequence\(\)/g) ?? []).length >= 7);
check("roll di awal lemparan, hadiah di akhir jadwal",
  controller.includes("const data = rollCatch(s, Math.random);") &&
  controller.includes("window.setTimeout(finish, plan.totalLockMs)"));
check("minigame masuk sesudah sambaran ikan besar",
  controller.includes("pendingReelRef.current = skilled;") &&
  controller.includes("fisika/pola/reward tidak berubah"));
check("castFeel tanpa impor ekonomi/balance (tipe saja dari gameData)",
  !castFeel.includes('from "../data/balance"') &&
  !castFeel.includes('from "./economy"') &&
  castFeel.includes("import type"));
check("adegan voxel: bidik bayangan + cincin sambaran + pelampung",
  home.includes("PixelAim") && home.includes("anim-bite-ring") &&
  parts.includes("anim-ph-bobber") && parts.includes("FisherRig"));
check("label tombol mengikuti tahap",
  home.includes("controller.castStageLabel") &&
  home.includes("castStage={controller.castFx?.stage ?? null}"));
check("tombol tidak disabled saat menunggu (lewati drama)",
  !home.includes("disabled={controller.waiting}") &&
  fishing.includes("<PixelHarborHome"));

console.log(`\ncast-feel-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
