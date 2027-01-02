/* Tes code tester index kosong/full: sekali pakai per
   save (satu-satunya code berulang adalah endgame),
   tanda $ adalah pembeda code, index benar-benar 0 lalu
   penuh semua spesies, jumlah tangkapan lama dipulihkan,
   rekor tidak dihapus/dikarang, dan save lama tetap termigrasi.
   Teks code tidak ditulis di tes ini; def diambil dari efeknya.
   Jalankan: bun sim/redeem-index-test.ts */
import {
  REDEEM_CODES, hashRedeemCode, normalizeRedeemCode,
} from "../src/data/redeem";
import { ALL_FISH, SECRET_FISH } from "../src/data/gameData";
import { redeemCode } from "../src/engine/actions";
import { collectionCount } from "../src/engine/economy";
import {
  freshState, migrateSave, parseSaveText, serializeSave,
} from "../src/engine/save";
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

const emptyDef = REDEEM_CODES.find((c) => c.effect === "index-empty");
const fullDef = REDEEM_CODES.find((c) => c.effect === "index-full");
const coinDef = REDEEM_CODES.find((c) => c.effect === "coins");
const endgameDef = REDEEM_CODES.find((c) => c.effect === "endgame");
check("def tester index kosong ada + sekali per save",
  !!emptyDef && !emptyDef.repeatable && emptyDef.minCoins === 0 && emptyDef.gems === 0);
check("def tester index full ada + sekali per save",
  !!fullDef && !fullDef.repeatable && fullDef.minCoins === 0 && fullDef.gems === 0);
check("hanya code endgame yang berulang, code lain sekali per save",
  REDEEM_CODES.filter((c) => c.repeatable).length === 1 &&
  !!endgameDef && endgameDef.repeatable);
check("code hadiah lama yang dihapus tidak ada lagi di daftar",
  !REDEEM_CODES.some((c) => c.minCoins === 1_000_000) &&
  !REDEEM_CODES.some((c) => c.minCoins === 50e15));
check("hash semua code unik",
  new Set(REDEEM_CODES.map((c) => c.hash)).size === REDEEM_CODES.length);
check("normalisasi mempertahankan $ dan membuang spasi/strip",
  normalizeRedeemCode(" ab-c $ ") === "ABC$");
check("hash code ber-$ beda dari tanpa $",
  await hashRedeemCode("abc$") !== await hashRedeemCode("abc"));

if (!emptyDef || !fullDef || !coinDef) {
  console.log(`redeem-index-test: ${passed} lolos, ${failed} gagal`);
  process.exit(1);
}

const first = ALL_FISH[0]!;
const second = ALL_FISH[1]!;
const secretFish = SECRET_FISH[0]!;
const record = {
  bestWeightKg: 12.5,
  bestLengthCm: 88,
  bestMutationId: null,
  mutations: {},
};
const base: GameState = {
  ...freshState(1000),
  coins: 123,
  gems: 7,
  collection: { [first.id]: 42, [secretFish.id]: 3 },
  records: { [first.id]: record },
  secret: { auroraEpic: 9, ready: [secretFish.id] },
};

const emptied = redeemCode(base, emptyDef.hash);
check("index kosong berhasil 0/total",
  emptied.ok && emptied.effect === "index-empty" &&
  emptied.collectionCount === 0 &&
  emptied.collectionTotal === ALL_FISH.length &&
  collectionCount(emptied.state) === 0 &&
  Object.keys(emptied.state.collection).length === 0);
check("index kosong menyimpan jumlah lama di cadangan tester",
  emptied.state.indexTesterBackup?.[first.id] === 42 &&
  emptied.state.indexTesterBackup?.[secretFish.id] === 3);
check("index kosong tidak mengubah koin/permata/rekor, jejak klaim dicatat",
  emptied.state.coins === base.coins &&
  emptied.state.gems === base.gems &&
  emptied.state.records[first.id] === record &&
  emptied.state.redeemedCodes.includes(emptyDef.hash));
const emptiedTwice = redeemCode(emptied.state, emptyDef.hash);
check("index kosong kedua kali di save yang sama ditolak",
  !emptiedTwice.ok && emptiedTwice.reason === "sudah" &&
  emptiedTwice.state === emptied.state);

/* Cadangan tester yang sudah ada digabung nilai terbesar,
   bukan ditimpa jumlah tangkapan sekarang yang kecil. */
const caughtAgain: GameState = {
  ...base,
  collection: { [first.id]: 1, [second.id]: 2 },
  indexTesterBackup: { [first.id]: 42, [secretFish.id]: 3 },
};
const emptiedAgain = redeemCode(caughtAgain, emptyDef.hash);
check("index kosong menggabungkan cadangan merge terbesar",
  emptiedAgain.ok &&
  Object.keys(emptiedAgain.state.collection).length === 0 &&
  emptiedAgain.state.indexTesterBackup?.[first.id] === 42 &&
  emptiedAgain.state.indexTesterBackup?.[second.id] === 2 &&
  emptiedAgain.state.indexTesterBackup?.[secretFish.id] === 3);

const filled = redeemCode(emptiedAgain.state, fullDef.hash);
check("index full membuka semua spesies termasuk rahasia/Lost",
  filled.ok && filled.effect === "index-full" &&
  filled.collectionCount === ALL_FISH.length &&
  filled.collectionTotal === ALL_FISH.length &&
  collectionCount(filled.state) === ALL_FISH.length &&
  ALL_FISH.every((fish) => (filled.state.collection[fish.id] ?? 0) >= 1));
check("index full memulihkan jumlah lama terbesar",
  filled.state.collection[first.id] === 42 &&
  filled.state.collection[second.id] === 2 &&
  filled.state.collection[secretFish.id] === 3 &&
  filled.state.indexTesterBackup === null);
check("index full tidak mengarang rekor + membersihkan penjamin rahasia",
  filled.state.records[first.id] === record &&
  Object.keys(filled.state.records).length === 1 &&
  filled.state.secret.ready.length === 0 &&
  filled.state.redeemedCodes.includes(fullDef.hash));

const filledTwice = redeemCode(filled.state, fullDef.hash);
check("index full kedua kali di save yang sama ditolak",
  !filledTwice.ok && filledTwice.reason === "sudah" &&
  filledTwice.state === filled.state &&
  filled.state.collection[first.id] === 42 &&
  collectionCount(filled.state) === ALL_FISH.length);

/* Di save lain yang belum memakai kedua code index:
   kosong lalu full tetap memulihkan jumlah lama. */
const emptiedFromFull = redeemCode(base, emptyDef.hash);
const refilled = redeemCode(emptiedFromFull.state, fullDef.hash);
check("kosong lalu full di save yang sama tetap memulihkan jumlah",
  emptiedFromFull.ok && refilled.ok &&
  refilled.state.collection[first.id] === 42 &&
  ALL_FISH.every((fish) => (refilled.state.collection[fish.id] ?? 0) >= 1));

const coinOnce = redeemCode(base, coinDef.hash);
const coinTwice = redeemCode(coinOnce.state, coinDef.hash);
check("code koin tetap sekali klaim",
  coinOnce.ok && !coinTwice.ok && coinTwice.reason === "sudah");

const oldSave = { ...freshState(1000) } as Record<string, unknown>;
delete oldSave.indexTesterBackup;
const migratedOld = migrateSave(oldSave, 2000);
check("save lama tanpa cadangan index tester default null",
  migratedOld.ok && migratedOld.state.indexTesterBackup === null);

const parsedEmpty = parseSaveText(serializeSave(emptiedAgain.state, 3000), 3000);
check("cadangan index tester + jejak klaim bertahan serialize/parse save",
  parsedEmpty.ok &&
  Object.keys(parsedEmpty.state.collection).length === 0 &&
  parsedEmpty.state.indexTesterBackup?.[first.id] === 42 &&
  parsedEmpty.state.redeemedCodes.includes(emptyDef.hash));

const cleaned = migrateSave({
  ...freshState(1000),
  indexTesterBackup: { [first.id]: 5, "ikan-gaib": 9, [second.id]: 0 },
  redeemedCodes: [
    emptyDef.hash, fullDef.hash,
    ...(endgameDef ? [endgameDef.hash] : []), "hash-gaib",
  ],
}, 2000);
check("migrasi membersihkan cadangan tak dikenal/nol, jejak sekali-pakai dipertahankan",
  cleaned.ok &&
  cleaned.state.indexTesterBackup?.[first.id] === 5 &&
  cleaned.state.indexTesterBackup?.[second.id] === undefined &&
  cleaned.state.redeemedCodes.length === 2 &&
  cleaned.state.redeemedCodes.includes(emptyDef.hash) &&
  cleaned.state.redeemedCodes.includes(fullDef.hash));

const invalid = migrateSave({
  ...freshState(1000),
  indexTesterBackup: { [first.id]: -1 },
}, 2000);
check("cadangan index tester rusak menolak save", !invalid.ok);

console.log(`redeem-index-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
