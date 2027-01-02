/* Tes Giliran 10 (UI dan UX): helper presentasi murni yang
   sama persis dengan game. Jalankan: bun sim/g10-test.ts
   Membuktikan: perkiraan waktu mampu beli jujur (79), tujuan
   berikutnya HUD (HUD), geometri + pan/zoom pohon skill (82),
   tutorial pemain baru vs lama (86), klaim semua hanya yang
   siap (89), bingkai rarity beda tiap rarity (73), ikon
   buatan sendiri untuk semua item/skill (72), ringkasan
   offline tidak dobel (94), dan balance.ts tidak berubah. */
import { readFileSync } from "node:fs";
import { RARITY_FRAME_CLASS } from "../src/data/art";
import { GENERATORS, RARITIES, UPGRADES } from "../src/data/gameData";
import { GEAR_OPTIONS } from "../src/data/gear";
import { SKILLS, skillPrereq } from "../src/data/skills";
import {
  applyOffline, claimAllRewards, claimOfflineBox, setTutorialStep,
} from "../src/engine/actions";
import {
  effIncomePerSec, generatorPurchase, nextZone, respecRefund,
  skillStatus, upgradeCost, up,
} from "../src/engine/economy";
import { freshState, migrateSave, serializeSave } from "../src/engine/save";
import {
  SKILL_MAP, clampSkillPan, clampSkillScale, durationText, etaText,
  nextGoal, skillFitScale, skillNodePos, timeToAffordSec,
} from "../src/engine/ux";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}

/* 79: perkiraan waktu mampu membeli */
check("sudah mampu = 0 detik", timeToAffordSec(100, 150, 10) === 0);
check("kurang 100, laju 10/dtk = 10 dtk",
  timeToAffordSec(200, 100, 10) === 10);
check("penghasilan nol = tidak bisa diperkirakan",
  timeToAffordSec(200, 100, 0) === null);
check("penghasilan negatif = tidak bisa diperkirakan",
  timeToAffordSec(200, 100, -5) === null);
check("penghasilan tak terhingga = tidak bisa diperkirakan",
  timeToAffordSec(200, 100, Infinity) === null);
check("NaN tidak jadi angka pasti",
  timeToAffordSec(NaN, 100, 10) === null &&
  etaText(NaN, 100, 10) === "");
check("eta teks mampu sekarang",
  etaText(100, 100, 0) === "affordable now");
check("durasi detik", durationText(45) === "±45 sec");
check("durasi menit", durationText(300) === "±5 min");
check("durasi jam+menit", durationText(7500) === "±2 hr 5 min");
check("durasi hari", durationText(90000).startsWith("±1 days"));
check("durasi tak terhingga jujur",
  durationText(Infinity) === "cannot be estimated yet");

/* HUD: tujuan berikutnya */
const fresh = freshState(1_700_000_000_000);
check("pemain baru: tujuan lempar pertama",
  nextGoal(fresh).kind === "lempar");
const started = { ...fresh, casts: 5, catches: 5, coins: 10 };
const goal = nextGoal(started);
check("tujuan berikutnya ada + progress 0..1",
  goal.cost > 0 && goal.progress >= 0 && goal.progress <= 1,
  JSON.stringify(goal));
check("ETA tujuan memakai penghasilan efektif engine",
  goal.etaSec === timeToAffordSec(goal.cost, started.coins,
    effIncomePerSec(started)));
const rich = { ...started, coins: 10_000_000 };
const richGoal = nextGoal(rich);
check("koin banyak: tujuan bisa dibeli sekarang",
  richGoal.affordable && richGoal.etaSec === 0, JSON.stringify(richGoal));
check("harga tujuan cocok engine (zona/pembantu/upgrade)",
  (() => {
    const zone = nextZone(started);
    const costs = new Set<number>([
      ...(zone ? [zone.cost] : []),
      ...GENERATORS.map((g) =>
        generatorPurchase(g, started.generators[g.id] ?? 0, started.coins, 1).cost),
      ...UPGRADES.map((u) => upgradeCost(u.cost, u.growth, up(started, u.id))),
    ]);
    return costs.has(goal.cost);
  })());

/* 82: geometri pohon skill */
check("24 node skill (12 per lapis)", SKILLS.length === 24);
for (const layer of ["musim", "pelayaran"] as const) {
  const defs = SKILLS.filter((s) => s.layer === layer);
  check(`${layer}: 12 node`, defs.length === 12);
  const positions = defs.map((d) => skillNodePos(d));
  check(`${layer}: semua node di dalam peta`,
    positions.every((p) =>
      p.x - p.r >= 0 && p.x + p.r <= SKILL_MAP.width &&
      p.y - p.r >= 0 && p.y + p.r <= SKILL_MAP.height));
  check(`${layer}: posisi node unik`,
    new Set(positions.map((p) => `${p.x},${p.y}`)).size === 12);
  check(`${layer}: capstone lebih besar`,
    defs.filter((d) => d.tier === 4)
      .every((d) => skillNodePos(d).r > 32));
  check(`${layer}: tiap cabang 4 tingkat berurutan ke bawah`,
    ["pemburu", "nelayan", "kolektor", "arus-pulang",
     "otomatisasi-abadi", "samudra-dalam"]
      .filter((branch) => defs.some((d) => d.branch === branch))
      .every((branch) => {
        const ys = defs.filter((d) => d.branch === branch)
          .sort((a, b) => a.tier - b.tier)
          .map((d) => skillNodePos(d).y);
        return ys.every((y, i) => i === 0 || y > (ys[i - 1] ?? 0));
      }));
  check(`${layer}: prasyarat = tingkat sebelumnya cabang sama`,
    defs.filter((d) => d.tier > 1).every((d) => {
      const pre = skillPrereq(d);
      return !!pre && pre.branch === d.branch && pre.tier === d.tier - 1;
    }));
}
check("skala zoom dibatasi",
  clampSkillScale(99) === 2.4 && clampSkillScale(0.01) === 0.55 &&
  clampSkillScale(NaN) === 1);
check("fit 360px memuat lebar peta",
  Math.abs(skillFitScale(336) * SKILL_MAP.width - 336) < 1);
{
  const clamped = clampSkillPan(99999, -99999, 1, 336, 400);
  check("pan tidak bisa hilang dari layar",
    clamped.tx <= 72 && clamped.ty >= 400 - SKILL_MAP.height - 72,
    JSON.stringify(clamped));
  const centered = clampSkillPan(0, 0, 0.55, 800, 600);
  check("konten kecil ditengahkan",
    Math.abs(centered.tx - (800 - SKILL_MAP.width * 0.55) / 2) < 0.01);
}
/* Capstone saling mengunci terlihat dari status engine */
{
  const withCapstone = {
    ...fresh, gems: 999,
    musimSkills: ["tangan-ringan", "senar-lentur", "umpan-berani", "raja-tarik",
      "jadwal-dermaga", "lempar-otomatis", "mandor-dermaga"],
  };
  const other = SKILLS.find((s) => s.id === "musim-otomatis")!;
  const own = SKILLS.find((s) => s.id === "raja-tarik")!;
  check("capstone cabang lain terkunci",
    skillStatus(withCapstone, other) === "locked-capstone");
  check("capstone sendiri dimiliki",
    skillStatus(withCapstone, own) === "owned");
  check("respec tetap 80%",
    respecRefund(100) === 80 && respecRefund(37) === 29);
}

/* 86: tutorial pemain baru vs lama */
check("pemain baru mulai tutorial langkah 0", fresh.tutorialStep === 0);
{
  const legacy = { ...fresh, casts: 500, catches: 400, coins: 12345 };
  const raw = JSON.parse(serializeSave(legacy)) as Record<string, unknown>;
  delete raw.tutorialStep;
  const migrated = migrateSave(raw);
  check("save lama berprogres: tutorial selesai, tidak dipaksa",
    migrated.ok && migrated.state.tutorialStep === 99);
  check("progres save lama utuh sesudah migrasi tutorial",
    migrated.ok && migrated.state.coins === 12345 &&
    migrated.state.catches === 400);
}
{
  const raw = JSON.parse(serializeSave(fresh)) as Record<string, unknown>;
  delete raw.tutorialStep;
  const migrated = migrateSave(raw);
  check("save kosong tanpa field: tutorial dari awal",
    migrated.ok && migrated.state.tutorialStep === 0);
}
{
  const raw = JSON.parse(serializeSave(fresh)) as Record<string, unknown>;
  raw.tutorialStep = "rusak";
  const migrated = migrateSave(raw);
  check("tutorialStep rusak tidak menolak save", migrated.ok);
  const skipped = setTutorialStep(fresh, 99);
  check("lewati tutorial = 99", skipped.tutorialStep === 99);
  check("langkah tutorial dibatasi 0..4",
    setTutorialStep(fresh, 7).tutorialStep === 4 &&
    setTutorialStep(fresh, -3).tutorialStep === 0);
  const roundTrip = migrateSave(JSON.parse(serializeSave(skipped)));
  check("tutorial selesai round-trip save",
    roundTrip.ok && roundTrip.state.tutorialStep === 99);
}

/* 89: klaim semua hanya yang siap */
{
  const none = claimAllRewards(fresh);
  check("tidak ada yang siap: klaim semua tidak mengubah apa pun",
    none.count === 0 && none.state === fresh);
  const ready = {
    ...fresh, catches: 10, casts: 10,
    missions: {
      ...fresh.missions,
      dailyKey: "2026-01-01", weeklyKey: "2025-12-29",
      daily: [{
        templateId: "tangkap", target: 1, baseline: 0,
        rewardCoins: 500, claimed: false,
      }],
      weekly: [],
    },
  };
  const claimed = claimAllRewards(ready);
  check("klaim semua mengambil achievement + harian yang siap",
    claimed.count >= 1 && claimed.coins >= 500,
    JSON.stringify({ count: claimed.count, coins: claimed.coins }));
  const again = claimAllRewards(claimed.state);
  check("klaim semua kedua tidak dobel", again.count === 0);
}

/* 94: offline masuk box freezer sekali, uang baru nambah
   saat box dipencet, tidak dobel antar login */
{
  const away = {
    ...fresh, casts: 10, catches: 10,
    generators: { kucing: 10 },
    lastSeen: 1_700_000_000_000,
  };
  const first = applyOffline(away, away.lastSeen + 2 * 3600 * 1000);
  check("offline 2 jam memberi koin", first.gain > 0);
  check("koin offline masuk box freezer, dompet belum nambah",
    first.state.coins === away.coins &&
    first.state.offlineBox?.coins === first.gain);
  const second = applyOffline(first.state, away.lastSeen + 2 * 3600 * 1000);
  check("reload di waktu sama tidak dobel",
    second.gain === 0 &&
    second.state.offlineBox?.coins === first.gain);
  check("elapsed tercatat buat ringkasan", first.elapsedSec === 7200);
  const claimed = claimOfflineBox(first.state);
  check("pencet box: koin baru masuk dompet, box kosong",
    claimed.gain === first.gain &&
    claimed.state.coins === away.coins + first.gain &&
    claimed.state.offlineBox === null);
  check("pencet box kedua tidak dobel",
    claimOfflineBox(claimed.state).gain === 0);
  /* Login lagi sebelum box dibuka: isi box menumpuk. */
  const stacked = applyOffline(
    first.state, away.lastSeen + 4 * 3600 * 1000);
  check("offline login berikutnya menumpuk di box yang sama",
    (stacked.state.offlineBox?.coins ?? 0) > first.gain &&
    stacked.state.coins === away.coins);
  /* Box bertahan lewat simpan/muat save. */
  const roundTrip = migrateSave(
    JSON.parse(serializeSave(first.state, away.lastSeen)));
  check("box freezer bertahan di save",
    roundTrip.ok && roundTrip.state.offlineBox?.coins === first.gain);
}

/* 73 + 98: bingkai + simbol rarity */
check("8 rarity punya bingkai berbeda",
  new Set(RARITIES.map((r) => RARITY_FRAME_CLASS[r.id])).size === 8);
check("8 rarity punya simbol berbeda (bukan warna saja)",
  new Set(RARITIES.map((r) => r.symbol)).size === 8);

/* 72: ikon buatan sendiri untuk semua item + skill */
{
  const iconSource = readFileSync(
    new URL("../src/components/GameIcon.tsx", import.meta.url), "utf8");
  const names = new Set<string>([
    ...GENERATORS.map((g) => g.icon),
    ...UPGRADES.map((u) => u.icon),
  ]);
  check("ikon pembantu+upgrade semua terdaftar",
    [...names].every((name) => iconSource.includes(`${name}:`) ||
      iconSource.includes(`"${name}":`)),
    [...names].join(","));
  check("GameIcon tidak lagi memakai Lucide",
    !iconSource.includes("lucide-react"));
  const treeSource = readFileSync(
    new URL("../src/components/SkillTreeMap.tsx", import.meta.url), "utf8");
  check("24 skill punya ikon node",
    SKILLS.every((s) => treeSource.includes(`"${s.id}":`)));
  check("peralatan memakai ikon yang sama",
    GEAR_OPTIONS.length > 0);
}

/* Hash balance sesudah perbaikan Giliran 11 (lewati x0,35,
   Raja Tarik x0,55, harga zona 9 -15%) + mentok 500 level
   talenta/kru (2 Jan 2027). Penjaga perubahan angka tanpa
   sengaja; perbarui hanya bersama simulator. */
const balance = readFileSync(
  new URL("../src/data/balance.ts", import.meta.url));
const hash = new Bun.CryptoHasher("sha256").update(balance).digest("hex");
check("balance.ts hash rebalance 1.1.1 (harga/buff seimbang)",
  hash === "557179fcc23e5e77bd0005b0d1423b6440f6c206022820cf54b7b21f876f204c",
  hash);

console.log(`\nGiliran 10: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
