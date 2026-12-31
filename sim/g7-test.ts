/* Tes Giliran 7: zona 13-16, 100 ikan, ikan rahasia, peralatan,
   cuaca/jam, event keputusan, bos 16 zona, misi harian/mingguan,
   achievement 60, migrasi save v5 -> v6.
   Jalankan: bun sim/g7-test.ts
   Semua fixture lokal ber-seed; save live pemain tidak disentuh,
   tidak ada cheat/debug di build pemain. */
import { ACHIEVEMENTS } from "../src/data/achievements";
import { G7, V1_ZONES } from "../src/data/balance";
import {
  GEAR_OPTIONS, combineModifiers, gearCost, gearOptionsForSlot,
  type GearSlotId, type Modifiers,
} from "../src/data/gear";
import {
  ALL_FISH, SECRET_FISH, ZONES,
} from "../src/data/gameData";
import {
  dailyKeyAt, dayPhaseAt, eventById, eventOfferForSlot, weatherAt,
  weatherForecast, weeklyKeyAt,
} from "../src/data/world";
import {
  advanceClock, awardCatch, buyGear, chooseEvent, claimAchievement,
  claimMission, declineEvent, doPelayaran, doPrestige, ensureMissions,
  equipGear, maybeOfferEvent, missionProgress, resolveBoss,
  resolveReelCatch, rollCatch, tapZone,
} from "../src/engine/actions";
import {
  achievementDone, activeMods, bossStatus, claimableAchievements,
  gearOnlyMods, manualCommonMult, rarityWeights, reelTensionGainFactor,
  secretProgress,
} from "../src/engine/economy";
import {
  initialReelState, mulberry32, stepReel, type ReelState,
} from "../src/engine/reel";
import {
  freshState, migrateSave, parseSaveText, serializeSave,
} from "../src/engine/save";
import type { GameState, PendingCatch } from "../src/engine/types";
import type { ReelPatternId } from "../src/data/reel";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail = "") {
  if (condition) passed++;
  else { failed++; console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`); }
}
const eq = (label: string, actual: unknown, expected: unknown) =>
  check(label, JSON.stringify(actual) === JSON.stringify(expected),
    `dapat ${JSON.stringify(actual)}, harusnya ${JSON.stringify(expected)}`);

const NOW = 1798656000000;
let CALM = NOW;
while (!(weatherAt(CALM) === "cerah" && dayPhaseAt(CALM) === "siang")) CALM += 3600000;
const ZONE_IDS = ZONES.map((z) => z.id);
const stateInZone = (zoneIndex: number, patch: Partial<GameState> = {}): GameState => ({
  ...freshState(NOW),
  clockMs: CALM,
  zoneId: ZONE_IDS[zoneIndex] ?? "kolam-desa",
  unlockedZoneIds: ZONE_IDS.slice(0, zoneIndex + 1),
  highestZoneEver: zoneIndex + 1,
  coins: 1e40,
  lifetimeEarned: 1e40,
  ...patch,
});

/* ---------- Zona 13-16 dibuka berurutan ---------- */
{
  let s = stateInZone(11);
  eq("loncat zona 14 sebelum 13 ditolak", tapZone(s, ZONE_IDS[13]!).kind, "locked");
  for (let i = 12; i < 16; i++) {
    const zone = ZONES[i]!;
    s = { ...s, coins: zone.cost };
    const result = tapZone(s, zone.id);
    eq(`buka ${zone.name}`, result.kind, "unlock");
    if (result.kind === "unlock") {
      eq(`${zone.name} harga persis`, zone.cost - result.state.coins, zone.cost);
      s = { ...result.state, coins: 1e40 };
    }
  }
  eq("16/16 zona terbuka", s.unlockedZoneIds.length, 16);
  eq("nama zona 13-16", ZONES.slice(12).map((z) => z.name),
    ["Palung Matahari", "Samudra Cermin", "Gerbang Akhir Langit", "Inti Samudra Semesta"]);
}

/* ---------- Ilahi/Kosmik benar-benar bisa ditangkap ---------- */
{
  const rollRarities = (zoneIndex: number, n: number) => {
    const s = stateInZone(zoneIndex);
    const rng = mulberry32(4242 + zoneIndex);
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const d = rollCatch(s, rng);
      counts[d.rarityId] = (counts[d.rarityId] ?? 0) + 1;
    }
    return counts;
  };
  const z12 = rollRarities(11, 60000);
  eq("zona 12 Ilahi/Kosmik 0", [z12.ilahi ?? 0, z12.kosmik ?? 0], [0, 0]);
  const z13 = rollRarities(12, 120000);
  check("zona 13 Ilahi muncul ~0,8%", (z13.ilahi ?? 0) > 500,
    `ilahi=${z13.ilahi}`);
  eq("zona 13 Kosmik masih 0", z13.kosmik ?? 0, 0);
  const z14 = rollRarities(13, 60000);
  check("zona 14 Ilahi muncul", (z14.ilahi ?? 0) > 200);
  eq("zona 14 Kosmik masih 0", z14.kosmik ?? 0, 0);
  const z15 = rollRarities(14, 200000);
  check("zona 15 Kosmik muncul ~0,2%", (z15.kosmik ?? 0) > 150,
    `kosmik=${z15.kosmik}`);
  const z16 = rollRarities(15, 200000);
  check("zona 16 Kosmik muncul, Ilahi memang tidak hidup di sana",
    (z16.kosmik ?? 0) > 150 && (z16.ilahi ?? 0) === 0);
  /* Bobot dasar persis di slot tenang. */
  const w13 = rarityWeights(stateInZone(12));
  eq("bobot zona 13", w13, [70, 20, 7.5, 2, 0.5, 0.8, 0]);
  /* Zona 15 jendela pertama Gerbang Bergilir: Epik+ x1,4. */
  const w15 = rarityWeights(stateInZone(14));
  check("bobot zona 15 jendela Rarity",
    w15.every((w, i) => Math.abs(w - [70, 20, 10.5, 2.8, 0.7, 0, 0.28][i]!) < 1e-9));
}

/* ---------- Ikan rahasia ---------- */
{
  eq("4 ikan rahasia", SECRET_FISH.length, 4);
  check("semua rahasia punya petunjuk", SECRET_FISH.every((f) => (f.secret?.clue.length ?? 0) > 30));
  /* Tidak muncul dari bobot biasa. */
  const s16 = stateInZone(15);
  const rng = mulberry32(99);
  let secretSeen = 0;
  for (let i = 0; i < 80000; i++) {
    if (SECRET_FISH.some((f) => f.id === rollCatch(s16, rng).fishId)) secretSeen++;
  }
  eq("rahasia tidak ter-roll biasa", secretSeen, 0);

  const pendingOf = (s: GameState): PendingCatch => rollCatch(s, mulberry32(7));

  /* Ratu Empat Mutasi: retroaktif dari rekor mutasi + malam zona 12. */
  let night = CALM;
  while (dayPhaseAt(night) !== "malam") night += 3600000;
  const ratuBase = stateInZone(11, {
    clockMs: night,
    records: {
      "lele-kampung": {
        count: 4, bestWeightKg: 2, bestLengthCm: 40,
        mutations: { albino: 1, emas: 1, kristal: 1, raksasa: 1 },
      },
    },
  });
  eq("Ratu siap dari rekor lama", secretProgress(ratuBase, "ratu-empat-mutasi").ready, true);
  const ratuPending = pendingOf(ratuBase);
  eq("lemparan penjamin Ratu", ratuPending.fishId, "ratu-empat-mutasi");
  /* Gagal minigame: kesempatan tidak hangus. */
  const failed = resolveReelCatch(ratuBase, ratuPending, "fail");
  eq("Ratu tetap siap sesudah lepas",
    secretProgress(failed.state, "ratu-empat-mutasi").ready, true);
  /* Lewati: tetap mendarat dan tercatat. */
  const skipped = resolveReelCatch(ratuBase, ratuPending, "skip");
  check("Ratu mendarat saat dilewati",
    skipped.state.collection["ratu-empat-mutasi"] === 1 &&
    !!skipped.state.records["ratu-empat-mutasi"]);

  /* Penjaga Empat Gerbang: 4 bos zona berbeda. */
  const penjaga = stateInZone(7, {
    boss: {
      wins: { "kolam-desa": 1, "sungai-jernih": 1, "danau-kabut": 1, "rawa-bakau": 1 },
      lastWinDay: {}, cooldownUntil: {}, attempts: 4, perfectWins: 0,
    },
  });
  eq("Penjaga siap", secretProgress(penjaga, "penjaga-empat-gerbang").ready, true);
  eq("lemparan penjamin Penjaga", pendingOf(penjaga).fishId, "penjaga-empat-gerbang");

  /* Saksi Aurora: 3 Epik+ saat Aurora zona 13+. */
  let aurora = CALM;
  while (weatherAt(aurora) !== "aurora") aurora += 2 * 3600000;
  let saksi = stateInZone(12, { clockMs: aurora });
  const epikPending: PendingCatch = {
    fishId: "pari-lidah-api", name: "Pari Lidah Api", color: "#ff7a59",
    shape: "pipih", rarityId: "epik", value: 1000, crit: false,
    mutationId: null, weightKg: 5, lengthCm: 80, zoneId: ZONE_IDS[12]!,
    secretId: null,
  };
  for (let i = 0; i < 3; i++) saksi = awardCatch(saksi, epikPending, 1000);
  eq("Saksi siap sesudah 3 Epik Aurora",
    secretProgress(saksi, "saksi-aurora-terakhir").ready, true);
  eq("lemparan penjamin Saksi", pendingOf(saksi).fishId, "saksi-aurora-terakhir");

  /* Anak Pelayaran Kedua: pelayaran 2 + bos zona 16. */
  const anak = stateInZone(15, {
    pelayaranCount: 2,
    boss: {
      wins: { [ZONE_IDS[15]!]: 1 }, lastWinDay: {}, cooldownUntil: {},
      attempts: 1, perfectWins: 0,
    },
  });
  eq("Anak Pelayaran siap", secretProgress(anak, "anak-pelayaran-kedua").ready, true);
  eq("lemparan penjamin Anak", pendingOf(anak).fishId, "anak-pelayaran-kedua");
}

/* ---------- Mekanik zona 13-16 ---------- */
{
  const small = (zoneIndex: number): PendingCatch => ({
    fishId: ZONES[zoneIndex]!.fish[0]!.id, name: "x", color: "#fff",
    shape: "standar", rarityId: "biasa", value: 100, crit: false,
    mutationId: null, weightKg: 1, lengthCm: 20,
    zoneId: ZONE_IDS[zoneIndex]!, secretId: null,
  });
  /* Surya: Panas menumpuk, cap 8, lepas/pindah mengosongkan. */
  let s13 = stateInZone(12);
  for (let i = 0; i < 10; i++) s13 = awardCatch(s13, small(12), 100);
  eq("Panas cap 8", s13.mechanic.surya, 8);
  check("Panas menaikkan tegangan", reelTensionGainFactor(s13) > 1.2);
  const big13: PendingCatch = { ...small(12), rarityId: "mitos", fishId: "raja-palung-matahari" };
  s13 = resolveReelCatch(s13, big13, "fail").state;
  eq("ikan lepas mengosongkan Panas", s13.mechanic.surya, 0);

  /* Cermin: pantulan mutasi sekali. */
  let s14 = stateInZone(13);
  const mutPending: PendingCatch = {
    ...small(13), mutationId: "emas", fishId: "ikan-perak-pantul",
  };
  s14 = awardCatch(s14, mutPending, 400);
  eq("pantulan siap emas", s14.mechanic.cermin, "emas");
  let reflected = 0;
  for (let i = 0; i < 200; i++) {
    const st = { ...s14 };
    const d = rollCatch(st, mulberry32(1000 + i));
    if (d.mutationId === "emas") reflected++;
  }
  check("pantulan ~30%", reflected > 35 && reflected < 90, `reflected=${reflected}`);
  const afterCast = awardCatch(s14, small(13), 100);
  eq("pantulan habis sesudah lemparan berikut", afterCast.mechanic.cermin, "");

  /* Gerbang: siklus 6 jendela. */
  let s15 = stateInZone(14);
  const baseW = rarityWeights(s15);
  check("jendela Rarity bobot Epik+ naik", (baseW[2] ?? 0) > 7.5);
  for (let i = 0; i < 2; i++) s15 = awardCatch(s15, small(14), 100);
  eq("jendela Mutasi sesudah 2", s15.mechanic.gerbang, 2);
  for (let i = 0; i < 2; i++) s15 = awardCatch(s15, small(14), 100);
  eq("jendela Nilai sesudah 4", s15.mechanic.gerbang, 4);
  check("jendela Nilai menaikkan tegangan", reelTensionGainFactor(s15) > 1.1);
  for (let i = 0; i < 2; i++) s15 = awardCatch(s15, small(14), 100);
  eq("siklus gerbang berputar", s15.mechanic.gerbang, 0);

  /* Inti: Denyut hanya dari menang minigame ikan besar. */
  let s16 = stateInZone(15);
  const big16: PendingCatch = { ...small(15), rarityId: "kosmik", fishId: "jantung-samudra-semesta" };
  s16 = resolveReelCatch(s16, big16, "skip").state;
  eq("skip tidak menumpuk Denyut", s16.mechanic.inti, 0);
  s16 = resolveReelCatch(s16, big16, "win").state;
  eq("menang menumpuk Denyut", s16.mechanic.inti, 1);
  s16 = resolveReelCatch(s16, big16, "fail").state;
  eq("lepas mengosongkan Denyut", s16.mechanic.inti, 0);
}

/* ---------- Peralatan ---------- */
{
  eq("31 pilihan peralatan (16 joran + 15 slot lain)", GEAR_OPTIONS.length, 31);
  eq("25 alternatif berbayar", GEAR_OPTIONS.filter((g) => g.tier > 0).length, 25);
  /* Tangga rarity joran: 16 joran satu per zona 1-16, rarity
     tidak pernah turun, efek manual + harga naik tiap tingkat. */
  const rods = GEAR_OPTIONS.filter((g) => g.slot === "joran");
  const rarityOrder = ["biasa", "langka", "epik", "legendaris", "mitos", "ilahi", "kosmik"];
  eq("16 joran tangga rarity", rods.length, 16);
  check("joran satu per zona 1-16 berurutan",
    rods.every((r, i) => r.unlockZone === i + 1));
  check("rarity joran naik Biasa sampai Kosmik",
    rods.every((r) => r.rarity !== undefined) &&
    rods.every((r, i) => i === 0 ||
      rarityOrder.indexOf(r.rarity!) >= rarityOrder.indexOf(rods[i - 1]!.rarity!)) &&
    rods[0]!.rarity === "biasa" && rods[15]!.rarity === "kosmik" &&
    new Set(rods.map((r) => r.rarity)).size === 7);
  check("efek manual joran naik tiap tingkat",
    rods.every((r, i) => i === 0 ||
      (r.mods.manual ?? 1) > (rods[i - 1]!.mods.manual ?? 1)));
  check("harga joran naik tiap tingkat",
    rods.every((r, i) => i === 0 || gearCost(r) > gearCost(rods[i - 1]!)));
  /* Harga seimbang zona (31 Des 2026 malam): tiap item berbayar
     di atas harga buka zona syaratnya dan di bawah harga buka
     zona berikutnya; starter gratis; joran zona 16 target akhir
     4x harga buka zona 16. Joran termahal di zonanya, item
     tier 2 lebih mahal dari tier 1 slot yang sama. */
  check("starter semua slot gratis",
    GEAR_OPTIONS.filter((g) => g.tier === 0).every((g) => gearCost(g) === 0));
  check("harga item di pita zonanya",
    GEAR_OPTIONS.filter((g) => g.tier > 0 && g.unlockZone < 16).every((g) => {
      const zoneCost = V1_ZONES[g.unlockZone - 1]!.cost;
      const nextCost = V1_ZONES[g.unlockZone]!.cost;
      return gearCost(g) > zoneCost && gearCost(g) < nextCost;
    }));
  eq("joran zona 16 target akhir 4x zona 16",
    gearCost(rods[15]!), V1_ZONES[15]!.cost * G7.gearFinalRodMult);
  check("joran termahal di zonanya",
    GEAR_OPTIONS.filter((g) => g.slot !== "joran" && g.tier > 0)
      .every((g) => gearCost(g) < gearCost(rods[g.unlockZone - 1]!)));
  check("item tier 2 lebih mahal dari tier 1",
    (["reel", "senar", "umpan", "kail", "perahu"] as const).every((slot) => {
      const opts = gearOptionsForSlot(slot);
      return gearCost(opts[2]!) > gearCost(opts[1]!);
    }));
  /* Buff tidak berlebihan (31 Des 2026 malam): satu item dan
     total loadout terbaik per stat dibatasi wajar, jadi pemain
     tidak overpower hanya dari peralatan. */
  check("manual joran maks +70%",
    rods.every((r) => (r.mods.manual ?? 1) <= 1.7));
  check("pengali satu item wajar",
    GEAR_OPTIONS.every((g) =>
      (g.mods.rareWeight ?? 1) <= 1.35 &&
      (g.mods.mutation ?? 1) <= 1.8 &&
      (g.mods.idle ?? 1) <= 1.15 &&
      (g.mods.bossReward ?? 1) <= 1.15 &&
      (g.mods.castFactor ?? 1) >= 0.75 &&
      (g.mods.tensionGain ?? 1) >= 0.8 &&
      (g.mods.critChanceAdd ?? 0) <= 0.04 &&
      (g.mods.offlineRateAdd ?? 0) <= 0.015));
  const slotIds: GearSlotId[] = ["joran", "reel", "senar", "umpan", "kail", "perahu"];
  const bestLoadout = (pick: (m: Modifiers) => number, dir: 1 | -1) =>
    combineModifiers(slotIds.map((slot) =>
      gearOptionsForSlot(slot).reduce((a, b) =>
        dir * pick(b.mods) > dir * pick(a.mods) ? b : a).mods));
  check("total manual loadout terbaik <= x1,70",
    bestLoadout((m) => m.manual ?? 1, 1).manual <= 1.7);
  check("total rarity loadout terbaik <= x1,95",
    bestLoadout((m) => m.rareWeight ?? 1, 1).rareWeight <= 1.95);
  check("total mutasi loadout terbaik <= x2,15",
    bestLoadout((m) => m.mutation ?? 1, 1).mutation <= 2.15);
  check("total idle loadout terbaik <= x1,15",
    bestLoadout((m) => m.idle ?? 1, 1).idle <= 1.15);
  check("total bos loadout terbaik <= x1,30",
    bestLoadout((m) => m.bossReward ?? 1, 1).bossReward <= 1.3);
  check("total kritis loadout terbaik <= +6%",
    bestLoadout((m) => m.critChanceAdd ?? 0, 1).critChanceAdd <= 0.06);
  check("tegangan loadout teraman >= x0,70",
    bestLoadout((m) => m.tensionGain ?? 1, -1).tensionGain >= 0.7);
  check("lemparan loadout tercepat >= x0,72",
    bestLoadout((m) => m.castFactor ?? 1, -1).castFactor >= 0.72);
  /* Slot gaya: tidak ada alternatif tanpa kekurangan.
     Joran tangga rarity dikecualikan (efek makin kuat). */
  for (const opt of GEAR_OPTIONS.filter((g) => g.tier > 0 && g.slot !== "joran")) {
    const m = opt.mods;
    const downside =
      (m.manual ?? 1) < 1 || (m.idle ?? 1) < 1 || (m.castFactor ?? 1) > 1 ||
      (m.critChanceAdd ?? 0) < 0 || (m.critMultAdd ?? 0) < 0 ||
      (m.rareWeight ?? 1) < 1 || (m.mutation ?? 1) < 1 ||
      (m.tensionGain ?? 1) > 1 || (m.tensionRecover ?? 1) < 1 ||
      (m.reelRate ?? 1) < 1 || (m.win ?? 1) < 1 ||
      (m.skip ?? 1) < 1 || (m.fail ?? 1) < 1 ||
      (m.goldenFreq ?? 1) < 1 || (m.goldenBonus ?? 1) < 1 ||
      (m.smallValue ?? 1) < 1 || (m.offlineRateAdd ?? 0) < 0;
    check(`${opt.name} punya kekurangan`, downside);
    check(`${opt.name} punya kelebihan`, opt.desc.includes("Kelebihan") || opt.desc.length > 40);
  }
  /* Beli + pasang + gerbang zona + koin. */
  let s = stateInZone(0, { coins: 1e9 });
  eq("beli terkunci zona ditolak", buyGear(s, "joran-lentur").ok, false);
  s = stateInZone(1, { coins: 1e9 });
  const cost = gearCost(GEAR_OPTIONS.find((g) => g.id === "joran-lentur")!);
  const bought = buyGear(s, "joran-lentur");
  eq("beli joran lentur ok", bought.ok, true);
  if (bought.ok) {
    eq("harga terpotong persis", s.coins - bought.state.coins, cost);
    eq("langsung terpasang", bought.state.gear.equipped.joran, "joran-lentur");
    s = bought.state;
  }
  const poor = stateInZone(1, { coins: 10 });
  eq("koin kurang ditolak", buyGear(poor, "joran-lentur").ok, false);
  const back = equipGear(s, "joran-bambu");
  eq("ganti ke starter", back.ok && back.state.gear.equipped.joran, "joran-bambu");
  const again = equipGear(back.ok ? back.state : s, "joran-lentur");
  eq("pasang lagi tanpa beli ulang",
    again.ok && again.state.gear.equipped.joran, "joran-lentur");
  /* Tradeoff nyata: lentur tegangan lebih lambat, manual lebih kecil. */
  const lentur = again.ok ? again.state : s;
  const bambu = back.ok ? back.state : s;
  check("joran lentur tegangan lebih lambat",
    reelTensionGainFactor(lentur) < reelTensionGainFactor(bambu));
  check("joran lentur manual lebih besar (tangga rarity naik)",
    manualCommonMult(lentur) > manualCommonMult(bambu));
  check("gearOnlyMods terbaca", (gearOnlyMods(lentur).tensionGain ?? 1) < 1);
  /* Prestige mempertahankan peralatan. */
  const rich = {
    ...lentur, runEarned: 1e12, coins: 1e12,
    unlockedZoneIds: ZONE_IDS.slice(0, 8), zoneId: ZONE_IDS[7]!,
  };
  const musim = doPrestige(rich, "seimbang").state;
  eq("peralatan tetap sesudah Musim", musim.gear.equipped.joran, "joran-lentur");
  check("dimiliki tetap sesudah Musim", musim.gear.owned.includes("joran-lentur"));
  const pelayaran = doPelayaran({ ...rich, runEarned: 1e24 }).state;
  eq("peralatan tetap sesudah Pelayaran",
    pelayaran.gear.equipped.joran, "joran-lentur");
}

/* ---------- Cuaca & jam ---------- */
{
  eq("cuaca deterministik", weatherAt(CALM), weatherAt(CALM));
  const weatherCounts: Record<string, number> = {};
  for (let i = 0; i < 20000; i++) {
    const w = weatherAt(CALM + i * 2 * 3600000);
    weatherCounts[w] = (weatherCounts[w] ?? 0) + 1;
  }
  check("distribusi cuaca 35/25/20/12/8",
    Math.abs((weatherCounts.cerah ?? 0) / 200 - 35) < 2 &&
    Math.abs((weatherCounts.hujan ?? 0) / 200 - 25) < 2 &&
    Math.abs((weatherCounts.kabut ?? 0) / 200 - 20) < 2 &&
    Math.abs((weatherCounts.badai ?? 0) / 200 - 12) < 2 &&
    Math.abs((weatherCounts.aurora ?? 0) / 200 - 8) < 2,
    JSON.stringify(weatherCounts));
  const forecast = weatherForecast(CALM, 3);
  eq("ramalan 3 slot", forecast.length, 3);
  eq("ramalan cocok cuaca slotnya",
    forecast.map((f) => weatherAt(f.startsAt)), forecast.map((f) => f.weather));
  /* Aurora hanya berpengaruh zona 13+. */
  let aurora = CALM;
  while (!(weatherAt(aurora) === "aurora" && dayPhaseAt(aurora) === "siang")) {
    aurora += 3600000;
  }
  const low = stateInZone(4, { clockMs: aurora });
  const high = stateInZone(12, { clockMs: aurora });
  check("aurora tidak mengubah bobot zona bawah",
    (rarityWeights(low)[2] ?? 0) <= 7.6);
  check("aurora menaikkan bobot zona 13", (rarityWeights(high)[2] ?? 0) > 10);
  /* Fase jam. */
  const phases = new Set<string>();
  for (let h = 0; h < 24; h++) phases.add(dayPhaseAt(CALM + h * 3600000));
  eq("4 fase jam dalam sehari", phases.size, 4);
  /* Jam mundur: jam efektif tidak mundur. */
  const s = stateInZone(4);
  const back = advanceClock(s, s.clockMs - 7 * 86400000);
  eq("jam mundur tidak mengembalikan jam efektif", back.clockMs, s.clockMs);
  /* Jam maju jauh: misi hanya periode saat ini, tanpa backfill. */
  const jumped = advanceClock(stateInZone(4), CALM + 365 * 86400000);
  eq("lompat setahun: 3 misi harian saja", jumped.missions.daily.length, 3);
  eq("kunci harian periode baru", jumped.missions.dailyKey,
    dailyKeyAt(CALM + 365 * 86400000));
}

/* ---------- Event keputusan ---------- */
{
  /* Cari slot bertawaran. */
  let slot = Math.floor(CALM / (G7.event.slotSec * 1000));
  while (!eventOfferForSlot(slot)) slot++;
  const offerTime = slot * G7.event.slotSec * 1000 + 60000;
  let s = stateInZone(5, { clockMs: offerTime, lifetimeEarned: 1e12, coins: 0 });
  s = maybeOfferEvent(s);
  check("tawaran muncul zona 6", s.event.offerId !== "");
  const again = maybeOfferEvent(s);
  eq("reload tidak mengocok ulang", again.event.offerId, s.event.offerId);
  const defId = s.event.offerId;
  const def = eventById(defId)!;
  const coinChoice = def.choices.find((c) => (c.coinHoursCps ?? 0) > 0)?.id ?? null;
  if (coinChoice) {
    const chosen = chooseEvent(s, coinChoice);
    eq("pilih koin ok", chosen.ok, true);
    if (chosen.ok) {
      check("hadiah koin dibatasi 0,4% lifetime",
        chosen.coins <= s.lifetimeEarned * G7.event.coinCapFracLifetime + 1);
      check("cooldown sesudah pilih", chosen.state.event.cooldownUntil > offerTime);
      eq("tawaran habis", chosen.state.event.offerId, "");
    }
  } else {
    const first = def.choices[0]!.id;
    const chosen = chooseEvent(s, first);
    eq("pilih buff ok", chosen.ok, true);
    if (chosen.ok) {
      check("buff aktif 15 menit",
        chosen.state.event.activeUntil - offerTime === G7.event.buffSec * 1000);
      check("buff mengubah modifier",
        JSON.stringify(activeMods(chosen.state)) !==
        JSON.stringify(activeMods(s)));
    }
  }
  /* Tolak -> cooldown; kedaluwarsa -> cooldown. */
  const declined = declineEvent(s);
  check("tolak memberi cooldown", declined.event.cooldownUntil > offerTime);
  eq("tolak mengosongkan tawaran", declined.event.offerId, "");
  const expired = advanceClock(s, offerTime + G7.event.offerWindowSec * 1000 + 60000);
  eq("kedaluwarsa mengosongkan tawaran", expired.event.offerId, "");
  check("kedaluwarsa memberi cooldown", expired.event.cooldownUntil > offerTime);
  /* Di bawah zona 5 tidak ada event. */
  const low = maybeOfferEvent(stateInZone(3, { clockMs: offerTime }));
  eq("zona 4 tanpa event", low.event.offerId, "");
}

/* ---------- Bos 16 zona bisa dikalahkan ---------- */
{
  /* Bot terampil jeda reaksi 150ms, peralatan wajar: tegangan
     netral (starter) sampai sedikit terbantu; fase sama persis
     dengan App.tsx. */
  const simulateBoss = (zoneIndex: number, seed: number): boolean => {
    const patterns: ReelPatternId[] = ["penarik", "pemberontak", "pengecoh"];
    let tension = 0.3;
    for (let phase = 0; phase < 3; phase++) {
      const pattern = patterns[(zoneIndex + phase) % 3]!;
      const rarity = Math.min(6, 2 + Math.floor(zoneIndex / 4) + phase);
      let state: ReelState = initialReelState({
        startTension: Math.min(0.45, tension),
        startProgress: 0.35,
      });
      const dt = 1 / 60;
      const observed: { tension: number; force: number }[] = [];
      let holding = false;
      while (state.outcome === "playing" && state.elapsed < 40) {
        observed.push({ tension: state.tension, force: state.force });
        const seen = observed[Math.max(0, observed.length - 1 - 9)] ??
          { tension: 0.3, force: 0.4 };
        if (holding && (seen.tension > 0.8 || seen.force > 0.85)) holding = false;
        else if (!holding && seen.tension < 0.55 && seen.force < 0.72) holding = true;
        state = stepReel(state, holding, dt, pattern, seed + phase * 131, rarity,
          { maxDurationSec: 40 });
      }
      if (state.outcome !== "win") return false;
      tension = state.tension * 0.6;
    }
    return true;
  };
  for (let zi = 0; zi < 16; zi++) {
    let wins = 0;
    const trials = 12;
    for (let seed = 1; seed <= trials; seed++) {
      if (simulateBoss(zi, seed * 977 + zi * 31)) wins++;
    }
    check(`bos zona ${zi + 1} (${ZONES[zi]!.boss.name}) bisa dikalahkan`,
      wins >= 6, `menang ${wins}/${trials}`);
    console.log(`  bos zona ${zi + 1}: bot terampil menang ${wins}/${trials}`);
  }
  /* Gagal aman + cooldown; menang hadiah + kunci harian. */
  const s = stateInZone(0, { coins: 5000, lifetimeEarned: 1e9 });
  const status = bossStatus(s, ZONE_IDS[0]!, dailyKeyAt(s.clockMs));
  eq("bos zona 1 bisa ditantang", status.canFight, true);
  check("hadiah bos positif", status.reward > 0);
  eq("permata pertama zona 1", status.firstWinGems, 2);
  const failedBoss = resolveBoss(s, ZONE_IDS[0]!, "fail");
  eq("gagal tidak kehilangan koin", failedBoss.state.coins, 5000);
  check("gagal cooldown 1 jam",
    failedBoss.state.boss.cooldownUntil[ZONE_IDS[0]!] ===
    s.clockMs + G7.boss.failCooldownSec * 1000);
  const won = resolveBoss(s, ZONE_IDS[0]!, "win", { reward: status.reward });
  check("menang memberi koin+permata", won.coins > 0 && won.gems === 2);
  const afterWin = bossStatus(won.state, ZONE_IDS[0]!, dailyKeyAt(s.clockMs));
  eq("sesudah menang terkunci hari ini", afterWin.canFight, false);
  const tomorrow = bossStatus(won.state, ZONE_IDS[0]!,
    dailyKeyAt(s.clockMs + 86400000));
  eq("besok bisa ditantang lagi", tomorrow.canFight, true);
  const wonAgain = resolveBoss(
    { ...won.state, clockMs: s.clockMs + 86400000 },
    ZONE_IDS[0]!, "win", { reward: status.reward });
  eq("permata pertama tidak dobel", wonAgain.gems, 0);
}

/* ---------- Misi harian/mingguan ---------- */
{
  let s = ensureMissions(stateInZone(4));
  eq("3 misi harian", s.missions.daily.length, 3);
  eq("2 misi mingguan", s.missions.weekly.length, 2);
  eq("kunci harian lokal", s.missions.dailyKey, dailyKeyAt(s.clockMs));
  eq("kunci mingguan Senin", s.missions.weeklyKey, weeklyKeyAt(s.clockMs));
  /* Selesaikan satu misi lewat metriknya. */
  const entry = s.missions.daily[0]!;
  const boosted: GameState = {
    ...s, catches: 1e7, casts: 1e7, crits: 1e6, goldenCaught: 1e5,
    reelWins: 1e6, perfectCatches: 1e5, generatorsBought: 1e6,
    prestigeCount: 100,
    collection: Object.fromEntries(ALL_FISH.map((f) => [f.id, 1])),
    records: { x: { count: 1, bestWeightKg: 1, bestLengthCm: 1, mutations: { albino: 99, emas: 99, kristal: 99, raksasa: 99 } } },
    boss: { wins: { a: 99 }, lastWinDay: {}, cooldownUntil: {}, attempts: 99, perfectWins: 0 },
    gear: { ...s.gear, owned: GEAR_OPTIONS.map((g) => g.id) },
  };
  check("misi terpenuhi metrik", missionProgress(boosted, entry).done);
  const claimed = claimMission(boosted, false, entry.templateId);
  check("klaim misi memberi koin", claimed.coins > 0);
  eq("klaim dobel ditolak",
    claimMission(claimed.state, false, entry.templateId).coins, 0);
  /* Reset harian + mingguan; jam mundur tidak reset. */
  const nextDay = ensureMissions({ ...s, clockMs: s.clockMs + 86400000 });
  check("reset harian ganti kunci", nextDay.missions.dailyKey !== s.missions.dailyKey);
  const back = ensureMissions({ ...nextDay, clockMs: s.clockMs });
  eq("jam mundur tidak mereset misi", back.missions.dailyKey, nextDay.missions.dailyKey);
  /* Progres misi tetap sesudah prestige (metrik seumur hidup). */
  const before = missionProgress(boosted, entry);
  const afterPrestige = doPrestige(
    { ...boosted, runEarned: 1e12 }, "seimbang").state;
  eq("progres misi tetap sesudah Musim",
    missionProgress(afterPrestige, entry).current, before.current);
}

/* ---------- Achievement 60 ---------- */
{
  eq("60 achievement", ACHIEVEMENTS.length, 60);
  eq("ID achievement unik", new Set(ACHIEVEMENTS.map((a) => a.id)).size, 60);
  eq("total permata 471", ACHIEVEMENTS.reduce((sum, a) => sum + a.gems, 0), 471);
  const categories = new Set(ACHIEVEMENTS.map((a) => a.category));
  check("kategori bervariasi", categories.size >= 6, [...categories].join(","));
  /* Retroaktif: statistik lama langsung terbaca. */
  const veteran = stateInZone(7, {
    catches: 50000, casts: 60000, crits: 2000, goldenCaught: 30,
    claimed: ["tangkapan-100"],
    collection: Object.fromEntries(ALL_FISH.slice(0, 40).map((f) => [f.id, 3])),
  });
  const claimable = claimableAchievements(veteran);
  check("achievement retroaktif bisa diklaim", claimable.length >= 5,
    `claimable=${claimable.length}`);
  check("klaim lama tidak muncul lagi",
    !claimable.some((a) => a.id === "tangkapan-100"));
  const target = claimable[0]!;
  const claimed = claimAchievement(veteran, target.id);
  check("klaim memberi permata", claimed.gems === target.gems && claimed.gems > 0);
  eq("klaim achievement dobel ditolak",
    claimAchievement(claimed.state, target.id).gems, 0);
  check("achievementDone konsisten",
    ACHIEVEMENTS.every((a) => !claimableAchievements(veteran).includes(a) ||
      achievementDone(veteran, a)));
}

/* ---------- Migrasi v5 -> v6 ---------- */
{
  const rich = stateInZone(11, {
    coins: 123456789, gems: 321, pearls: 17,
    musimSkills: ["aroma-langka"], pelayaranSkills: ["peta-lama"],
    claimed: ["tangkapan-100", "koleksi-10"],
    collection: { "lele-kampung": 42, "ratu-sungai-gelap": 2 },
    records: {
      "lele-kampung": {
        bestWeightKg: 3.2, bestLengthCm: 55, bestMutationId: "emas",
        mutations: { emas: 2 },
      },
    },
    automation: {
      ...freshState(NOW).automation, autoCast: true, autoBuyMode: "termurah",
    },
  });
  /* Simulasikan save v5: buang field Giliran 7. */
  const v5 = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  v5.version = 5;
  for (const key of [
    "gear", "event", "boss", "missions", "secret", "storyRead",
    "clockMs", "highestZoneEver", "generatorsBought", "eventChoices",
    "dailyMissionsClaimed", "weeklyMissionsClaimed",
  ]) delete v5[key];
  const mechanic = v5.mechanic as Record<string, unknown>;
  for (const key of ["surya", "cermin", "gerbang", "inti"]) delete mechanic[key];
  const migrated = migrateSave(v5, NOW);
  eq("migrasi v5 diterima", migrated.ok, true);
  if (migrated.ok) {
    const m = migrated.state;
    eq("koin utuh", m.coins, rich.coins);
    eq("permata+mutiara utuh", [m.gems, m.pearls], [321, 17]);
    eq("skill utuh", [m.musimSkills, m.pelayaranSkills],
      [["aroma-langka"], ["peta-lama"]]);
    eq("klaim lama utuh", m.claimed, ["tangkapan-100", "koleksi-10"]);
    eq("koleksi utuh", m.collection, rich.collection);
    eq("rekor+mutasi utuh", m.records, rich.records);
    eq("otomatisasi utuh", [m.automation.autoCast, m.automation.autoBuyMode],
      [true, "termurah"]);
    eq("peralatan starter default", m.gear.equipped.joran, "joran-bambu");
    eq("bos/misi default kosong",
      [Object.keys(m.boss.wins).length, m.missions.daily.length], [0, 0]);
    eq("zona tertinggi retroaktif", m.highestZoneEver, 12);
    /* Roundtrip ekspor v6 + teks ekspor lama. */
    const roundtrip = parseSaveText(serializeSave(m, NOW), NOW);
    eq("roundtrip v6", roundtrip.ok, true);
    const legacyText = parseSaveText(JSON.stringify(v5), NOW);
    eq("teks ekspor v5 tetap bisa diimpor", legacyText.ok, true);
  }
  /* Save v6 rusak ditolak. */
  const corrupt = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  corrupt.gear = { equipped: { joran: 123 }, owned: "bukan-array" };
  eq("save v6 rusak ditolak", migrateSave(corrupt, NOW).ok, false);
}

console.log(`Giliran 7: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exit(1);
