/* Tes ikon 16 joran + rod buatan builder di tangan character.
   Jalankan: bun sim/rod-icon-test.ts
   Membuktikan: tiap joran tangga rarity punya gambar SVG
   sendiri (motif + warna batang unik), kartu menu Item dan
   popup detail i memakainya, dan rod di boat (FisherRig
   semua zona) serta minigame memakai rod SVG buatan
   builder mengikuti joran terpasang ("pakai buatanmu aja
   rodnya", 1 Jan 2027), tangan nempel gagang, pet adegan
   agak sedikit besar, mekanik Echo jadi Blessing.
   Ini tes data/sumber, BUKAN bukti visual HP asli. */
import { readFileSync } from "node:fs";
import { GEAR_OPTIONS } from "../src/data/gear";
import { ROD_ART, ROD_IMAGES, rodArtFor, rodImageFor } from "../src/components/RodIcon";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}

const rods = GEAR_OPTIONS.filter((g) => g.slot === "joran");
check("16 joran", rods.length === 16, String(rods.length));
check("semua joran punya gambar",
  rods.every((r) => rodArtFor(r.id) !== undefined),
  rods.filter((r) => !rodArtFor(r.id)).map((r) => r.id).join(","));
check("tidak ada gambar yatim di luar 16 joran",
  Object.keys(ROD_ART).length === 16 &&
  Object.keys(ROD_ART).every((id) => rods.some((r) => r.id === id)));
check("gambar webp tiap joran unik (16 berkas berbeda)",
  new Set(rods.map((r) => rodImageFor(r.id))).size === 16 &&
  Object.keys(ROD_IMAGES).length === 16);
check("warna batang tiap joran unik",
  new Set(rods.map((r) => rodArtFor(r.id)!.blank)).size === 16);
check("warna gagang+aksen terisi hex",
  rods.every((r) => {
    const art = rodArtFor(r.id)!;
    return /^#[0-9a-f]{6}$/i.test(art.handle) &&
      /^#[0-9a-f]{6}$/i.test(art.accent);
  }));
/* Slot lain tidak ikut bergambar joran. */
check("peralatan non-joran tanpa gambar joran",
  GEAR_OPTIONS.filter((g) => g.slot !== "joran")
    .every((g) => rodArtFor(g.id) === undefined));

const src = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const upgrade = src("src/screens/UpgradeScreen.tsx");
check("kartu joran memakai RodImage terang",
  upgrade.includes('option.slot === "joran" && rodImageFor(option.id)') &&
  upgrade.includes("<RodImage gearId={option.id} width={54} />"));
check("detail i joran memakai RodImage besar",
  upgrade.includes("<RodImage gearId={option.id} width={240}"));

const scene = src("src/components/PixelSceneParts.tsx");
check("rod boat buatan builder, bukan sprite kiriman, tangan nempel",
  !scene.includes("assets/pixel-fisher/rod.png") &&
  scene.includes("rodArtFor(gearId)") &&
  scene.includes("s.gear.equipped.joran") &&
  scene.includes("menggenggam gagang persis di tengahnya") &&
  scene.includes("<FisherRod start={grip}"));
check("pet adegan agak sedikit besar di dalam boat",
  scene.includes("size={168}"));
check("character voxel referensi Andrian (rambut cokelat, jaket biru kaos putih, wajah cuman mata), tangan nempel rod",
  scene.includes("wajah cuman mata") &&
  scene.includes("HAND_FORMS") && scene.includes("length: 50") &&
  scene.includes("layar segitiga") &&
  scene.includes("voxel-boy.png") &&
  scene.includes("rambut cokelat") &&
  scene.includes("kaos putih") &&
  !scene.includes("character-pixel.png") &&
  !scene.includes("#0e6ee9"));

const reel = src("src/components/ReelMinigame.tsx");
check("rod minigame memakai FisherRod yang sama, tanpa lengan",
  reel.includes("<FisherRod") &&
  reel.includes("gripCell={1.17}") &&
  !reel.includes("shoulder"));
check("dua tangan bulat rapat di gagang di bibir perahu, character di dalam perahu wajah cuman mata",
  scene.includes("tangan-belakang") && scene.includes("tangan-utama") &&
  !scene.includes("lengan-kiri") && !scene.includes("lengan-kanan") &&
  scene.includes("cuman ada tangan aja") &&
  scene.includes("gripCell") && reel.includes("gripCell={1.17}") &&
  scene.includes("wajah cuman mata"));
check("rod pixel meruncing gerak smooth + gagang berbalut + reel berspool",
  scene.includes("blankPts") && scene.includes("13.5 * u") &&
  scene.includes("[-38, -10, 12, 20]") &&
  scene.includes('data-fisher-16bit="pixel-smooth"'));
check("mekanik Echo jadi Blessing",
  src("src/data/gameData.ts").includes('name: "Cave Blessing"') &&
  src("src/components/PixelHarborHome.tsx")
    .includes("`${m.gema}/${G6.zoneMechanics.gema.maxStacks}`") &&
  !src("src/data/gameData.ts").includes("Cave Echo"));

console.log(`rod-icon-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
