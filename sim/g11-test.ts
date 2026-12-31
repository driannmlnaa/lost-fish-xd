/* Tes Giliran 11 (QA dan audit): memainkan fixture pemain
   baru, menengah, dan akhir lewat engine yang sama dengan
   game, plus regresi temuan putaran 1-2.
   Jalankan: bun sim/g11-test.ts */
import { readFileSync } from "node:fs";
import { G8, LIVE, V1_ZONES } from "../src/data/balance";
import { ALL_FISH as FISH, ZONES } from "../src/data/gameData";
import { ACHIEVEMENTS } from "../src/data/achievements";
import {
  advanceClock, applyOffline, awardCatch, buyGenerator, buySkill,
  claimAllRewards, claimMission, doPelayaran, doPrestige,
  ensureMissions, resolveBoss, resolveReelCatch, respecSkills,
  rollCatch, tapZone,
} from "../src/engine/actions";
import {
  bossStatus, claimableAchievements, cpsOf, reelSkipMult,
  reelWinMult, skillStatus,
} from "../src/engine/economy";
import {
  freshState, makeExportText, migrateSave, parseSaveText,
  serializeSave,
} from "../src/engine/save";
import {
  buyMarketContract, sellMarketContract,
} from "../src/engine/systemActions";
import type { GameState, PendingCatch } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const NOW = 1_700_000_000_000;
const rngSeq = (seed: number) => {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
};

/* ---------- Pemain baru ---------- */
{
  let s = freshState(NOW);
  check("baru: tutorial mulai, zona 1, koin 0",
    s.tutorialStep === 0 && s.unlockedZoneIds.length === 1 && s.coins === 0);
  const rng = rngSeq(42);
  for (let i = 0; i < 60; i++) {
    const data = rollCatch(s, rng);
    s = awardCatch(s, data, data.value, false, "manual", NOW + i);
  }
  check("baru: 60 lemparan memberi koin + koleksi",
    s.coins > 0 && s.catches === 60 &&
    Object.keys(s.collection).length > 0, `koin ${s.coins}`);
  const bought = buyGenerator(s, "kucing", 1);
  check("baru: pembantu pertama terjangkau sesudah mancing",
    bought.afford && (bought.state.generators.kucing ?? 0) === 1);
  check("baru: zona jauh tidak bisa dilompati",
    tapZone(s, ZONES[15]!.id).kind === "locked");
  check("baru: prestasi belum bisa diklaim dobel",
    claimAllRewards(s).count >= 0 &&
    claimAllRewards(claimAllRewards(s).state).gems === 0);
}

/* ---------- Pemain menengah ---------- */
const mid = (): GameState => ({
  ...freshState(NOW),
  coins: 5e12, runEarned: 5e12, lifetimeEarned: 8e12,
  catches: 5000, casts: 5200, tutorialStep: 99,
  unlockedZoneIds: ZONES.slice(0, 8).map((z) => z.id),
  zoneId: ZONES[7]!.id, highestZoneEver: 8,
  generators: { kucing: 60, teman: 40, perahu: 25 },
  upgrades: { joran: 10, umpan: 8, reel: 8, tas: 6, magnet: 5, lampu: 6 },
  clockMs: NOW, lastSeen: NOW,
});
{
  const s = mid();
  check("menengah: cps positif", cpsOf(s) > 0);
  const off = applyOffline(s, NOW + 24 * 3600 * 1000);
  check("menengah: offline 24 jam dibatasi cap 12 jam",
    off.gain > 0 && off.gain <= cpsOf(s) * 12 * 3600 * 0.16,
    `${off.gain} vs cps ${cpsOf(s)}`);
  const off2 = applyOffline(off.state, NOW + 24 * 3600 * 1000);
  check("menengah: offline tidak dobel saat reload", off2.gain === 0);
  const back = applyOffline(s, NOW - 3600 * 1000);
  check("jam mundur: offline nol, tidak negatif", back.gain === 0);
  const clockBack = advanceClock(
    { ...s, clockMs: NOW + 86400000 }, NOW);
  check("jam mundur: jam efektif tidak mundur (high-water)",
    clockBack.clockMs >= NOW + 86400000);
  const prestige = doPrestige(s);
  check("menengah: prestige memberi permata + reset run",
    prestige.gain >= 1 && prestige.state.coins === 0 &&
    prestige.state.gems === s.gems + prestige.gain);
  check("menengah: prestige kedua langsung tidak memberi lagi",
    doPrestige(prestige.state).gain < 1);
  const missions = ensureMissions(s);
  const ready = missions.missions.daily[0];
  check("menengah: misi harian terisi", !!ready);
  if (ready) {
    const doneState = {
      ...missions,
      catches: ready.baseline + ready.target + 100000,
      casts: ready.baseline + ready.target + 100000,
      lifetimeEarned: 1e18, runEarned: 1e18,
      generatorsBought: ready.baseline + ready.target + 100000,
      goldenCaught: ready.baseline + ready.target + 100000,
      mutationsCaught: ready.baseline + ready.target + 100000,
      reelWins: ready.baseline + ready.target + 100000,
    };
    const claimed = claimMission(doneState, false, ready.templateId);
    const again = claimMission(claimed.state, false, ready.templateId);
    check("misi: klaim sekali, kedua nol",
      claimed.coins >= 0 && again.coins === 0);
  }
  /* Pasar: loop beli-jual seketika rugi. */
  const marketState: GameState = {
    ...s, coins: 1e15,
    systems: {
      ...s.systems,
      market: { ...s.systems.market, level: 3 },
    },
  };
  /* Beli kecil: cap turnover harian menghitung beli+jual,
     membeli sebesar cap penuh mengunci penjualan hari itu. */
  const buy = buyMarketContract(marketState, 1e7, NOW);
  check("pasar: beli kontrak berhasil", buy.ok, buy.reason);
  if (buy.ok) {
    const sell = sellMarketContract(buy.state, Infinity, NOW);
    check("pasar: jual seketika rugi (spread+biaya)",
      sell.ok && sell.state.coins < marketState.coins,
      `${sell.state.coins} vs ${marketState.coins} ok=${sell.ok} ${sell.reason}`);
  }
}

/* ---------- Pemain akhir ---------- */
const end = (): GameState => ({
  ...mid(),
  coins: 1e30, runEarned: 1e30, lifetimeEarned: 1e33,
  unlockedZoneIds: ZONES.map((z) => z.id),
  zoneId: ZONES[15]!.id, highestZoneEver: 16,
  gems: 500, pearls: 40, pearlsTotal: 60, pelayaranCount: 2,
  prestigeCount: 12,
});
{
  const s = end();
  check("akhir: 16 zona terbuka", s.unlockedZoneIds.length === 16);
  check("akhir: 100 ikan di data", FISH.length === 100);
  check("akhir: achievement tepat 60", ACHIEVEMENTS.length === 60);
  for (const zone of ZONES) {
    const status = bossStatus(s, zone.id, "2023-11-14");
    check(`bos ${zone.id}: bisa ditantang + hadiah positif`,
      status.canFight && status.reward > 0, status.reason);
  }
  const win = resolveBoss(s, ZONES[15]!.id, "win", { perfect: true });
  check("bos zona 16 menang: koin + permata pertama",
    win.coins > 0 && win.gems > 0);
  const statusAfter = bossStatus(win.state, ZONES[15]!.id, "2023-11-14");
  check("bos: menang terkunci sampai besok", !statusAfter.canFight);
  const pelayaran = doPelayaran(s);
  check("akhir: Pelayaran memberi mutiara + reset permata",
    pelayaran.gain >= 1 &&
    pelayaran.state.pearls === s.pearls + pelayaran.gain &&
    pelayaran.state.collection !== undefined);
  /* Capstone saling mengunci + respec 80%. */
  let skilled: GameState = { ...s, gems: 500, musimSkills: [] };
  for (const id of ["tangan-ringan", "senar-lentur", "umpan-berani", "raja-tarik"]) {
    const r = buySkill(skilled, id);
    check(`skill ${id} terbeli berurutan`, r.ok);
    skilled = r.state;
  }
  const otherCapstone = skillStatus(skilled, {
    id: "musim-otomatis", layer: "musim", branch: "nelayan",
    tier: 4, cost: 60, name: "Musim Otomatis", desc: "",
  } as never);
  check("capstone cabang lain terkunci sesudah Raja Tarik",
    otherCapstone !== "available", otherCapstone);
  const respec = respecSkills(skilled, "musim");
  check("respec mengembalikan 80%",
    respec.spent === 102 && respec.refund === Math.floor(102 * 0.8),
    `${respec.refund}/${respec.spent}`);
  check("Raja Tarik: menang x2,30 lewati x0,55 (Giliran 11)",
    reelWinMult(skilled) === 2.3 && reelSkipMult(skilled) === 0.55);
  check("dasar: menang x1,90 lewati x0,35 gagal x0,30",
    LIVE.reelRewardWin === 1.9 && LIVE.reelRewardSkip === 0.35 &&
    LIVE.reelRewardFail === 0.3);
  check("harga zona 9 = 187Qi (Giliran 11 -15%)",
    V1_ZONES[8]?.cost === 1.87e17);
  const big: PendingCatch = {
    fishId: FISH[0]!.id, name: FISH[0]!.name, color: "#fff",
    shape: "standar", rarityId: "epik", value: 1000, crit: false,
    isNew: false, zoneId: ZONES[15]!.id, mutationId: null,
    weightKg: 5, lengthCm: 80, mechanicMult: 1, mechanicLabel: null,
  };
  const skipped = resolveReelCatch(s, big, "skip");
  const won = resolveReelCatch(s, big, "win");
  check("lewati jauh di bawah menang per ikan besar",
    skipped.value === 350 && won.value === 1900);
}

/* ---------- Save: lama, ekspor, rusak ---------- */
{
  const s = end();
  const exported = makeExportText(s, NOW);
  const imported = parseSaveText(exported, NOW);
  check("ekspor-impor round-trip utuh",
    imported.ok && imported.state.coins === s.coins &&
    imported.state.unlockedZoneIds.length === 16);
  const serialized = serializeSave(s, NOW);
  check("serialize-parse round-trip",
    parseSaveText(serialized, NOW).ok);
  check("save rusak ditolak jujur",
    !parseSaveText("{bukan json", NOW).ok &&
    !parseSaveText('{"coins":"banyak"}', NOW).ok &&
    !parseSaveText('{"halo":1}', NOW).ok);
  const legacy = migrateSave(
    { coins: 12345, catches: 100, lifetimeEarned: 99999, zone: 2, unlocked: 3 },
    NOW);
  check("save lama (indeks zona) termigrasi tanpa kehilangan koin",
    legacy.ok && legacy.state.coins === 12345 &&
    legacy.state.unlockedZoneIds.length === 3);
  check("save versi masa depan ditolak",
    !migrateSave({ version: 999, coins: 1, catches: 1, lifetimeEarned: 1 }, NOW).ok);
  const dupUid = migrateSave({
    version: 7, coins: 1, catches: 1, lifetimeEarned: 1,
    systems: {
      inventory: [
        { uid: "sama", fishId: FISH[0]!.id, rarityId: "biasa", baseValue: 10 },
        { uid: "sama", fishId: FISH[0]!.id, rarityId: "biasa", baseValue: 10 },
      ],
    },
  }, NOW);
  check("uid spesimen dobel di save tidak digandakan",
    !dupUid.ok || dupUid.state.systems.inventory.length <= 1);
}

/* ---------- Peran pet berbeda nyata ---------- */
check("peran pet: idle anjing > camar > kucing",
  G8.pet.roles.anjing.idlePerLevel > G8.pet.roles.camar.idlePerLevel &&
  G8.pet.roles.camar.idlePerLevel > G8.pet.roles.kucing.idlePerLevel);
check("peran pet: interval kucing tercepat, offline anjing terbesar",
  G8.pet.roles.kucing.intervalSec < G8.pet.roles.camar.intervalSec &&
  G8.pet.roles.anjing.offlineFactor === 0.45);
check("peran pet: cap Ikan Emas camar tertinggi",
  G8.pet.roles.camar.goldenChanceCap > G8.pet.roles.kucing.goldenChanceCap &&
  G8.pet.roles.kucing.goldenChanceCap > G8.pet.roles.anjing.goldenChanceCap);

/* ---------- Regresi controller (sumber) ---------- */
{
  const src = readFileSync(
    new URL("../src/hooks/useGameController.ts", import.meta.url),
    "utf8");
  check("Ikan Emas: klik manual menjadwalkan kemunculan berikutnya",
    src.includes("goldenScheduleRef.current?.()") &&
    src.includes("!goldenRef.current) return"));
  check("reset dibatalkan bila cadangan gagal",
    src.includes("reset dibatalkan supaya progresmu tidak hilang"));
  check("impor dibatalkan bila cadangan gagal",
    src.includes("impor dibatalkan supaya progresmu tidak hilang"));
  check("prestige hitung ulang sesudah cadangan + penjaga sibuk",
    src.includes("resetBusyRef") &&
    src.includes("Hitung ulang dari state terkini"));
}

/* ---------- Lebar 360px: audit statis lebar tetap ---------- */
{
  const files = [
    "../src/App.tsx",
    "../src/screens/FishingScreen.tsx",
    "../src/screens/MapScreen.tsx",
    "../src/screens/UpgradeScreen.tsx",
    "../src/screens/CollectionScreen.tsx",
    "../src/screens/DermagaScreen.tsx",
    "../src/screens/MissionsScreen.tsx",
    "../src/components/Hud.tsx",
    "../src/components/TabBar.tsx",
    "../src/components/SkillTreeMap.tsx",
    "../src/components/ReelMinigame.tsx",
  ];
  let widest = 0;
  let widestWhere = "";
  for (const f of files) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    for (const m of src.matchAll(/(?:^|[\s"'])(?:min-)?w-\[(\d+)px\]/g)) {
      const w = Number(m[1]);
      if (w > widest) { widest = w; widestWhere = f; }
    }
  }
  check("tidak ada lebar tetap >340px di layar utama (360px)",
    widest <= 340, `${widest}px di ${widestWhere}`);
}

console.log(`\nGiliran 11: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
