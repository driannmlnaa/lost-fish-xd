/* Tes Giliran 5: prestige dua lapis, pohon skill, milestone,
   sinergi, otomatisasi, migrasi v3 -> v4.
   Jalankan: bun sim/prestige-test.ts
   Semua fixture lokal; save live pemain tidak disentuh. */
import {
  G5, V1, genMilestoneMultFor, nextMilestoneFor, pearlGainFor,
  synergyMultFor,
} from "../src/data/balance";
import { SKILLS } from "../src/data/skills";
import {
  awardCatch, buySkill, doPelayaran, doPrestige, recordAutoBuy,
  recordAutoCast, respecSkills, resolveReelCatch, rollCatch,
  setAutomation,
} from "../src/engine/actions";
import {
  autoBuyChoice, autoBuyUnlocked, autoCastUnlocked, autoPrestigeUnlocked,
  avgCatchValue, castMs, cpsOf, critChance, offlineCapSec, offlineRate,
  pelayaranGain, prestigeGain, reelSkipMult, reelWinMult, skillStatus,
  synergyStatuses,
} from "../src/engine/economy";
import { freshState, makeExportText, migrateSave, parseSaveText } from "../src/engine/save";
import type { GameState, PendingCatch } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail = "") {
  if (condition) passed++;
  else { failed++; console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`); }
}
const eq = (label: string, actual: unknown, expected: unknown) =>
  check(label, JSON.stringify(actual) === JSON.stringify(expected),
    `dapat ${JSON.stringify(actual)}, harusnya ${JSON.stringify(expected)}`);
const near = (label: string, actual: number, expected: number) =>
  check(label, Math.abs(actual - expected) <= Math.max(1e-9, Math.abs(expected) * 1e-9),
    `dapat ${actual}, harusnya ${expected}`);

const NOW = 1798656000000;
const ALL_ZONES = [
  "kolam-desa", "sungai-jernih", "danau-kabut", "rawa-bakau",
  "pantai-karang", "laut-dalam", "palung-kristal", "samudra-bintang",
];

/* Fixture kaya: semua sistem terisi supaya reset terbukti hanya
   menghapus yang semestinya. */
function richState(): GameState {
  return {
    ...freshState(NOW),
    coins: 5e21, gems: 120, runEarned: 2e21, lifetimeEarned: 9e22,
    catches: 20000, casts: 24000, crits: 900, goldenCaught: 40,
    reelWins: 300, reelFails: 60, reelSkips: 45,
    zoneId: "samudra-bintang", unlockedZoneIds: [...ALL_ZONES],
    prestigeCount: 4,
    generators: { kucing: 120, teman: 110, perahu: 90, jaring: 60, gerbang: 12 },
    upgrades: { joran: 20, umpan: 12, reel: 15, tas: 9, magnet: 14, lampu: 11 },
    collection: { "lele-kampung": 5000, "dewa-samudra": 3, "naga-kolam": 20 },
    claimed: ["catch10", "prestige3", "zone8"],
    sound: false, notation: "scientific", notationNoticeSeen: true,
    pearls: 7, pearlsTotal: 19, pelayaranCount: 2,
    musimSkills: ["tangan-ringan", "senar-lentur", "jadwal-dermaga", "lempar-otomatis"],
    pelayaranSkills: ["peta-lama", "klaim-otomatis"],
    seasonStyle: "pemburu",
    automation: {
      autoCast: true, autoBuyMode: "payback", autoBuyReservePct: 10,
      autoPrestige: true, autoPrestigeMinGems: 50, lastAutoPrestigeAt: NOW - 1000,
    },
    autoCasts: 111, autoBuys: 222, autoPrestiges: 3,
    records: {
      "dewa-samudra": {
        bestWeightKg: 88.5, bestLengthCm: 320,
        bestMutationId: "raksasa" as const, mutations: { raksasa: 1 },
      },
    },
    mutationPity: 42, mutationsCaught: 7, ilahiCaught: 0, kosmikCaught: 0,
    perfectReels: 5, mechanic: { gema: 3, pantulan: 1, awan: 2, jejak: 4 },
    lastAutoBuy: "Kucing Pemancing +10",
    lastSeen: NOW - 5000, startedAt: NOW - 86400000 * 30,
  };
}

/* ---------- Reset Musim hanya menghapus yang semestinya ---------- */
{
  const s = richState();
  const gain = prestigeGain(s);
  check("Musim gain >= 1", gain >= 1, `gain ${gain}`);
  const { state: after, gain: g2 } = doPrestige(s, "nelayan");
  eq("Musim gain konsisten", g2, gain);
  eq("Musim koin reset", after.coins, 0);
  eq("Musim run reset", after.runEarned, 0);
  eq("Musim zona reset + Peta Lama (zona 2 terbuka)", after.unlockedZoneIds,
    ["kolam-desa", "sungai-jernih"]);
  eq("Musim zona aktif zona 2", after.zoneId, "sungai-jernih");
  eq("Musim pembantu reset", after.generators, {});
  eq("Musim upgrade reset", after.upgrades, {});
  eq("Musim permata = lama + gain", after.gems, s.gems + gain);
  eq("Musim gaya terpilih", after.seasonStyle, "nelayan");
  eq("Musim prestigeCount +1", after.prestigeCount, s.prestigeCount + 1);
  eq("Musim mutiara tetap", after.pearls, s.pearls);
  eq("Musim mutiara total tetap", after.pearlsTotal, s.pearlsTotal);
  eq("Musim pelayaranCount tetap", after.pelayaranCount, s.pelayaranCount);
  eq("Musim skill Musim tetap", after.musimSkills, s.musimSkills);
  eq("Musim skill Pelayaran tetap", after.pelayaranSkills, s.pelayaranSkills);
  eq("Musim koleksi tetap", after.collection, s.collection);
  eq("Musim rekor/mutasi/pity tetap",
    [after.records, after.mutationsCaught, after.mutationPity, after.perfectReels],
    [s.records, s.mutationsCaught, s.mutationPity, s.perfectReels]);
  eq("Musim mekanik zona tereset", after.mechanic,
    { gema: 0, pantulan: 0, awan: 0, jejak: 0, surya: 0, cermin: "", gerbang: 0, inti: 0 });
  eq("Musim misi terklaim tetap", after.claimed, s.claimed);
  eq("Musim statistik tetap", [after.catches, after.reelWins, after.goldenCaught],
    [s.catches, s.reelWins, s.goldenCaught]);
  eq("Musim lifetime tetap", after.lifetimeEarned, s.lifetimeEarned);
  eq("Musim pengaturan otomatisasi tetap", after.automation, s.automation);
  eq("Musim statistik otomatisasi tetap",
    [after.autoCasts, after.autoBuys, after.autoPrestiges, after.lastAutoBuy],
    [s.autoCasts, s.autoBuys, s.autoPrestiges, s.lastAutoBuy]);
  eq("Musim suara/notasi tetap", [after.sound, after.notation], [s.sound, s.notation]);
  /* Di bawah syarat: tidak reset. */
  const poor = { ...richState(), runEarned: 5e8 };
  eq("Musim di bawah syarat tidak reset", doPrestige(poor).state, poor);
}

/* ---------- Reset Pelayaran hanya menghapus yang semestinya ---------- */
{
  const s = richState();
  const gain = pelayaranGain(s);
  check("Pelayaran gain >= 1 di zona 8 run 2Sx", gain >= 1, `gain ${gain}`);
  eq("Pelayaran gain rumus", gain,
    Math.floor(2 * (Math.log10(s.runEarned) - 19.5)));
  const { state: after } = doPelayaran(s);
  eq("Pelayaran koin reset", after.coins, 0);
  eq("Pelayaran run reset", after.runEarned, 0);
  eq("Pelayaran zona reset + Peta Lama", after.unlockedZoneIds,
    ["kolam-desa", "sungai-jernih"]);
  eq("Pelayaran pembantu reset", after.generators, {});
  eq("Pelayaran upgrade reset", after.upgrades, {});
  eq("Pelayaran permata tereset", after.gems, 0);
  eq("Pelayaran skill Musim tereset", after.musimSkills, []);
  eq("Pelayaran gaya tereset", after.seasonStyle, "seimbang");
  eq("Pelayaran mutiara = saldo + gain", after.pearls, s.pearls + gain);
  eq("Pelayaran mutiara total = total + gain", after.pearlsTotal, s.pearlsTotal + gain);
  eq("Pelayaran pelayaranCount +1", after.pelayaranCount, s.pelayaranCount + 1);
  eq("Pelayaran skill Pelayaran tetap", after.pelayaranSkills, s.pelayaranSkills);
  eq("Pelayaran koleksi tetap", after.collection, s.collection);
  eq("Pelayaran rekor/mutasi/pity tetap",
    [after.records, after.mutationsCaught, after.mutationPity],
    [s.records, s.mutationsCaught, s.mutationPity]);
  eq("Pelayaran mekanik zona tereset", after.mechanic,
    { gema: 0, pantulan: 0, awan: 0, jejak: 0, surya: 0, cermin: "", gerbang: 0, inti: 0 });
  eq("Pelayaran misi terklaim tetap", after.claimed, s.claimed);
  eq("Pelayaran statistik tetap",
    [after.catches, after.reelWins, after.prestigeCount, after.lifetimeEarned],
    [s.catches, s.reelWins, s.prestigeCount, s.lifetimeEarned]);
  eq("Pelayaran pengaturan otomatisasi tetap", after.automation, s.automation);
  eq("Pelayaran statistik otomatisasi tetap",
    [after.autoCasts, after.autoBuys, after.autoPrestiges],
    [s.autoCasts, s.autoBuys, s.autoPrestiges]);
  /* Gerbang: zona < 8 atau run < 1Sx tidak bisa berlayar. */
  eq("Pelayaran gerbang zona 7", pelayaranGain({ ...s, unlockedZoneIds: ALL_ZONES.slice(0, 7) }), 0);
  eq("Pelayaran gerbang run < 1Sx", pelayaranGain({ ...s, runEarned: 9e20 }), 0);
  eq("pearlGainFor zona 8 run 1Sx = 3", pearlGainFor(1e21, 8), 3);
  const poor = { ...richState(), runEarned: 1e18 };
  eq("Pelayaran di bawah syarat tidak reset", doPelayaran(poor).state, poor);
}

/* ---------- Skill: prasyarat, capstone mengunci, respec ---------- */
{
  let s: GameState = { ...freshState(NOW), gems: 500, pearls: 50, pearlsTotal: 50 };
  const buy = (id: string) => {
    const r = buySkill(s, id);
    if (r.ok) s = r.state;
    return r.ok;
  };
  check("Skill tingkat 2 tanpa prasyarat ditolak", !buy("senar-lentur"));
  check("Beli Tangan Ringan", buy("tangan-ringan"));
  eq("Permata terbelanja mengurangi saldo", s.gems, 495);
  check("Beli skill yang sama dua kali ditolak", !buy("tangan-ringan"));
  check("Jalur Pemburu sampai capstone",
    buy("senar-lentur") && buy("umpan-berani") && buy("raja-tarik"));
  check("Jalur Nelayan tingkat 1-3 tetap bisa",
    buy("jadwal-dermaga") && buy("lempar-otomatis") && buy("mandor-dermaga"));
  const musimOtomatis = SKILLS.find((x) => x.id === "musim-otomatis")!;
  eq("Capstone cabang lain terkunci", skillStatus(s, musimOtomatis), "locked-capstone");
  check("Beli capstone terkunci ditolak", !buy("musim-otomatis"));
  /* Respec Musim: refund 80% dari total biaya. */
  const spent = 5 + 12 + 25 + 60 + 5 + 12 + 25;
  const gemsBefore = s.gems;
  const r = respecSkills(s, "musim");
  eq("Respec spent", r.spent, spent);
  eq("Respec refund 80%", r.refund, Math.floor(spent * 0.8));
  eq("Respec saldo permata", r.state.gems, gemsBefore + r.refund);
  eq("Respec skill kosong", r.state.musimSkills, []);
  s = r.state;
  check("Setelah respec capstone lain bisa diambil",
    buy("jadwal-dermaga") && buy("lempar-otomatis") &&
    buy("mandor-dermaga") && buy("musim-otomatis"));
  /* Saldo kurang ditolak. */
  const broke: GameState = { ...freshState(NOW), gems: 3 };
  check("Skill saldo kurang ditolak", !buySkill(broke, "tangan-ringan").ok);
  /* Pelayaran: mutiara terbelanja tidak mengurangi total. */
  let p: GameState = { ...freshState(NOW), pearls: 20, pearlsTotal: 20 };
  const buyP = (id: string) => {
    const rr = buySkill(p, id);
    if (rr.ok) p = rr.state;
    return rr.ok;
  };
  check("Beli skill Pelayaran", buyP("peta-lama") && buyP("bekal-musim"));
  eq("Saldo mutiara berkurang", p.pearls, 17);
  eq("Total mutiara tetap (pengali tidak turun)", p.pearlsTotal, 20);
  const rp = respecSkills(p, "pelayaran");
  eq("Respec Pelayaran refund 80%", rp.refund, Math.floor(3 * 0.8));
  eq("Respec Pelayaran total tetap", rp.state.pearlsTotal, 20);
  eq("Respec kosong tidak berubah",
    respecSkills(freshState(NOW), "musim").refund, 0);
}

/* ---------- Dua jalur skill = gaya main berbeda ---------- */
{
  const base: GameState = {
    ...freshState(NOW),
    generators: { kucing: 50, teman: 50, perahu: 50 },
    upgrades: { joran: 10, reel: 10, magnet: 10, lampu: 5 },
    collection: { "lele-kampung": 10, "nila-ceria": 5 },
  };
  const pemburu: GameState = {
    ...base, seasonStyle: "pemburu",
    musimSkills: ["tangan-ringan", "senar-lentur", "umpan-berani", "raja-tarik"],
  };
  const nelayan: GameState = {
    ...base, seasonStyle: "nelayan",
    musimSkills: ["jadwal-dermaga", "lempar-otomatis", "mandor-dermaga", "musim-otomatis"],
  };
  check("Pemburu: tangkapan manual lebih besar",
    avgCatchValue(pemburu) > avgCatchValue(nelayan) * 1.3,
    `${avgCatchValue(pemburu)} vs ${avgCatchValue(nelayan)}`);
  check("Nelayan: cps idle lebih besar",
    cpsOf(nelayan) > cpsOf(pemburu) * 1.3,
    `${cpsOf(nelayan)} vs ${cpsOf(pemburu)}`);
  check("Pemburu: jeda lempar lebih cepat", castMs(pemburu) < castMs(nelayan));
  check("Pemburu: kritis lebih tinggi", critChance(pemburu) > critChance(nelayan));
  eq("Pemburu: menang minigame x2,30", reelWinMult(pemburu), 2.3);
  eq("Pemburu: lewati minigame x0,55 (Raja Tarik, Giliran 11)", reelSkipMult(pemburu), 0.55);
  eq("Nelayan: menang minigame dasar", reelWinMult(nelayan), 1.9);
  check("Nelayan: auto-cast/beli/prestige terbuka",
    autoCastUnlocked(nelayan) && autoBuyUnlocked(nelayan) && autoPrestigeUnlocked(nelayan));
  check("Pemburu: otomatisasi belum terbuka",
    !autoCastUnlocked(pemburu) && !autoBuyUnlocked(pemburu) && !autoPrestigeUnlocked(pemburu));
  check("Nelayan: offline rate lebih tinggi", offlineRate(nelayan) > offlineRate(pemburu));
  /* Kolektor: offline cap + koleksi hidup. */
  const kolektor: GameState = {
    ...base, seasonStyle: "kolektor",
    musimSkills: ["mata-emas", "aroma-langka", "gudang-dingin", "koleksi-hidup"],
    pelayaranSkills: ["pasang-panjang"],
  };
  eq("Kolektor+Pasang: cap offline 16 jam", offlineCapSec(kolektor), 16 * 3600);
  check("Kolektor: cps naik dari koleksi hidup walau koin x0,9",
    cpsOf(kolektor) > cpsOf({ ...base, seasonStyle: "kolektor" }));
}

/* ---------- Milestone tepat di batas ---------- */
{
  const m = V1.genMilestoneMult;
  const cases: [number, number][] = [
    [0, 1], [9, 1], [10, m], [24, m], [25, m ** 2], [49, m ** 2],
    [50, m ** 3], [99, m ** 3], [100, m ** 4], [199, m ** 4], [200, m ** 5],
    [500, m ** 5],
  ];
  for (const [count, expected] of cases) {
    near(`Milestone ${count} unit`, genMilestoneMultFor(count), expected);
  }
  eq("Milestone berikutnya 0 -> 10", nextMilestoneFor(0), 10);
  eq("Milestone berikutnya 10 -> 25", nextMilestoneFor(10), 25);
  eq("Milestone berikutnya 199 -> 200", nextMilestoneFor(199), 200);
  eq("Milestone berikutnya 200 -> null", nextMilestoneFor(200), null);
  eq("Ambang milestone sesuai tugas", [...V1.genMilestones], [10, 25, 50, 100, 200]);
}

/* ---------- Sinergi aktif/nonaktif ---------- */
{
  const synMult = V1.synergies[0]!.mult;
  eq("Sinergi nonaktif bila satu anggota kurang",
    synergyMultFor("kucing", { kucing: 25, teman: 25, perahu: 24 }), 1);
  near("Sinergi aktif di ambang persis",
    synergyMultFor("kucing", { kucing: 25, teman: 25, perahu: 25 }), synMult);
  near("Sinergi hanya untuk anggota",
    synergyMultFor("jaring", { kucing: 25, teman: 25, perahu: 25 }), 1);
  near("Inti Samudra: syarat separuh",
    synergyMultFor("kucing", { kucing: 13, teman: 13, perahu: 13 }, 0.5), synMult);
  const s: GameState = {
    ...freshState(NOW), generators: { kucing: 30, teman: 30, perahu: 30 },
  };
  const statuses = synergyStatuses(s);
  eq("Status sinergi live ada 5 (termasuk Jantung Cermin G7)", statuses.length, 5);
  check("Status Rantai Dermaga aktif",
    statuses.find((x) => x.id === "rantai-dermaga")?.active === true);
  check("Status Armada Pintar nonaktif",
    statuses.find((x) => x.id === "armada-pintar")?.active === false);
  /* Komposisi seimbang mengalahkan menumpuk satu jenis (cps sama
     total unit): 25/25/25 vs 75/0/0 untuk trio pertama. */
  const balanced: GameState = { ...freshState(NOW), generators: { kucing: 25, teman: 25, perahu: 25 } };
  const stacked: GameState = { ...freshState(NOW), generators: { kucing: 75 } };
  check("Sinergi memberi alasan menyeimbangkan komposisi",
    synergyMultFor("perahu", balanced.generators) > synergyMultFor("kucing", stacked.generators));
}

/* ---------- Otomatisasi: auto-beli ---------- */
{
  const locked: GameState = {
    ...freshState(NOW), coins: 1e6,
    automation: { ...freshState(NOW).automation, autoBuyMode: "termurah" },
  };
  eq("Auto-beli terkunci tanpa skill", autoBuyChoice(locked, 1), null);

  const s: GameState = {
    ...freshState(NOW), coins: 100000,
    musimSkills: ["jadwal-dermaga"],
    automation: {
      autoCast: false, autoBuyMode: "termurah", autoBuyReservePct: 25,
      autoPrestige: false, autoPrestigeMinGems: 25, lastAutoPrestigeAt: 0,
    },
  };
  const cheapest = autoBuyChoice(s, 1);
  check("Auto-beli termurah memilih pembantu", cheapest?.kind === "generator");
  eq("Auto-beli termurah = Kucing (45)", cheapest?.id, "kucing");
  check("Auto-beli menghormati cadangan 25%",
    (cheapest?.cost ?? Infinity) <= s.coins * 0.75);
  const payback = autoBuyChoice(
    { ...s, automation: { ...s.automation, autoBuyMode: "payback" } }, 1);
  check("Auto-beli payback memilih sesuatu", payback !== null);
  check("Auto-beli payback <= termurah payback-nya",
    (payback?.paybackSec ?? Infinity) <= (cheapest?.paybackSec ?? Infinity));
  /* Mode beli dihormati: x10 membeli 10, Max tidak melewati cadangan. */
  eq("Auto-beli mode x10", autoBuyChoice(s, 10)?.amount, 10);
  const maxChoice = autoBuyChoice(s, "max");
  check("Auto-beli Max tidak melewati cadangan",
    maxChoice !== null && maxChoice.cost <= s.coins * 0.75,
    JSON.stringify(maxChoice));
  /* Cadangan 50% dengan koin pas-pasan: tidak membeli yang mahal. */
  const tight: GameState = {
    ...s, coins: 80,
    automation: { ...s.automation, autoBuyReservePct: 50 },
  };
  eq("Auto-beli cadangan menahan belanja", autoBuyChoice(tight, 1), null);
  /* Tanpa Armada Sendiri upgrade tidak dibeli; dengan, bisa. */
  const rich: GameState = { ...s, coins: 1e9 };
  eq("Auto-beli tanpa Armada hanya pembantu",
    autoBuyChoice({ ...rich, automation: { ...rich.automation, autoBuyMode: "payback" } }, 1)?.kind,
    "generator");
  const armada: GameState = {
    ...rich, pelayaranSkills: ["armada-sendiri"],
    automation: { ...rich.automation, autoBuyMode: "termurah" },
  };
  check("Auto-beli Armada Sendiri mempertimbangkan upgrade",
    autoBuyChoice(armada, 1) !== null);
  /* Jejak pembelian tercatat. */
  const recorded = recordAutoBuy(s, "Kucing Pemancing +1 (45 koin)");
  eq("recordAutoBuy statistik", recorded.autoBuys, s.autoBuys + 1);
  eq("recordAutoBuy teks", recorded.lastAutoBuy, "Kucing Pemancing +1 (45 koin)");
}

/* ---------- Otomatisasi: auto-cast & auto-prestige ---------- */
{
  /* Auto-cast: ikan besar dilewati x0,35, tidak pernah menang. */
  const s: GameState = { ...freshState(NOW), musimSkills: ["lempar-otomatis"] };
  const big: PendingCatch = {
    fishId: "gurame-sultan", name: "Gurame Sultan", color: "#c97b4a",
    shape: "bulat", rarityId: "epik", value: 1000, crit: false, isNew: false,
    zoneId: "kolam-desa", mutationId: null, weightKg: 4.2, lengthCm: 70,
    mechanicMult: 1, mechanicLabel: null,
  };
  const skipped = resolveReelCatch(s, big, "skip");
  near("Auto-cast ikan besar = lewati x0,35", skipped.value, 350);
  eq("Auto-cast lewati tidak hitung menang", skipped.state.reelWins, 0);
  eq("Auto-cast lewati hitung dilewati", skipped.state.reelSkips, 1);
  const counted = recordAutoCast(skipped.state);
  eq("recordAutoCast statistik", counted.autoCasts, 1);
  /* Interval auto-cast jauh lebih lambat dari jeda manual minimum. */
  check("Auto-cast tidak mengalahkan manual terampil",
    G5.automation.autoCastIntervalMs >= 4000 &&
    G5.automation.autoCastIntervalFastMs >= 3000);
  /* Auto-prestige tidak berputar: setelah reset gain = 0 < ambang,
     dan cooldown tercatat di pengaturan. */
  const rich = richState();
  const after = doPrestige(rich, rich.seasonStyle).state;
  eq("Setelah prestige gain kembali 0", prestigeGain(after), 0);
  check("Ambang auto-prestige tidak terpenuhi setelah reset",
    prestigeGain(after) < rich.automation.autoPrestigeMinGems);
  check("Cooldown auto-prestige >= 3 menit",
    G5.automation.autoPrestigeCooldownMs >= 3 * 60 * 1000);
  eq("Default auto-prestige mati", freshState(NOW).automation.autoPrestige, false);
  eq("Default auto-cast mati", freshState(NOW).automation.autoCast, false);
  eq("Default auto-beli mati", freshState(NOW).automation.autoBuyMode, "off");
  /* Pengaturan bisa diubah dan tersimpan di state. */
  const set = setAutomation(s, { autoCast: true, autoPrestigeMinGems: 100 });
  eq("setAutomation", [set.automation.autoCast, set.automation.autoPrestigeMinGems],
    [true, 100]);
}

/* ---------- Migrasi v3 -> v4 + ekspor lama/baru ---------- */
{
  const v3 = {
    version: 3,
    coins: 123456789, gems: 64, runEarned: 5e10, lifetimeEarned: 8e11,
    catches: 9001, casts: 10000, crits: 400, goldenCaught: 12,
    reelWins: 41, reelFails: 12, reelSkips: 7,
    zoneId: "pantai-karang",
    unlockedZoneIds: ALL_ZONES.slice(0, 5),
    prestigeCount: 2,
    generators: { kucing: 60, teman: 40 },
    upgrades: { joran: 9, tas: 4 },
    collection: { "lele-kampung": 900, "naga-kolam": 3 },
    claimed: ["catch10", "prestige1"],
    sound: false, notation: "scientific", notationNoticeSeen: true,
    lastSeen: NOW - 3600000, startedAt: NOW - 86400000 * 9,
  };
  const m = migrateSave(v3, NOW);
  check("Save v3 diterima", m.ok);
  if (m.ok) {
    check("Save v3 terdeteksi migrasi", m.migrated && m.sourceVersion === 3);
    eq("Migrasi versi SAVE_VERSION", m.state.version, 7);
    eq("Migrasi koin tetap", m.state.coins, v3.coins);
    eq("Migrasi permata tetap", m.state.gems, v3.gems);
    eq("Migrasi koleksi tetap", m.state.collection, v3.collection);
    eq("Migrasi misi tetap", m.state.claimed, v3.claimed);
    eq("Migrasi statistik minigame tetap",
      [m.state.reelWins, m.state.reelFails, m.state.reelSkips], [41, 12, 7]);
    eq("Migrasi pengaturan: format angka dihapus, ilmiah lama jadi singkatan",
      [m.state.sound, m.state.notation, m.state.notationNoticeSeen],
      [false, "suffix", true]);
    eq("Migrasi mutiara default 0", [m.state.pearls, m.state.pearlsTotal], [0, 0]);
    eq("Migrasi skill default kosong",
      [m.state.musimSkills, m.state.pelayaranSkills], [[], []]);
    eq("Migrasi gaya default seimbang", m.state.seasonStyle, "seimbang");
    eq("Migrasi otomatisasi default mati",
      [m.state.automation.autoCast, m.state.automation.autoBuyMode,
       m.state.automation.autoPrestige],
      [false, "off", false]);
    /* Ekspor baru roundtrip. */
    const exported = makeExportText(m.state, NOW);
    const back = parseSaveText(exported, NOW);
    check("Ekspor baru diterima", back.ok);
    if (back.ok) eq("Ekspor baru roundtrip sama", back.state, { ...m.state, lastSeen: NOW });
  }
  /* Kode ekspor lama (amplop v1, state format lama) tetap bekerja. */
  const legacy = parseSaveText(JSON.stringify({
    app: "game-incremental-memancing", version: 1,
    state: { coins: 1000, gems: 2, catches: 10, lifetimeEarned: 5000, zone: 0, unlocked: 1 },
  }), NOW);
  check("Ekspor lama v1 diterima", legacy.ok);
  if (legacy.ok) eq("Ekspor lama field G5 default", legacy.state.pearls, 0);
  /* Save v4 rusak pada field baru ditolak. */
  const corrupt: [string, unknown][] = [
    ["pearls negatif", { ...v3, version: 4, pearls: -1 }],
    ["seasonStyle gaib", { ...v3, version: 4, seasonStyle: "bajak-laut" }],
    ["automation bukan objek", { ...v3, version: 4, automation: "nyala" }],
    ["autoBuyMode gaib", { ...v3, version: 4, automation: { autoBuyMode: "semua" } }],
    ["reserve gaib", { ...v3, version: 4, automation: { autoBuyReservePct: 33 } }],
    ["musimSkills bukan array", { ...v3, version: 4, musimSkills: "tangan-ringan" }],
  ];
  for (const [label, raw] of corrupt) {
    check(`Save rusak ditolak: ${label}`, !migrateSave(raw, NOW).ok);
  }
  /* ID skill tak dikenal dibuang, yang dikenal tetap. */
  const unknown = migrateSave(
    { ...v3, version: 4, musimSkills: ["tangan-ringan", "skill-gaib"] }, NOW);
  check("Skill tak dikenal dibuang", unknown.ok &&
    JSON.stringify(unknown.state.musimSkills) === JSON.stringify(["tangan-ringan"]));
}

/* ---------- Roll tangkapan tetap masuk akal dengan gaya/skill ---------- */
{
  const s: GameState = { ...freshState(NOW), seasonStyle: "pemburu" };
  const data = rollCatch(s, () => 0.5);
  check("rollCatch gaya Pemburu menghasilkan nilai positif", data.value > 0);
  const awarded = awardCatch(s, data, data.value);
  eq("awardCatch hitung tangkapan", awarded.catches, 1);
}

console.log(`Prestige & otomatisasi Giliran 5: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
