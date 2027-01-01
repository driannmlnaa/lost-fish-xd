/* Tes konten Giliran 6 yang diperbarui Giliran 7 + base chance
   per ikan: 16 zona, 121 ikan, 8 rarity (Kosmik semua zona,
   Forgotten Iconic zona 10-16), mutasi +
   pity, berat/panjang/rekor, mekanik zona 9-12, pembantu
   tier 10-16. Detail sistem Giliran 7 di sim/g7-test.ts.
   Jalankan: bun sim/content-test.ts
   Semua fixture lokal ber-seed; save live pemain tidak disentuh,
   tidak ada cheat/debug di build pemain. */
import { G6, V1, mutationChancesFor } from "../src/data/balance";
import {
  ALL_FISH, GENERATORS, MUTATIONS, RARITIES, ZONES,
} from "../src/data/gameData";
import {
  awardCatch, buyGenerator, catchRecordInfo, resolveReelCatch,
  rollCatch, rollMutation, rollSize, tapZone,
} from "../src/engine/actions";
import {
  autoBuyChoice, avgCatchValue, generatorUnlocked, goldenBonus,
  mechanicValueMult, mutationExternalFactor, pelayaranGain,
  rarityWeights, synergyStatuses,
} from "../src/engine/economy";
import { mulberry32 } from "../src/engine/reel";
import { dayPhaseAt, weatherAt } from "../src/data/world";
import { freshState } from "../src/engine/save";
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
const near = (label: string, actual: number, expected: number, tol: number) =>
  check(label, Math.abs(actual - expected) <= tol,
    `dapat ${actual}, harusnya ${expected} ±${tol}`);

const NOW = 1798656000000;
/* Slot tenang (Cerah + Siang) supaya bobot rarity dasar murni,
   apa pun zona waktu mesin tes. */
let CALM = NOW;
while (!(weatherAt(CALM) === "cerah" && dayPhaseAt(CALM) === "siang")) {
  CALM += 3600000;
}
const ZONE_IDS = ZONES.map((z) => z.id);
const stateInZone = (zoneIndex: number, patch: Partial<GameState> = {}): GameState => ({
  ...freshState(NOW),
  clockMs: CALM,
  zoneId: ZONE_IDS[zoneIndex] ?? "kolam-desa",
  unlockedZoneIds: ZONE_IDS.slice(0, zoneIndex + 1),
  coins: 1e30,
  ...patch,
});

/* ---------- Struktur konten ---------- */
{
  eq("16 zona", ZONES.length, 16);
  eq("130 ikan total", ALL_FISH.length, 130);
  eq("ID ikan unik", new Set(ALL_FISH.map((f) => f.id)).size, 130);
  eq("ikan per zona 7 (1-9) / 9 (10-16)",
    ZONES.map((z) => z.fish.length),
    [7, 7, 7, 7, 7, 7, 7, 7, 7, 9, 9, 9, 9, 9, 9, 9]);
  const rarityCounts = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const f of ALL_FISH) {
    const idx = RARITIES.findIndex((r) => r.id === f.rarityId);
    rarityCounts[idx] = (rarityCounts[idx] ?? 0) + 1;
  }
  eq("distribusi rarity 39/21/17/16/14/8/8/7", rarityCounts,
    [39, 21, 17, 16, 14, 8, 8, 7]);
  const oldIds = [
    "lele-kampung", "nila-ceria", "gurame-sultan", "koi-emas", "naga-kolam",
    "wader-kilat", "ikan-mas-sungai", "baung-perak", "arwana-sungai", "siluman-arus",
    "mujair-kabut", "patin-bulan", "belida-kaca", "koi-kabut-abadi", "hantu-danau",
    "gabus-rawa", "belut-listrik", "toman-raksasa", "arwana-bakau", "ratu-rawa",
    "kerapu-karang", "kakap-merah", "tuna-karang", "hiu-karang", "putri-karang",
    "ikan-lentera", "anglerfish", "cumi-raksasa", "naga-palung", "leviathan-mini",
    "ikan-kristal", "ubur-permata", "kuda-laut-berlian", "phoenix-laut", "inti-bumi",
    "ikan-nebula", "paus-bintang", "koi-galaksi", "naga-kosmik", "dewa-samudra",
  ];
  eq("40 ID ikan lama utuh di slot 1-5 zona 1-8",
    ZONES.slice(0, 8).flatMap((z) => z.fish.slice(0, 5).map((f) => f.id)),
    oldIds);
  for (const [i, zone] of ZONES.slice(8, 12).entries()) {
    eq(`${zone.name} distribusi slot`,
      zone.fish.map((f) => f.rarityId),
      i === 0
        ? ["biasa", "biasa", "langka", "epik", "legendaris", "legendaris", "mitos"]
        : ["biasa", "biasa", "langka", "epik", "legendaris", "mitos", "kosmik", "ilahi", "iconic"]);
  }
  for (const zone of ZONES) {
    check(`${zone.name} tepat satu ikan khas (signature)`,
      zone.fish.filter((f) => f.sixth).length === 1);
    check(`${zone.name} cerita + bos`, zone.story.body.length >= 80 && !!zone.boss.name);
  }
  check("zona 9-16 punya mekanik khusus",
    ZONES.slice(8).every((z) => !!z.mechanic));
  check("semua ikan punya deskripsi sendiri",
    ALL_FISH.every((f) => f.desc.length >= 20) &&
    new Set(ALL_FISH.map((f) => f.desc)).size === 130);
  check("siluet bervariasi nyata (>=8 bentuk dipakai)",
    new Set(ALL_FISH.map((f) => f.shape)).size >= 8,
    [...new Set(ALL_FISH.map((f) => f.shape))].join(","));
  eq("harga zona 9-16 sesuai balance.ts",
    ZONES.slice(8).map((z) => z.cost),
    V1.zones9to16.map((z) => z.cost));
  eq("pengali zona 9-16 sesuai balance.ts",
    ZONES.slice(8).map((z) => z.mult),
    V1.zones9to16.map((z) => z.mult));
  eq("8 rarity dengan simbol beda",
    [RARITIES.length, new Set(RARITIES.map((r) => r.symbol)).size], [8, 8]);
  eq("gerbang Secret/Divine/Lost 10",
    [RARITIES[5]?.zoneGate, RARITIES[6]?.zoneGate, RARITIES[7]?.zoneGate],
    [10, 10, 10]);
}

/* ---------- Zona dibuka berurutan dari zona 8 ---------- */
{
  let s = stateInZone(7, { coins: 1e30 });
  const skip = tapZone(s, "danau-obsidian");
  eq("loncat zona 10 sebelum 9 ditolak", skip.kind, "locked");
  for (let i = 8; i < 12; i++) {
    const zone = ZONES[i]!;
    s = { ...s, coins: zone.cost };
    const before = s.coins;
    const result = tapZone(s, zone.id);
    eq(`buka ${zone.name}`, result.kind, "unlock");
    if (result.kind === "unlock") {
      s = result.state;
      eq(`${zone.name} harga terpotong persis`, before - s.coins, zone.cost);
      eq(`${zone.name} jadi zona aktif`, s.zoneId, zone.id);
    }
  }
  eq("12 zona terbuka sesudah zona 9-12", s.unlockedZoneIds.length, 12);
  const poor = stateInZone(7, { coins: 1000 });
  eq("koin kurang tidak membuka zona 9", tapZone(poor, "sungai-bawah-tanah").kind, "locked");
  /* Gerbang Pelayaran tetap zona 8 walau zona 12 sudah ada. */
  const rich8 = stateInZone(7, { runEarned: 1e21 });
  check("Pelayaran tetap bisa dari zona 8", pelayaranGain(rich8) >= 3);
}

/* ---------- Base chance per ikan + bobot rarity ---------- */
{
  /* Zona 1 dasar: Biasa mendominasi, Kosmik nyaris tidak
     terlihat, Ilahi/Iconic nol. */
  const w1 = rarityWeights(stateInZone(0));
  const t1 = w1.reduce((a, b) => a + b, 0);
  const pct1 = w1.map((x) => (x / t1) * 100);
  near("zona 1 Common ~96,7%", pct1[0] ?? 0, 96.74, 0.2);
  near("zona 1 Rare ~3,0%", pct1[1] ?? 0, 2.96, 0.2);
  near("zona 1 Epic ~0,30%", pct1[2] ?? 0, 0.30, 0.05);
  check("zona 1 Secret/Divine/Lost 0 (mulai zona 10)",
    pct1[5] === 0 && pct1[6] === 0 && pct1[7] === 0, JSON.stringify(pct1));
  for (let zi = 8; zi < 12; zi++) {
    const s = stateInZone(zi);
    const w = rarityWeights(s);
    const total = w.reduce((a, b) => a + b, 0);
    const pct = w.map((x) => (x / total) * 100);
    check(`zona ${zi + 1} urutan porsi rarity menurun`,
      (pct[0] ?? 0) > (pct[1] ?? 0) && (pct[1] ?? 0) > (pct[2] ?? 0) &&
      (pct[2] ?? 0) > (pct[3] ?? 0) && (pct[3] ?? 0) > (pct[4] ?? 0),
      JSON.stringify(pct));
    check(`zona ${zi + 1} Secret/Divine/Lost ${zi >= 9 ? "ada" : "belum"}`,
      zi >= 9
        ? (pct[5] ?? 0) > 0 && (pct[6] ?? 0) > 0 && (pct[7] ?? 0) > 0
        : pct[5] === 0 && pct[6] === 0 && pct[7] === 0);
  }
  /* Umpan Wangi + Aroma Langka + gaya Kolektor menaikkan Epik+. */
  const base = rarityWeights(stateInZone(8));
  const boosted = rarityWeights(stateInZone(8, {
    upgrades: { umpan: 20 }, musimSkills: ["aroma-langka"],
    seasonStyle: "kolektor",
  }));
  const share = (w: number[]) =>
    w.slice(2).reduce((a, b) => a + b, 0) / w.reduce((a, b) => a + b, 0);
  check("Umpan+skill+gaya menaikkan peluang Epik+",
    share(boosted) > share(base) * 1.5,
    `${share(base)} -> ${share(boosted)}`);

  /* Distribusi seed zona 9 dari base chance per ikan:
     Biasa ~89,7%, ikan keenam Legendaris ~0,35%, slot-4
     Legendaris ~0,38%, Mitos ~0,064%, Kosmik nyaris nol. */
  const s = stateInZone(8);
  const rng = mulberry32(20261231);
  const counts: Record<string, number> = {};
  const N = 120000;
  for (let i = 0; i < N; i++) {
    const data = rollCatch(s, rng);
    counts[data.fishId] = (counts[data.fishId] ?? 0) + 1;
    if (data.rarityId === "ilahi" || data.rarityId === "iconic") {
      counts.__terlarang = (counts.__terlarang ?? 0) + 1;
    }
  }
  const pctOf = (id: string) => ((counts[id] ?? 0) / N) * 100;
  near("Stygian Empress zona 9 ~0,20%", pctOf("ratu-sungai-gelap"), 0.20, 0.08);
  near("Slate Ray zona 9 ~0,80%", pctOf("arwana-kristal-gua"), 0.80, 0.12);
  near("Geode Arowana zona 9 ~0,21%", pctOf("naga-bawah-tanah"), 0.21, 0.08);
  near("Blind Cavern Catfish zona 9 ~49,9%", pctOf("lele-gua-buta"), 49.9, 0.8);
  eq("Ilahi/Iconic tidak pernah ter-roll di zona 9", counts.__terlarang ?? 0, 0);
}

/* ---------- Mutasi: distribusi, pity, cap, tidak menumpuk ---------- */
{
  const rng = mulberry32(777);
  const counts: Record<string, number> = {};
  const N = 200000;
  for (let i = 0; i < N; i++) {
    const m = rollMutation(1, 0, rng) ?? "tanpa";
    counts[m] = (counts[m] ?? 0) + 1;
  }
  near("Albino ~2%", ((counts.albino ?? 0) / N) * 100, 2, 0.16);
  near("Emas ~0,8%", ((counts.emas ?? 0) / N) * 100, 0.8, 0.11);
  near("Kristal ~0,3%", ((counts.kristal ?? 0) / N) * 100, 0.3, 0.08);
  near("Raksasa ~0,1%", ((counts.raksasa ?? 0) / N) * 100, 0.1, 0.05);
  near("tanpa mutasi ~96,8%", ((counts.tanpa ?? 0) / N) * 100, 96.8, 0.3);
  check("pity menaikkan peluang mutasi",
    mutationChancesFor(1, 200)[0]! > mutationChancesFor(1, 0)[0]! * 1.9);
  check("faktor eksternal cap x4",
    JSON.stringify(mutationChancesFor(50, 0)) ===
    JSON.stringify(mutationChancesFor(4, 0)));
  check("total peluang cap 60%",
    mutationChancesFor(4, 10000).reduce((a, b) => a + b, 0) <= 0.6 + 1e-12);
  /* Gaya Kolektor x2 + Jejak Kabut menaikkan faktor eksternal. */
  eq("faktor mutasi Kolektor x2",
    mutationExternalFactor(stateInZone(8, { seasonStyle: "kolektor" })), 2);
  near("faktor mutasi Jejak penuh x3",
    mutationExternalFactor(stateInZone(11, {
      mechanic: { gema: 0, pantulan: 0, awan: 0, jejak: 20 },
    })), 3, 1e-9);
  /* Nilai mutasi masuk value tangkapan. */
  const s = stateInZone(8, { mutationPity: 10000 });
  let mutated: PendingCatch | null = null;
  const rng2 = mulberry32(42);
  for (let i = 0; i < 500 && !mutated; i++) {
    const data = rollCatch(s, rng2);
    if (data.mutationId) mutated = data;
  }
  check("pity tinggi menghasilkan mutasi", mutated !== null);
}

/* ---------- Berat, panjang, rekor ---------- */
{
  const rng = mulberry32(1234);
  const weights: number[] = [];
  for (let i = 0; i < 20000; i++) {
    weights.push(rollSize(3, 1, null, rng).weightKg);
  }
  weights.sort((a, b) => a - b);
  near("median berat Legendaris ~15 kg", weights[10000] ?? 0, 15, 1.5);
  check("berat dibatasi cap 6x basis", (weights[weights.length - 1] ?? 0) <= 90);
  const giant = rollSize(4, 1, "raksasa", () => 0.5);
  const plain = rollSize(4, 1, null, () => 0.5);
  near("Raksasa berat x3", giant.weightKg / plain.weightKg, 3, 0.01);
  check("Raksasa lebih panjang", giant.lengthCm > plain.lengthCm);

  /* Rekor hanya naik; mutasi terbaik tercatat; gagal tidak mencatat. */
  let s = stateInZone(8);
  const mk = (patch: Partial<PendingCatch>): PendingCatch => ({
    fishId: "ratu-sungai-gelap", name: "Ratu Sungai Gelap", color: "#e0aaff",
    shape: "ekor-panjang", rarityId: "legendaris", value: 1000, crit: false,
    isNew: true, zoneId: "sungai-bawah-tanah", mutationId: null,
    weightKg: 20, lengthCm: 150, mechanicMult: 1, mechanicLabel: null,
    ...patch,
  });
  s = awardCatch(s, mk({ mutationId: "albino" }), 2000);
  eq("rekor pertama tercatat", s.records["ratu-sungai-gelap"]?.bestWeightKg, 20);
  eq("mutasi terbaik Albino", s.records["ratu-sungai-gelap"]?.bestMutationId, "albino");
  eq("pity reset sesudah mutasi", s.mutationPity, 0);
  const smaller = mk({ weightKg: 10, lengthCm: 100, isNew: false });
  check("tangkapan kecil bukan rekor berat",
    !catchRecordInfo(s, smaller).isWeightRecord);
  s = awardCatch(s, smaller, 1000);
  eq("rekor tidak turun", s.records["ratu-sungai-gelap"]?.bestWeightKg, 20);
  eq("pity naik tanpa mutasi", s.mutationPity, 1);
  s = awardCatch(s, mk({ weightKg: 35, lengthCm: 210, mutationId: "kristal" }), 8000);
  eq("rekor naik", s.records["ratu-sungai-gelap"]?.bestWeightKg, 35);
  eq("mutasi terbaik naik ke Kristal",
    s.records["ratu-sungai-gelap"]?.bestMutationId, "kristal");
  eq("hitungan mutasi per jenis",
    s.records["ratu-sungai-gelap"]?.mutations, { albino: 1, kristal: 1 });
  const beforeFail = s;
  const failedCatch = resolveReelCatch(s, mk({ weightKg: 999 }), "fail");
  eq("gagal tidak mencatat rekor", failedCatch.state.records, beforeFail.records);
  eq("gagal tidak mengubah pity", failedCatch.state.mutationPity, beforeFail.mutationPity);
  eq("gagal tidak masuk koleksi", failedCatch.state.collection, beforeFail.collection);
  near("gagal sisik x0,30", failedCatch.value, 300, 1e-9);
  /* Lewati (jalur auto-cast) tetap mencatat rekor + mutasi. */
  const skipped = resolveReelCatch(s, mk({ weightKg: 40, mutationId: "emas" }), "skip");
  eq("lewati mencatat rekor", skipped.state.records["ratu-sungai-gelap"]?.bestWeightKg, 40);
  eq("lewati tidak hitung menang", skipped.state.reelWins, s.reelWins);
  /* Sempurna: faktor nilai + roll mutasi kedua deterministik. */
  const seq = [0.001, 0.5, 0.5];
  let seqIdx = 0;
  const perfect = resolveReelCatch(s, mk({ value: 1000 }), "win", {
    perfect: true, rng: () => seq[Math.min(seqIdx++, seq.length - 1)] ?? 0.5,
  });
  check("sempurna tercatat", perfect.perfect && perfect.state.perfectReels === s.perfectReels + 1);
  eq("sempurna dapat mutasi kedua (Albino)", perfect.data.mutationId, "albino");
  near("nilai sempurna = menang x1,90 x faktor sempurna x mutasi Albino x2,5",
    perfect.value, 1000 * 1.9 * G6.perfectMultFactor * 2.5, 1e-6);
  const imperfect = resolveReelCatch(s, mk({ value: 1000 }), "win", { perfect: false });
  near("menang biasa tanpa faktor sempurna", imperfect.value, 1900, 1e-9);
}

/* ---------- Mekanik zona 9: Gema Gua ---------- */
{
  let s = stateInZone(8);
  const rng = mulberry32(9);
  for (let i = 0; i < 15; i++) {
    const data = rollCatch(s, rng);
    s = awardCatch(s, data, data.value);
  }
  eq("Gema cap 10", s.mechanic.gema, 10);
  near("Gema penuh nilai x1,30", mechanicValueMult(s).mult, 1.3, 1e-9);
  const traveled = tapZone(s, "kolam-desa");
  check("pindah zona mengosongkan Gema",
    traveled.kind === "travel" && traveled.state.mechanic.gema === 0);
  const big: PendingCatch = {
    fishId: "naga-bawah-tanah", name: "Naga Bawah Tanah", color: "#2ec4b6",
    shape: "bertanduk", rarityId: "mitos", value: 5000, crit: false,
    isNew: false, zoneId: "sungai-bawah-tanah", mutationId: null,
    weightKg: 60, lengthCm: 250, mechanicMult: 1.3, mechanicLabel: "Gema Gua ×1,30",
  };
  eq("ikan besar lepas mengosongkan Gema",
    resolveReelCatch(s, big, "fail").state.mechanic.gema, 0);
}

/* ---------- Mekanik zona 10: Pantulan Obsidian ---------- */
{
  let s = stateInZone(9);
  const rng = mulberry32(10);
  for (let i = 0; i < 4; i++) {
    const data = rollCatch(s, rng);
    eq(`lemparan ${i + 1} tanpa pantulan`, data.mechanicMult, 1);
    s = awardCatch(s, data, data.value);
  }
  eq("penghitung pantulan 4/5", s.mechanic.pantulan, 4);
  const fifth = rollCatch(s, rng);
  near("lemparan ke-5 pantulan x2,2", fifth.mechanicMult, 2.2, 1e-9);
  check("label pantulan tampil", (fifth.mechanicLabel ?? "").includes("Reflection"));
  s = awardCatch(s, fifth, fifth.value);
  eq("penghitung pantulan berputar ke 0", s.mechanic.pantulan, 0);
  /* Gagal di lemparan pantulan menghabiskannya. */
  const s2 = stateInZone(9, { mechanic: { gema: 0, pantulan: 4, awan: 0, jejak: 0 } });
  const big = rollCatch(s2, mulberry32(3));
  eq("gagal menghabiskan pantulan",
    resolveReelCatch(s2, { ...big, rarityId: "mitos" }, "fail").state.mechanic.pantulan, 0);
}

/* ---------- Mekanik zona 11: Angin Awan ---------- */
{
  const windy = stateInZone(10);
  const calm = stateInZone(10, { mechanic: { gema: 0, pantulan: 0, awan: 5, jejak: 0 } });
  const share = (w: number[]) =>
    w.slice(2).reduce((a, b) => a + b, 0) / w.reduce((a, b) => a + b, 0);
  check("Angin Naik menaikkan peluang Epik+",
    share(rarityWeights(windy)) > share(rarityWeights(calm)));
  near("jendela angin bobot Epik+ x1,35",
    (rarityWeights(windy)[2] ?? 0) / (rarityWeights(calm)[2] ?? 1), 1.35, 1e-9);
  let s = windy;
  const rng = mulberry32(11);
  for (let i = 0; i < 8; i++) {
    const data = rollCatch(s, rng);
    s = awardCatch(s, data, data.value);
  }
  eq("siklus awan berputar 8", s.mechanic.awan, 0);
}

/* ---------- Mekanik zona 12: Jejak Kabut ---------- */
{
  let s = stateInZone(11);
  const plain: PendingCatch = {
    fishId: "mujair-kabut-abadi", name: "Mujair Kabut Abadi", color: "#a3b18a",
    shape: "standar", rarityId: "biasa", value: 100, crit: false,
    isNew: false, zoneId: "kepulauan-kabut-abadi", mutationId: null,
    weightKg: 0.4, lengthCm: 25, mechanicMult: 1, mechanicLabel: null,
  };
  for (let i = 0; i < 25; i++) s = awardCatch(s, plain, 100);
  eq("Jejak cap 20", s.mechanic.jejak, 20);
  near("faktor mutasi Jejak cap x3", mutationExternalFactor(s), 3, 1e-9);
  check("avg tangkapan naik karena Jejak",
    avgCatchValue(s) > avgCatchValue(stateInZone(11)));
  s = awardCatch(s, { ...plain, mutationId: "albino" }, 200);
  eq("dapat mutasi mengosongkan Jejak", s.mechanic.jejak, 0);
}

/* ---------- Pembantu tier 10-13 + sinergi baru ---------- */
{
  const s8 = stateInZone(7, { coins: 1e30 });
  const pelabuhan = GENERATORS.find((g) => g.id === "pelabuhan-terapung")!;
  check("Pelabuhan Terapung terkunci di zona 8", !generatorUnlocked(s8, pelabuhan));
  eq("beli pembantu terkunci ditolak", buyGenerator(s8, pelabuhan.id, 1).afford, false);
  const s9 = stateInZone(8, { coins: 1e30 });
  check("Pelabuhan Terapung terbuka di zona 9", generatorUnlocked(s9, pelabuhan));
  check("beli Pelabuhan Terapung berhasil", buyGenerator(s9, pelabuhan.id, 1).afford);
  /* Auto-beli tidak memilih pembantu terkunci. */
  const auto = stateInZone(7, {
    coins: 1e30, musimSkills: ["jadwal-dermaga"],
    automation: { ...freshState(NOW).automation, autoBuyMode: "termurah" },
  });
  const choice = autoBuyChoice(auto, 1);
  check("auto-beli hanya pembantu terbuka",
    choice !== null && GENERATORS.find((g) => g.id === choice.id)!.unlockZone <= 8);
  /* Sinergi Pelabuhan Awan aktif di ambang 10. */
  const syn = stateInZone(10, {
    generators: { "pelabuhan-terapung": 10, "menara-arus": 10, "kota-dermaga": 10 },
  });
  const status = synergyStatuses(syn).find((x) => x.id === "pelabuhan-awan");
  check("sinergi Pelabuhan Awan tampil + aktif", status?.active === true);
  check("Ikan Emas tetap bernilai di zona 12", goldenBonus(stateInZone(11)) > 0);
}

/* ---------- Debug fixture: tiap zona baru bisa dimainkan ---------- */
{
  for (let zi = 8; zi < 12; zi++) {
    let s = stateInZone(zi, { coins: 1e30 });
    const rng = mulberry32(100 + zi);
    let bigSeen = false;
    for (let i = 0; i < 300; i++) {
      const data = rollCatch(s, rng);
      if (data.rarityId === "epik" || data.rarityId === "legendaris" ||
          data.rarityId === "mitos") {
        bigSeen = true;
        const result = resolveReelCatch(s, data, i % 2 ? "win" : "skip");
        s = result.state;
      } else {
        s = awardCatch(s, data, data.value);
      }
    }
    check(`zona ${zi + 1} mancing+minigame+rekor jalan`,
      bigSeen && s.catches === 300 && Object.keys(s.records).length >= 3,
      `catches ${s.catches}, rekor ${Object.keys(s.records).length}`);
    check(`zona ${zi + 1} koleksi terisi`,
      Object.keys(s.collection).length >= 3);
  }
}

console.log(`Konten (Giliran 6 diperbarui Giliran 7): ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
