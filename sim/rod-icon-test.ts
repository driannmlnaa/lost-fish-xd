/* Tes ikon 16 joran + joran di tangan character (31 Des 2026).
   Jalankan: bun sim/rod-icon-test.ts
   Membuktikan: tiap joran tangga rarity punya gambar SVG
   sendiri (motif + warna batang unik), kartu menu Item dan
   popup detail i memakainya, dan joran di sampan (FisherRig
   semua zona) serta minigame membaca joran terpasang.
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
check("joran sampan membaca joran terpasang",
  scene.includes("s.gear.equipped.joran") &&
  scene.includes("stroke={rodArt.blank}") &&
  scene.includes("fill={rodArt.accent}"));

const reel = src("src/components/ReelMinigame.tsx");
check("joran minigame membaca joran terpasang",
  reel.includes("s.gear.equipped.joran") &&
  reel.includes("rodArtFor(equippedRodId)") &&
  reel.includes("<FisherRod") &&
  reel.includes("rodArt={rodArt}"));

const home = src("src/components/PixelHarborHome.tsx");
check("chip joran beranda memakai RodImage terpasang",
  home.includes("<RodImage gearId={rod.id} width={30} />"));

console.log(`rod-icon-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
