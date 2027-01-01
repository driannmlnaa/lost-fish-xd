/* Tes formatter buff singkat (31 Des 2026): deskripsi kartu
   hanya buff, gaya "+10% luck • +2% mutation", minus tradeoff
   tetap tampil. Jalankan: bun sim/short-buff-test.ts */
import { addBuff, multBuff, shortBuff } from "../src/data/shortBuff";
import { gearById } from "../src/data/gear";
import { BAITS } from "../src/data/baits";

let passed = 0;
let failed = 0;
function check(label: string, actual: string, expected: string) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    console.log(`GAGAL ${label}: dapat "${actual}", harusnya "${expected}"`);
  }
}

check("contoh Andrian", shortBuff({ rareWeight: 1.1, mutation: 1.02 }),
  "+10% luck • +2% mutation");
check("minus tradeoff tampil", multBuff(0.88, "tension"), "−12% tension");
check("desimal koma", multBuff(1.015, "luck"), "+1.5% luck");
check("penambah kritis", addBuff(0.04, "crit"), "+4% crit");
check("nilai kritis", shortBuff({ critChanceAdd: 0.06, critMultAdd: 0.4 }),
  "+6% crit • +0.4× crit value");
check("kosong seimbang", shortBuff({}), "balanced");
check("netral seimbang", shortBuff({ manual: 1, rareWeight: 1 }), "balanced");

/* Joran Inti Semesta: semua buff tampil, tidak ada yang
   disembunyikan seperti kartu scene lama. */
const inti = gearById("joran-inti-semesta");
check("Joran Inti Semesta lengkap", inti ? shortBuff(inti.mods) : "hilang",
  "+70% manual • +15% luck • +20% mutation • −12% tension");

/* Umpan: buff singkat diturunkan dari balance. */
const bait = (id: string) => BAITS.find((b) => b.id === id)?.buff ?? "hilang";
check("umpan dasar", bait("dasar"), "balanced");
check("umpan aroma", bait("aroma"), "+60% luck • +30% mutation • +25% delay");
check("umpan kilat minus lengkap", bait("kilat"),
  "−26.7% aim delay • −15% luck • −12% mutation • −7% value • −10% aim zone");

console.log(`short-buff-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
