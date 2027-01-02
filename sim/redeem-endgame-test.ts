/* Tes code redeem endgame pemilik: save tamat penuh
   (16 zona, index 130/130, Forgotten selesai + semua
   syarat klaim umpan khususnya terisi penuh sampai
   keempat misi siap klaim ke NPC berurutan, crew/talent
   mentok 500, joran akhir, mata uang besar), berulang
   (klaim ulang mengisi lagi ikan serahan terkonsumsi +
   counter ter-reset), merge-max tidak menurunkan
   progres/pengaturan pemain, dan bertahan
   serialize/parse save. Teks code tidak ditulis di tes
   ini; def diambil dari efeknya.
   Jalankan: bun sim/redeem-endgame-test.ts */
import { REDEEM_CODES } from "../src/data/redeem";
import {
  ALL_FISH, GENERATORS, SECRET_FISH, UPGRADES, ZONES, rarityIndex,
} from "../src/data/gameData";
import { GEAR_OPTIONS, gearCost } from "../src/data/gear";
import { FORGOTTEN_QUESTS } from "../src/data/forgottenQuests";
import { ACHIEVEMENTS } from "../src/data/achievements";
import { redeemCode } from "../src/engine/actions";
import {
  claimForgottenBait, questReady, questRequirements,
} from "../src/engine/forgotten";
import { collectionCount, cpsOf } from "../src/engine/economy";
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

const def = REDEEM_CODES.find((c) => c.effect === "endgame");
check("def endgame ada + berulang + lantai mata uang besar",
  !!def && def.repeatable && def.minCoins >= 1e45 && def.gems >= 1e12);
check("hash semua code unik",
  new Set(REDEEM_CODES.map((c) => c.hash)).size === REDEEM_CODES.length);
if (!def) {
  console.log(`redeem-endgame-test: ${passed} lolos, ${failed} gagal`);
  process.exit(1);
}

const first = ALL_FISH[0]!;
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
  musimSkills: ["raja-tarik"],
  systems: { ...fresh.systems, inventory: [oldSpecimen] },
};
const result = redeemCode(base, def.hash);
const s = result.state;
check("klaim berhasil + index 130/130",
  result.ok && result.effect === "endgame" &&
  result.collectionCount === ALL_FISH.length &&
  ALL_FISH.length === 130 &&
  collectionCount(s) === 130 &&
  s.collection[first.id] === 42);
check("semua 16 zona terbuka + aktif zona 16",
  s.unlockedZoneIds.length === 16 &&
  ZONES.every((z) => s.unlockedZoneIds.includes(z.id)) &&
  s.zoneId === ZONES[15]!.id && s.highestZoneEver === 16);
check("Forgotten 4/4 selesai + semua syarat penuh, siap klaim",
  s.secret.forgotten.completed.length === FORGOTTEN_QUESTS.length &&
  FORGOTTEN_QUESTS.every((q) => s.secret.forgotten.completed.includes(q.id)) &&
  s.secret.forgotten.baitQuestId === null &&
  FORGOTTEN_QUESTS.every((q) =>
    questReady(s, q) &&
    questRequirements(s, q).every((r) => r.done && r.current === r.target)) &&
  s.secret.ready.length === 0);
check("semua crew + talenta mentok 500",
  GENERATORS.every((g) => s.generators[g.id] === 500) &&
  UPGRADES.every((u) => s.upgrades[u.id] === 500));
check("semua gear dimiliki + joran tingkat akhir terpasang",
  GEAR_OPTIONS.every((g) => s.gear.owned.includes(g.id)) &&
  s.gear.equipped.joran === "joran-inti-semesta");
check("mata uang besar: koin/permata/mutiara di lantai endgame",
  s.coins >= def.minCoins && s.gems >= def.gems &&
  s.pearls >= 100 && s.pearlsTotal >= s.pearls &&
  s.lifetimeEarned >= def.minCoins);
check("uang cukup beli semua item (di atas total harga semua gear)",
  s.coins > GEAR_OPTIONS.reduce((sum, g) => sum + gearCost(g), 0) &&
  GEAR_OPTIONS.every((g) => s.gear.owned.includes(g.id)));
const lostFish = ALL_FISH.filter(
  (f) => rarityIndex(f.rarityId) >= rarityIndex("iconic"));
const heldCopies = (state: GameState, fishId: string): number =>
  state.systems.inventory.filter((x) => x.fishId === fishId).length;
/* Salinan ikan serahan buat klaim 4 misi berurutan:
   Aetherial x3 (Misi 2+3+4), Chrono x2 (Misi 3+4),
   Solaris + Void Eel + Obsidian Leviathan x1; ikan
   pegangan Reflection Goddess/Prism Leviathan/
   Singularity Whale x1 tidak terkonsumsi. */
const surrenderCopies: Record<string, number> = {
  "kosmik-danau-obsidian": 1,
  "forgotten-danau-obsidian": 1,
  "saksi-aurora-terakhir": 3,
  "penjaga-empat-gerbang": 2,
  "ratu-empat-mutasi": 1,
  "reflection-goddess": 1,
  "forgotten-samudra-cermin": 1,
  "forgotten-inti-samudra-semesta": 1,
};
check("ikan Lost + Forgotten + syarat klaim ada di backpack, isi lama utuh",
  lostFish.length === 7 &&
  [...lostFish, ...SECRET_FISH].every((f) =>
    s.systems.inventory.some((x) => x.fishId === f.id)) &&
  Object.entries(surrenderCopies).every(
    ([fishId, copies]) => heldCopies(s, fishId) === copies) &&
  s.systems.inventory.some((x) => x.uid === "spesimen-lama") &&
  /* 1 lama + 7 Lost + 7 salinan Forgotten (3+2+1+1)
     + Void Eel + Reflection Goddess. */
  s.systems.inventory.length === 1 + lostFish.length + 7 + 2 &&
  new Set(s.systems.inventory.map((x) => x.uid)).size ===
    s.systems.inventory.length &&
  [...lostFish, ...SECRET_FISH].every((f) =>
    (s.records[f.id]?.bestWeightKg ?? 0) > 0));
check("skill tingkat 1-3 penuh + capstone lama dipertahankan satu",
  s.musimSkills.includes("raja-tarik") &&
  !s.musimSkills.includes("koleksi-hidup") &&
  s.musimSkills.length === 10 &&
  s.pelayaranSkills.length === 10 &&
  s.pelayaranSkills.includes("inti-samudra"));
check("pet/fasilitas mentok, bos + cerita + achievement penuh",
  Object.values(s.systems.pet.owned).length === 3 &&
  Object.values(s.systems.pet.owned).every((p) => p?.level === 30) &&
  s.systems.aquarium.level === 12 &&
  s.systems.cooking.level === 15 &&
  s.systems.market.level === 10 &&
  ZONES.every((z) => (s.boss.wins[z.id] ?? 0) >= 1) &&
  s.storyRead.length === 16 &&
  ACHIEVEMENTS.every((a) => s.claimed.includes(a.id)));
check("pengaturan pemain dipertahankan, jejak klaim tidak dicatat",
  s.sound === false && s.notation === "scientific" &&
  !s.redeemedCodes.includes(def.hash) && s.tutorialStep === 99);
check("cps endgame finite (tidak overflow)",
  Number.isFinite(cpsOf(s)) && cpsOf(s) > 0, String(cpsOf(s)));

const again = redeemCode(s, def.hash);
check("bisa dipakai berulang tanpa menurunkan/duplikat backpack",
  again.ok && again.state.coins >= s.coins &&
  collectionCount(again.state) === 130 &&
  again.state.unlockedZoneIds.length === 16 &&
  again.state.systems.inventory.length === s.systems.inventory.length &&
  FORGOTTEN_QUESTS.every((q) => questReady(again.state, q)));

/* Tinggal klaim: keempat umpan khusus bisa diklaim ke NPC
   berurutan dari satu kali redeem (umpan terpasang
   dilepas di antara klaim, seolah lemparan penentunya
   sudah selesai), ikan serahan terkonsumsi secukupnya
   dan ikan pegangan tetap ada. */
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
  heldCopies(claiming, "reflection-goddess") === 1 &&
  heldCopies(claiming, "forgotten-samudra-cermin") === 1 &&
  heldCopies(claiming, "forgotten-inti-samudra-semesta") === 1);

/* Sesudah klaim mengonsumsi ikan serahan dan gagal
   minigame me-reset counter + umpan masih terpasang,
   klaim code yang sama lagi mengisi semuanya kembali:
   keempat misi siap klaim lagi tanpa duplikat berlebih. */
const depleted: GameState = {
  ...claiming,
  secret: {
    ...claiming.secret,
    forgotten: {
      ...claiming.secret.forgotten,
      baitQuestId: "forgotten-1",
      counters: {},
    },
  },
};
const refilled = redeemCode(depleted, def.hash);
check("klaim ulang code mengisi lagi semua kebutuhan Forgotten",
  refilled.ok &&
  refilled.state.secret.forgotten.baitQuestId === null &&
  FORGOTTEN_QUESTS.every((q) => questReady(refilled.state, q)) &&
  Object.entries(surrenderCopies).every(
    ([fishId, copies]) => heldCopies(refilled.state, fishId) === copies) &&
  refilled.state.systems.inventory.length === s.systems.inventory.length);

const richer: GameState = {
  ...freshState(1000),
  coins: def.minCoins * 10,
  gems: def.gems * 10,
  pearls: 500,
  pearlsTotal: 500,
  collection: { [first.id]: 999 },
};
const merged = redeemCode(richer, def.hash).state;
check("merge-max: save yang sudah lebih kaya tidak diturunkan",
  merged.coins === richer.coins && merged.gems === richer.gems &&
  merged.pearls === 500 && merged.collection[first.id] === 999);

const parsed = parseSaveText(serializeSave(s, 3000), 3000);
check("state endgame bertahan serialize/parse save",
  parsed.ok &&
  parsed.state.unlockedZoneIds.length === 16 &&
  collectionCount(parsed.state) === 130 &&
  parsed.state.secret.forgotten.completed.length === 4 &&
  FORGOTTEN_QUESTS.every((q) => questReady(parsed.state, q)) &&
  GENERATORS.every((g) => parsed.state.generators[g.id] === 500) &&
  UPGRADES.every((u) => parsed.state.upgrades[u.id] === 500) &&
  parsed.state.gear.equipped.joran === "joran-inti-semesta" &&
  parsed.state.coins >= def.minCoins &&
  [...lostFish, ...SECRET_FISH].every((f) =>
    parsed.state.systems.inventory.some((x) => x.fishId === f.id)));

console.log(`redeem-endgame-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
