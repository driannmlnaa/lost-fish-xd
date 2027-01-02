/* Tes mentok 500 level (2 Jan 2027).
   Jalankan: bun sim/level-cap-test.ts
   Membuktikan: tiap talenta dan tiap jenis kru berhenti
   di 500 — beli x100/Max berhenti tepat di 500, yang sudah
   500 tidak bisa dibeli lagi, save lama di atas 500
   dipotong ke 500, badge mati saat semua MAX.
   Ini tes logika, BUKAN bukti visual HP asli. */
import { GENERATORS, UPGRADES, ZONES } from "../src/data/gameData";
import { buyGenerator, buyUpgrade } from "../src/engine/actions";
import {
  LEVEL_CAP, anyGeneratorAffordable, anyUpgradeAffordable,
  generatorPurchase, upgradePurchase,
} from "../src/engine/economy";
import {
  freshState, parseSaveText, serializeSave,
} from "../src/engine/save";
import { nextGoal } from "../src/engine/ux";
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

const rich = (patch: Partial<GameState>): GameState => ({
  ...freshState(0), coins: 1e300, ...patch,
});
const joran = UPGRADES[0]!;
const kucing = GENERATORS[0]!;

check("cap = 500", LEVEL_CAP === 500, String(LEVEL_CAP));

/* Talenta: x100 dan Max dari 498 berhenti di 500. */
check("talenta 498 beli x100 = +2",
  upgradePurchase(joran, 498, 1e300, 100).amount === 2);
check("talenta 498 beli Max = +2",
  upgradePurchase(joran, 498, 1e300, "max").amount === 2);
check("talenta 500 tidak bisa dibeli lagi",
  upgradePurchase(joran, 500, 1e300, 1).amount === 0 &&
  upgradePurchase(joran, 500, 1e300, "max").afford === false);

/* Kru: x100 dan Max dari 495 berhenti di 500. */
check("kru 495 beli x100 = +5",
  generatorPurchase(kucing, 495, 1e300, 100).amount === 5);
check("kru 495 beli Max = +5",
  generatorPurchase(kucing, 495, 1e300, "max").amount === 5);
check("kru 500 tidak bisa dibeli lagi",
  generatorPurchase(kucing, 500, 1e300, 1).amount === 0 &&
  generatorPurchase(kucing, 500, 1e300, "max").afford === false);

/* Aksi beli sungguhan mentok tepat 500, lalu ditolak
   tanpa memotong koin. */
const talBeli = buyUpgrade(
  rich({ upgrades: { joran: 499 } }), "joran", 100);
check("beli talenta 499 x100 -> level 500",
  talBeli.afford && talBeli.level === 500 &&
  talBeli.state.upgrades.joran === 500);
const talLagi = buyUpgrade(talBeli.state, "joran", 1);
check("beli talenta sesudah 500 ditolak, koin utuh",
  !talLagi.afford && talLagi.level === 500 &&
  talLagi.state.coins === talBeli.state.coins);

const kruBeli = buyGenerator(
  rich({ generators: { kucing: 499 } }), "kucing", "max");
check("beli kru 499 Max -> 500",
  kruBeli.afford && kruBeli.state.generators.kucing === 500);
const kruLagi = buyGenerator(kruBeli.state, "kucing", 1);
check("beli kru sesudah 500 ditolak, koin utuh",
  !kruLagi.afford && kruLagi.state.coins === kruBeli.state.coins);

/* Save lama di atas 500 dipotong ke 500 saat dimuat. */
const lama = parseSaveText(serializeSave(rich({
  upgrades: { joran: 777 }, generators: { kucing: 999 },
})));
check("save lama >500 dipotong ke 500",
  lama.ok && lama.state.upgrades.joran === 500 &&
  lama.state.generators.kucing === 500,
  lama.ok ? JSON.stringify([lama.state.upgrades, lama.state.generators])
    : lama.error);

/* Badge mati dan tujuan berikutnya selesai saat semua MAX. */
const semuaMax = rich({
  unlockedZoneIds: ZONES.map((z) => z.id),
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 500])),
  generators: Object.fromEntries(GENERATORS.map((g) => [g.id, 500])),
});
check("badge talenta mati saat semua MAX",
  anyUpgradeAffordable(semuaMax) === false);
check("badge kru mati saat semua MAX",
  anyGeneratorAffordable(semuaMax, 1) === false);
check("tujuan berikutnya selesai saat semua MAX",
  nextGoal(semuaMax).kind === "selesai", nextGoal(semuaMax).label);

console.log(`level-cap-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
