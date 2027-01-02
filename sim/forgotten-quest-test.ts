/* Tes 4 Misi Forgotten (rancangan Andrian 1 Jan 2027):
   rantai NPC, klaim umpan mengonsumsi serahan, cast penentu
   manual saja, menang selesai+spesimen paksa, gagal/mundur
   reset, counter per misi, mutasi quest per zona, kesulitan
   ekstrem bisa dimenangkan pemain terampil, migrasi save.
   Jalankan: bun sim/forgotten-quest-test.ts */
import { ZONES } from "../src/data/gameData";
import { weatherAt } from "../src/data/world";
import {
  awardCatch, resolveReelCatch, rollCatch, rollQuestMutation, tapZone,
} from "../src/engine/actions";
import {
  claimForgottenBait, forgottenCounter, questCompleted,
  questReady, questRequirements, questRevealed, questUnlocked,
  questZoneReached, totalLuck,
} from "../src/engine/forgotten";
import { FORGOTTEN_QUESTS } from "../src/data/forgottenQuests";
import {
  initialReelState, mulberry32, stepReel, type ReelState,
} from "../src/engine/reel";
import {
  freshState, parseSaveText, serializeSave,
} from "../src/engine/save";
import type {
  GameState, PendingCatch, Specimen,
} from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else { failed++; console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`); }
}
const NOW = 1798656000000;
const ZONE_IDS = ZONES.map((z) => z.id);
const specimen = (fishId: string, baseValue = 100): Specimen => ({
  uid: `sp-${fishId}-${baseValue}`, fishId, rarityId: "iconic",
  mutationId: null, zoneId: "danau-obsidian", weightKg: 10,
  lengthCm: 100, baseValue, caughtAt: NOW, favorite: false,
  record: false, source: "manual",
});
const stateInZone = (zoneIndex: number, patch: Partial<GameState> = {}): GameState => ({
  ...freshState(NOW),
  zoneId: ZONE_IDS[zoneIndex] ?? "kolam-desa",
  unlockedZoneIds: ZONE_IDS.slice(0, zoneIndex + 1),
  highestZoneEver: zoneIndex + 1,
  coins: 1e40,
  ...patch,
});
const withCounters = (
  s: GameState, counters: Record<string, number>,
): GameState => ({
  ...s,
  secret: {
    ...s.secret,
    forgotten: { ...s.secret.forgotten, counters },
  },
});
const small = (zoneIndex: number, patch: Partial<PendingCatch> = {}): PendingCatch => ({
  fishId: ZONES[zoneIndex]!.fish[0]!.id, name: "x", color: "#fff",
  shape: "standar", rarityId: "biasa", value: 100, crit: false,
  mutationId: null, weightKg: 1, lengthCm: 20,
  zoneId: ZONE_IDS[zoneIndex]!, secretId: null, forgottenQuestId: null,
  ...patch,
});

/* Rantai: Misi 2 terkunci sebelum Misi 1 selesai; koleksi
   lama dihitung selesai. */
{
  const s = stateInZone(11);
  check("misi 1 terbuka", questUnlocked(s, FORGOTTEN_QUESTS[0]!));
  check("misi 2 terkunci", !questUnlocked(s, FORGOTTEN_QUESTS[1]!));
  const old = { ...s, collection: { "saksi-aurora-terakhir": 1 } };
  check("koleksi lama = misi 1 selesai",
    questCompleted(old, FORGOTTEN_QUESTS[0]!) &&
    questUnlocked(old, FORGOTTEN_QUESTS[1]!));
}

/* ??? di menu Misi: gambar + nama ikan/NPC hanya terbuka
   sesudah zona misi (10/12/14/16) pernah dicapai; Pindah
   Musim (zona terbuka reset) tidak menyembunyikan lagi. */
{
  const q = FORGOTTEN_QUESTS;
  check("zona 9: misi 1 masih ???",
    !questZoneReached(stateInZone(8), q[0]!));
  check("zona 10: misi 1 terbuka, misi 2 masih ???",
    questZoneReached(stateInZone(9), q[0]!) &&
    !questZoneReached(stateInZone(9), q[1]!));
  check("zona 12/14/16 membuka misi 2/3/4",
    questZoneReached(stateInZone(11), q[1]!) &&
    !questZoneReached(stateInZone(11), q[2]!) &&
    questZoneReached(stateInZone(13), q[2]!) &&
    !questZoneReached(stateInZone(13), q[3]!) &&
    questZoneReached(stateInZone(15), q[3]!));
  const prestiged = {
    ...stateInZone(0), highestZoneEver: 14,
  };
  check("pernah zona 14 lalu Pindah Musim: misi 3 tetap terbuka, misi 4 ???",
    questZoneReached(prestiged, q[2]!) &&
    !questZoneReached(prestiged, q[3]!));
  const owned = {
    ...stateInZone(9),
    collection: { "anak-pelayaran-kedua": 1 },
  };
  check("sudah punya ikannya (redeem/tester): terbuka walau zona belum tercatat",
    questRevealed(owned, q[3]!) &&
    !questRevealed(stateInZone(9), q[3]!));
}

/* Klaim Misi 1: serahan dikonsumsi (termurah dulu), umpan
   terpasang, klaim kedua ditolak. */
const readyQ1 = (): GameState => {
  const s = stateInZone(9);
  return withCounters({
    ...s,
    systems: {
      ...s.systems,
      inventory: [
        specimen("kosmik-danau-obsidian", 50),
        specimen("kosmik-danau-obsidian", 999),
        specimen("forgotten-danau-obsidian", 500),
      ],
    },
  }, {
    "forgotten-1:zoneStreak": 500,
    "forgotten-1:abyssalQuartz": 1,
    "forgotten-1:luckStreak": 10,
  });
};
{
  const s = readyQ1();
  check("misi 1 siap klaim", questReady(s, FORGOTTEN_QUESTS[0]!));
  const claimed = claimForgottenBait(s, "forgotten-1");
  check("klaim berhasil", claimed.ok, claimed.message);
  check("umpan terpasang",
    claimed.state.secret.forgotten.baitQuestId === "forgotten-1");
  check("serahan dikonsumsi, yang mahal dipertahankan",
    claimed.state.systems.inventory.length === 1 &&
    claimed.state.systems.inventory[0]?.baseValue === 999);
  const again = claimForgottenBait(claimed.state, "forgotten-1");
  check("klaim kedua ditolak saat umpan terpasang", !again.ok);
  const notReady = claimForgottenBait(stateInZone(9), "forgotten-1");
  check("klaim belum syarat ditolak", !notReady.ok);

  /* Cast penentu: manual di zona quest pasti Forgotten;
     auto dan zona lain tidak mengonsumsi. */
  const manual = rollCatch(claimed.state, mulberry32(3), "manual");
  check("cast manual pasti Aetherial Relic",
    manual.fishId === "saksi-aurora-terakhir" &&
    manual.forgottenQuestId === "forgotten-1");
  const auto = rollCatch(claimed.state, mulberry32(3), "auto");
  check("auto-cast tidak memicu umpan",
    auto.forgottenQuestId == null &&
    auto.fishId !== "saksi-aurora-terakhir");
  const wrongZone = { ...claimed.state, zoneId: ZONE_IDS[8]! };
  check("zona lain tidak memicu umpan",
    rollCatch(wrongZone, mulberry32(3), "manual").forgottenQuestId == null);

  /* Menang: misi selesai, counter kosong, spesimen paksa
     masuk backpack walau mode jual. */
  const won = resolveReelCatch(claimed.state, manual, "win");
  check("menang menyelesaikan misi",
    won.state.secret.forgotten.completed.includes("forgotten-1") &&
    won.state.secret.forgotten.baitQuestId === null &&
    forgottenCounter(won.state, "forgotten-1", "zoneStreak") === 0);
  check("ikan Forgotten paksa masuk backpack",
    won.stored &&
    won.state.systems.inventory.some(
      (x) => x.fishId === "saksi-aurora-terakhir"));

  /* Gagal + mundur: umpan hancur, counter reset, tanpa ikan. */
  for (const outcome of ["fail", "skip"] as const) {
    const lost = resolveReelCatch(claimed.state, manual, outcome);
    check(`${outcome}: umpan hancur + misi reset + tanpa ikan`,
      lost.value === 0 &&
      lost.state.secret.forgotten.baitQuestId === null &&
      forgottenCounter(lost.state, "forgotten-1", "zoneStreak") === 0 &&
      !(lost.state.collection["saksi-aurora-terakhir"] ?? 0));
  }
}

/* Counter Misi 1: rentetan zona + reset pindah zona,
   rentetan luck manual. */
{
  let s = stateInZone(9, { upgrades: { umpan: 50 } });
  for (let i = 0; i < 3; i++) {
    s = awardCatch(s, small(9, { biteGrade: "bagus" }), 100);
  }
  check("rentetan zona 10 naik",
    forgottenCounter(s, "forgotten-1", "zoneStreak") === 3);
  check("rentetan luck naik saat buff aktif",
    forgottenCounter(s, "forgotten-1", "luckStreak") === 3,
    `dapat ${forgottenCounter(s, "forgotten-1", "luckStreak")}`);
  s = awardCatch(s, small(9, { biteGrade: "meleset" }), 100);
  check("meleset memutus rentetan luck",
    forgottenCounter(s, "forgotten-1", "luckStreak") === 0);
  const travelled = tapZone(s, ZONE_IDS[8]!);
  check("pindah zona mereset rentetan 500",
    travelled.kind === "travel" &&
    forgottenCounter(travelled.state, "forgotten-1", "zoneStreak") === 0);
  const quartz = awardCatch(stateInZone(9),
    small(9, { mutationId: "abyssal-quartz" }), 100);
  check("counter Abyssal Quartz",
    forgottenCounter(quartz, "forgotten-1", "abyssalQuartz") === 1);
}

/* Misi 2: codex turunan, kabut, joran tingkat akhir. */
{
  let mist = NOW;
  while (weatherAt(mist) !== "kabut") mist += 2 * 3600000;
  const base = stateInZone(11, {
    clockMs: mist,
    collection: { "saksi-aurora-terakhir": 1 },
  });
  let s = awardCatch(base, small(11), 100);
  check("counter kabut tebal zona 12",
    forgottenCounter(s, "forgotten-2", "mist") === 1);
  check("joran awal memutus rentetan joran akhir",
    forgottenCounter(s, "forgotten-2", "finalRodStreak") === 0);
  const rodState: GameState = {
    ...base,
    gear: {
      ...base.gear,
      equipped: { ...base.gear.equipped, joran: "joran-cermin" },
    },
  };
  s = awardCatch(rodState, small(11), 100);
  check("Mirror Ocean Rod dihitung joran tingkat akhir",
    forgottenCounter(s, "forgotten-2", "finalRodStreak") === 1);
  const codexFull: GameState = {
    ...base,
    collection: {
      ...base.collection,
      ...Object.fromEntries(
        ZONES[11]!.fish.map((f) => [f.id, 1])),
    },
  };
  const codexLine = questRequirements(codexFull, FORGOTTEN_QUESTS[1]!)[0];
  check("codex zona 12 turunan koleksi",
    codexLine?.done === true && codexLine.current === 9);
}

/* Misi 3: mutasi Galaxy/Prismatic + perfect streak. */
{
  const base = stateInZone(13, {
    collection: {
      "saksi-aurora-terakhir": 1, "penjaga-empat-gerbang": 1,
    },
  });
  let s = awardCatch(base, small(13, { mutationId: "galaxy" }), 100);
  s = awardCatch(s, small(13, { mutationId: "prismatic-mirror" }), 100);
  check("counter mutasi Mirror Ocean",
    forgottenCounter(s, "forgotten-3", "mutatedTotal") === 2 &&
    forgottenCounter(s, "forgotten-3", "galaxy") === 1 &&
    forgottenCounter(s, "forgotten-3", "prismaticMirror") === 1);
  const big = small(13, { rarityId: "epik" });
  s = resolveReelCatch(s, big, "win", { perfect: true }).state;
  s = resolveReelCatch(s, big, "win", { perfect: true }).state;
  check("perfect streak naik",
    forgottenCounter(s, "forgotten-3", "perfectStreak") === 2);
  s = resolveReelCatch(s, big, "skip").state;
  check("skip memutus perfect streak",
    forgottenCounter(s, "forgotten-3", "perfectStreak") === 0);
}

/* Misi 4: total luck, pity meter, codex 1-15. */
{
  const base = stateInZone(15, {
    collection: {
      "saksi-aurora-terakhir": 1, "penjaga-empat-gerbang": 1,
      "ratu-empat-mutasi": 1,
    },
    upgrades: { umpan: 600 },
  });
  check("total luck di atas 500x dengan Scented Bait tinggi",
    totalLuck(base) > 500, `dapat ${totalLuck(base)}`);
  let s = awardCatch(base, small(15), 100);
  check("counter luck zona 16",
    forgottenCounter(s, "forgotten-4", "luckCatches") === 1);
  check("pity tidak naik tanpa Singularity Whale",
    forgottenCounter(s, "forgotten-4", "pity") === 0);
  const withWhale: GameState = {
    ...base,
    systems: {
      ...base.systems,
      inventory: [specimen("forgotten-inti-samudra-semesta")],
    },
  };
  s = awardCatch(withWhale,
    small(15, { mutationId: "event-horizon" }), 100);
  check("pity naik + Event Horizon tercatat",
    forgottenCounter(s, "forgotten-4", "pity") === 1 &&
    forgottenCounter(s, "forgotten-4", "eventHorizon") === 1);
}

/* Mutasi quest hanya di zonanya. */
{
  const rng = mulberry32(42);
  let seen = 0;
  const zone10 = stateInZone(9, { upgrades: { umpan: 10 } });
  for (let i = 0; i < 2000; i++) {
    if (rollQuestMutation(zone10, rng) === "abyssal-quartz") seen++;
  }
  check("Abyssal Quartz ter-roll di zona 10", seen > 0, `dapat ${seen}`);
  const zone1 = stateInZone(0);
  let leaked = 0;
  for (let i = 0; i < 500; i++) {
    if (rollQuestMutation(zone1, rng)) leaked++;
  }
  check("mutasi quest tidak bocor ke zona lain", leaked === 0);
}

/* Kesulitan ekstrem 8-11: pemain terampil (reaksi 150ms)
   bisa menang, jauh lebih berat dari Lost biasa. */
function simulate(rarity: number, seed: number): string {
  let state: ReelState = initialReelState();
  const dt = 1 / 60;
  const observed: { tension: number; force: number }[] = [];
  let holding = false;
  while (state.outcome === "playing" && state.elapsed < 30) {
    observed.push({ tension: state.tension, force: state.force });
    const seen = observed[Math.max(0, observed.length - 10)] ??
      { tension: 0.3, force: 0.4 };
    if (holding && (seen.tension > 0.8 || seen.force > 0.85)) holding = false;
    else if (!holding && seen.tension < 0.55 && seen.force < 0.72) holding = true;
    state = stepReel(state, holding, dt, "pengecoh", seed, rarity);
  }
  return state.outcome;
}
for (const rarity of [8, 9, 10, 11]) {
  let wins = 0;
  for (let seed = 1; seed <= 40; seed++) {
    if (simulate(rarity, seed * 131) === "win") wins++;
  }
  check(`kesulitan Forgotten indeks ${rarity} bisa dimenangkan`,
    wins >= 4, `menang ${wins}/40`);
}

/* Save: lama tanpa forgotten aman, baru round-trip. */
{
  const s = readyQ1();
  const claimed = claimForgottenBait(s, "forgotten-1").state;
  const parsed = parseSaveText(serializeSave(claimed));
  check("save round-trip umpan + counter",
    parsed.ok &&
    parsed.state.secret.forgotten.baitQuestId === "forgotten-1" &&
    forgottenCounter(parsed.state, "forgotten-1", "zoneStreak") === 500);
  const oldJson = JSON.parse(serializeSave(freshState(NOW))) as
    Record<string, unknown>;
  const secret = oldJson.secret as Record<string, unknown>;
  delete secret.forgotten;
  const oldParsed = parseSaveText(JSON.stringify(oldJson));
  check("save lama tanpa forgotten tetap termuat",
    oldParsed.ok &&
    oldParsed.state.secret.forgotten.baitQuestId === null);
}

console.log(`forgotten-quest-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
