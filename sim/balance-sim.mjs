// Simulator balancing Game Incremental Memancing — TERPISAH dari build pemain.
// Tidak diimpor client, tidak menambah cheat/debug di UI. Jalankan manual:
//   node sim/balance-sim.mjs old    (angka sebelum hotfix)
//   node sim/balance-sim.mjs new    (angka sesudah hotfix)
//   node sim/balance-sim.mjs check  (cek angka balance.ts == parameter "new"; simulator v1: bun sim/v1-sim.ts)
//
// Asumsi dinyatakan eksplisit:
// - Profil santai: 3 sesi x 15 menit/hari (07.00, 13.00, 20.00), mancing
//   manual 70% waktu sesi (sisanya menu/beli), Ikan Emas tertangkap 85%
//   kemunculan selama sesi, offline di antara sesi pada offlineRate,
//   dibatasi 8 jam per jeda, tanpa pembelian saat offline.
// - Profil aktif: main terus-menerus, mancing 85% waktu, Ikan Emas 95%,
//   tidak ada offline (tab selalu terbuka = cps penuh).
// - Profil idle: 1 sesi 10 menit/hari (20.00), mancing 50% waktu sesi,
//   Ikan Emas 70%, offline dibatasi 8 jam (sisa hari tidak terhitung).
// - Mancing manual memakai nilai rata-rata tangkapan (rarity, kritis,
//   variasi) dan siklus lempar = castMs + 0,25 dtk reaksi.
// - Ikan Emas dimodelkan sebagai nilai harapan: bonus x peluang tangkap /
//   interval rata-rata, hanya selama sesi.
// - Strategi beli greedy ROI: tiap langkah, kandidat (pembantu berikutnya,
//   tiap upgrade, zona berikutnya) dinilai delta penghasilan efektif per
//   koin; yang terbaik dan terjangkau dibeli berulang. Penghasilan efektif
//   menimbang cps dengan duty-cycle profil (sesi + offline terhitung) dan
//   mancing manual dengan bobot persepsi pemain (lebih tinggi dari rata-rata
//   harian, karena pemain menilai angka tangkapan yang terlihat).
//   Kalau zona adalah ROI terbaik tapi belum terjangkau dan koin sudah
//   >= 25% harga zona, pemain menabung (tidak beli lain) kecuali ada
//   kandidat ber-ROI > 3x zona yang harganya < 20% harga zona.
// - Achievement diklaim otomatis begitu selesai. Prestige dilakukan saat
//   gain >= 15 permata, zona terbuka >= 5, kenaikan pengali >= 25%, dan
//   minimal 1 hari sejak prestige terakhir (aktif: dicek tiap jam).

import { readFileSync } from "node:fs";

const RARITY_BASE = [2, 9, 40, 220, 1200];

const OLD = {
  label: "SEBELUM hotfix",
  zoneMult: [1, 6, 35, 200, 1200, 8000, 60000, 500000],
  zoneCost: [0, 1500, 40000, 900000, 20000000, 500000000, 12000000000, 350000000000],
  zoneBonusFn: (u) => 1 + 0.6 * (u - 1),
  gens: [ // [cost, cps]
    [15, 1], [100, 6], [1100, 35], [12000, 200], [130000, 1400],
    [1400000, 9500], [20000000, 65000], [330000000, 450000], [5000000000, 3200000],
  ],
  genGrowth: 1.13,
  upgrades: { // [cost, growth]
    joran: [40, 1.85], umpan: [250, 2.05], reel: [180, 1.8],
    tas: [600, 2.1], magnet: [900, 2.0], lampu: [1500, 2.2],
  },
  joranMult: (lvl) => Math.pow(1.4, lvl),
  tasMult: (lvl) => Math.pow(1.28, lvl),
  weights: (lvl) => [Math.max(28, 70 - 3 * lvl), 20 + 1.2 * lvl, 7.5 + 0.85 * lvl, 2 + 0.38 * lvl, 0.5 + 0.14 * lvl],
  castMs: (lvl) => Math.max(420, 1500 * Math.pow(0.9, lvl)),
  critChance: (lvl) => Math.min(0.45, 0.05 + 0.01 * lvl),
  critMult: (lvl) => 7 + 0.5 * lvl,
  offlineRate: (lvl) => Math.min(0.9, 0.5 + 0.05 * lvl),
  prestigeMult: (gems) => 1 + 0.1 * gems,
  prestigeGain: (run) => Math.floor(Math.sqrt(run / 2000000)),
  golden: { cpsSec: 90, avgMult: 30, zoneMult: 150, interval: 57.5 },
  achGems: { catch10: 1, catch100: 2, catch1000: 5, catch10000: 15, earn10k: 1, earn1m: 3, earn100m: 8, earn10b: 20, gen10: 2, gen50: 5, gen150: 12, zone3: 2, zone6: 6, zone8: 15, mythic1: 3, mythic10: 10, golden1: 2, prestige1: 5, prestige3: 12 },
};

const NEW = {
  label: "SESUDAH hotfix",
  zoneMult: [1, 6, 35, 200, 1200, 8000, 60000, 500000],
  zoneCost: [0, 500000, 1200000000, 30000000000, 300000000000000, 4000000000000000, 40000000000000000, 120000000000000000],
  zoneBonusFn: (u) => Math.pow(1.32, u - 1),
  gens: [
    [45, 1], [520, 5], [9000, 32], [150000, 210], [2500000, 1400],
    [35000000, 9500], [500000000, 160000], [2500000000, 1800000], [45000000000, 18000000],
  ],
  genGrowth: 1.13,
  upgrades: {
    joran: [40, 1.9], umpan: [300, 2.15], reel: [200, 1.95],
    tas: [1500, 3.1], magnet: [1000, 2.1], lampu: [1800, 2.3],
  },
  // Bonus diminishing return: besar di awal, melambat, tanpa batas level.
  joranMult: (lvl) => 1 + 0.6 * Math.pow(lvl, 0.75),
  tasMult: (lvl) => 1 + 0.45 * lvl,
  weights: (lvl) => [Math.max(35, 70 - 1.2 * lvl), 20 + 0.5 * lvl, 7.5 + 0.35 * lvl, 2 + 0.15 * lvl, 0.5 + 0.05 * lvl],
  castMs: (lvl) => Math.max(650, 1500 * Math.pow(0.94, lvl)),
  critChance: (lvl) => Math.min(0.35, 0.05 + 0.006 * lvl),
  critMult: (lvl) => Math.min(16, 6 + 0.3 * lvl),
  offlineRate: (lvl) => Math.min(0.75, 0.25 + 0.03 * lvl),
  prestigeMult: (gems) => 1 + 0.04 * gems,
  prestigeGain: (run) => (run > 1e9 ? Math.floor(12 * (Math.log10(run) - 9)) : 0),
  golden: { cpsSec: 50, avgMult: 12, zoneMult: 50, interval: 105 },
  achGems: { catch10: 1, catch100: 1, catch1000: 3, catch10000: 8, earn10k: 1, earn1m: 2, earn100m: 4, earn10b: 10, gen10: 1, gen50: 3, gen150: 6, zone3: 1, zone6: 3, zone8: 8, mythic1: 2, mythic10: 5, golden1: 1, prestige1: 3, prestige3: 6 },
};

const PROFILES = {
  santai: {
    label: "SANTAI 3x15mnt/hari + offline",
    sessionsPerDay: [[7 * 3600, 900], [13 * 3600, 900], [20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, manualWeight: 0.15, horizonDays: 30, dt: 5,
  },
  aktif: {
    label: "AKTIF terus-menerus",
    sessionsPerDay: [[0, 86400]],
    fishEff: 0.85, goldenCatch: 0.95, manualWeight: 0.85, horizonDays: 10, dt: 10,
  },
  idle: {
    label: "IDLE 1x10mnt/hari + offline",
    sessionsPerDay: [[20 * 3600, 600]],
    fishEff: 0.5, goldenCatch: 0.7, manualWeight: 0.08, horizonDays: 60, dt: 5,
  },
};

function freshState() {
  return {
    coins: 0, gems: 0, run: 0, lifetime: 0, catches: 0, mythic: 0,
    goldenCaught: 0, unlocked: 1, prestigeCount: 0,
    gens: Array(9).fill(0), ups: { joran: 0, umpan: 0, reel: 0, tas: 0, magnet: 0, lampu: 0 },
    claimed: new Set(),
  };
}

function derive(P, s, upOverride = null) {
  const ups = upOverride ? { ...s.ups, ...upOverride } : s.ups;
  const zoneBonus = P.zoneBonusFn(s.unlocked);
  const base = P.gens.reduce((sum, g, i) => sum + s.gens[i] * g[1], 0);
  const cps = base * P.tasMult(ups.tas) * zoneBonus * P.prestigeMult(s.gems);
  const w = P.weights(ups.umpan);
  const wTotal = w.reduce((a, b) => a + b, 0);
  const avgBase = RARITY_BASE.reduce((sum, b, i) => sum + b * (w[i] / wTotal), 0);
  const critAvg = 1 + P.critChance(ups.magnet) * (P.critMult(ups.magnet) - 1);
  const avgCatch = avgBase * P.zoneMult[s.unlocked - 1] * P.joranMult(ups.joran) * P.prestigeMult(s.gems) * critAvg;
  const castSec = P.castMs(ups.reel) / 1000 + 0.25;
  return {
    cps, avgCatch, castSec,
    manualRate: avgCatch / castSec,
    mythicP: w[4] / wTotal,
    offlineRate: P.offlineRate(ups.lampu),
  };
}

const ACH = [
  ["catch10", (s) => s.catches >= 10], ["catch100", (s) => s.catches >= 100],
  ["catch1000", (s) => s.catches >= 1000], ["catch10000", (s) => s.catches >= 10000],
  ["earn10k", (s) => s.lifetime >= 1e4], ["earn1m", (s) => s.lifetime >= 1e6],
  ["earn100m", (s) => s.lifetime >= 1e8], ["earn10b", (s) => s.lifetime >= 1e10],
  ["gen10", (s) => s.gens.reduce((a, b) => a + b, 0) >= 10],
  ["gen50", (s) => s.gens.reduce((a, b) => a + b, 0) >= 50],
  ["gen150", (s) => s.gens.reduce((a, b) => a + b, 0) >= 150],
  ["zone3", (s) => s.unlocked >= 3], ["zone6", (s) => s.unlocked >= 6],
  ["zone8", (s) => s.unlocked >= 8],
  ["mythic1", (s) => s.mythic >= 1], ["mythic10", (s) => s.mythic >= 10],
  ["golden1", (s) => s.goldenCaught >= 1],
  ["prestige1", (s) => s.prestigeCount >= 1], ["prestige3", (s) => s.prestigeCount >= 3],
];

const MILESTONES = [["K (1e3)", 1e3], ["M (1e6)", 1e6], ["B (1e9)", 1e9], ["T (1e12)", 1e12], ["Qa (1e15)", 1e15], ["Qi (1e18)", 1e18]];

function fmtTime(sec) {
  if (sec == null) return "—";
  if (sec < 90) return `${sec.toFixed(0)} dtk`;
  if (sec < 5400) return `${(sec / 60).toFixed(1)} mnt`;
  if (sec < 86400 * 1.5) return `${(sec / 3600).toFixed(1)} jam`;
  return `hari ke-${(sec / 86400).toFixed(1)}`;
}
function fmtNum(n) {
  const suf = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  let t = 0; let v = n;
  while (v >= 1000 && t < suf.length - 1) { v /= 1000; t++; }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}${suf[t]}`;
}

function simulate(P, profKey) {
  const prof = PROFILES[profKey];
  const s = freshState();
  const horizon = prof.horizonDays * 86400;
  // Jadwal sesi: daftar [mulai, selesai] dalam detik sejak t=0 (hari 0 jam 00.00;
  // santai/idle mulai main di sesi pertama hari 0, aktif mulai t=0).
  const sessions = [];
  for (let d = 0; d < prof.horizonDays + 1; d++) {
    for (const [start, len] of prof.sessionsPerDay) sessions.push([d * 86400 + start, d * 86400 + start + len]);
  }
  const t0 = sessions[0][0];
  const sessionHoursPerDay = prof.sessionsPerDay.reduce((a, [, l]) => a + l, 0) / 3600;
  // Jam offline terhitung per hari (jeda antar sesi dibatasi 8 jam).
  let creditedOfflineH = 0;
  if (profKey !== "aktif") {
    const daySessions = prof.sessionsPerDay;
    for (let i = 0; i < daySessions.length; i++) {
      const end = daySessions[i][0] + daySessions[i][1];
      const next = i + 1 < daySessions.length ? daySessions[i + 1][0] : daySessions[0][0] + 86400;
      creditedOfflineH += Math.min(8, (next - end) / 3600);
    }
  }

  const milestoneAt = {}; // name -> {wall, play}
  const zoneAt = { 1: { wall: 0, play: 0 } };
  const purchases = []; // {wall, play, meaningful, what}
  let firstPrestige = null;
  let lastPrestigeWall = -Infinity;
  let playSec = 0;
  let spamCheck = null;

  const effIncome = (d) => {
    const dutyCps = profKey === "aktif" ? 1
      : (sessionHoursPerDay + creditedOfflineH * d.offlineRate) / 24;
    return d.cps * dutyCps + d.manualRate * prof.manualWeight;
  };

  function recordMilestones(wallBefore, playBefore, lifetimeBefore, wallAfter, playAfter) {
    for (const [name, target] of MILESTONES) {
      if (milestoneAt[name] || lifetimeBefore >= target || s.lifetime < target) continue;
      const frac = s.lifetime > lifetimeBefore ? (target - lifetimeBefore) / (s.lifetime - lifetimeBefore) : 0;
      milestoneAt[name] = {
        wall: wallBefore + frac * (wallAfter - wallBefore),
        play: playBefore + frac * (playAfter - playBefore),
      };
    }
  }

  function claimAchievements() {
    for (const [id, done] of ACH) {
      if (!s.claimed.has(id) && done(s)) { s.claimed.add(id); s.gems += P.achGems[id]; }
    }
  }

  function candidates() {
    const d = derive(P, s);
    const baseEff = effIncome(d);
    const list = [];
    P.gens.forEach(([cost0, cps0], i) => {
      const cost = Math.ceil(cost0 * Math.pow(P.genGrowth, s.gens[i]));
      const deltaCps = cps0 * P.tasMult(s.ups.tas) * P.zoneBonusFn(s.unlocked) * P.prestigeMult(s.gems);
      const dutyCps = profKey === "aktif" ? 1 : (sessionHoursPerDay + creditedOfflineH * d.offlineRate) / 24;
      list.push({ what: `gen${i}`, cost, roi: (deltaCps * dutyCps) / cost, deltaEff: deltaCps * dutyCps, baseEff });
    });
    for (const id of Object.keys(P.upgrades)) {
      const [cost0, growth] = P.upgrades[id];
      const lvl = s.ups[id];
      const cost = Math.ceil(cost0 * Math.pow(growth, lvl));
      let deltaEff;
      if (id === "lampu") {
        const rateNow = P.offlineRate(lvl); const rateNext = P.offlineRate(lvl + 1);
        deltaEff = d.cps * (rateNext - rateNow) * creditedOfflineH / 24;
      } else {
        const d2 = derive(P, s, { [id]: lvl + 1 });
        deltaEff = effIncome(d2) - baseEff;
      }
      list.push({ what: id, cost, roi: deltaEff / cost, deltaEff, baseEff });
    }
    if (s.unlocked < 8) {
      const cost = P.zoneCost[s.unlocked];
      const cpsNext = d.cps * P.zoneBonusFn(s.unlocked + 1) / P.zoneBonusFn(s.unlocked);
      const manualNext = d.manualRate * P.zoneMult[s.unlocked] / P.zoneMult[s.unlocked - 1];
      const dutyCps = profKey === "aktif" ? 1 : (sessionHoursPerDay + creditedOfflineH * d.offlineRate) / 24;
      const deltaEff = (cpsNext - d.cps) * dutyCps + (manualNext - d.manualRate) * prof.manualWeight;
      list.push({ what: "zone", cost, roi: deltaEff / cost, deltaEff, baseEff });
    }
    return list;
  }

  function buyGreedy(wall) {
    for (let iter = 0; iter < 5000; iter++) {
      const list = candidates().filter((c) => c.roi > 0).sort((a, b) => b.roi - a.roi);
      if (!list.length) return;
      const zone = list.find((c) => c.what === "zone");
      const best = list[0];
      // Zona adalah tujuan konten: kalau terjangkau, beli duluan.
      // Menabung bila koin >= 5% harga zona dan ROI zona tidak kalah
      // telak (>50x) dari kandidat terbaik; selama menabung, pembelian
      // kecil (< 12% harga zona) tetap boleh supaya sesi tetap ada
      // progres, pembelian besar ditahan.
      const saving = zone && s.coins < zone.cost && s.coins >= 0.05 * zone.cost && zone.roi >= best.roi / 50;
      const pick = zone && s.coins >= zone.cost ? zone : list.find((c) => s.coins >= c.cost &&
        !(saving && c.what !== "zone" && c.cost >= 0.12 * zone.cost && !(c.roi > 5 * zone.roi)));
      if (!pick) return;
      s.coins -= pick.cost;
      const meaningful = pick.what === "zone" || pick.baseEff === 0 || pick.deltaEff >= 0.02 * pick.baseEff || pick.cost >= 3600 * pick.baseEff;
      if (pick.what === "zone") {
        s.unlocked += 1;
        if (!zoneAt[s.unlocked]) zoneAt[s.unlocked] = { wall: wall - t0, play: playSec };
      } else if (pick.what.startsWith("gen")) {
        s.gens[Number(pick.what.slice(3))] += 1;
      } else {
        s.ups[pick.what] += 1;
      }
      purchases.push({ wall: wall - t0, play: playSec, meaningful, what: pick.what, deltaEff: pick.deltaEff, baseEff: pick.baseEff, cost: pick.cost });
      claimAchievements();
    }
  }

  function maybePrestige(wall) {
    const gain = P.prestigeGain(s.run);
    if (gain < 15 || s.unlocked < 5) return;
    if (s.unlocked >= 7 && gain < 100) return;
    if (wall - lastPrestigeWall < 86400 && profKey !== "aktif") return;
    if (wall - lastPrestigeWall < 3600 && profKey === "aktif") return;
    const before = P.prestigeMult(s.gems);
    const after = P.prestigeMult(s.gems + gain);
    if (after / before < 1.25) return;
    if (!firstPrestige) firstPrestige = { wall: wall - t0, play: playSec, gain, unlocked: s.unlocked, multBefore: before, multAfter: after };
    s.gems += gain;
    s.prestigeCount += 1;
    s.coins = 0; s.run = 0; s.unlocked = 1;
    s.gens = Array(9).fill(0);
    s.ups = { joran: 0, umpan: 0, reel: 0, tas: 0, magnet: 0, lampu: 0 };
    lastPrestigeWall = wall;
    purchases.push({ wall: wall - t0, play: playSec, meaningful: true, what: "prestige", deltaEff: Infinity, baseEff: 1, cost: 0 });
    claimAchievements();
  }

  let prevEnd = null;
  for (const [start, end] of sessions) {
    if (start - t0 > horizon) break;
    // Offline sebelum sesi ini.
    if (prevEnd != null && start > prevEnd) {
      const d = derive(P, s);
      const gapSec = Math.min(8 * 3600, start - prevEnd);
      const gain = d.cps * gapSec * d.offlineRate;
      const lifeBefore = s.lifetime;
      s.coins += gain; s.run += gain; s.lifetime += gain;
      recordMilestones(prevEnd - t0, playSec, lifeBefore, prevEnd - t0 + gapSec, playSec);
      claimAchievements();
    }
    maybePrestige(start);
    buyGreedy(start);
    // Sesi aktif.
    let t = start;
    while (t < end && t - t0 <= horizon) {
      const dt = Math.min(prof.dt, end - t);
      const d = derive(P, s);
      const goldenBonus = Math.max(P.golden.cpsSec * d.cps, P.golden.avgMult * d.avgCatch, P.golden.zoneMult * P.zoneMult[s.unlocked - 1]);
      const goldenRate = prof.goldenCatch * goldenBonus / P.golden.interval;
      const income = (d.cps + d.manualRate * prof.fishEff + goldenRate) * dt;
      const lifeBefore = s.lifetime;
      const playBefore = playSec;
      s.coins += income; s.run += income; s.lifetime += income;
      const casts = prof.fishEff * dt / d.castSec;
      s.catches += casts;
      s.mythic += casts * d.mythicP;
      s.goldenCaught += prof.goldenCatch * dt / P.golden.interval;
      playSec += dt;
      t += dt;
      recordMilestones(t - dt - t0, playBefore, lifeBefore, t - t0, playSec);
      claimAchievements();
      if (profKey === "aktif" && Math.floor(t / 3600) !== Math.floor((t - dt) / 3600)) maybePrestige(t);
      buyGreedy(t);
      if (s.lifetime > 1e290) { t = end; break; }
    }
    prevEnd = end;
    if (profKey !== "aktif" && s.unlocked >= 8 && milestoneAt["Qi (1e18)"] && start - t0 > 20 * 86400) break;
  }

  // Jeda terpanjang tanpa pembelian berarti (wall & waktu main).
  // Peristiwa berarti: zona/prestige, atau akumulasi pembelian sejak
  // peristiwa terakhir menaikkan penghasilan efektif >= 5%.
  const meaningful = [];
  let accDelta = 0; let accSpend = 0; let accBase = null;
  for (const p of purchases) {
    if (accBase == null) accBase = p.baseEff;
    accDelta += p.deltaEff; accSpend += p.cost;
    if (p.what === "zone" || p.what === "prestige" || accBase === 0 || accDelta >= 0.05 * accBase || accSpend >= 7200 * accBase) {
      meaningful.push(p); accDelta = 0; accSpend = 0; accBase = null;
    }
  }
  let longestWallGap = 0; let longestPlayGap = 0;
  for (let i = 1; i < meaningful.length; i++) {
    longestWallGap = Math.max(longestWallGap, meaningful[i].wall - meaningful[i - 1].wall);
    longestPlayGap = Math.max(longestPlayGap, meaningful[i].play - meaningful[i - 1].play);
  }
  const firstSessionPurchases = purchases.filter((p) => p.play <= 900);
  const firstSessionMeaningful = meaningful.filter((p) => p.play <= 900);
  let firstSessionMaxGap = 0;
  for (let i = 1; i < firstSessionMeaningful.length; i++) {
    firstSessionMaxGap = Math.max(firstSessionMaxGap, firstSessionMeaningful[i].play - firstSessionMeaningful[i - 1].play);
  }

  return {
    milestoneAt, zoneAt, firstPrestige, longestWallGap, longestPlayGap,
    firstSessionPurchases: firstSessionPurchases.length,
    firstSessionMeaningful: firstSessionMeaningful.length,
    firstSessionMaxGap,
    totalPurchases: purchases.length,
    final: {
      lifetime: s.lifetime, coins: s.coins, gems: s.gems, unlocked: s.unlocked,
      prestigeCount: s.prestigeCount, catches: Math.floor(s.catches),
      gens: s.gens.reduce((a, b) => a + b, 0), ups: { ...s.ups },
      cps: derive(P, s).cps,
    },
    horizonDays: prof.horizonDays,
  };
}

function report(P) {
  console.log(`\n=== ${P.label} ===`);
  for (const key of Object.keys(PROFILES)) {
    const r = simulate(P, key);
    console.log(`\n-- ${PROFILES[key].label} (horizon ${r.horizonDays} hari) --`);
    console.log("Milestone lifetime: " + MILESTONES.map(([name]) => {
      const m = r.milestoneAt[name];
      return m ? `${name} @ ${fmtTime(m.wall)} (main ${fmtTime(m.play)})` : `${name} @ —`;
    }).join(" | "));
    console.log("Buka zona: " + [2, 3, 4, 5, 6, 7, 8].map((z) => {
      const m = r.zoneAt[z];
      return m ? `Z${z} @ ${fmtTime(m.wall)} (main ${fmtTime(m.play)})` : `Z${z} @ —`;
    }).join(" | "));
    console.log(r.firstPrestige
      ? `Prestige pertama: ${fmtTime(r.firstPrestige.wall)} (main ${fmtTime(r.firstPrestige.play)}), zona terbuka ${r.firstPrestige.unlocked}, +${r.firstPrestige.gain} permata, pengali x${r.firstPrestige.multBefore.toFixed(2)} -> x${r.firstPrestige.multAfter.toFixed(2)}`
      : "Prestige pertama: — (belum memenuhi kebijakan)");
    console.log(`Pembelian sesi pertama (15 mnt main): ${r.firstSessionPurchases} total, ${r.firstSessionMeaningful} berarti, jeda berarti terpanjang di sesi pertama ${fmtTime(r.firstSessionMaxGap)}`);
    console.log(`Jeda terpanjang tanpa pembelian berarti: wall ${fmtTime(r.longestWallGap)}, waktu main ${fmtTime(r.longestPlayGap)}`);
    const f = r.final;
    console.log(`Akhir horizon: lifetime ${fmtNum(f.lifetime)}, cps ${fmtNum(f.cps)}, zona ${f.unlocked}/8, permata ${f.gems}, prestige ${f.prestigeCount}x, tangkapan ${f.catches}, pembantu ${f.gens}, upgrade ${JSON.stringify(f.ups)}`);
  }
}

// Cek konsistensi angka simulator vs balance.ts (parameter NEW).
// Sejak Giliran 4 angka live ada di src/data/balance.ts dan
// game+simulator v1 mengimpor modul yang sama; cek rinci ada di
// sim/balance-check.ts (bun sim/balance-check.ts). Cek di sini
// memastikan parameter NEW simulator lama masih sama dengan
// balance.ts supaya riwayat hotfix tidak diam-diam berubah.
function check() {
  const src = readFileSync(new URL("../src/data/balance.ts", import.meta.url), "utf8");
  const problems = [];
  const zoneRows = [...src.matchAll(/\{ id: "[a-z-]+", mult: ([\d.]+), cost: ([\d.]+) \}/g)]
    .slice(0, 8).map((m) => [Number(m[1]), Number(m[2])]);
  if (JSON.stringify(zoneRows.map((z) => z[0])) !== JSON.stringify(NEW.zoneMult)) problems.push("zoneMult beda dengan balance.ts");
  if (JSON.stringify(zoneRows.map((z) => z[1])) !== JSON.stringify(NEW.zoneCost)) problems.push("zoneCost beda dengan balance.ts");
  const genRows = [...src.matchAll(/\{ id: "[a-z]+", cost: ([\d.]+), cps: ([\d.]+) \}/g)]
    .slice(0, 9).map((m) => [Number(m[1]), Number(m[2])]);
  if (JSON.stringify(genRows) !== JSON.stringify(NEW.gens)) problems.push("gens beda dengan balance.ts");
  for (const [id, [cost, growth]] of Object.entries(NEW.upgrades)) {
    if (!src.includes(`{ id: "${id}", cost: ${cost}, growth: ${growth} }`)) {
      problems.push(`upgrade ${id} beda dengan balance.ts`);
    }
  }
  /* Literal diperbarui pada perbaikan balancing sesudah Giliran 8;
     mode old/new tetap arsip era hotfix, bukan model v1 terkini. */
  for (const literal of ["genGrowth: 1.15", "prestigePerGem: 0.04", "zoneBonusBase: 1.3",
    "goldenCpsSec: 30", "goldenIntervalMinMs: 75000", "reelRewardWin: 1.9", "reelRewardSkip: 0.35"]) {
    if (!src.includes(literal)) problems.push(`literal ${literal} tidak ditemukan di balance.ts`);
  }
  if (problems.length) {
    console.log("CHECK GAGAL:\n- " + problems.join("\n- "));
    process.exitCode = 1;
  } else {
    console.log("CHECK LOLOS: angka balance.ts == parameter NEW simulator lama. Cek rinci: bun sim/balance-check.ts");
  }
}

const arg = process.argv[2] ?? "new";
if (arg === "old") report(OLD);
else if (arg === "new") report(NEW);
else if (arg === "both") { report(OLD); report(NEW); }
else if (arg === "check") check();
else { console.log("Pakai: node sim/balance-sim.mjs old|new|both|check"); process.exitCode = 1; }
