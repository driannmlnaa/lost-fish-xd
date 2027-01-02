/* ==================================================================
   BALANCE.TS — SATU-SATUNYA SUMBER RUMUS & ANGKA EKONOMI (Giliran 4)
   ==================================================================
   File ini dipakai bersama oleh:
   - game live (data/gameData.ts, data/achievements.ts, data/reel.ts,
     engine/economy.ts, engine/actions.ts), dan
   - simulator (sim/v1-sim.ts, sim/balance-check.ts).

   Dua bagian:
   1. LIVE — angka yang SEDANG berjalan di game pemain. Awalnya
      dipindah apa adanya pada Giliran 4; perbaikan balancing
      sesudah Giliran 8 mengubah sebagian angka di sini secara
      sengaja (offline/manual/minigame/prestige/zona akhir/G8)
      supaya sesi mancing lebih menentukan daripada menunggu.
   2. V1 — parameter versi 1 yang sekarang sebagian besar sudah
      dibangun live (zona 9-16, rarity Ilahi/Kosmik, mutasi,
      peralatan, pet, akuarium, masak, pasar, cuaca, bos, misi,
      Pelayaran + pohon skill). Nama V1 dipertahankan supaya
      impor lama tidak berubah; angkanya tetap sumber yang sama
      untuk game dan simulator.

   ATURAN MULAI GILIRAN 4: setiap perubahan yang memengaruhi
   penghasilan WAJIB diikuti simulator ulang (bun sim/v1-sim.ts)
   dan hasilnya dilaporkan di PROGRESS.md. Jangan menulis angka
   ekonomi baru di file lain; tambahkan di sini.
   ================================================================== */

/* ------------------------------------------------------------------
   1. LIVE — angka game yang sedang berjalan (jangan diubah diam-diam)
   ------------------------------------------------------------------ */

export const LIVE = {
  /* Rarity live: 5 tingkat pertama. base = nilai dasar ikan sebelum
     pengali zona; chanceOneIn = rentang peluang dasar per ikan
     ("1 in X") tingkat itu. Rentang 7 tingkat lengkap ada di
     V1.rarities; tiap ikan dapat satu angka X di dalam rentang
     rarity-nya (lihat zoneFishChances di bawah). */
  rarities: [
    { id: "biasa", base: 2, chanceOneIn: [2, 26] },
    { id: "langka", base: 9, chanceOneIn: [50, 125] },
    { id: "epik", base: 40, chanceOneIn: [250, 750] },
    { id: "legendaris", base: 220, chanceOneIn: [1000, 4500] },
    { id: "mitos", base: 1200, chanceOneIn: [7109, 25000] },
  ] as const,

  /* Zona live 1-8: mult = pengali nilai ikan, cost = harga buka.
     Urutan sama dengan ZONES di data/gameData.ts. */
  zones: [
    { id: "kolam-desa", mult: 1, cost: 0 },
    { id: "sungai-jernih", mult: 6, cost: 500000 },
    { id: "danau-kabut", mult: 35, cost: 1200000000 },
    { id: "rawa-bakau", mult: 200, cost: 30000000000 },
    { id: "pantai-karang", mult: 1200, cost: 300000000000000 },
    { id: "laut-dalam", mult: 8000, cost: 4000000000000000 },
    { id: "palung-kristal", mult: 60000, cost: 40000000000000000 },
    { id: "samudra-bintang", mult: 500000, cost: 120000000000000000 },
  ] as const,

  /* Pembantu otomatis live (9 jenis, mentok 500 per jenis):
     cost dasar + cps dasar.
     Harga unit berikutnya = cost x genGrowth^dimiliki. */
  generators: [
    { id: "kucing", cost: 45, cps: 1 },
    { id: "teman", cost: 520, cps: 5 },
    { id: "perahu", cost: 9000, cps: 32 },
    { id: "jaring", cost: 150000, cps: 210 },
    { id: "drone", cost: 2500000, cps: 1400 },
    { id: "kapal", cost: 35000000, cps: 9500 },
    { id: "armada", cost: 500000000, cps: 160000 },
    { id: "stasiun", cost: 2500000000, cps: 1800000 },
    { id: "gerbang", cost: 45000000000, cps: 18000000 },
  ] as const,
  genGrowth: 1.15,

  /* Mentok 500 (permintaan Andrian 2 Jan 2027): tiap talenta
     dan tiap jenis kru berhenti di 500. Beli x10/x100/Max
     berhenti tepat di 500, save lama di atas 500 dipotong
     ke 500 saat dimuat. Pet/fasilitas tetap mentok lebih
     rendah sesuai desainnya (30/12/15/10). */
  levelCap: 500,

  /* Upgrade live (6 jenis, mentok level 500): harga level
     berikut = cost x growth^level. */
  upgrades: [
    { id: "joran", cost: 40, growth: 1.9 },
    { id: "umpan", cost: 300, growth: 2.15 },
    { id: "reel", cost: 200, growth: 1.95 },
    { id: "tas", cost: 1500, growth: 3.1 },
    { id: "magnet", cost: 1000, growth: 2.1 },
    { id: "lampu", cost: 1800, growth: 2.3 },
  ] as const,

  /* Rumus pengali live (hotfix). */
  prestigePerGem: 0.04, // pengali = 1 + 0,04 x permata
  zoneBonusBase: 1.3, // pengali cps = 1,30^(zona terbuka - 1)
  joranCoef: 0.6, // hasil manual = 1 + 0,6 x level^0,75
  joranExp: 0.75,
  tasPerLevel: 0.45, // cps dasar = 1 + 0,45 x level (aditif)
  castBaseMs: 1500, // jeda lempar = maks(650, 1500 x 0,94^level)
  castFloorMs: 650,
  castDecay: 0.94,
  critBase: 0.05, // peluang kritis = min(0,35; 0,05 + 0,006 x level)
  critPerLevel: 0.006,
  critChanceCap: 0.35,
  critMultBase: 6, // nilai kritis = min(16; 6 + 0,3 x level)
  critMultPerLevel: 0.3,
  critMultCap: 16,
  offlineBase: 0.04, // offline = min(0,12; 0,04 + 0,005 x level)
  offlinePerLevel: 0.005,
  offlineCap: 0.12,
  offlineMaxSec: 12 * 3600, // batas offline per jeda: 12 jam
  tickFullSec: 5, // tick: 5 detik pertama cps penuh, sisanya offlineRate

  /* Variasi nilai tangkapan: 0,85 + acak(0..1) x 0,45 (rata-rata 1,075). */
  catchVarianceMin: 0.85,
  catchVarianceSpread: 0.45,

  /* Prestige lapis 1 (Musim): permata = floor(10 x (log10(run) - 9))
     bila run > 1e9, selain itu 0. Koefisien diturunkan dari 12
     pada perbaikan balancing supaya siklus prestige tidak
     menelan seluruh pacing akhir. */
  prestigeGainCoef: 10,
  prestigeGainLogOffset: 9,
  prestigeGainMinRun: 1e9,

  /* Ikan Emas: bonus = maks(30 x cps, 12 x rata-rata nilai ikan,
     50 x mult zona); muncul tiap 75-135 detik, terlihat 9 detik.
     Komponen cps diturunkan dari 50 supaya tab terbuka pasif
     tidak mengalahkan mancing manual. */
  goldenCpsSec: 30,
  goldenAvgMult: 12,
  goldenZoneMult: 50,
  goldenIntervalMinMs: 75000,
  goldenIntervalSpreadMs: 60000,
  goldenVisibleMs: 9000,

  /* Minigame tarik ikan: pengali hadiah (parameter rasa lain tetap
     di data/reel.ts; yang memengaruhi ekonomi ada di sini). */
  reelRewardWin: 1.9,
  reelRewardSkip: 0.35, // Giliran 11: lewati diperberat supaya main minigame menang per waktu (sebelumnya x0,55 membuat selalu-lewati lebih cepat dari santai di simulator)
  reelRewardFail: 0.3,
  reelBigFishMinRarity: 2, // Epik ke atas memicu minigame

  /* Permata misi live (19 misi). Urutan/id sama dengan
     data/achievements.ts. */
  achievementGems: {
    catch10: 1, catch100: 1, catch1000: 3, catch10000: 8,
    earn10k: 1, earn1m: 2, earn100m: 4, earn10b: 10,
    gen10: 1, gen50: 3, gen150: 6,
    zone3: 1, zone6: 3, zone8: 8,
    mythic1: 2, mythic10: 5,
    golden1: 1, prestige1: 3, prestige3: 6,
  } as const,
} as const;

/* ------------------------------------------------------------------
   Rumus live sebagai fungsi murni — dipakai game DAN simulator.
   ------------------------------------------------------------------ */

export const prestigeMultFor = (gems: number): number =>
  1 + LIVE.prestigePerGem * gems;

export const zoneBonusFor = (unlockedZones: number): number =>
  Math.pow(LIVE.zoneBonusBase, Math.max(0, unlockedZones - 1));

export const clickMultFor = (joranLevel: number): number =>
  1 + LIVE.joranCoef * Math.pow(joranLevel, LIVE.joranExp);

export const tasMultFor = (tasLevel: number): number =>
  1 + LIVE.tasPerLevel * tasLevel;

export const castMsFor = (reelLevel: number): number =>
  Math.max(LIVE.castFloorMs, LIVE.castBaseMs * Math.pow(LIVE.castDecay, reelLevel));

export const critChanceFor = (magnetLevel: number): number =>
  Math.min(LIVE.critChanceCap, LIVE.critBase + LIVE.critPerLevel * magnetLevel);

export const critMultFor = (magnetLevel: number): number =>
  Math.min(LIVE.critMultCap, LIVE.critMultBase + LIVE.critMultPerLevel * magnetLevel);

export const offlineRateFor = (lampuLevel: number): number =>
  Math.min(LIVE.offlineCap, LIVE.offlineBase + LIVE.offlinePerLevel * lampuLevel);

/* Harga bulk pembantu: cost x growth^dimiliki x (growth^n - 1)/(growth - 1). */
export function bulkCostFor(base: number, owned: number, amount: number): number {
  const r = LIVE.genGrowth;
  return Math.ceil(base * Math.pow(r, owned) * ((Math.pow(r, amount) - 1) / (r - 1)));
}

export function maxAffordableFor(base: number, owned: number, coins: number): number {
  const r = LIVE.genGrowth;
  const first = base * Math.pow(r, owned);
  if (!Number.isFinite(coins) || coins < Math.ceil(first)) return 0;
  let n = Math.floor(Math.log(1 + (coins * (r - 1)) / first) / Math.log(r));
  n = Math.max(0, Math.min(n, 100000));
  while (n > 0 && bulkCostFor(base, owned, n) > coins) n--;
  while (bulkCostFor(base, owned, n + 1) <= coins) n++;
  return n;
}

export const upgradeCostFor = (base: number, growth: number, level: number): number =>
  Math.ceil(base * Math.pow(growth, level));

export const prestigeGainFor = (runEarned: number): number =>
  runEarned > LIVE.prestigeGainMinRun
    ? Math.floor(LIVE.prestigeGainCoef * (Math.log10(runEarned) - LIVE.prestigeGainLogOffset))
    : 0;

/* Target run untuk permata berikutnya (progress bar prestige). */
export const nextGemTargetFor = (runEarned: number): number =>
  Math.pow(10, LIVE.prestigeGainLogOffset + (prestigeGainFor(runEarned) + 1) / LIVE.prestigeGainCoef);

export const goldenBonusFor = (cps: number, avgCatch: number, zoneMult: number): number =>
  Math.max(LIVE.goldenCpsSec * cps, LIVE.goldenAvgMult * avgCatch, LIVE.goldenZoneMult * zoneMult);

/* Koin offline: cps x detik (dibatasi cap, dasar 8 jam; skill
   Giliran 5 bisa menaikkan cap) x offlineRate. */
export const offlineGainFor = (
  cps: number, offlineRate: number, elapsedSec: number,
  capSec: number = LIVE.offlineMaxSec,
): number =>
  cps * Math.min(capSec, Math.max(0, elapsedSec)) * offlineRate;

/* Tick: detik pertama penuh, sisanya offlineRate dibatasi cap. */
export function tickGainFor(
  cps: number, offlineRate: number, dtSec: number,
  capSec: number = LIVE.offlineMaxSec,
): number {
  if (dtSec <= 0) return 0;
  const fullSec = Math.min(dtSec, LIVE.tickFullSec);
  const awaySec = Math.min(Math.max(0, dtSec - fullSec), capSec);
  return cps * (fullSec + awaySec * offlineRate);
}

/* ==================================================================
   2. V1 — desain versi 1 (belum dibangun di game live)
   ==================================================================
   Semua angka di bawah dirancang di DESIGN.md dan dimodelkan
   sim/v1-sim.ts. Giliran implementasi berikutnya mengambil angka
   dari sini; kalau angka berubah, simulator wajib diulang. */

export const V1 = {
  /* --- Rarity: 8 tiers (Andrian's list, 1 Jan 2027) ------------
     Order: Common, Rare, Epic, Legendary, Mythic, Secret,
     Divine, Lost. Internal IDs stay the old ones for saves
     (kosmik = Secret, ilahi = Divine, iconic = Lost).
     126 zone fish: Zone 1-9 have 7, Zone 10-16 have 9.
     Counts: Common 39, Rare 21, Epic 17, Legendary 16,
     Mythic 12, Secret 7, Divine 7, Lost 7, plus 4 Forgotten
     outside the RNG pool (guaranteed cast). Secret, Divine
     and Lost only live in Zone 10-16; Mythic starts Zone 5.
     chanceOneIn = the tier's "1 in X" range across its fish;
     each fish's exact number is in ZONE_FISH_CHANCES below,
     transcribed from Andrian's list. Roll weight = 1/X,
     normalized against the other fish in the same zone,
     then multiplied by luck. */
  rarities: [
    { id: "biasa", base: 2, chanceOneIn: [2, 26] },
    { id: "langka", base: 9, chanceOneIn: [50, 125] },
    { id: "epik", base: 40, chanceOneIn: [250, 750] },
    { id: "legendaris", base: 220, chanceOneIn: [1000, 4500] },
    { id: "mitos", base: 1200, chanceOneIn: [7109, 25000] },
    { id: "kosmik", base: 60000, chanceOneIn: [1508544, 5000000] },
    { id: "ilahi", base: 180000, chanceOneIn: [2650000, 10700000] },
    { id: "iconic", base: 1000000, chanceOneIn: [5000000, 20000000] },
  ] as const,
  /* Minimum zone (1-based) where rarity index i first appears:
     Legendary Zone 2, Mythic Zone 5, Secret/Divine/Lost
     Zone 10. Forgotten fish have their own conditions and
     never enter the normal roll. */
  rarityZoneGate: [1, 1, 1, 2, 5, 10, 10, 10] as const,

  /* --- Zona 9-16 (zona 1-8 = LIVE.zones) --------------------------
     mult naik ~x9-13 per zona; cost disetel simulator supaya zona
     baru terbuka tiap ~3-4 hari profil santai di paruh akhir. */
  zones9to16: [
    // Giliran 11: harga zona 9 -15% (2,2e17 -> 1,87e17) supaya
    // jeda berarti santai 3,5 -> 3,0 hari.
    { id: "sungai-bawah-tanah", mult: 3500000, cost: 1.87e17 },
    { id: "danau-obsidian", mult: 30000000, cost: 1.5e19 },
    { id: "laut-awan", mult: 280000000, cost: 9e19 },
    { id: "kepulauan-kabut-abadi", mult: 2600000000, cost: 4.5e20 },
    { id: "palung-matahari", mult: 26000000000, cost: 2.25e22 },
    { id: "samudra-cermin", mult: 280000000000, cost: 2.6e23 },
    { id: "gerbang-akhir-langit", mult: 3200000000000, cost: 2.25e24 },
    { id: "inti-samudra-semesta", mult: 40000000000000, cost: 1.5e25 },
  ] as const,

  /* --- Pembantu tier 10-16 ----------------------------------------
     Satu tier baru terbuka di zona 9-15 (membantu mendorong zona berikutnya) supaya idle tetap relevan.
     Payback dasar ~3.200 detik, lebih lambat dari tier lama,
     diimbangi milestone jumlah (lihat genMilestones). */
  generators10to16: [
    { id: "pelabuhan-terapung", cost: 4e11, cps: 1e9, unlockZone: 9 },
    { id: "menara-arus", cost: 8e12, cps: 1.6e10, unlockZone: 10 },
    { id: "kota-dermaga", cost: 1.5e14, cps: 2.8e11, unlockZone: 11 },
    { id: "armada-awan", cost: 3e15, cps: 5e12, unlockZone: 12 },
    { id: "stasiun-matahari", cost: 6e16, cps: 8e13, unlockZone: 13 },
    { id: "cermin-samudra", cost: 1.2e18, cps: 1.4e15, unlockZone: 14 },
    { id: "jantung-semesta", cost: 2.5e19, cps: 2.4e16, unlockZone: 15 },
  ] as const,
  /* Milestone jumlah per jenis pembantu (Giliran 5, dibangun live):
     produksi jenis itu x1,38 tiap ambang 10/25/50/100/200 tercapai
     (total x5,0 di 200, di bawah desain lama x8 di 200 karena
     ambang awalnya jauh lebih cepat terasa; disetel simulator
     Giliran 5 supaya Dc santai tetap dalam toleransi). */
  genMilestones: [10, 25, 50, 100, 200] as const,
  genMilestoneMult: 1.38,

  /* Sinergi antar-pembantu (Giliran 5): keputusan komposisi, bukan
     bonus tersembunyi. Sinergi aktif bila SEMUA anggota mencapai
     minEach; produksi tiap anggota dikali mult. Pemain memilih
     menyeimbangkan trio ini atau menumpuk satu jenis termurah. */
  synergies: [
    { id: "rantai-dermaga", members: ["kucing", "teman", "perahu"], minEach: 25, mult: 1.28 },
    { id: "armada-pintar", members: ["jaring", "drone", "kapal"], minEach: 25, mult: 1.28 },
    { id: "penjaga-palung", members: ["armada", "stasiun", "gerbang"], minEach: 10, mult: 1.28 },
    { id: "pelabuhan-awan", members: ["pelabuhan-terapung", "menara-arus", "kota-dermaga"], minEach: 10, mult: 1.28 },
    { id: "jantung-cermin", members: ["armada-awan", "stasiun-matahari", "cermin-samudra", "jantung-semesta"], minEach: 10, mult: 1.28 },
  ] as const,

  /* --- Manual tetap berguna ---------------------------------------
     Tangkapan manual mendapat bonus 0,90 x cps per tangkapan
     (hasil armada yang diarahkan tangan pemain), di luar nilai
     ikannya sendiri. Bonus ini TIDAK dikali kritis/mutasi/
     mekanik zona, tetapi ikut pengali hasil minigame: menang
     x1,90, lewati x0,35, gagal x0,30. Auto-cast hanya menerima
     35% bonus ini lalu tetap kena pengali lewati untuk ikan
     besar, jadi manual terampil jelas di atas otomatisasi.
     Spesimen keranjang menyimpan nilai ikan saja (tanpa bonus
     manual), supaya pasar tidak mengalikan bonus tangan. */
  manualCpsFrac: 0.9,
  autoManualFracFactor: 0.35,

  /* --- Mutasi ------------------------------------------------------
     Satu mutasi per ikan, di-roll saat tangkapan (manual & pet).
     Peluang dasar per lemparan; pengali nilai + berat.
     EV dasar = 1 + 0,02x1,5 + 0,008x5 + 0,003x11 + 0,001x23
     ≈ 1,126. Pengali dinaikkan pada perbaikan balancing;
     peluangnya tidak berubah. */
  mutations: [
    { id: "albino", chance: 0.02, valueMult: 2.5, weightMult: 1 },
    { id: "emas", chance: 0.008, valueMult: 6, weightMult: 1.2 },
    { id: "kristal", chance: 0.003, valueMult: 12, weightMult: 1.5 },
    { id: "raksasa", chance: 0.001, valueMult: 24, weightMult: 3 },
  ] as const,
  /* Berat ikan: basis per rarity (kg, median) x lognormal(sigma)
     x weightMult mutasi; rekor pribadi per spesies disimpan. */
  weightBaseKg: [0.4, 1.2, 4, 15, 60, 600, 1500, 5000] as const,
  weightSigma: 0.55,

  /* --- Peralatan 6 jenis (level, dibeli koin) ----------------------
     Tiap jenis mengubah cara bermain, bukan cuma persen:
     - joran-tier : membuka pola minigame baru + hasil manual
     - senar      : tegangan naik lebih lambat (minigame lebih mudah)
     - umpan-khusus: bobot rarity atas + peluang mutasi
     - perahu     : offlineRate + kapasitas pasar harian
     - tas-es     : slot akuarium + porsi masak
     - lampu-lentera: Ikan Emas lebih sering + bonus cuaca malam
     Biaya level = equipBaseCost x mult zona tertinggi terbuka
     x equipGrowth^level, supaya relevan di semua fase. */
  equipment: [
    { id: "joran-tier", manualPerLevel: 0.08 },
    { id: "senar", tensionSlowPerLevel: 0.03, tensionSlowCap: 0.45 },
    { id: "umpan-khusus", luckPerLevel: 0.6, mutationPerLevel: 0.06 },
    { id: "perahu", offlinePerLevel: 0.01, offlineCapBonus: 0.1 },
    { id: "tas-es", aquariumSlotPerLevel: 1, cookingPerLevel: 0.05 },
    { id: "lampu-lentera", goldenFreqPerLevel: 0.04, goldenFreqCap: 0.6 },
  ] as const,
  equipBaseCost: 4000,
  equipGrowth: 2.8,
  equipMaxLevel: 20,

  /* --- Pet ---------------------------------------------------------
     Satu pet aktif; level naik dari koin + makanan (hasil masak).
     Pet menangkap sendiri tiap petIntervalSec (nilai rata-rata zona
     aktif x petValueFrac), mengambil Ikan Emas dengan peluang
     petGoldenChance, dan memberi pengali idle kecil. */
  pet: {
    unlockZone: 4,
    baseCost: 5000000,
    growth: 2.4,
    maxLevel: 30,
    intervalSec: 20,
    /* Fraksi nilai tangkapan manual rata-rata (ikan + bonus
       manual) per level per tangkapan pet, sebelum faktor peran. */
    valueFracPerLevel: 0.012,
    idlePerLevel: 0.004, // patokan peran terkuat; peran persis di G8
    goldenChancePerLevel: 0.02, // maks 60% di level 30
  },

  /* --- Akuarium ----------------------------------------------------
     Pajang ikan terbaik (rarity/mutasi/rekor). Tiap slot terisi
     memberi +aquariumPerSlot cps, dibatasi aquariumCap total.
     Slot dasar 4 + tas-es; level akuarium menambah slot & cap. */
  aquarium: {
    unlockZone: 3,
    baseSlots: 4,
    perSlot: 0.005,
    cap: 0.12,
    baseCost: 20000000,
    growth: 3.0,
    maxLevel: 12,
    slotsPerLevel: 2,
  },

  /* --- Masak -------------------------------------------------------
     Ubah tangkapan jadi hidangan: buff penghasilan semua sumber
     selama cookingBuffSec, besar buff naik per level dapur.
     Bahan dibatasi tangkapan nyata (tidak bisa dari offline saja):
     maks cookingMaxPerDay hidangan/hari. */
  cooking: {
    unlockZone: 6,
    baseCost: 500000000,
    growth: 2.8,
    maxLevel: 15,
    buffPerLevel: 0.01, // +1% per level saat buff aktif (maks +15%)
    buffSec: 1800,
    maxPerDay: 3,
    /* Asumsi simulator: pemain santai memasak 2x/hari, buff menutup
       ~60% waktu sesi + sebagian offline awal. */
    simCoverage: 0.35,
  },

  /* --- Pasar -------------------------------------------------------
     Harga ikan berfluktuasi per hari (indeks 0,7-1,6, rata-rata
     ~1,08 bila pemain menjual saat harga di atas rata-rata).
     Kapasitas jual harian dibatasi perahu + level pasar supaya
     pasar tidak menggantikan idle. */
  market: {
    unlockZone: 7,
    baseCost: 20000000000,
    growth: 3.2,
    maxLevel: 10,
    indexMin: 0.7,
    indexMax: 1.6,
    simAvgIndex: 1.08, // pemain wajar, bukan timing sempurna
    capacityHoursCps: 0.3, // cap turnover dasar 0,3 jam cps/hari
    capacityPerLevel: 0.5,
  },

  /* --- Cuaca & jam --------------------------------------------------
     Cuaca berganti tiap 2 jam (cerah/hujan/badai/kabut/aurora),
     jam lokal memengaruhi rarity malam. Rata-rata tertimbang
     penghasilan ~x1,06; badai menaikkan mutasi tapi minigame
     lebih sulit. Semua dibatasi supaya tidak wajib main jam tertentu:
     bonus puncak hanya di jendela 2 jam dan rata-ratanya kecil. */
  weather: {
    unlockZone: 8,
    cycleSec: 2 * 3600,
    simAvgMult: 1.1,
    peakMult: 1.5,
    mutationBonusBadai: 0.5,
  },

  /* --- Event --------------------------------------------------------
     Selain Ikan Emas (live): event zona mingguan bergilir
     (mis. Migrasi, Pasang Emas) memberi pengali zona tertentu
     selama 48 jam; rata-rata kontribusi kecil. */
  event: {
    unlockZone: 10,
    simAvgMult: 1.08,
    peakMult: 2,
    durationSec: 48 * 3600,
  },

  /* --- Bos ----------------------------------------------------------
     Bos ikan per kelompok zona, bisa ditantang 1x/hari (minigame
     pola khusus, 3 fase). Hadiah = bossHoursCps jam cps dibatasi
     bossCapFracLifetime fraksi lifetime, plus bahan pet/peralatan.
     Gagal: cooldown 1 jam, tanpa kehilangan koin. */
  boss: {
    unlockZone: 8,
    hoursCps: 0.5,
    capFracLifetime: 0.02,
    attemptsPerDay: 1,
    simWinRate: 0.8,
  },

  /* --- Misi harian/mingguan ----------------------------------------
     3 harian + 1 mingguan, hadiah koin = fraksi cps-jam dibatasi,
     sesekali permata. Tidak ada hukuman bolos (streak hanya bonus
     kosmetik + kecil). */
  missions: {
    unlockZone: 3,
    dailyCount: 3,
    dailyHoursCpsEach: 0.15,
    weeklyHoursCps: 1,
    simCompletion: 0.8,
  },

  /* --- Achievement ±60 ----------------------------------------------
     19 live + 41 baru = 60. Total permata baru dibatasi; jadwal
     simulator: permata diberikan pada ambang lifetime berikut
     (perkiraan gabungan kategori tangkapan/koleksi/mutasi/bos/
     prestige/zona). Rincian kategori di DESIGN.md. */
  achievementGemSchedule: [
    { lifetime: 1e7, gems: 3 }, { lifetime: 1e9, gems: 5 },
    { lifetime: 1e11, gems: 8 }, { lifetime: 1e13, gems: 10 },
    { lifetime: 1e15, gems: 14 }, { lifetime: 1e17, gems: 18 },
    { lifetime: 1e19, gems: 24 }, { lifetime: 1e21, gems: 30 },
    { lifetime: 1e23, gems: 38 }, { lifetime: 1e25, gems: 46 },
    { lifetime: 1e27, gems: 56 }, { lifetime: 1e29, gems: 68 },
    { lifetime: 1e31, gems: 82 },
  ] as const,

  /* --- Prestige lapis 2: Pelayaran (mutiara) ------------------------
     Syarat (Giliran 5): zona >= 8 terbuka dan run >= 1e21. Desain
     Giliran 4 menulis zona >= 12, tapi zona 9-16 belum dibangun;
     gerbang diturunkan ke zona 8 (zona terakhir live) supaya
     Pelayaran benar-benar bisa dimainkan sekarang. Ambang run
     1e21 tidak berubah, jadi waktu Pelayaran pertama di simulator
     versi 1 nyaris sama (run adalah gerbang yang mengikat).
     Mutiara = floor(2 x (log10(run) - 19,5)); disetel supaya pengali mutiara pertama menutup pengali permata yang hilang (kalau tidak, Pelayaran tidak pernah layak diambil — ketahuan di simulator Giliran 4).
     Pengali mutiara majemuk: pearlMultBase^mutiara.
     Mereset: koin, zona, pembantu, upgrade, peralatan, permata
     (Musim) + pohon skill Musim. Tetap: koleksi/rekor, achievement,
     akuarium (slot & pajangan), pet (level turun separuh),
     mutiara + pohon skill Pelayaran, statistik. */
  prestige2: {
    unlockZone: 8,
    minRun: 1e21,
    gainCoef: 2,
    gainLogOffset: 19.5,
    pearlMultBase: 1.25,
  },

  /* --- Pohon skill ---------------------------------------------------
     Musim: dibeli permata (permata yang dibelanjakan tidak lagi
     memberi pengali pasif — pilihan menahan vs membelanjakan).
     Pelayaran: dibeli mutiara, permanen melewati Pelayaran berikut.
     Isi node lengkap di DESIGN.md; simulator memodelkan pilihan
     wajar pemain (node penghasilan diambil, node kenyamanan
     sebagian) sebagai faktor agregat berikut. */
  skillTree: {
    musimNodes: 12,
    pelayaranNodes: 12,
    /* Faktor agregat simulator bila pohon terisi wajar. */
    simMusimMult: 1.55,
    simPelayaranMult: 1.9,
  },
} as const;

/* ------------------------------------------------------------------
   Rumus V1 sebagai fungsi murni (dipakai simulator; nanti game).
   ------------------------------------------------------------------ */

/* Seluruh zona versi 1 (1-16): live 1-8 + desain 9-16. */
export const V1_ZONES = [...LIVE.zones, ...V1.zones9to16] as const;

/* Seluruh pembantu versi 1 (tier 1-16). Tier 1-9 terbuka sejak awal
   (seperti live); tier 10-16 terbuka per zona. */
export const V1_GENERATORS = [
  ...LIVE.generators.map((g) => ({ ...g, unlockZone: 1 })),
  ...V1.generators10to16,
] as const;

/* Pengali milestone jumlah untuk satu jenis pembantu. */
export function genMilestoneMultFor(count: number): number {
  let mult = 1;
  for (const threshold of V1.genMilestones) {
    if (count >= threshold) mult *= V1.genMilestoneMult;
  }
  return mult;
}

/* EV pengali mutasi pada peluang dasar x faktor peluang
   (umpan-khusus/cuaca menaikkan peluang, dibatasi x4). */
export function mutationEvFor(chanceFactor: number): number {
  const chances = mutationChancesFor(chanceFactor, 0);
  let ev = 1;
  V1.mutations.forEach((m, i) => { ev += (chances[i] ?? 0) * (m.valueMult - 1); });
  return ev;
}

/* --- Base chance per fish -----------------------------------
   Exact "1 in X" per fish from Andrian's Zone 1-16 list
   (1 Jan 2027), in the same order as each zone's fish[] in
   data/gameData.ts: [rarityIdx, oneIn] per fish. Zone 1-9
   have 7 fish, Zone 10-16 have 9. Forgotten fish are not in
   this table: they are guaranteed casts, not normal rolls. */
export type ZoneFishChance = {
  rarityIdx: number;
  sixth: boolean;
  oneIn: number;
};

const ZONE_FISH_CHANCE_TABLE: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 2], [0, 3], [0, 4], [0, 5], [1, 50], [1, 52], [2, 250]], // Zone 1
  [[0, 2], [0, 3], [0, 4], [1, 55], [1, 58], [2, 265], [3, 1082]], // Zone 2
  [[0, 3], [0, 4], [0, 5], [1, 61], [1, 64], [2, 281], [3, 1172]], // Zone 3
  [[0, 3], [0, 4], [0, 5], [1, 67], [1, 70], [2, 297], [3, 1268]], // Zone 4
  [[0, 4], [0, 5], [0, 6], [1, 74], [2, 315], [3, 1373], [4, 7109]], // Zone 5
  [[0, 5], [0, 6], [0, 7], [1, 77], [2, 354], [3, 1486], [4, 7970]], // Zone 6
  [[0, 5], [0, 6], [1, 81], [1, 85], [2, 397], [3, 1608], [4, 8935]], // Zone 7
  [[0, 7], [0, 8], [1, 85], [2, 446], [2, 472], [3, 1740], [4, 10017]], // Zone 8
  [[0, 8], [0, 9], [1, 89], [2, 500], [3, 1884], [3, 2039], [4, 11231]], // Zone 9
  [[0, 9], [0, 10], [1, 94], [2, 530], [3, 2207], [4, 12591], [5, 1508544], [6, 2650000], [7, 5000000]], // Zone 10
  [[0, 11], [0, 12], [1, 98], [2, 562], [3, 2586], [4, 14116], [5, 1842016], [6, 3350000], [7, 6299605]], // Zone 11
  [[0, 13], [0, 14], [1, 103], [2, 595], [3, 3029], [4, 15825], [5, 2249203], [6, 4250000], [7, 7937005]], // Zone 12
  [[0, 15], [0, 16], [1, 108], [2, 631], [3, 3549], [4, 17742], [5, 2746401], [6, 5350000], [7, 10000000]], // Zone 13
  [[0, 18], [0, 19], [1, 114], [2, 668], [3, 3841], [4, 19890], [5, 3353508], [6, 6750000], [7, 12599210]], // Zone 14
  [[0, 21], [0, 22], [1, 119], [2, 708], [3, 4158], [4, 22299], [5, 4094819], [6, 8500000], [7, 15874011]], // Zone 15
  [[0, 25], [0, 26], [1, 125], [2, 750], [3, 4500], [4, 25000], [5, 5000000], [6, 10700000], [7, 20000000]], // Zone 16
];

const ZONE_FISH_CHANCES: readonly (readonly ZoneFishChance[])[] =
  ZONE_FISH_CHANCE_TABLE.map((zone) =>
    zone.map(([rarityIdx, oneIn]) => ({ rarityIdx, sixth: false, oneIn })));

/* Base chances for one zone's fish (1-based), same order as
   that zone's fish[] in gameData. */
export function zoneFishChances(
  zoneNumber: number,
): readonly ZoneFishChance[] {
  const idx = Math.max(0, Math.min(15, Math.floor(zoneNumber) - 1));
  return ZONE_FISH_CHANCES[idx] ?? [];
}

/* Exact base chance "1 in X" for one fish by its index in the
   zone's fish[]; null when the zone has no such fish. */
export function fishChanceOneIn(
  zoneNumber: number, fishIndex: number,
): number | null {
  return zoneFishChances(zoneNumber)[fishIndex]?.oneIn ?? null;
}

/* Luck Umpan Wangi per level: bobot ikan rarity itu naik sebesar
   fraksi ini dari bobot dasarnya per level (aditif, bukan
   majemuk). Angkanya meneruskan laju relatif sistem bobot lama
   (tambahan per level dibagi bobot dasar lama), dibatasi 10%
   untuk Mitos ke atas supaya Ilahi/Kosmik tidak tertinggal
   Mitos. Biasa tidak naik: porsinya menyusut sendiri saat
   rarity atas membesar. */
export const RARITY_LUCK_PER_LEVEL: readonly number[] = [
  0, 0.025, 0.35 / 7.5, 0.075, 0.1, 0.1, 0.1, 0.1,
];

export const rarityLuckMultFor = (rarityIdx: number, luck: number): number =>
  1 + Math.max(0, luck) * (RARITY_LUCK_PER_LEVEL[rarityIdx] ?? 0);

/* Bobot roll per ikan satu zona pada level Umpan Wangi tertentu:
   (1 / oneIn) x pengali luck rarity-nya. Faktor rarity atas
   lain (umpan pilihan, cuaca, gaya, mekanik zona) dikalikan di
   engine/economy.ts untuk Epik ke atas. */
export function zoneFishWeightsFor(
  luck: number, zoneNumber: number,
): number[] {
  return zoneFishChances(zoneNumber).map(
    (e) => (1 / e.oneIn) * rarityLuckMultFor(e.rarityIdx, luck));
}

/* Bobot agregat per rarity di satu zona (jumlah bobot ikan
   rarity itu). Rarity yang tidak hidup di zona ini bobotnya 0,
   jadi Ilahi/Kosmik otomatis 0 di zona awal. Dipakai simulator
   dan tampilan porsi luck; roll tangkapan memakai bobot per
   ikan (zoneFishWeightsFor lewat engine/economy.ts). */
export function v1RarityWeightsFor(luck: number, zoneNumber: number): number[] {
  const weights = V1.rarities.map(() => 0);
  const fishWeights = zoneFishWeightsFor(luck, zoneNumber);
  zoneFishChances(zoneNumber).forEach((entry, i) => {
    weights[entry.rarityIdx] =
      (weights[entry.rarityIdx] ?? 0) + (fishWeights[i] ?? 0);
  });
  return weights;
}

/* Nilai dasar rata-rata tangkapan (sebelum mult zona/pengali lain). */
export function v1AvgBaseFor(luck: number, zoneNumber: number): number {
  const w = v1RarityWeightsFor(luck, zoneNumber);
  const total = w.reduce((a, b) => a + b, 0);
  return V1.rarities.reduce((sum, r, i) => sum + r.base * ((w[i] ?? 0) / total), 0);
}

/* Mutiara Pelayaran dari run saat ini. */
export function pearlGainFor(runEarned: number, highestZone: number): number {
  if (highestZone < V1.prestige2.unlockZone || runEarned < V1.prestige2.minRun) return 0;
  return Math.max(0, Math.floor(
    V1.prestige2.gainCoef * (Math.log10(runEarned) - V1.prestige2.gainLogOffset),
  ));
}

export const pearlMultFor = (pearls: number): number =>
  Math.pow(V1.prestige2.pearlMultBase, pearls);

/* Biaya level peralatan/pet/akuarium/masak/pasar: basis x growth^level.
   Peralatan diskalakan mult zona tertinggi terbuka (lihat DESIGN.md). */
export const equipCostFor = (level: number, highestZoneMult: number): number =>
  Math.ceil(V1.equipBaseCost * highestZoneMult * Math.pow(V1.equipGrowth, level));

export const levelCostFor = (base: number, growth: number, level: number): number =>
  Math.ceil(base * Math.pow(growth, level));

/* ==================================================================
   3. GILIRAN 5 — prestige dua lapis, pohon skill, gaya musim,
      milestone/sinergi (di V1 di atas), dan otomatisasi.
      Semua angka ekonomi fitur ini ada di sini; nama/deskripsi
      tampil ada di data/skills.ts.
   ================================================================== */

export const G5 = {
  /* Gaya musim dipilih tiap Pindah Musim (DESIGN.md §8, disesuaikan
     ke sistem yang sudah ada: Kolektor menaikkan bobot rarity atas
     karena mutasi belum dibangun). */
  seasonStyles: {
    seimbang: { manual: 1, idle: 1, coinAll: 1, rareWeight: 1, mutation: 1 },
    pemburu: { manual: 1.5, idle: 0.85, coinAll: 1, rareWeight: 1, mutation: 1 },
    nelayan: { manual: 0.9, idle: 1.3, coinAll: 1, rareWeight: 1, mutation: 1 },
    /* Giliran 6: mutasi sudah dibangun, jadi Kolektor juga mendapat
       peluang mutasi x2 sesuai desain awal (bobot rarity atas tetap,
       semua koin x0,9 sebagai harga pilihannya). */
    kolektor: { manual: 1, idle: 1, coinAll: 0.9, rareWeight: 1.35, mutation: 2 },
  } as const,

  /* Pohon skill Musim: 3 cabang x 4 tingkat, dibeli permata.
     Permata terbelanja TIDAK lagi memberi +4% pasif (pilihan
     menahan vs membelanjakan). Capstone (tingkat 4) satu cabang
     mengunci capstone cabang lain sampai respec. Prasyarat tiap
     node = node tingkat sebelumnya di cabang yang sama. */
  musimSkillCosts: {
    "tangan-ringan": 5, "senar-lentur": 12, "umpan-berani": 25, "raja-tarik": 60,
    "jadwal-dermaga": 5, "lempar-otomatis": 12, "mandor-dermaga": 25, "musim-otomatis": 60,
    "mata-emas": 5, "aroma-langka": 12, "gudang-dingin": 25, "koleksi-hidup": 60,
  } as const,

  /* Pohon skill Pelayaran: 3 cabang x 4 tingkat, dibeli mutiara,
     permanen melewati Pelayaran berikut. Mutiara terbelanja TETAP
     memberi pengali (pengali dari total mutiara seumur hidup),
     beda dari permata, supaya membeli skill tidak menghukum
     Pelayaran berikutnya. Capstone saling mengunci seperti Musim. */
  pelayaranSkillCosts: {
    "peta-lama": 1, "bekal-musim": 2, "dermaga-siap": 3, "pelayaran-cepat": 5,
    "klaim-otomatis": 1, "mandor-abadi": 2, "musim-sendiri": 3, "armada-sendiri": 5,
    "mutiara-berat": 1, "pasang-panjang": 2, "arus-emas": 3, "inti-samudra": 5,
  } as const,

  /* Respec: semua skill satu lapis dilepas, 80% biaya kembali
     (20% hangus, dibulatkan ke bawah). */
  respecRefundFrac: 0.8,

  /* Efek skill (angka persis yang tertulis di kartu skill). */
  effects: {
    tanganRinganCastFactor: 0.8, // jeda lempar x0,8, lantai 520 ms
    tanganRinganCastFloorMs: 520,
    senarLenturStartTension: 0.18, // dari 0,30
    senarLenturTensionGainFactor: 0.8, // tegangan naik 20% lebih lambat
    umpanBeraniCritChanceBonus: 0.05,
    umpanBeraniCritChanceCap: 0.4,
    umpanBeraniCritMultBonus: 2,
    umpanBeraniCritMultCap: 18,
    rajaTarikWinMult: 2.3, // menang minigame (dasar 1,90)
    rajaTarikSkipMult: 0.55, // lewati minigame (dasar 0,35; Giliran 11)
    jadwalDermagaGenMult: 1.08, // pembantu x1,08 + buka auto-beli
    lemparOtomatisOfflineBonus: 0.01, // offlineRate +1 poin % (cap 13%) + auto-cast
    lemparOtomatisOfflineCap: 0.13,
    mataEmasVisibleMs: 13000, // Ikan Emas terlihat 13 dtk (dasar 9)
    mataEmasBonusMult: 1.15,
    aromaLangkaRareWeight: 1.35, // bobot Epik ke atas x1,35
    gudangDinginOfflineCapBonusSec: 2 * 3600, // cap offline +2 jam
    gudangDinginOfflineBonus: 0.02, // offlineRate +2 poin % (cap 15%)
    gudangDinginOfflineCap: 0.15,
    koleksiHidupPerSpecies: 0.005, // +0,5% semua penghasilan per spesies
    koleksiHidupCap: 0.3, // maks +30%
    bekalMusimGems: 15, // permata awal tiap reset run
    dermagaSiapGenerators: { kucing: 5, teman: 5 } as Record<string, number>,
    mutiaraBeratBase: 1.28, // pengali per mutiara (dasar 1,25)
    pasangPanjangOfflineCapBonusSec: 2 * 3600,
    arusEmasIntervalFactor: 0.8, // Ikan Emas 25% lebih sering
    arusEmasBonusMult: 1.25,
    intiSamudraSynergyThresholdScale: 0.5, // syarat sinergi separuh
  } as const,

  /* Otomatisasi. Auto-cast jauh lebih lambat dari mancing manual
     terampil (1 lemparan / 4 detik vs jeda manual 0,65-1,5 detik)
     dan ikan besar selalu dilewati x0,35 (tidak pernah memenangkan
     minigame diam-diam). Hanya berjalan saat aplikasi terbuka dan
     terlihat; offline tetap hanya penghasilan pembantu. */
  automation: {
    autoCastIntervalMs: 4000,
    autoCastIntervalFastMs: 3000, // dengan Mandor Dermaga
    autoBuyIntervalMs: 2000,
    autoBuyIntervalFastMs: 800, // dengan Mandor Dermaga
    autoPrestigeCooldownMs: 10 * 60 * 1000,
    autoPrestigeCooldownFastMs: 3 * 60 * 1000, // dengan Musim Sendiri
    autoPrestigeDefaultMinGems: 25,
    autoBuyReserveOptions: [0, 10, 25, 50] as const, // % koin disisakan
    autoBuyDefaultReservePct: 25,
  } as const,
} as const;

export type SeasonStyleId = keyof typeof G5.seasonStyles;

/* Sinergi aktif untuk satu jenis pembantu dari komposisi saat ini.
   thresholdScale < 1 dari skill Inti Samudra. */
export function synergyActiveFor(
  synergy: (typeof V1.synergies)[number],
  counts: Record<string, number>,
  thresholdScale: number = 1,
): boolean {
  const need = Math.max(1, Math.ceil(synergy.minEach * thresholdScale));
  return synergy.members.every((id) => (counts[id] ?? 0) >= need);
}

export function synergyMultFor(
  genId: string,
  counts: Record<string, number>,
  thresholdScale: number = 1,
): number {
  let mult = 1;
  for (const synergy of V1.synergies) {
    if ((synergy.members as readonly string[]).includes(genId) &&
      synergyActiveFor(synergy, counts, thresholdScale)) {
      mult *= synergy.mult;
    }
  }
  return mult;
}

/* Milestone berikutnya untuk kartu pembantu (null bila semua tercapai). */
export function nextMilestoneFor(count: number): number | null {
  for (const threshold of V1.genMilestones) {
    if (count < threshold) return threshold;
  }
  return null;
}

/* ==================================================================
   4. GILIRAN 6 — zona 9-12, rarity Ilahi/Kosmik (mesin), mutasi,
      berat/ukuran/rekor, mekanik khusus zona, pembantu tier 10-13.
      Harga/pengali zona dan tier pembantu diambil dari V1 di atas
      (zones9to16[0..3], generators10to16[0..3]) tanpa diubah.
      Gerbang Pelayaran TETAP zona >= 8 (keputusan Giliran 6):
      menaikkannya kembali ke zona 12 akan mengunci fitur yang
      sudah dibuka pemain di Giliran 5; di simulator gerbang yang
      mengikat adalah run >= 1 Sx, jadi pacing tidak berubah.
   ================================================================== */

export const G6 = {
  /* Ikan keenam (penghuni khas) tidak lagi berbagi roll rarity:
     sejak base chance per ikan (1 Jan 2027) dia punya angka
     "1 in X" sendiri di rentang rarity-nya, sedikit lebih
     langka dari ikan slot rarity yang sama di zonanya
     (zoneFishChances di atas). */

  /* Mutasi: satu mutasi per ikan (tidak menumpuk), di-roll sekali
     per tangkapan yang mendarat. Faktor eksternal (gaya Kolektor
     x2, Jejak Kabut zona 12) dibatasi x4; pity terpisah: setelah
     200 tangkapan mendarat tanpa mutasi, faktor pity naik +1 tiap
     50 tangkapan berikutnya, dibatasi x8. Total peluang mutasi
     dibatasi 60% supaya tidak pernah pasti. */
  mutationExternalCap: 4,
  mutationPityStart: 200,
  mutationPityStep: 50,
  mutationPityMaxFactor: 8,
  mutationTotalCap: 0.6,

  /* Berat = basis rarity (V1.weightBaseKg) x lognormal(sigma)
     x pengali berat mutasi, dibatasi weightCapFactor x basis x
     pengali mutasi. Panjang = basis rarity di bawah x faktor
     ukuran spesies x lognormal(lengthSigma) searah roll berat,
     x akar pengali berat mutasi. */
  lengthBaseCm: [25, 40, 70, 120, 250, 1000, 1800, 3000] as const,
  lengthSigma: 0.35,
  weightCapFactor: 6,

  /* Tangkapan sempurna: menang minigame tanpa tegangan menyentuh
     zona merah (>= 0,82) memberi faktor nilai tambahan x1,25
     (total x2,375 dari nilai dasar) dan roll mutasi kedua x2 bila
     ikan belum bermutasi. Simulator memakai EV menang biasa;
     sempurna adalah ruang skill di atasnya. */
  perfectMultFactor: 1.25,
  perfectTensionMax: 0.82,
  perfectMutationFactor: 2,

  /* Mekanik khusus zona 9-12 (bukan sekadar persen: tiap mekanik
     mengubah keputusan berkemah/pindah, timing, burst manual,
     atau berburu mutasi; semua ber-cap dan hanya berjalan dari
     tangkapan nyata, tidak dari offline):
     - Z9 Gema Gua: tangkapan mendarat beruntun di zona ini
       menumpuk Gema (maks 10), tiap tumpukan +3% nilai tangkapan
       berikutnya (maks +30%). Pindah zona / ikan besar lepas
       mengosongkan Gema.
     - Z10 Pantulan Obsidian: tiap lemparan ke-5 di zona ini
       nilainya x2,2. Penghitung terlihat; auto-cast bisa
       menghabiskan pantulan, jadi pemain memilih mematikannya
       menjelang lemparan ke-5. Ikan besar lepas menghabiskan
       pantulan itu.
     - Z11 Angin Awan: siklus 8 lemparan, 3 lemparan pertama
       "Angin Naik" bobot Epik ke atas x1,35. Jendela terlihat
       di UI; burst manual saat jendela, auto-cast membuangnya.
     - Z12 Jejak Kabut: tangkapan mendarat tanpa mutasi menumpuk
       Jejak (maks 20), tiap jejak +10% peluang mutasi (faktor
       maks x3, tetap di bawah cap eksternal x4). Dapat mutasi
       mengosongkan Jejak.
     simAvgMult = rata-rata pengali nilai tangkapan manual yang
     diasumsikan simulator untuk zona itu (pemain wajar, bukan
     timing sempurna). */
  zoneMechanics: {
    gema: { maxStacks: 10, perStack: 0.03, simAvgMult: 1.15 },
    pantulan: { every: 5, mult: 2.2, simAvgMult: 1.24 },
    anginAwan: { cycle: 8, window: 3, rareWeight: 1.35, simAvgMult: 1.09 },
    jejakKabut: { max: 20, perStack: 0.1, capFactor: 3, simAvgMult: 1.04 },
  } as const,
} as const;

/* Faktor pity mutasi dari jumlah tangkapan mendarat beruntun
   tanpa mutasi. Di bawah ambang = 1 (tidak ada bantuan). */
export function mutationPityFactorFor(pity: number): number {
  if (pity < G6.mutationPityStart) return 1;
  return Math.min(
    G6.mutationPityMaxFactor,
    1 + Math.floor((pity - G6.mutationPityStart) / G6.mutationPityStep) + 1,
  );
}

/* Peluang tiap mutasi (urutan V1.mutations) pada faktor eksternal
   dan pity tertentu. Satu roll memakai peluang kumulatif ini,
   jadi mutasi tidak pernah menumpuk. */
export function mutationChancesFor(externalFactor: number, pity: number): number[] {
  const ext = Math.min(G6.mutationExternalCap, Math.max(0, externalFactor));
  const factor = ext * mutationPityFactorFor(pity);
  const raw = V1.mutations.map((m) => m.chance * factor);
  const total = raw.reduce((a, b) => a + b, 0);
  if (total <= G6.mutationTotalCap) return raw;
  const scale = G6.mutationTotalCap / total;
  return raw.map((c) => c * scale);
}

/* Rata-rata pengali mekanik zona untuk simulator (zona 1-8 dan
   13-16 = 1; mekanik zona 13-16 belum dirancang angkanya). */
export function zoneMechanicSimMultFor(zoneNumber: number): number {
  switch (zoneNumber) {
    case 9: return G6.zoneMechanics.gema.simAvgMult;
    case 10: return G6.zoneMechanics.pantulan.simAvgMult;
    case 11: return G6.zoneMechanics.anginAwan.simAvgMult;
    case 12: return G6.zoneMechanics.jejakKabut.simAvgMult;
    case 13: return G7.zoneMechanics.surya.simAvgMult;
    case 14: return G7.zoneMechanics.cermin.simAvgMult;
    case 15: return G7.zoneMechanics.gerbang.simAvgMult;
    case 16: return G7.zoneMechanics.inti.simAvgMult;
    default: return 1;
  }
}


/* ==================================================================
   5. GILIRAN 7 — zona 13-16, 100 ikan, peralatan pilihan,
      cuaca/jam, event keputusan, bos per zona, misi harian/
      mingguan, achievement 60, cerita zona.
      Penyimpangan distribusi dari DESIGN.md awal: slot-5 zona
      13-14 adalah Ilahi dan ikan keenam zona 15-16 Kosmik supaya
      gerbang Ilahi zona 13 / Kosmik zona 15 benar-benar punya
      spesies yang bisa ditangkap di zona gerbangnya. Total rarity
      tetap persis desain (16/20/20/20/18/3/3) karena 4 ikan
      rahasia menjadi 1 Ilahi + 2 Mitos + 1 Kosmik.
   ================================================================== */

export const G7 = {
  /* Peralatan pilihan (bukan level): tiap slot satu starter gratis
     + alternatif ber-tradeoff yang dibeli sekali dan dimiliki
     selamanya (tetap melewati Musim dan Pelayaran). Upgrade lama
     tetap level kekuatan; peralatan mengubah gaya main.
     Harga (31 Des 2026 malam, permintaan Andrian): item yang
     terbuka di zona tertentu harganya DI ATAS harga buka zona itu
     dan DI BAWAH harga buka zona berikutnya — pemain main dulu di
     zona itu baru kebeli, tidak langsung kebeli pas masuk, dan
     tidak lebih mahal dari zona berikutnya. Posisi di pita itu
     diukur skala log (jarak harga zona sangat bervariasi, dari
     x1,56 zona 8->9 sampai x10.000 zona 4->5): harga =
     hargaZona x (hargaZonaBerikut / hargaZona) ^ frac.
     Joran (tangga rarity, item utama zonanya) frac terbesar,
     item tier 2 di atas tier 1 mengikuti rarity/tingkatnya.
     Joran zona 16 tidak punya zona berikutnya: target akhir
     finalRodMult x harga buka zona 16. Starter tier 0 gratis. */
  gearBandFrac: { joran: 0.3, itemTier1: 0.18, itemTier2: 0.24 } as const,
  gearFinalRodMult: 4,

  zoneMechanics: {
    /* Z13 Pasang Matahari: tangkapan mendarat menumpuk Panas
       (maks 8), tiap tumpukan +4% nilai tetapi tegangan minigame
       naik +3%/tumpukan. Ikan besar lepas/pindah zona mengosongkan.
       Keputusan: terus berkemah makin panas, atau pindah/ganti
       senar sebelum berburu ikan besar. */
    surya: { maxStacks: 8, perStack: 0.04, tensionPerStack: 0.03, simAvgMult: 1.16 },
    /* Z14 Pantulan Mutasi: sesudah tangkapan bermutasi mendarat,
       lemparan berikutnya 30% memantulkan mutasi yang sama
       (pasti bermutasi jenis itu), lalu pantulan habis. */
    cermin: { reflectChance: 0.3, simAvgMult: 1.05 },
    /* Z15 Gerbang Bergilir: siklus 6 lemparan — 2 Rarity Naik
       (bobot Epik+ x1,4), 2 Mutasi Naik (peluang x2), 2 Nilai
       Naik (nilai x1,35, tegangan +15%). Jendela terlihat. */
    gerbang: {
      cycle: 6, rareWeight: 1.4, mutationFactor: 2,
      valueMult: 1.35, tensionFactor: 1.15, simAvgMult: 1.14,
    },
    /* Z16 Inti Berdenyut: menang minigame menumpuk Denyut
       (maks 5), tiap tumpukan +8% nilai tangkapan. Ikan besar
       lepas mengosongkan; auto-cast (dilewati) tidak menumpuk. */
    inti: { maxStacks: 5, perStack: 0.08, simAvgMult: 1.18 },
  } as const,

  /* Cuaca berganti tiap 2 jam UTC dari hash slot (deterministik,
     ramalan bisa ditampilkan), fase jam dari jam lokal perangkat.
     Efek rata-rata kecil; tidak ada jam wajib karena cuaca buruk
     pun memberi keuntungan lain (badai = mutasi naik). */
  weather: {
    slotSec: 2 * 3600,
    unlockZone: 2,
    simAvgMult: 1.06,
    effects: {
      cerah: { rareWeight: 1, mutation: 1, tension: 1, golden: 1, value: 1 },
      hujan: { rareWeight: 1.25, mutation: 1.1, tension: 1.05, golden: 0.9, value: 1 },
      badai: { rareWeight: 1.1, mutation: 1.6, tension: 1.18, golden: 0.7, value: 1.05 },
      kabut: { rareWeight: 1.35, mutation: 0.9, tension: 0.95, golden: 0.6, value: 1 },
      aurora: { rareWeight: 1.8, mutation: 1.3, tension: 1, golden: 1.2, value: 1 },
    },
    /* Fase jam lokal: malam rarity atas naik, pagi Ikan Emas
       lebih sering, senja mutasi naik sedikit. */
    phases: {
      pagi: { rareWeight: 0.95, mutation: 1, golden: 1.3, value: 1 },
      siang: { rareWeight: 1, mutation: 1, golden: 1, value: 1.03 },
      senja: { rareWeight: 1.1, mutation: 1.25, golden: 1, value: 1 },
      malam: { rareWeight: 1.3, mutation: 1.1, golden: 0.8, value: 1 },
    },
  } as const,

  /* Event keputusan: tawaran muncul per slot 30 menit (hash
     deterministik, reload tidak mengocok ulang), berlaku 10 menit
     untuk dipilih, buff 15 menit, cooldown 45 menit sesudah
     pilihan/penolakan. Hadiah koin langsung dibatasi fraksi
     lifetime supaya memajukan jam tidak jadi mesin koin. */
  event: {
    unlockZone: 5,
    slotSec: 30 * 60,
    offerChance: 0.55,
    offerWindowSec: 10 * 60,
    buffSec: 15 * 60,
    cooldownSec: 45 * 60,
    coinCapFracLifetime: 0.004,
    simAvgMult: 1.04,
  } as const,

  /* Bos per zona: 3 fase minigame, menang = hadiah 0,65 jam cps
     dibatasi 4% lifetime (+permata pertama kali per kelompok
     zona), sekali menang per zona per hari. Hadiah bos kedua
     dan seterusnya pada hari yang sama menyusut dengan faktor
     1/(1+0,75 x kemenangan bos lain hari itu), supaya 16 bos
     tidak menjadi 16x hadiah penuh. Gagal/mundur: tanpa
     kehilangan koin, coba lagi sesudah 1 jam. Auto-cast tidak
     pernah memulai atau menyelesaikan bos. */
  boss: {
    hoursCps: 0.65,
    capFracLifetime: 0.04,
    dailyDiminishingPerWin: 0.75,
    failCooldownSec: 3600,
    firstWinGemsByGroup: [2, 4, 8, 14] as const,
    simWinRate: 0.8,
  } as const,

  /* Misi harian 3 + mingguan 2 (desain awal mingguan 1; dua
     memberi pilihan target tanpa memaksa). Hadiah koin dihitung
     saat periode dibuat dari cps/avg tangkapan dan dibatasi
     fraksi lifetime. Reset tengah malam lokal (harian) dan
     Senin lokal (mingguan); jam mundur tidak mereset periode. */
  missions: {
    unlockZone: 2,
    dailyCount: 3,
    weeklyCount: 2,
    dailyHoursCpsEach: 0.15,
    weeklyHoursCpsEach: 0.6,
    coinCapFracLifetime: 0.01,
    simCompletion: 0.8,
  } as const,

  /* Ikan Forgotten (dulu Ikan Rahasia Legenda, kartu hitam-abu):
     syarat berlapis yang jauh lebih sulit, progresnya terlihat
     per bagian di Koleksi. Semua syarat utama terpenuhi =
     lemparan penjamin berikutnya sesuai petunjuknya (zona/
     cuaca/fase jam) PASTI ikan Forgotten itu (minigame tetap
     dimainkan; lepas tidak menghabiskan kesempatan, dilewati
     tetap mendarat). Progres lama tetap dihitung (penghitung
     Aurora, kemenangan bos, rekor mutasi, Pelayaran), tetapi
     flag siap dari syarat lama yang lebih gampang tidak lagi
     membuka penjaminnya. */
  /* Achievement Giliran 7: 41 baru, total 402 permata sekali
     klaim (jadwal V1.achievementGemSchedule), di atas 69 permata
     19 misi lama. Sekali klaim per id, progres retroaktif dari
     statistik/koleksi yang sudah ada sejauh datanya tersedia. */
  achievementGems: {
    catch50000: 8, crit1000: 6, species25: 3, species50: 6,
    species80: 12, species100: 40, ilahi1: 8, kosmik1: 24, iconic1: 50,
    mutasi10: 3, mutasi100: 9, albino1: 2, emasMutasi1: 3,
    kristal1: 5, raksasa1: 7, rekor100: 4, rekor1000: 9,
    zone12: 7, zone16: 30, gen500: 7, milestone200: 5,
    sinergi3: 5, reel100: 5, perfect25: 7, bos1: 3,
    bos8: 8, bos16: 30, gear3: 3, gear12: 9,
    event5: 3, harian20: 5, cerita8: 3, cerita16: 7,
    prestige10: 9, pelayaran1: 8, pelayaran2: 24, golden50: 6,
    mythic100: 8, earnSp: 7, earnNo: 12, earnDc: 36,
    casts20000: 6,
  } as const,

  secret: {
    /* Forgotten fish (outside the RNG pool, guaranteed cast
       in their home zone): Aetherial Relic Zone 10, Chrono
       Leviathan Zone 12, Solaris Sovereign Zone 14,
       Singularity Remnant Zone 16. */
    /* Aetherial Relic: 25 Epic+ during Aurora in Zone 10+
       + Zone 10 boss; guaranteed cast Zone 10 during Aurora. */
    auroraEpicNeeded: 25,
    /* Chrono Leviathan: bosses in 10 different zones
       including Zone 10, 11 and 12; guaranteed cast Zone 12. */
    bossDistinctNeeded: 10,
    chronoBossNeeded: 3,
    /* Solaris Sovereign: each mutation at least 5 times;
       guaranteed cast at night in Zone 14. */
    mutationEachNeeded: 5,
    /* Singularity Remnant: second Voyage + all Zone 13-16
       bosses; guaranteed cast at night in Zone 16. */
    lateBossNeeded: 4,
    pelayaranNeeded: 2,
  } as const,
} as const;

/* ==================================================================
   6. GILIRAN 8 — pet, akuarium, masak, pasar.
   Angka dasar fasilitas diambil dari desain V1 di atas (pet zona 4,
   akuarium zona 3, masak zona 6, pasar zona 7; biaya/level/cap
   sama). Bagian ini menambahkan aturan yang membuat keempatnya
   keputusan nyata: keranjang spesimen (ikan yang disimpan tidak
   menghasilkan koin), peran pet yang berbeda, bonus set akuarium
   di dalam cap lama, buff masak berdurasi dengan cap harian, dan
   pasar berindeks harga dengan spread + cap turnover.
   Penyimpangan dari model bayangan Giliran 7 dicatat di DESIGN.md
   §14 dan dimodelkan ulang di sim/v1-sim.ts.
   ================================================================== */

export const G8 = {
  /* Keranjang spesimen: tangkapan yang disimpan TIDAK memberi koin
     (nilai koin yang dilepas tercatat sebagai nilai dasar spesimen).
     Koleksi/rekor tetap tercatat sebagai riwayat tangkapan; spesimen
     adalah wujud fisiknya yang hanya bisa dipakai satu kali
     (dipajang, dimasak, atau dijual). */
  basketCap: 60,

  pet: {
    unlockZone: V1.pet.unlockZone,
    baseCost: V1.pet.baseCost,
    growth: V1.pet.growth,
    maxLevel: V1.pet.maxLevel,
    /* Adopsi pet kedua/ketiga lebih mahal: baseCost x faktor ini
       pangkat jumlah pet yang sudah dimiliki. */
    adoptExtraFactor: 4,
    /* XP ikatan: tangkapan pet +1, menang minigame +2, makanan
       pet +25. XP memberi diskon biaya naik level sampai 50%
       (ambang level x xpPerLevel), bukan gerbang keras. */
    xpPerLevel: 20,
    xpMaxDiscount: 0.5,
    foodXp: 25,
    roles: {
      kucing: {
        idlePerLevel: 0.002, catchValueFactor: 1.35, intervalSec: 16,
        goldenChancePerLevel: 0.01, goldenChanceCap: 0.35,
        offlineFactor: 0.2,
      },
      camar: {
        idlePerLevel: 0.003, catchValueFactor: 0.75, intervalSec: 18,
        goldenChancePerLevel: V1.pet.goldenChancePerLevel,
        goldenChanceCap: 0.6, offlineFactor: 0.2,
      },
      anjing: {
        idlePerLevel: 0.004, catchValueFactor: 1, intervalSec: 22,
        goldenChancePerLevel: 0.008, goldenChanceCap: 0.3,
        offlineFactor: 0.45,
      },
    },
    /* Tonggak perilaku (bukan cuma angka): efeknya di
       engine/systemEconomy.ts + engine/economy.ts. */
    milestones: [5, 10, 20, 30] as const,
  },

  aquarium: {
    unlockZone: V1.aquarium.unlockZone,
    baseCost: V1.aquarium.baseCost,
    growth: V1.aquarium.growth,
    maxLevel: V1.aquarium.maxLevel,
    /* Slot = 2 + 2/level (level 1 = 4 slot, level 12 = 26 slot).
       Perbaikan balancing: bonus dasar +0,5%/slot terisi
       (cap 7%) + bonus set (cap 5%) = total cap 12%. Akuarium
       mempercepat, bukan lagi pengali wajib. */
    slotsBase: 2,
    slotsPerLevel: V1.aquarium.slotsPerLevel,
    perSlot: V1.aquarium.perSlot,
    slotBonusCap: 0.07,
    setBonusCap: 0.05,
    totalCap: V1.aquarium.cap,
    /* Bonus tiap set (fraksi); jumlah semua set 7,5% sebelum cap. */
    setBonuses: {
      "empat-perairan": 0.012,
      "spektrum-rarity": 0.015,
      "empat-mutasi": 0.018,
      "keluarga-zona": 0.009,
      "koleksi-khas": 0.012,
      "ruang-rekor": 0.009,
    },
  },

  cooking: {
    unlockZone: V1.cooking.unlockZone,
    baseCost: V1.cooking.baseCost,
    growth: V1.cooking.growth,
    maxLevel: V1.cooking.maxLevel,
    buffPerLevel: V1.cooking.buffPerLevel,
    /* Durasi buff 2 jam (desain awal 30 menit): profil santai main
       3x15 menit, jadi buff 30 menit hampir tidak pernah menutup
       sesi berikutnya dan tidak layak mengorbankan ikan. Cap:
       maks 3x masak/hari, maks 3x pakai hidangan/hari, satu buff
       per kategori (memakai lagi memperpanjang, tidak menumpuk
       besarnya), durasi total per kategori maks 4 jam. */
    buffSec: 2 * 3600,
    buffMaxSec: 4 * 3600,
    maxCookPerDay: V1.cooking.maxPerDay,
    maxUsePerDay: 3,
    dishCap: 12,
    queueSlots: 1,
  },

  market: {
    unlockZone: V1.market.unlockZone,
    baseCost: V1.market.baseCost,
    growth: V1.market.growth,
    maxLevel: V1.market.maxLevel,
    indexMin: V1.market.indexMin,
    indexMax: V1.market.indexMax,
    /* Harga berganti tiap 6 jam (slot UTC deterministik, riwayat
       8 slot = 48 jam ditampilkan). Beli di harga ask (indeks
       x1,03), jual di bid (indeks x0,97) minus biaya 1%: loop
       beli-jual seketika selalu rugi ~7%. */
    slotSec: 6 * 3600,
    spread: 0.03,
    sellFee: 0.01,
    historySlots: 8,
    /* Cap turnover harian (beli + jual + jual spesimen) =
       0,3 jam cps x (1 + 0,5x(level-1)). Posisi maks 3x cap
       harian saat membeli.
       Cap dihitung dari cps saat ini, jadi posisi besar dari musim
       lama tidak bisa dicairkan sekaligus sesudah prestige. */
    capacityHoursCps: V1.market.capacityHoursCps,
    capacityPerLevel: V1.market.capacityPerLevel,
    positionCapFactor: 3,
    /* Satu unit Kontrak Kotak Ikan = nilai acuan ini pada indeks 1. */
    unitReferenceCoins: 1000000,
  },
} as const;

export type PetRoleId = keyof typeof G8.pet.roles;

/* Hash deterministik untuk indeks harga pasar (splitmix32). */
function marketHash(slot: number, stream: number): number {
  let h = (Math.imul(slot | 0, 0x9e3779b1) +
    Math.imul((stream + 101) | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h / 4294967296;
}

/* Indeks harga satu aliran (0 = campuran, 1-7 = rarity) pada satu
   slot 6 jam. Gelombang lambat + derau hash, dibatasi 0,70-1,60.
   Deterministik: reload tidak mengocok ulang, semua pemain melihat
   harga yang sama pada slot yang sama, dan riwayat bisa dihitung
   mundur tanpa menyimpan apa pun. */
export function marketIndexFor(slot: number, stream: number): number {
  const phase = stream * 1.37;
  const raw = 1.08 +
    0.24 * Math.sin(slot / 2.9 + phase) +
    0.13 * Math.sin(slot / 7.3 + phase * 2.1) +
    (marketHash(slot, stream) - 0.5) * 0.16;
  return Math.min(G8.market.indexMax, Math.max(G8.market.indexMin, raw));
}

export const marketSlotAt = (nowMs: number): number =>
  Math.floor(nowMs / (G8.market.slotSec * 1000));

export const marketAskFor = (index: number): number =>
  index * (1 + G8.market.spread);
export const marketBidFor = (index: number): number =>
  index * (1 - G8.market.spread) * (1 - G8.market.sellFee);

/* Slot akuarium pada level tertentu (0 = belum dibangun). */
export const aquariumSlotsFor = (level: number): number =>
  level <= 0 ? 0 : G8.aquarium.slotsBase + G8.aquarium.slotsPerLevel * level;

/* Cap turnover pasar harian dari cps dan level pasar saat ini. */
export const marketTurnoverCapFor = (cps: number, level: number): number =>
  level <= 0 ? 0
    : G8.market.capacityHoursCps * 3600 * Math.max(0, cps) *
      (1 + G8.market.capacityPerLevel * (level - 1));

/* Bonus manual satu lemparan dari cps saat ini. sourceFactor
   membedakan tangan pemain (1) dari auto-cast (0,35). */
export const manualBonusFor = (cps: number, sourceFactor: number = 1): number =>
  V1.manualCpsFrac * Math.max(0, cps) * sourceFactor;

/* Faktor susut hadiah bos sesudah kemenangan bos lain hari itu. */
export const bossDailyFactorFor = (otherWinsToday: number): number =>
  1 / (1 + G7.boss.dailyDiminishingPerWin * Math.max(0, otherWinsToday));

/* ==================================================================
   7. GILIRAN F (Versi 2) — keputusan & keahlian saat mancing:
      bidik tahan-lepas, pilihan umpan untung-rugi, jendela
      sambaran + rentetan sempurna ber-cap.
      Semua angka ekonomi fitur ini ada di sini; nama/deskripsi
      tampil ada di data/baits.ts, gerak murni di
      engine/skillCast.ts.
      Prinsip anti-hukuman: ketuk biasa = perilaku lama persis
      (pengali 1), meleset bidik/sambaran tidak pernah di bawah
      1, ikan biasa tidak hilang karena jendela terlewat, umpan
      dasar gratis tanpa stok selalu tersedia, auto-cast tidak
      pernah mendapat bonus bidik/sempurna (umpan pilihan tetap
      berlaku karena itu keputusan pemain, bukan keahlian sesaat).
   ================================================================== */

export const GF = {
  /* Umpan pilihan: tanpa stok/biaya (tidak ada yang terkunci),
     pilihan tersimpan di save dan bertahan melewati prestige.
     Tidak ada umpan selalu terbaik:
     - dasar : seimbang, patokan perilaku lama.
     - kilat : siklus lempar lebih cepat, tetapi sebagian besar
       kecepatannya terikat lemparan terbimbing: ketuk biasa/
       spam/auto-cast hanya mendapat castFactor kecilnya,
       sedangkan bidik dekat/tepat memicu guidedCastFactor
       (luncuran Kilat) sehingga totalnya jauh lebih singkat.
       Bobot Epik ke atas + mutasi turun (nilai ikan per
       lemparan turun, kalah di awal saat nilai ikan dominan;
       unggul di akhir bagi pemain yang membidik, saat bonus
       manual cps dominan). Tanpa bidik, Kilat bukan jalan
       pintas: spam ketuk dengan umpan statis terbaik tetap
       harus >=35% lebih lambat ke Dc daripada aktif terampil
       (dinilai simulator untuk keempat umpan statis).
     - aroma : bobot Epik ke atas + mutasi naik (nilai ikan per
       lemparan naik, unggul berburu langka di awal), tetapi
       siklus lempar lebih lambat (bonus manual per waktu turun).
     - tenang: bidik + jendela sambaran jauh lebih longgar
       (aksesibilitas/motorik), tetapi nilai ikan sedikit turun
       dan rarity atas sedikit turun. */
  baits: {
    dasar: {
      castFactor: 1, guidedCastFactor: 1,
      rareWeight: 1, mutation: 1, value: 1,
      aimSweepFactor: 1, aimZoneFactor: 1, biteWindowFactor: 1,
    },
    kilat: {
      /* Ketuk biasa hanya 1% lebih singkat; bidik dekat/tepat
         mengalikan 0,74 lagi (total 0,733 dari dasar) sebelum
         faktor siklus bidik tepat/dekat itu sendiri. Penalti
         rarity sengaja tidak terlalu dalam: rarity atas yang
         jauh lebih jarang justru menguntungkan pengetuk spam
         yang selalu melewati minigame ikan besar (x0,35),
         karena bonus manualnya ikut terpotong di ikan besar. */
      castFactor: 0.99, guidedCastFactor: 0.74,
      rareWeight: 0.85, mutation: 0.88, value: 0.93,
      aimSweepFactor: 0.9, aimZoneFactor: 0.9, biteWindowFactor: 0.9,
    },
    aroma: {
      castFactor: 1.25, guidedCastFactor: 1,
      rareWeight: 1.6, mutation: 1.3, value: 1,
      aimSweepFactor: 1, aimZoneFactor: 1, biteWindowFactor: 1,
    },
    tenang: {
      castFactor: 1.05, guidedCastFactor: 1,
      rareWeight: 0.9, mutation: 1, value: 0.92,
      aimSweepFactor: 1.45, aimZoneFactor: 1.6, biteWindowFactor: 1.6,
    },
  },

  /* Bidik tahan-lepas: tahan tombol, penanda menyapu air,
     lepas saat penanda pas di bayangan ikan sasaran.
     Tahan di bawah ambang = ketuk biasa (tanpa bonus bidik,
     tanpa hukuman). Jarak penanda-bayangan dalam persen lebar
     adegan menentukan tingkat. Gerak dikurangi: sapuan +
     bayangan lebih lambat dan zona tepat/dekat lebih lebar. */
  aim: {
    holdThresholdMs: 220,
    sweepMs: 1100,
    targetPeriodMs: 5200,
    targetCenterPct: 52,
    targetAmplitudePct: 30,
    markerMinPct: 14,
    markerMaxPct: 90,
    tepatDistancePct: 6,
    dekatDistancePct: 14,
    tepatMult: 2.1,
    dekatMult: 1.3,
    /* Umpan mendarat pas di depan ikan: sambaran datang lebih
       cepat, jadi siklus lemparan itu lebih singkat. */
    tepatCastFactor: 0.8,
    dekatCastFactor: 0.92,
    reducedSweepFactor: 1.5,
    reducedTargetPeriodFactor: 1.8,
    reducedZoneFactor: 1.5,
  },

  /* Jendela sambaran: lingkaran menyusut ke pelampung selama
     tahap mendekat; satu ketukan pertama sejak mendekat dinilai
     dari selisih waktunya ke momen menyambar. Sempurna memberi
     pengali + bonus rentetan (cap), bagus pengali kecil dan
     rentetan putus, meleset/tidak mengetuk = nilai biasa dan
     rentetan putus (ikan tidak hilang). Rentetan hanya naik
     lewat sempurna beruntun; auto-cast, prestige, dan ikan
     besar lepas memutusnya. */
  bite: {
    perfectWindowMs: 150,
    goodWindowMs: 330,
    perfectMult: 1.4,
    goodMult: 1.08,
    streakCap: 10,
    streakPerLevel: 0.03,
    reducedWindowFactor: 1.6,
  },
} as const;

export type BaitId = keyof typeof GF.baits;
export const BAIT_IDS = Object.keys(GF.baits) as BaitId[];
export const isBaitId = (v: unknown): v is BaitId =>
  typeof v === "string" && (BAIT_IDS as string[]).includes(v);

export type AimGrade = "biasa" | "tepat" | "dekat" | "meleset";
export type BiteGrade = "sempurna" | "bagus" | "meleset" | "lewat";

/* Pengali bidik satu tingkat (biasa/meleset = 1, tidak menghukum). */
export const aimCastFactorFor = (grade: AimGrade): number =>
  grade === "tepat" ? GF.aim.tepatCastFactor
  : grade === "dekat" ? GF.aim.dekatCastFactor : 1;

export const aimMultFor = (grade: AimGrade): number =>
  grade === "tepat" ? GF.aim.tepatMult
  : grade === "dekat" ? GF.aim.dekatMult : 1;

/* Faktor siklus tambahan umpan untuk lemparan terbimbing:
   hanya bidik dekat/tepat yang memicunya (Kilat). Ketuk biasa,
   bidik meleset, dan auto-cast tidak pernah mendapatkannya,
   jadi memilih Kilat sekali lalu spam tidak memanen kecepatan
   penuhnya. */
export const baitGuidedCastFactorFor = (
  baitId: BaitId, grade: AimGrade,
): number =>
  grade === "tepat" || grade === "dekat"
    ? GF.baits[baitId].guidedCastFactor : 1;

/* Tingkat bidik dari jarak penanda ke bayangan (% lebar adegan). */
export function aimGradeFor(
  distancePct: number, baitId: BaitId, reducedMotion: boolean,
): AimGrade {
  const zone = GF.baits[baitId].aimZoneFactor *
    (reducedMotion ? GF.aim.reducedZoneFactor : 1);
  const d = Math.abs(distancePct);
  if (d <= GF.aim.tepatDistancePct * zone) return "tepat";
  if (d <= GF.aim.dekatDistancePct * zone) return "dekat";
  return "meleset";
}

/* Pengali sambaran sempurna pada rentetan SEBELUM lemparan ini
   (rentetan dibatasi cap; bonus maks 1,40 x 1,30 = 1,82). */
export const perfectMultForStreak = (streakBefore: number): number =>
  GF.bite.perfectMult *
  (1 + Math.min(GF.bite.streakCap, Math.max(0, Math.floor(streakBefore))) *
    GF.bite.streakPerLevel);

export const biteMultFor = (grade: BiteGrade, streakBefore: number): number =>
  grade === "sempurna" ? perfectMultForStreak(streakBefore)
  : grade === "bagus" ? GF.bite.goodMult : 1;

/* Tingkat sambaran dari selisih ketukan ke momen menyambar (ms,
   negatif = terlalu awal). */
export function biteGradeFor(
  dtMs: number, baitId: BaitId, reducedMotion: boolean,
): BiteGrade {
  const factor = GF.baits[baitId].biteWindowFactor *
    (reducedMotion ? GF.bite.reducedWindowFactor : 1);
  const d = Math.abs(dtMs);
  if (d <= GF.bite.perfectWindowMs * factor) return "sempurna";
  if (d <= GF.bite.goodWindowMs * factor) return "bagus";
  return "meleset";
}

/* Rentetan sesudah satu lemparan manual selesai: hanya sempurna
   yang menaikkan (ber-cap); selain itu putus ke 0. */
export const streakAfterBite = (streakBefore: number, grade: BiteGrade): number =>
  grade === "sempurna"
    ? Math.min(GF.bite.streakCap, Math.max(0, Math.floor(streakBefore)) + 1)
    : 0;

/* Nilai harapan (EV) pengali keahlian satu lemparan manual untuk
   simulator: peluang bidik/sambaran persona dinyatakan eksplisit
   di sim/v1-sim.ts (tidak pernah 100% sempurna). Umpan tenang/
   kilat menggeser peluang tepat/sempurna searah lebar zonanya
   (akar faktor, dibatasi), supaya pilihan umpan di simulator
   memakai angka yang sama dengan game. Rentetan sebelum
   lemparan berdistribusi geometrik dari peluang sempurna. */
export type SkillRates = {
  aimAttemptRate: number;
  aimTepatRate: number; // dari percobaan bidik
  aimDekatRate: number; // dari percobaan bidik
  bitePerfectRate: number; // dari semua lemparan manual
  biteGoodRate: number;
};

export function skillEvFor(baitId: BaitId, rates: SkillRates): number {
  const bait = GF.baits[baitId];
  const tepat = Math.min(0.92, rates.aimTepatRate * Math.sqrt(bait.aimZoneFactor));
  const dekat = Math.min(1 - tepat, rates.aimDekatRate);
  const aimEv = 1 - rates.aimAttemptRate + rates.aimAttemptRate *
    (tepat * GF.aim.tepatMult + dekat * GF.aim.dekatMult +
      Math.max(0, 1 - tepat - dekat) * 1);
  const pPerfect = Math.min(0.85,
    rates.bitePerfectRate * Math.sqrt(bait.biteWindowFactor));
  const pGood = Math.min(1 - pPerfect, rates.biteGoodRate);
  let streakBonusEv = 0;
  for (let k = 0; k <= GF.bite.streakCap; k++) {
    const pStreak = k < GF.bite.streakCap
      ? (1 - pPerfect) * Math.pow(pPerfect, k)
      : Math.pow(pPerfect, GF.bite.streakCap);
    streakBonusEv += pStreak * (1 + k * GF.bite.streakPerLevel);
  }
  const biteEv = pPerfect * GF.bite.perfectMult * streakBonusEv +
    pGood * GF.bite.goodMult + Math.max(0, 1 - pPerfect - pGood) * 1;
  return aimEv * biteEv;
}

/* Nilai harapan faktor siklus terbimbing umpan untuk simulator:
   peluang lemparan persona berakhir bidik dekat/tepat (peluang
   tepat digeser lebar zona umpan sama seperti skillEvFor)
   mengalikan guidedCastFactor; sisanya faktor 1. Persona tanpa
   bidik (auto-clicker spam) selalu tepat 1. */
export function baitGuidedEvFactorFor(
  baitId: BaitId, rates: SkillRates,
): number {
  const bait = GF.baits[baitId];
  const tepat = Math.min(0.92, rates.aimTepatRate * Math.sqrt(bait.aimZoneFactor));
  const dekat = Math.min(1 - tepat, rates.aimDekatRate);
  const guidedRate = rates.aimAttemptRate * (tepat + dekat);
  return 1 - guidedRate + guidedRate * bait.guidedCastFactor;
}

/* ==================================================================
   8. GILIRAN H — kontrak mingguan + ekspedisi endgame.
   Kontrak mingguan adalah misi mingguan G7 yang diperkeras:
   - yang belum terklaim saat minggu berganti pindah ke daftar
     tertunda (carryover) dan tetap bisa diselesaikan/diklaim;
     tidak ada progres yang hilang diam-diam dan tidak ada
     hukuman absen (kontrak baru hanya dibuat saat bermain).
   - daftar tertunda dibatasi supaya absen lama tidak menumpuk
     hadiah tanpa batas: yang sudah selesai tidak pernah dibuang,
     yang belum selesai tertua dibuang bila melebihi cap (aturan
     ini tertulis di UI).
   - target mingguan diskalakan tahap pemain (zona terbuka) dan
     metrik keadaan (spesies/peralatan) memakai target tambahan
     dari keadaan sekarang, bukan angka mutlak yang bisa sudah
     terpenuhi gratis atau mustahil di akhir.
   Ekspedisi: endgame sesudah zona 16 terbuka (permanen, tidak
   terkunci lagi oleh prestige). Satu perjalanan 6 langkah
   bercabang dengan bekal terbatas; hadiah koin satu perjalanan
   dibatasi fraksi lifetime dan menyusut sesudah perjalanan
   penuh harian, jadi mengulanginya tidak merusak ekonomi.
   Gagal tetap membawa pulang sebagian hasil + ikan ekspedisi;
   progres utama tidak pernah berkurang. */
export const GH = {
  contracts: {
    /* Maks entri tertunda yang belum selesai; yang selesai
       selalu dipertahankan sampai diklaim. */
    carryoverCap: 6,
    /* Skala target mingguan menurut zona terbuka saat kontrak
       dibuat: [zona minimum, pengali target]. */
    weeklyStageScale: [
      [13, 1.25], [9, 1], [5, 0.75], [1, 0.5],
    ] as readonly (readonly [number, number])[],
    /* Tambahan target metrik keadaan dari nilai sekarang. */
    absoluteIncrement: {
      species: { daily: 1, weekly: 3 },
      gearOwned: { daily: 1, weekly: 2 },
    } as const,
  },
  expedition: {
    unlockZone: 16,
    steps: 6,
    startBekal: 6,
    supplyPicks: 2,
    /* Cap hadiah koin satu perjalanan = fraksi lifetime saat
       berangkat (dan dicek ulang saat pulang). */
    capFracLifetime: 0.006,
    /* Perjalanan penuh per hari (jam server); sesudahnya hadiah
       menyusut faktor ini per perjalanan tambahan. */
    fullRunsPerDay: 2,
    diminishingPerExtraRun: 0.4,
    /* Gagal di tengah: fraksi hasil yang tetap dibawa pulang.
       Mundur sukarela membawa pulang semuanya. */
    failKeepFrac: 0.5,
    /* Bonus hasil menyelesaikan langkah terakhir. */
    finishBonusFracOfCap: 0.15,
    /* Rata-rata hasil satu perjalanan persona simulator sebagai
       fraksi cap (rute seimbang, keputusan wajar). */
    simHaulFracOfCap: 0.65,
    routes: {
      tenang: { haulMult: 0.8, riskMult: 0.6, fishChanceMult: 0.8 },
      karang: { haulMult: 1, riskMult: 1, fishChanceMult: 1.15 },
      palung: { haulMult: 1.35, riskMult: 1.5, fishChanceMult: 1.3 },
    },
    baits: {
      dasar: { haulMult: 1, riskMult: 1, fishChanceMult: 1 },
      kilat: { haulMult: 1.12, riskMult: 1.1, fishChanceMult: 0.8 },
      aroma: { haulMult: 0.95, riskMult: 1, fishChanceMult: 1.5 },
      tenang: { haulMult: 0.95, riskMult: 0.65, fishChanceMult: 1 },
    },
    supplies: {
      "umpan-wangi": { fishChanceMult: 1.6 },
      "lampu-palung": { haulMult: 1.2 },
      "kotak-bekal": { bonusBekal: 2, haulMult: 0.9 },
      "senar-baja": { riskMult: 0.5 },
    },
    /* Hasil dasar tiap simpul sebagai fraksi cap perjalanan,
       sebelum pengali rute/umpan/perlengkapan/kondisi mingguan. */
    nodes: {
      mancing: { hatiHatiFrac: 0.1, jauhFrac: 0.22, jauhBekalRisk: 0.35 },
      arus: { terjangFrac: 0.18, terjangBekalRisk: 0.45, putarFrac: 0.07 },
      karang: { selamFrac: 0.12, selamFishChance: 0.55, permukaanFrac: 0.08 },
      istirahat: { bekalGain: 2, mancingFrac: 0.05 },
      pusaran: {
        masukFrac: 0.3, masukFailChance: 0.4,
        masukFailBekalLoss: 2, masukFailHaulLossFrac: 0.25,
        pinggirFrac: 0.09, pinggirFishChance: 0.25,
      },
    },
    /* Kondisi mingguan bergilir: satu rute diuntungkan. */
    weeklyRouteBonusMult: 1.25,
  },
} as const;

export type ExpeditionRouteId = keyof typeof GH.expedition.routes;
export type ExpeditionSupplyId = keyof typeof GH.expedition.supplies;

/* Skala target kontrak mingguan untuk tahap pemain. */
export function contractWeeklyScaleFor(unlockedZones: number): number {
  for (const [minZone, scale] of GH.contracts.weeklyStageScale) {
    if (unlockedZones >= minZone) return scale;
  }
  return 0.5;
}

/* Faktor hadiah ekspedisi menurut perjalanan yang sudah
   dimulai hari ini (jam server): penuh dulu, lalu menyusut. */
export const expeditionDayFactorFor = (runsStartedToday: number): number =>
  runsStartedToday < GH.expedition.fullRunsPerDay
    ? 1
    : Math.pow(
        GH.expedition.diminishingPerExtraRun,
        runsStartedToday - GH.expedition.fullRunsPerDay + 1,
      );
