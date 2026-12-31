/* Jalankan semua tes game + save lokal.
   Pakai: bun sim/run-all.ts  (atau bun run test)
   v1-sim.ts adalah simulator balancing panjang, bukan tes,
   jadi tidak ikut di sini; jalankan manual bila perlu. */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here)
  .filter((f) => f.endsWith("-test.ts") || f === "balance-check.ts")
  .sort();

let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, [join(here, file)], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    failed++;
    console.log(`GAGAL ${file} (exit ${result.status})`);
  }
}
console.log(
  `run-all: ${files.length - failed}/${files.length} berkas tes lolos`,
);
if (failed > 0) process.exit(1);
