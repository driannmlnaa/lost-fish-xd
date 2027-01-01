/* Tes batch 1 Jan 2027 malam: Challenge bos langsung masuk
   minigame (popup Bos/Peta hilang di klik yang sama), logo
   peta kiri atas dihapus, kotak Mission/Skill/Boss/Event
   presisi sama, Pet di atas Index mengganti ikon Market
   (Market di Dermaga tetap), character di dalam perahu
   tanpa mulut.
   Jalankan: bun sim/boss-header-test.ts */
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
const controller = read("src/hooks/useGameController.ts");
const world = read("src/components/WorldSections.tsx");
const panels = read("src/components/ScenePanels.tsx");
const map = read("src/screens/MapScreen.tsx");
const reel = read("src/components/ReelMinigame.tsx");
const popup = read("src/components/PopupCard.tsx");
const home = read("src/components/PixelHarborHome.tsx");
const parts = read("src/components/PixelSceneParts.tsx");
const dermaga = read("src/screens/DermagaScreen.tsx");
const drawChar = read("tools/draw-character.py");
const app = read("src/App.tsx");
const petPanel = read("src/components/PetPanel.tsx");

/* Challenge: startBoss balik true hanya kalau minigame
   mulai; kedua pemanggil menutup popupnya di klik sama. */
check("startBoss balik boolean, gagal mulai balik false",
  controller.includes("const startBossAction = useCallback((zoneId: string): boolean =>") &&
  controller.includes("pendingBossRef.current = { zoneId, reward: status.reward };") &&
  (controller.match(/return false;/g) ?? []).length >= 2 &&
  controller.includes("return true;"));
check("popup Bos hilang saat Challenge berhasil",
  world.includes("if (controller.startBoss(zone.id)) onStarted?.();") &&
  panels.includes("<BossCard controller={controller} onStarted={onClose} />") &&
  panels.includes("onClose={() => setOpen(null)}"));
check("popup Peta hilang saat Boss berhasil",
  map.includes("if (controller.startBoss(zone.id)) onBossStarted?.();") &&
  map.includes("onBossStarted={onClose}"));
check("minigame di atas popup card (z-60 > z-55)",
  reel.includes("fixed inset-0 z-[60]") &&
  popup.includes('zClass = "z-[55]"'));

/* Logo peta kiri atas dihapus, banner + nama zona tetap. */
check("tanpa logo peta di banner kiri atas",
  !home.includes("IconMenuMap") &&
  home.includes("Tanpa logo peta di kiri atas") &&
  home.includes("MapBanner") &&
  home.includes('controller.setTab("peta")'));

/* Mission/Skill/Boss/Event presisi sama: grid 4 kolom,
   satu kelas kotak bersama, wrapper Boss/Event contents. */
check("kotak Mission/Skill/Boss/Event grid 4 kolom sama persis",
  home.includes('className="grid grid-cols-4 gap-1.5"') &&
  home.includes("const HEADER_BOX =") &&
  (home.match(/\$\{HEADER_BOX\}/g) ?? []).length === 3 &&
  home.includes("h-12 shrink-0") &&
  home.includes('wide ? "contents"') &&
  !home.includes("flex-[2_1_0%]") &&
  (home.match(/HEADER_BOX_LABEL/g) ?? []).length === 4);

/* Pet di atas Index, ikon Market dihapus, Market tetap. */
check("Pet tepat di atas Index, ikon Market hilang",
  home.indexOf('onOpenPanel("cuaca")') <
    home.indexOf('controller.setTab("pet")') &&
  home.indexOf('controller.setTab("pet")') <
    home.indexOf('data-tutorial="tab-koleksi"') &&
  !home.includes('aria-label={"Open Market popup"}') &&
  !home.includes('onOpenPanel("pasar")') &&
  home.includes("<PawPrint") &&
  home.includes("<PetShape petId={activePet.id}"));
check("Market-nya sendiri tetap di Dermaga",
  dermaga.includes('section === "pasar"') ||
  dermaga.includes('"pasar"'));

/* Character di dalam perahu, pet di belakang lambung,
   mulut dihapus. */
check("character pixel duduk tanpa kaki di dalam sampan (x237 y486, grip ikut)",
  parts.includes("<image href={characterPng} x={237} y={486}") &&
  parts.includes("<FisherRod start={grip}") &&
  reel.includes("shoulder={{ x: 78, y: 106 }} lift={snap.tension}"));
check("kucing kelihatan: pet sesudah cooler, sebelum lambung",
  parts.indexOf("coolerPng") <
    parts.indexOf('<foreignObject x="116" y="650"') &&
  parts.indexOf('<foreignObject x="116" y="650"') <
    parts.indexOf("boatPng} x={-25}") &&
  parts.includes("pet={pet}"));
check("Pet popup sendiri, tidak ada menu Pet di Dock",
  app.includes('tab === "pet"') &&
  app.includes("<PetPanel controller={controller} />") &&
  petPanel.includes("Adopt") &&
  petPanel.includes("bg-gradient-to-b from-[#bfe9ff]") &&
  !dermaga.includes('section === "pet"') &&
  dermaga.includes('def.id !== "pet"') &&
  dermaga.includes("grid-cols-3"));
check("mulut character dihapus dari generator sprite",
  !drawChar.includes("rect(23, 26, 25, 27") &&
  !drawChar.includes("MOUTH =") &&
  parts.includes("tanpa mulut"));

console.log(`boss-header-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
