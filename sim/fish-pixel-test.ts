/* Tes remodel 130 ikan pixel (1 Jan 2027): permintaan
   Andrian "remodel 130 ikan kecuali Forgotten, buat 130
   ikan berbeda". Membuktikan: total 130 ikan, 7 Forgotten
   tidak diremodel (ikon SVG kiriman tetap), 123 ikan
   lainnya sprite pixel unik semua (hash piksel beda
   semua), dan mutasi mengubah gambar. Jalankan:
   bun sim/fish-pixel-test.ts */
import { readFileSync } from "node:fs";
import { ALL_FISH } from "../src/data/gameData";
import {
  fishPixelGrid, fishPixelHash,
} from "../src/components/fishPixel";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}`);
  }
}

check("total 130 ikan", ALL_FISH.length === 130);
const forgotten = ALL_FISH.filter((f) => f.id.startsWith("forgotten-"));
const remodeled = ALL_FISH.filter((f) => !f.id.startsWith("forgotten-"));
check("7 Forgotten dikecualikan", forgotten.length === 7);
check("123 ikan diremodel", remodeled.length === 123);

const hashes = new Map<string, string>();
let duplicates = 0;
let empty = 0;
for (const fish of remodeled) {
  const grid = fishPixelGrid({
    speciesId: fish.id, color: fish.color, shape: fish.shape,
  });
  const filled = grid.cells.filter((c) => c !== null).length;
  if (filled < 200) empty++;
  const hash = fishPixelHash(grid);
  if (hashes.has(hash)) duplicates++;
  hashes.set(hash, fish.id);
}
check("123 sprite semuanya berbeda (hash unik)",
  hashes.size === 123 && duplicates === 0);
check("tidak ada sprite kosong/rusak", empty === 0);

/* Deterministik: spesies sama = gambar sama di semua sesi. */
const sample = remodeled[0]!;
const a = fishPixelHash(fishPixelGrid({
  speciesId: sample.id, color: sample.color, shape: sample.shape,
}));
const b = fishPixelHash(fishPixelGrid({
  speciesId: sample.id, color: sample.color, shape: sample.shape,
}));
check("sprite deterministik per spesies", a === b);

/* Mutasi mengubah gambar dari versi dasarnya. */
for (const mutation of ["albino", "emas", "kristal", "raksasa"] as const) {
  const mutated = fishPixelHash(fishPixelGrid({
    speciesId: sample.id, color: sample.color,
    shape: sample.shape, mutation,
  }));
  check(`mutasi ${mutation} beda dari dasar`, mutated !== a);
}

/* Forgotten tetap ikon SVG kiriman, tidak masuk generator. */
const fishShape = readFileSync(
  "src/components/FishShape.tsx", "utf8");
check("Forgotten tetap LostFishShape SVG kiriman",
  fishShape.includes("LOST_ICON_IDS") &&
  fishShape.includes("LostFishShape") &&
  fishShape.includes("ObsidianLeviathanArt") &&
  fishShape.includes("SingularityWhaleArt"));
check("ikan non-Forgotten sprite pixel ter-cache",
  fishShape.includes("fishPixelGrid") &&
  fishShape.includes("spriteCache") &&
  fishShape.includes('imageRendering: "pixelated"'));

console.log(`fish-pixel-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
