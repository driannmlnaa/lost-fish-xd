/* Tes code redeem Forgotten selesai penuh pemilik:
   keempat misi langsung selesai + semua baris syaratnya
   penuh (siap klaim umpan ke NPC berurutan), ikan
   Forgotten masuk index + backpack, progres lain tidak
   disentuh, dan code-nya sekali pakai per save (yang
   berulang hanya code endgame). Teks code tidak ditulis
   di tes ini; def diambil dari efeknya.
   Jalankan: bun sim/redeem-forgotten-test.ts */
import { REDEEM_CODES } from "../src/data/redeem";
import { ALL_FISH, SECRET_FISH, ZONES } from "../src/data/gameData";
import { FORGOTTEN_QUESTS } from "../src/data/forgottenQuests";
import { redeemCode } from "../src/engine/actions";
import {
  claimForgottenBait, questCompleted, questReady, questRequirements,
} from "../src/engine/forgotten";
import { collectionCount } from "../src/engine/economy";
import {
  freshState, parseSaveText, serializeSave,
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

const def = REDEEM_CODES.find((c) => c.effect === "forgotten-full");
check("def forgotten-full ada + sekali per save + tanpa mata uang",
  !!def && !def.repeatable && def.minCoins === 0 && def.gems === 0);
check("hanya code endgame yang berulang",
  REDEEM_CODES.filter((c) => c.repeatable).length === 1 &&
  REDEEM_CODES.find((c) => c.repeatable)?.effect === "endgame");
check("hash semua code unik",
  new Set(REDEEM_CODES.map((c) => c.hash)).size === REDEEM_CODES.length);
if (!def) {
  console.log(`redeem-forgotten-test: ${passed} lolos, ${failed} gagal`);
  process.exit(1);
}

const first = ALL_FISH[0]!;
const codexFish = [
  ...ZONES.slice(0, 15).flatMap((zone) => zone.fish),
  ...SECRET_FISH,
];
const zone16Fish = ZONES[15]!.fish;
const oldSpecimen = {
  uid: "spesimen-lama", fishId: first.id, rarityId: first.rarityId,
  mutationId: null, zoneId: ZONES[0]!.id, weightKg: 1, lengthCm: 30,
  baseValue: 10, caughtAt: 500, favorite: false, record: false,
  source: "manual",
};
const fresh = freshState(1000);
const base: GameState = {
  ...fresh,
  coins: 123,
  gems: 7,
  collection: { [first.id]: 42 },
  sound: false,
  notation: "scientific",
  secret: {
    auroraEpic: 9,
    ready: [SECRET_FISH[0]!.id],
    forgotten: {
      completed: [], baitQuestId: "forgotten-1", counters: {},
    },
  },
  systems: { ...fresh.systems, inventory: [oldSpecimen] },
};
const result = redeemCode(base, def.hash);
const s = result.state;
check("klaim berhasil + 4/4 misi Forgotten selesai",
  result.ok && result.effect === "forgotten-full" &&
  result.coins === 0 && result.gems === 0 &&
  s.secret.forgotten.completed.length === FORGOTTEN_QUESTS.length &&
  FORGOTTEN_QUESTS.every((q) =>
    s.secret.forgotten.completed.includes(q.id) && questCompleted(s, q)) &&
  s.secret.forgotten.baitQuestId === null &&
  s.secret.ready.length === 0 && s.secret.auroraEpic === 9);
check("semua baris syarat 4 misi penuh, siap klaim ke NPC",
  FORGOTTEN_QUESTS.every((q) =>
    questReady(s, q) &&
    questRequirements(s, q).every((r) => r.done && r.current === r.target)));
check("codex syarat terbuka (Zona 1-15 + Forgotten), Zona 16 tidak dibuka",
  codexFish.every((f) => (s.collection[f.id] ?? 0) >= 1) &&
  s.collection[first.id] === 42 &&
  zone16Fish.every((f) => (s.collection[f.id] ?? 0) === 0) &&
  result.collectionCount === codexFish.length &&
  result.collectionTotal === ALL_FISH.length &&
  collectionCount(s) === codexFish.length);
const heldCopies = (state: GameState, fishId: string): number =>
  state.systems.inventory.filter((x) => x.fishId === fishId).length;
/* Salinan ikan serahan buat klaim 4 misi berurutan:
   Aetherial x3 (Misi 2+3+4), Chrono x2 (Misi 3+4),
   sisanya x1; ikan pegangan tidak terkonsumsi. */
const backpackCopies: Record<string, number> = {
  "saksi-aurora-terakhir": 3,
  "penjaga-empat-gerbang": 2,
  "ratu-empat-mutasi": 1,
  "anak-pelayaran-kedua": 1,
  "kosmik-danau-obsidian": 1,
  "forgotten-danau-obsidian": 1,
  "reflection-goddess": 1,
  "forgotten-samudra-cermin": 1,
  "forgotten-inti-samudra-semesta": 1,
};
check("ikan Forgotten + syarat klaim ada di backpack, isi lama utuh",
  Object.entries(backpackCopies).every(
    ([fishId, copies]) => heldCopies(s, fishId) === copies) &&
  /* Keempat ikan Forgotten langsung masuk backpack
     sebagai spesimen fisik favorit (tidak ikut Sell All),
     bukan hanya terbuka di index. */
  SECRET_FISH.every((f) =>
    s.systems.inventory.some((x) =>
      x.fishId === f.id && x.favorite && x.source === "redeem")) &&
  s.systems.inventory.some((x) => x.uid === "spesimen-lama") &&
  new Set(s.systems.inventory.map((x) => x.uid)).size ===
    s.systems.inventory.length &&
  SECRET_FISH.every((f) => (s.records[f.id]?.bestWeightKg ?? 0) > 0));
check("progres lain tidak disentuh",
  s.coins === base.coins && s.gems === base.gems &&
  s.zoneId === base.zoneId &&
  s.unlockedZoneIds.length === base.unlockedZoneIds.length &&
  s.highestZoneEver === base.highestZoneEver &&
  JSON.stringify(s.generators) === JSON.stringify(base.generators) &&
  JSON.stringify(s.upgrades) === JSON.stringify(base.upgrades) &&
  s.gear.equipped.joran === base.gear.equipped.joran &&
  s.sound === false && s.notation === "scientific" &&
  s.tutorialStep === base.tutorialStep);
check("jejak klaim dicatat di save",
  s.redeemedCodes.includes(def.hash));

const again = redeemCode(s, def.hash);
check("kedua kali di save yang sama ditolak",
  !again.ok && again.reason === "sudah" && again.state === s);

/* Keempat umpan khusus bisa diklaim ke NPC berurutan
   dari satu kali redeem (umpan terpasang dilepas di
   antara klaim, seolah lemparan penentunya sudah
   selesai), ikan serahan terkonsumsi secukupnya dan
   ikan pegangan + Singularity Remnant tetap ada. */
let claiming: GameState = s;
let allClaimed = true;
for (const quest of FORGOTTEN_QUESTS) {
  const claimed = claimForgottenBait(claiming, quest.id);
  allClaimed = allClaimed && claimed.ok &&
    claimed.state.secret.forgotten.baitQuestId === quest.id;
  claiming = {
    ...claimed.state,
    secret: {
      ...claimed.state.secret,
      forgotten: { ...claimed.state.secret.forgotten, baitQuestId: null },
    },
  };
}
check("keempat umpan Forgotten bisa diklaim berurutan",
  allClaimed &&
  heldCopies(claiming, "kosmik-danau-obsidian") === 0 &&
  heldCopies(claiming, "saksi-aurora-terakhir") === 0 &&
  heldCopies(claiming, "penjaga-empat-gerbang") === 0 &&
  heldCopies(claiming, "ratu-empat-mutasi") === 0 &&
  heldCopies(claiming, "anak-pelayaran-kedua") === 1 &&
  heldCopies(claiming, "reflection-goddess") === 1 &&
  heldCopies(claiming, "forgotten-samudra-cermin") === 1 &&
  heldCopies(claiming, "forgotten-inti-samudra-semesta") === 1);

/* Merge-max: jumlah tangkapan lama yang besar dan
   spesimen Forgotten yang sudah ada tidak diturunkan
   atau diduplikat melebihi salinan yang dijamin. */
const richer: GameState = {
  ...freshState(1000),
  collection: { [first.id]: 999, [SECRET_FISH[0]!.id]: 5 },
  systems: {
    ...freshState(1000).systems,
    inventory: [{
      uid: "aetherial-lama", fishId: SECRET_FISH[0]!.id,
      rarityId: SECRET_FISH[0]!.rarityId, mutationId: null,
      zoneId: ZONES[9]!.id, weightKg: 10, lengthCm: 100,
      baseValue: 10, caughtAt: 500, favorite: false, record: false,
      source: "manual",
    }],
  },
};
const merged = redeemCode(richer, def.hash).state;
check("merge-max: jumlah lama dipertahankan, salinan tidak berlebih",
  merged.collection[first.id] === 999 &&
  merged.collection[SECRET_FISH[0]!.id] === 5 &&
  heldCopies(merged, SECRET_FISH[0]!.id) === 3 &&
  merged.systems.inventory.some((x) => x.uid === "aetherial-lama"));

const parsed = parseSaveText(serializeSave(s, 3000), 3000);
check("state Forgotten selesai bertahan serialize/parse save",
  parsed.ok &&
  parsed.state.secret.forgotten.completed.length === 4 &&
  FORGOTTEN_QUESTS.every((q) => questReady(parsed.state, q)) &&
  collectionCount(parsed.state) === codexFish.length &&
  parsed.state.redeemedCodes.includes(def.hash) &&
  !redeemCode(parsed.state, def.hash).ok);

console.log(`redeem-forgotten-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
