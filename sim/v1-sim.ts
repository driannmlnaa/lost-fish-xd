/* Simulator balancing VERSI 1 (Giliran 4) — TERPISAH dari build pemain.
   Memakai balance.ts ASLI yang sama dengan game (bagian LIVE untuk
   sistem yang sudah ada + bagian V1 untuk sistem yang dirancang di
   DESIGN.md tapi belum dibangun). Tidak diimpor client; tidak ada
   tombol/URL debug di game pemain.

   Jalankan:
     bun sim/v1-sim.ts                 laporan lengkap 3 profil + sensitivitas
     bun sim/v1-sim.ts --debug-speed=20  mode debug percepatan waktu
                                         (langkah simulasi diperbesar;
                                         hasil kasar, hanya pengetesan)
     bun sim/v1-sim.ts --json          ringkasan JSON
     bun sim/v1-sim.ts --profiles=santai,tanpaMinigame
                                         hanya profil itu (tanpa
                                         sensitivitas), buat tuning

   Asumsi dinyatakan eksplisit:
   - Santai: 3 sesi x 15 menit/hari (07/13/20), mancing manual 70%
     waktu sesi, Ikan Emas tertangkap 85%, minigame dimainkan 80%
     ikan besar dengan menang 80%, offline antar sesi dibatasi
     12 jam/jeda pada offlineRate live (dasar 4% + Lampu, cap
     12-15% dengan skill; simulator mengasumsikan rata-rata
     +1,5 poin skill sesudah Musim pertama dan +2 poin peralatan
     perahu tingkat akhir, tetap di bawah cap Gudang Dingin).
   - Aktif: main terus-menerus, mancing 85%, Ikan Emas 95%,
     minigame dimainkan 90% menang 85%, tanpa offline.
   - Idle: 1 sesi 10 menit/hari (20.00), mancing 50%, Ikan Emas 70%,
     minigame dimainkan 50% menang 70%, offline dibatasi 12 jam.
   - Tanpa minigame: sama seperti santai, ikan besar selalu
     dilewati. Offline jarang: 1 sesi 15 menit/hari, selebihnya
     sama seperti santai.
   - Auto-clicker (pembanding): lemparan spam 24 jam pada jeda
     minimum game, minigame selalu dilewati, pembelian greedy tiap
     langkah. Membuktikan spam manual bukan cara terbaik.
   - Strategi beli greedy ROI (delta penghasilan efektif per koin)
     untuk pembantu/upgrade/peralatan/pet/akuarium/masak/pasar;
     zona dibeli duluan bila terjangkau dan ditabung sejak koin
     >= 5% harga zona (pembelian kecil < 12% harga zona tetap boleh).
   - Prestige Musim: gain >= 25 permata, zona >= 5, pengali naik
     >= 25%, maks 1x/2 hari santai (aktif 1x/6 jam); saat zona >= 9
     pemain menunda prestige kecuali gain >= 120 (sedang mendorong
     zona baru). Pelayaran: mutiara gain >= 3 dan pengali mutiara
     baru menutup kehilangan pengali permata x1,3, maks 1x/3 hari.
   - Bos 1x/hari menang 80%, misi harian/mingguan selesai 80%,
     pasar dijual pada indeks rata-rata wajar 1,08 (bukan timing
     sempurna), cuaca/event memakai rata-rata tertimbang di
     balance.ts, masak menutup 35% waktu efektif.
   - Achievement: 19 live didekati dari metriknya + jadwal permata
     41 achievement baru di balance.ts; diklaim otomatis.
   - Giliran 5: milestone pembantu 10/25/50/100/200 x1,38 dan
     sinergi komposisi x1,28 dimodelkan persis dari balance.ts
     (greedy ROI melihat delta sinergi/milestone). Gerbang
     Pelayaran zona >= 8 (bukan 12) karena zona 9-16 belum ada;
     ambang run 1e21 tetap. Auto-cast diasumsikan terbuka setelah
     Musim pertama (skill Lempar Otomatis) dan mengisi waktu sesi
     yang tidak dipakai mancing manual: 1 lemparan/4 detik, ikan
     besar dilewati x0,85, hanya saat sesi (aplikasi terbuka).
     Auto-beli tidak menambah penghasilan di simulator karena
     strategi greedy sesi sudah membeli optimal saat aplikasi
     terbuka, dan auto-beli tidak berjalan offline. Pohon skill +
     gaya musim tetap faktor agregat balance.ts (Musim x1,55,
     Pelayaran x1,9; efek skill live yang relevan diturunkan
     sepadan pada perbaikan balancing).
   - Nilai tangkapan memakai rata-rata (rarity, kritis, mutasi,
     variasi rata-rata 1,075) DITAMBAH bonus manual live
     0,90 x cps per lemparan (auto-cast 35% bonus itu); siklus
     lempar = castMs + 0,25 dtk reaksi + waktu minigame ikan
     besar yang dimainkan (9 dtk). Tangkapan sempurna dan pity
     mutasi tidak dimodelkan (ruang skill di atas EV ini).
   - Definisi kontribusi: kategori utama adalah koin yang benar-
     benar dikreditkan ke lifetime sampai langkah yang melewati
     Dc (termasuk overshoot langkah terakhir), jadi jumlahnya
     100%. Sub-atribusi (pet idle/akuarium/masak/mutasi/mekanik/
     peralatan/cuaca/event/premium minigame) adalah porsi yang
     hilang bila sistem itu dicabut sendiri dari penghasilan yang
     terkena pengalinya; tumpang tindih dan TIDAK boleh
     dijumlahkan dengan kategori utama. Premium minigame =
     selisih manual terhadap selalu-lewati (bisa negatif).
   - Jeda berarti: peristiwa berarti adalah buka zona/prestige/
     Pelayaran, atau akumulasi pembelian sejak peristiwa terakhir
     menaikkan penghasilan efektif >= 5%.
   - Giliran 6: zona 9-12 + pembantu tier 10-13 sudah dibangun
     persis dari balance.ts (harga/pengali tidak berubah dari
     desain Giliran 4). Mekanik khusus zona 9-12 dimodelkan
     sebagai rata-rata pengali nilai tangkapan manual per zona
     (G6.zoneMechanics.*.simAvgMult: Gema x1,15, Pantulan x1,24,
     Angin Awan x1,09, Jejak Kabut x1,04 — pemain wajar, bukan
     timing sempurna). Mutasi EV x1,079 dasar sudah termasuk
     sejak Giliran 4; pity dan tangkapan sempurna tidak
     dimodelkan (ruang skill, dampak EV <1%). Gerbang Pelayaran
     tetap zona >= 8 (keputusan Giliran 6, tidak dikembalikan ke
     zona 12 supaya fitur yang sudah dibuka tidak terkunci).
     Kontribusi mutasi/mekanik dilaporkan sebagai sub-atribusi
     dari penghasilan manual+otomatisasi (tidak aditif dengan
     kategori utama).
   - Giliran 7 (sudah dibangun): zona 13-16 + mekaniknya
     (simAvgMult G7), peralatan PILIHAN dimodelkan terbatas
     (maks 2 alternatif per slot, harga persis gearCost item:
     di atas harga buka zona syaratnya, di bawah zona berikutnya;
     manfaat rata-rata loadout, bukan level tanpa batas),
     cuaca/jam G7 (zona>=2, rata-rata x1,06),
     event keputusan G7 (zona>=5, rata-rata x1,04), bos per zona
     1x/hari menang 80% (hadiah G7.boss), misi 3 harian + 2
     mingguan selesai 80% (hadiah G7.missions), achievement 60
     (permata jadwal V1, total baru 402). Kontribusi peralatan/
     cuaca/event = sub-atribusi tumpang tindih; bos/misi kategori
     utama; achievement dilaporkan sebagai permata terkumpul.
   - Giliran 8 (sudah dibangun): model bayangan diganti model
     implementasi live dari G8 di balance.ts. Pet: peran per profil
     (santai/aktif/idle anjing laut, auto-clicker kucing), idle
     per level peran, tangkapan pet 0,012 x level x faktor peran
     dari nilai manual rata-rata / interval peran, offline Bimo
     45% dan pet lain 20%, peluang Ikan Emas peran. Akuarium:
     slot 2+2/level, terisi bertahap mengikuti zona, +0,5%/slot
     (cap 7%) + bonus set bertahap (cap set 5%), total cap 12%.
     Masak: buff Kari Epik +1%/level dapur, durasi 2 jam, maks 3 pakai/
     hari; cakupan efektif per profil (santai 32%, aktif/idle/
     auto-clicker 25%) dan biaya peluang bahan 3 tangkapan
     rata-rata/hari dikurangkan. Pasar: harga deterministik
     0,70-1,60 per 6 jam dengan spread+biaya; pemain wajar
     untung bersih 4% dari cap turnover harian (beli indeks ~1,00
     jual ~1,15, beli+jual sama-sama memakan cap), pengoptimal
     pasar 20% (beli ~0,85 jual ~1,25), cap turnover dasar
     0,3 jam cps/hari. Level dapur/pasar reset
     saat prestige, pet turun separuh saat Pelayaran, akuarium
     permanen — sama seperti game live. Profil tambahan:
     "abaikan Giliran 8" dan "pengoptimal pasar".
   - Giliran F (keahlian mancing): bidik tahan-lepas, pilihan
     umpan untung-rugi, jendela sambaran + rentetan sempurna
     ber-cap dimodelkan dari GF di balance.ts (skillEvFor).
     Persona dinyatakan jujur, tidak ada yang 100% sempurna:
     * Aktif terampil: bidik dicoba 90% lemparan (tepat 65%,
       dekat 25%, meleset 10% dari percobaan), sambaran
       sempurna 55%, bagus 25%; umpan dipilih ulang tiap langkah
       dari EV per waktu (keputusan aktif); tahan bidik rata-rata
       0,50 dtk menggantikan reaksi 0,25 dtk pada percobaan.
     * Santai: bidik dicoba 30% (tepat 35%, dekat 35%),
       sambaran sempurna 25%, bagus 30%; umpan dasar tetap.
     * Auto-clicker: spam ketuk tombol lempar 24 jam, TIDAK
       membidik (ketuk cepat di bawah ambang tahan), TIDAK
       mengetuk jendela sambaran, minigame selalu dilewati,
       Ikan Emas tidak diklik. Bonus manual per lemparan tetap
       didapat seperti ketuk biasa manusia. Manusia boleh
       memilih satu umpan statis sekali di awal lalu spam:
       keempat umpan statis dinilai sebagai persona utama di
       bagian penilaian Giliran F dan yang tercepat ke Dc
       (umpan statis terbaik) yang dibandingkan ke aktif
       terampil, target rasio >= 1,350x. Kecepatan penuh Kilat
       terikat bidik dekat/tepat (guidedCastFactor), jadi spam
       hanya mendapat castFactor kecilnya.
     * Idle: bidik 15% (tepat 30%, dekat 30%), sempurna 15%,
       bagus 25%, umpan dasar.
     Auto-cast fitur game: umpan pilihan berlaku, tanpa bonus
     bidik/sempurna, ikan besar dilewati (sudah begitu).
*/

import {
  G5, G7, G8, GF, GH, LIVE, V1, V1_GENERATORS, V1_ZONES, aquariumSlotsFor,
  baitGuidedEvFactorFor, bulkCostFor, castMsFor,
  clickMultFor, critChanceFor, critMultFor, equipCostFor,
  genMilestoneMultFor, goldenBonusFor, levelCostFor, mutationEvFor,
  offlineRateFor, pearlGainFor, pearlMultFor, prestigeGainFor,
  prestigeMultFor, skillEvFor, synergyMultFor, tasMultFor, upgradeCostFor, v1AvgBaseFor,
  v1RarityWeightsFor, zoneBonusFor, zoneMechanicSimMultFor,
} from "../src/data/balance";
import type { BaitId, SkillRates } from "../src/data/balance";
import { gearCost, gearOptionsForSlot } from "../src/data/gear";

/* Tangga rarity joran asli (16 joran, satu per zona): level
   equip[0] = indeks joran terpasang; pengali manual + harga +
   zona buka dibaca dari gear.ts supaya simulator tidak basi. */
const ROD_LADDER = gearOptionsForSlot("joran");

/* ---------------- profil ---------------- */

type Profile = {
  label: string;
  sessions: [number, number][]; // [mulai detik dalam hari, durasi detik]
  fishEff: number;
  goldenCatch: number;
  reelPlayRate: number;
  reelWinRate: number;
  manualWeight: number;
  horizonDays: number;
  dt: number;
  noMarket?: boolean;
  noAutoCast?: boolean; // Giliran 11: berhenti total, auto-cast pun mati
  ignoreG7?: boolean;
  ignoreG8?: boolean;
  petRole?: "kucing" | "camar" | "anjing";
  cookingCoverage?: number;
  marketProfitFactor?: number;
  startCoins?: number;
  /* Giliran F: peluang keahlian persona + strategi umpan. */
  skill?: SkillRates;
  baitStrategy?: BaitId | "optimal";
  /* Giliran H: perjalanan ekspedisi per hari sesudah zona 16
     pernah terbuka. Auto-clicker spam tidak membuat keputusan
     ekspedisi, jadi 0. */
  expeditionRunsPerDay?: number;
};

const PROFILES: Record<string, Profile> = {
  santai: {
    label: "SANTAI 3x15mnt/hari + offline",
    sessions: [[7 * 3600, 900], [13 * 3600, 900], [20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, reelPlayRate: 0.8, reelWinRate: 0.8,
    manualWeight: 0.2, horizonDays: 60, dt: 30,
    petRole: "anjing", cookingCoverage: 0.32, marketProfitFactor: 0.04,
    skill: { aimAttemptRate: 0.3, aimTepatRate: 0.35, aimDekatRate: 0.35, bitePerfectRate: 0.25, biteGoodRate: 0.3 },
    baitStrategy: "dasar", expeditionRunsPerDay: 1,
  },
  abaikanG8: {
    label: "ABAIKAN GILIRAN 8 (tanpa pet/akuarium/masak/pasar)",
    sessions: [[7 * 3600, 900], [13 * 3600, 900], [20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, reelPlayRate: 0.8, reelWinRate: 0.8,
    manualWeight: 0.2, horizonDays: 60, dt: 30, ignoreG8: true,
  },
  tanpaMinigame: {
    label: "TANPA MINIGAME (santai, ikan besar selalu dilewati)",
    sessions: [[7 * 3600, 900], [13 * 3600, 900], [20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, reelPlayRate: 0, reelWinRate: 0,
    manualWeight: 0.2, horizonDays: 60, dt: 30,
    petRole: "anjing", cookingCoverage: 0.32, marketProfitFactor: 0.04,
  },
  offlineJarang: {
    label: "OFFLINE JARANG (1x15mnt/hari + offline)",
    sessions: [[20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, reelPlayRate: 0.8, reelWinRate: 0.8,
    manualWeight: 0.2, horizonDays: 90, dt: 30,
    petRole: "anjing", cookingCoverage: 0.32, marketProfitFactor: 0.04,
  },
  pasarOptimal: {
    label: "PENGOPTIMAL PASAR (santai + timing harga)",
    sessions: [[7 * 3600, 900], [13 * 3600, 900], [20 * 3600, 900]],
    fishEff: 0.7, goldenCatch: 0.85, reelPlayRate: 0.8, reelWinRate: 0.8,
    manualWeight: 0.2, horizonDays: 60, dt: 30,
    petRole: "anjing", cookingCoverage: 0.32, marketProfitFactor: 0.2,
  },
  aktif: {
    label: "AKTIF TERAMPIL terus-menerus (bidik+sambaran+umpan optimal)",
    sessions: [[0, 86400]],
    fishEff: 0.85, goldenCatch: 0.95, reelPlayRate: 0.9, reelWinRate: 0.85,
    manualWeight: 0.85, horizonDays: 40, dt: 300,
    petRole: "anjing", cookingCoverage: 0.25, marketProfitFactor: 0.04,
    skill: { aimAttemptRate: 0.9, aimTepatRate: 0.65, aimDekatRate: 0.25, bitePerfectRate: 0.55, biteGoodRate: 0.25 },
    baitStrategy: "optimal", expeditionRunsPerDay: 2,
  },
  idle: {
    label: "IDLE 1x10mnt/hari + offline",
    sessions: [[20 * 3600, 600]],
    fishEff: 0.5, goldenCatch: 0.7, reelPlayRate: 0.5, reelWinRate: 0.7,
    manualWeight: 0.08, horizonDays: 120, dt: 30,
    petRole: "anjing", cookingCoverage: 0.25, marketProfitFactor: 0.04,
    skill: { aimAttemptRate: 0.15, aimTepatRate: 0.3, aimDekatRate: 0.3, bitePerfectRate: 0.15, biteGoodRate: 0.25 },
    baitStrategy: "dasar", expeditionRunsPerDay: 0.5,
  },
  autoclicker: {
    label: "AUTO-CLICKER spam ketuk 24 jam (tanpa bidik/sambaran/minigame, umpan dasar)",
    sessions: [[0, 86400]],
    fishEff: 1, goldenCatch: 0, reelPlayRate: 0, reelWinRate: 0,
    manualWeight: 1, horizonDays: 40, dt: 300,
    petRole: "kucing", cookingCoverage: 0.25, marketProfitFactor: 0.04,
    skill: { aimAttemptRate: 0, aimTepatRate: 0, aimDekatRate: 0, bitePerfectRate: 0, biteGoodRate: 0 },
    baitStrategy: "dasar",
  },
};

/* Target milestone santai dikalibrasi ulang Giliran H.
   Keputusan: target lama yang salah, bukan pacing-nya.
   Sufiks koin bukan gerbang konten — gerbangnya buka zona dan
   prestige. M/T/Qa cepat karena hook awal + prestige pertama
   hari pertama memang disengaja, dan milestone santai sering
   terlewati dalam lump offline antar sesi (wall time, bukan
   waktu main). Qi/Sx/Sp lebih lambat karena harga zona 9-12
   dan cooldown prestige santai 2 hari. Menghaluskan sufiks
   akan menunda prestige pertama (hook rusak) atau mempercepat
   Dc keluar kisaran dan mengancam rasio Giliran F. Jangkar
   yang tidak berubah: Dc hari ke-37 target, kisaran santai
   27,75-46, offline <70%, rasio auto-clicker >=1,350x. */
const MILESTONES: [string, number, number][] = [
  // [nama, lifetime, target detik wall profil santai]
  ["K", 1e3, 60], ["M", 1e6, 12 * 60], ["B", 1e9, 6 * 3600],
  ["T", 1e12, 16 * 3600], ["Qa", 1e15, 24 * 3600], ["Qi", 1e18, 8 * 86400],
  ["Sx", 1e21, 14 * 86400], ["Sp", 1e24, 19 * 86400], ["Oc", 1e27, 24 * 86400],
  ["No", 1e30, 29 * 86400], ["Dc", 1e33, 37 * 86400],
];

/* ---------------- state ---------------- */

type State = {
  coins: number; gems: number; pearls: number;
  run: number; lifetime: number; catches: number; mythic: number;
  goldenCaught: number; zone: number; // 1-based, tertinggi terbuka = aktif
  maxZone: number; // tertinggi pernah terbuka (ekspedisi Giliran H)
  prestigeCount: number; pelayaranCount: number;
  gens: number[]; ups: Record<string, number>;
  equip: number[]; pet: number; aquarium: number; cooking: number; market: number;
  achGems: number;
  claimedLive: Set<string>; claimedSchedule: Set<number>;
};

const freshState = (): State => ({
  coins: 0, gems: 0, pearls: 0, run: 0, lifetime: 0, catches: 0, mythic: 0,
  goldenCaught: 0, zone: 1, maxZone: 1, prestigeCount: 0, pelayaranCount: 0,
  gens: Array(V1_GENERATORS.length).fill(0),
  ups: { joran: 0, umpan: 0, reel: 0, tas: 0, magnet: 0, lampu: 0 },
  equip: Array(V1.equipment.length).fill(0),
  pet: 0, aquarium: 0, cooking: 0, market: 0, achGems: 0,
  claimedLive: new Set(), claimedSchedule: new Set(),
});

/* Slot peralatan non-joran asli (equip[1..5]): harga + gerbang
   zona alternatif berikutnya dibaca dari gear.ts, sama seperti
   tangga joran, supaya perubahan harga item terasa di pacing. */
const GEAR_SLOT_LADDERS = (["reel", "senar", "umpan", "kail", "perahu"] as const)
  .map((slot) => gearOptionsForSlot(slot));

/* ---------------- turunan ekonomi ---------------- */

type Derived = {
  cps: number; cpsCore: number; avgCatch: number; castSec: number;
  manualRate: number; autoRate: number; petRate: number; goldenRate: number;
  manualPremiumRate: number;
  offlineRate: number; bigProb: number; mythicP: number;
  mutationEv: number; mechanicMult: number;
  weatherMult: number; eventMult: number; gearMult: number;
  aquariumMult: number; cookingMult: number; petIdleMult: number;
  petOfflineFactor: number;
};

function derive(s: State, prof: Profile): Derived {
  const zoneMult = V1_ZONES[s.zone - 1]?.mult ?? 1;
  const luck = (s.ups.umpan ?? 0) + 0.6 * (s.equip[2] ?? 0);
  const skillMusim = 1 + (V1.skillTree.simMusimMult - 1) * Math.min(1, s.gems / 400);
  const skillPelayaran = s.pelayaranCount > 0
    ? 1 + (V1.skillTree.simPelayaranMult - 1) * Math.min(1, s.pearls / 30)
    : 1;
  const petParams = G8.pet.roles[prof.petRole ?? "anjing"];
  const cookingMult = !prof.ignoreG8 && s.zone >= G8.cooking.unlockZone && s.cooking > 0
    ? 1 + G8.cooking.buffPerLevel * s.cooking * (prof.cookingCoverage ?? 0.25)
    : 1;
  const weatherMult = !prof.ignoreG7 && s.zone >= G7.weather.unlockZone
    ? G7.weather.simAvgMult : 1;
  const eventMult = !prof.ignoreG7 && s.zone >= G7.event.unlockZone
    ? G7.event.simAvgMult : 1;
  const aquariumSlots = aquariumSlotsFor(s.aquarium);
  const aquariumFilled = !prof.ignoreG8 && s.aquarium > 0
    ? Math.min(aquariumSlots, 6 + s.zone) : 0;
  const aquariumSet = s.aquarium > 0 && s.zone >= 5
    ? Math.min(G8.aquarium.setBonusCap, 0.01 * (s.zone - 4)) : 0;
  const aquariumMult = 1 + Math.min(G8.aquarium.totalCap,
    Math.min(G8.aquarium.slotBonusCap, G8.aquarium.perSlot * aquariumFilled) +
    Math.min(G8.aquarium.setBonusCap, aquariumSet));
  const petIdleMult = !prof.ignoreG8 && s.pet > 0
    ? 1 + petParams.idlePerLevel * s.pet : 1;
  const systemMult = cookingMult * weatherMult * eventMult * aquariumMult *
    petIdleMult * skillMusim * skillPelayaran;

  const genCounts: Record<string, number> = {};
  V1_GENERATORS.forEach((g, i) => { genCounts[g.id] = s.gens[i] ?? 0; });
  const baseGen = V1_GENERATORS.reduce(
    (sum, g, i) => sum + (s.gens[i] ?? 0) * g.cps *
      genMilestoneMultFor(s.gens[i] ?? 0) * synergyMultFor(g.id, genCounts), 0);
  const cpsCore = baseGen * tasMultFor(s.ups.tas ?? 0) * zoneBonusFor(s.zone) *
    prestigeMultFor(s.gems) * pearlMultFor(s.pearls);
  const cps = cpsCore * systemMult;

  const critAvg = 1 + critChanceFor(s.ups.magnet ?? 0) * (critMultFor(s.ups.magnet ?? 0) - 1);
  const equipManual = ROD_LADDER[s.equip[0] ?? 0]?.mods.manual ?? 1;
  const mechanicMult = zoneMechanicSimMultFor(s.zone);
  const manualBonus = V1.manualCpsFrac * cps * equipManual;
  const reelEv = prof.reelWinRate * LIVE.reelRewardWin + (1 - prof.reelWinRate) * LIVE.reelRewardFail;
  const bigFactor = prof.reelPlayRate * reelEv + (1 - prof.reelPlayRate) * LIVE.reelRewardSkip;
  /* Giliran F: umpan + keahlian persona. Profil tanpa skill
     eksplisit memakai keahlian santai (bidik 30%, sempurna
     25%) dan umpan dasar. Tahan bidik rata-rata 0,50 dtk
     menggantikan reaksi 0,25 dtk pada percobaan bidik, jadi
     keahlian membayar waktu, bukan gratis. */
  const skill: SkillRates = prof.skill ?? {
    aimAttemptRate: 0.3, aimTepatRate: 0.35, aimDekatRate: 0.35,
    bitePerfectRate: 0.25, biteGoodRate: 0.3,
  };
  const reactionSec = skill.aimAttemptRate * 0.5 +
    (1 - skill.aimAttemptRate) * 0.25;
  const baitIds: BaitId[] = prof.baitStrategy === "optimal"
    ? ["dasar", "kilat", "aroma", "tenang"]
    : [prof.baitStrategy ?? "dasar"];
  const baitEval = (baitId: BaitId) => {
    const bait = GF.baits[baitId];
    const weights = v1RarityWeightsFor(luck, s.zone)
      .map((weight, i) => i >= 2 ? weight * bait.rareWeight : weight);
    const total = weights.reduce((a, b) => a + b, 0);
    const avgBase = V1.rarities.reduce(
      (sum, r, i) => sum + r.base * ((weights[i] ?? 0) / total), 0);
    const mutEv = mutationEvFor(
      (1 + 0.06 * (s.equip[2] ?? 0)) * bait.mutation);
    const avg = avgBase * zoneMult *
      clickMultFor(s.ups.joran ?? 0) * prestigeMultFor(s.gems) *
      pearlMultFor(s.pearls) * critAvg * mutEv * equipManual *
      systemMult * mechanicMult * bait.value *
      (LIVE.catchVarianceMin + LIVE.catchVarianceSpread / 2);
    const bigP = weights.slice(LIVE.reelBigFishMinRarity)
      .reduce((a, b) => a + b, 0) / total;
    let big = 0; let all = 0;
    V1.rarities.forEach((r, i) => {
      const v = r.base * ((weights[i] ?? 0) / total);
      all += v;
      if (i >= LIVE.reelBigFishMinRarity) big += v;
    });
    const share = all > 0 ? big / all : 0;
    const valueFactor = 1 - share + share * bigFactor;
    const tepatRate = Math.min(0.92,
      skill.aimTepatRate * Math.sqrt(bait.aimZoneFactor));
    const dekatRate = Math.min(1 - tepatRate, skill.aimDekatRate);
    const aimCastFactor = 1 - skill.aimAttemptRate +
      skill.aimAttemptRate * (tepatRate * GF.aim.tepatCastFactor +
        dekatRate * GF.aim.dekatCastFactor +
        Math.max(0, 1 - tepatRate - dekatRate));
    /* Luncuran terbimbing umpan (Kilat) hanya dari bidik
       dekat/tepat persona; spam tanpa bidik faktornya 1. */
    const sec = castMsFor(s.ups.reel ?? 0) / 1000 * bait.castFactor *
      baitGuidedEvFactorFor(baitId, skill) * aimCastFactor +
      reactionSec + bigP * prof.reelPlayRate * 9;
    const rate = ((avg + manualBonus) * valueFactor *
      skillEvFor(baitId, skill)) / sec;
    return { baitId, weights, total, avg, mutEv, bigP, share, valueFactor, sec, rate };
  };
  const chosen = baitIds.map(baitEval)
    .sort((a, b) => b.rate - a.rate)[0] ?? baitEval("dasar");
  const avgCatch = chosen.avg;
  const mutationEv = chosen.mutEv;
  const w = chosen.weights;
  const wTotal = chosen.total;
  const bigProb = chosen.bigP;
  const bigValueShare = chosen.share;
  const manualValueFactor = chosen.valueFactor;
  const castSec = chosen.sec;
  const manualRate = chosen.rate;
  /* Auto-cast: terbuka setelah Musim pertama, 1 lemparan per
     4 detik, bonus manual hanya 35%, ikan besar dilewati x0,35,
     umpan pilihan berlaku tetapi TANPA bonus bidik/sempurna.
     Mengisi waktu sesi di luar mancing manual saja. */
  const autoValueFactor = 1 - bigValueShare + bigValueShare * LIVE.reelRewardSkip;
  const autoRate = s.prestigeCount > 0 && !prof.noAutoCast
    ? ((avgCatch + manualBonus * V1.autoManualFracFactor) * autoValueFactor) / 4
    : 0;
  /* Premium minigame per detik mancing: selisih terhadap selalu
     melewati ikan besar (negatif bila selalu gagal). */
  const manualPremiumRate =
    ((avgCatch + manualBonus) * (manualValueFactor - autoValueFactor)) / castSec;

  const petRate = !prof.ignoreG8 && s.pet > 0
    ? ((avgCatch + manualBonus) * V1.pet.valueFracPerLevel * s.pet *
        petParams.catchValueFactor *
        ((prof.petRole ?? "anjing") === "kucing" && s.pet >= 30 ? 1.5 : 1)) /
      petParams.intervalSec
    : 0;
  const goldenInterval = ((LIVE.goldenIntervalMinMs + LIVE.goldenIntervalSpreadMs / 2) / 1000) /
    (1 + Math.min(0.6, 0.04 * (s.equip[5] ?? 0)));
  const petGolden = prof.ignoreG8 ? 0
    : Math.min(petParams.goldenChanceCap,
        petParams.goldenChancePerLevel * s.pet);
  const goldenCatchRate = Math.min(1, prof.goldenCatch + petGolden * (1 - prof.goldenCatch));
  const goldenRate = goldenCatchRate * goldenBonusFor(cps, avgCatch, zoneMult) / goldenInterval;

  const offlineRate = Math.min(G5.effects.gudangDinginOfflineCap,
    offlineRateFor(s.ups.lampu ?? 0) +
    Math.min(0.02, 0.01 * (s.equip[3] ?? 0)) +
    (s.prestigeCount > 0 ? 0.015 : 0));

  return {
    cps, cpsCore, avgCatch, castSec, manualRate, autoRate, petRate, goldenRate,
    manualPremiumRate,
    offlineRate, bigProb, mythicP: (w[4] ?? 0) / wTotal,
    mutationEv, mechanicMult, weatherMult, eventMult,
    gearMult: equipManual,
    aquariumMult, cookingMult, petIdleMult,
    petOfflineFactor: petParams.offlineFactor,
  };
}

/* ---------------- achievement ---------------- */

const LIVE_ACH: [string, number, (s: State) => boolean][] = [
  ["catch10", 1, (s) => s.catches >= 10], ["catch100", 1, (s) => s.catches >= 100],
  ["catch1000", 3, (s) => s.catches >= 1000], ["catch10000", 8, (s) => s.catches >= 10000],
  ["earn10k", 1, (s) => s.lifetime >= 1e4], ["earn1m", 2, (s) => s.lifetime >= 1e6],
  ["earn100m", 4, (s) => s.lifetime >= 1e8], ["earn10b", 10, (s) => s.lifetime >= 1e10],
  ["gen10", 1, (s) => s.gens.reduce((a, b) => a + b, 0) >= 10],
  ["gen50", 3, (s) => s.gens.reduce((a, b) => a + b, 0) >= 50],
  ["gen150", 6, (s) => s.gens.reduce((a, b) => a + b, 0) >= 150],
  ["zone3", 1, (s) => s.zone >= 3], ["zone6", 3, (s) => s.zone >= 6],
  ["zone8", 8, (s) => s.zone >= 8],
  ["mythic1", 2, (s) => s.mythic >= 1], ["mythic10", 5, (s) => s.mythic >= 10],
  ["golden1", 1, (s) => s.goldenCaught >= 1],
  ["prestige1", 3, (s) => s.prestigeCount >= 1],
  ["prestige3", 6, (s) => s.prestigeCount >= 3],
];

function claimAchievements(s: State): void {
  for (const [id, gems, done] of LIVE_ACH) {
    if (!s.claimedLive.has(id) && done(s)) {
      s.claimedLive.add(id); s.gems += gems; s.achGems += gems;
    }
  }
  V1.achievementGemSchedule.forEach((entry, i) => {
    if (!s.claimedSchedule.has(i) && s.lifetime >= entry.lifetime) {
      s.claimedSchedule.add(i);
      s.gems += entry.gems; s.achGems += entry.gems;
    }
  });
}

/* ---------------- simulasi ---------------- */

type Purchase = { wall: number; play: number; what: string; deltaEff: number; baseEff: number; cost: number };
type Result = {
  profile: string;
  milestoneAt: Record<string, { wall: number; play: number }>;
  zoneAt: Record<number, { wall: number; play: number }>;
  prestigeAt: { wall: number; gain: number; zone: number }[];
  pelayaranAt: { wall: number; gain: number; zone: number }[];
  longestWallGap: number; longestPlayGap: number;
  longestGapFrom: number; longestGapTo: number; longestGapWhat: string;
  firstSessionMeaningful: number; firstSessionMaxGap: number;
  contributions: Record<string, number>;
  contributionsEarly: Record<string, number>;
  subContributions: Record<string, number>;
  finalLifetime: number; finalZone: number; gems: number; pearls: number;
  prestigeCount: number; pelayaranCount: number; horizonDays: number;
};

function simulate(profKey: string, prof: Profile, debugSpeed: number): Result {
  const s = freshState();
  s.coins = prof.startCoins ?? 0;
  const horizon = prof.horizonDays * 86400;
  const sessions: [number, number][] = [];
  for (let d = 0; d < prof.horizonDays + 1; d++) {
    for (const [start, len] of prof.sessions) sessions.push([d * 86400 + start, d * 86400 + start + len]);
  }
  const t0 = sessions[0]?.[0] ?? 0;
  const sessionHoursPerDay = prof.sessions.reduce((a, [, l]) => a + l, 0) / 3600;
  let creditedOfflineH = 0;
  if (sessionHoursPerDay < 24) {
    for (let i = 0; i < prof.sessions.length; i++) {
      const end = (prof.sessions[i]?.[0] ?? 0) + (prof.sessions[i]?.[1] ?? 0);
      const next = i + 1 < prof.sessions.length
        ? (prof.sessions[i + 1]?.[0] ?? 0)
        : (prof.sessions[0]?.[0] ?? 0) + 86400;
      creditedOfflineH += Math.min(LIVE.offlineMaxSec / 3600, (next - end) / 3600);
    }
  }

  const milestoneAt: Result["milestoneAt"] = {};
  const zoneAt: Result["zoneAt"] = { 1: { wall: 0, play: 0 } };
  const prestigeAt: Result["prestigeAt"] = [];
  const pelayaranAt: Result["pelayaranAt"] = [];
  const purchases: Purchase[] = [];
  const contributions: Record<string, number> = {
    idle: 0, sistem: 0, offline: 0, manual: 0, otomatisasi: 0, pet: 0,
    emas: 0, bos: 0, misi: 0, pasar: 0,
  };
  let contributionsEarly: Record<string, number> | null = null;
  const subContributions: Record<string, number> = {
    mutasi: 0, mekanikZona: 0, peralatan: 0, cuaca: 0, event: 0,
    petIdle: 0, akuarium: 0, masak: 0, premiumMinigame: 0,
  };
  let playSec = 0;
  let lastPrestigeWall = -Infinity;
  let lastPelayaranWall = -Infinity;
  let lastDailyDay = -1;

  const effIncome = (d: Derived): number => {
    const duty = sessionHoursPerDay >= 24 ? 1
      : (sessionHoursPerDay + creditedOfflineH * d.offlineRate) / 24;
    return d.cps * duty + d.manualRate * prof.manualWeight + d.petRate * duty;
  };

  function earn(amount: number, source: string): void {
    if (!(amount > 0) || !Number.isFinite(amount)) return;
    s.coins += amount; s.run += amount; s.lifetime += amount;
    contributions[source] = (contributions[source] ?? 0) + amount;
    if (!contributionsEarly && s.lifetime >= 1e18) {
      contributionsEarly = { ...contributions };
    }
  }

  function recordMilestones(wallBefore: number, playBefore: number, lifeBefore: number,
    wallAfter: number, playAfter: number): void {
    for (const [name, target] of MILESTONES) {
      if (milestoneAt[name] || lifeBefore >= target || s.lifetime < target) continue;
      const frac = s.lifetime > lifeBefore ? (target - lifeBefore) / (s.lifetime - lifeBefore) : 0;
      milestoneAt[name] = {
        wall: wallBefore + frac * (wallAfter - wallBefore),
        play: playBefore + frac * (playAfter - playBefore),
      };
    }
  }

  type Candidate = { what: string; cost: number; roi: number; deltaEff: number; baseEff: number; apply: () => void };
  function candidates(): Candidate[] {
    const d = derive(s, prof);
    const baseEff = effIncome(d);
    const list: Candidate[] = [];
    const push = (what: string, cost: number, mutate: (c: State) => void, apply: () => void) => {
      const clone: State = {
        ...s, gens: [...s.gens], ups: { ...s.ups }, equip: [...s.equip],
        claimedLive: s.claimedLive, claimedSchedule: s.claimedSchedule,
      };
      mutate(clone);
      const deltaEff = effIncome(derive(clone, prof)) - baseEff;
      if (deltaEff > 0 && cost > 0) list.push({ what, cost, roi: deltaEff / cost, deltaEff, baseEff, apply });
    };
    V1_GENERATORS.forEach((g, i) => {
      if (s.zone < g.unlockZone) return;
      const owned = s.gens[i] ?? 0;
      push(`gen${i + 1}`, bulkCostFor(g.cost, owned, 1),
        (c) => { c.gens[i] = owned + 1; },
        () => { s.gens[i] = owned + 1; });
    });
    for (const u of LIVE.upgrades) {
      const lvl = s.ups[u.id] ?? 0;
      push(u.id, upgradeCostFor(u.cost, u.growth, lvl),
        (c) => { c.ups[u.id] = lvl + 1; },
        () => { s.ups[u.id] = lvl + 1; });
    }
    V1.equipment.forEach((e, i) => {
      const lvl = s.equip[i] ?? 0;
      if (i === 0) {
        /* Tangga joran: tingkat berikutnya terbuka di zonanya,
           harga persis gearCost joran itu. */
        const nextRod = ROD_LADDER[lvl + 1];
        if (prof.ignoreG7 || !nextRod || s.zone < nextRod.unlockZone) return;
        push(e.id, gearCost(nextRod),
          (c) => { c.equip[i] = lvl + 1; },
          () => { s.equip[i] = lvl + 1; });
        return;
      }
      /* Peralatan pilihan G7 slot lain: maks 2 alternatif per slot,
         harga persis gearCost item itu (pita harga zonanya). */
      const nextItem = GEAR_SLOT_LADDERS[i - 1]?.[lvl + 1];
      if (prof.ignoreG7 || !nextItem || s.zone < nextItem.unlockZone) return;
      push(e.id, gearCost(nextItem),
        (c) => { c.equip[i] = lvl + 1; },
        () => { s.equip[i] = lvl + 1; });
    });
    if (!prof.ignoreG8 && s.zone >= G8.pet.unlockZone && s.pet < G8.pet.maxLevel) {
      const lvl = s.pet;
      push("pet", levelCostFor(G8.pet.baseCost, G8.pet.growth, lvl),
        (c) => { c.pet = lvl + 1; }, () => { s.pet = lvl + 1; });
    }
    if (!prof.ignoreG8 && s.zone >= G8.aquarium.unlockZone && s.aquarium < G8.aquarium.maxLevel) {
      const lvl = s.aquarium;
      push("akuarium", levelCostFor(G8.aquarium.baseCost, G8.aquarium.growth, lvl),
        (c) => { c.aquarium = lvl + 1; }, () => { s.aquarium = lvl + 1; });
    }
    if (!prof.ignoreG8 && s.zone >= G8.cooking.unlockZone && s.cooking < G8.cooking.maxLevel) {
      const lvl = s.cooking;
      push("masak", levelCostFor(G8.cooking.baseCost, G8.cooking.growth, lvl),
        (c) => { c.cooking = lvl + 1; }, () => { s.cooking = lvl + 1; });
    }
    if (!prof.noMarket && !prof.ignoreG8 && s.zone >= G8.market.unlockZone && s.market < G8.market.maxLevel) {
      const lvl = s.market;
      /* Pasar live: untung bersih harian = faktor profil x cap
         turnover (beli+jual memakan cap; spread+biaya sudah di
         dalam faktor). Dirata-rata per detik untuk ROI. */
      const cost = levelCostFor(G8.market.baseCost, G8.market.growth, lvl);
      const dailyBonus = (lvlNext: number) => lvlNext <= 0 ? 0
        : G8.market.capacityHoursCps * 3600 * d.cps *
          (1 + G8.market.capacityPerLevel * (lvlNext - 1)) *
          (prof.marketProfitFactor ?? 0.04);
      const deltaEff = (dailyBonus(lvl + 1) - dailyBonus(lvl)) / 86400;
      if (deltaEff > 0) {
        list.push({ what: "pasar", cost, roi: deltaEff / cost, deltaEff, baseEff, apply: () => { s.market = lvl + 1; } });
      }
    }
    if (s.zone < 16) {
      const next = V1_ZONES[s.zone];
      if (next) {
        push("zone", next.cost,
          (c) => { c.zone = s.zone + 1; },
          () => { s.zone += 1; s.maxZone = Math.max(s.maxZone, s.zone); });
      }
    }
    return list;
  }

  function buyGreedy(wall: number): void {
    for (let iter = 0; iter < 5000; iter++) {
      const list = candidates().sort((a, b) => b.roi - a.roi);
      if (!list.length) return;
      const zone = list.find((c) => c.what === "zone");
      const best = list[0];
      if (!best) return;
      /* Menabung hanya bila zona terjangkau dalam ~2 hari penghasilan
         efektif; kalau masih jauh, pemain wajar tetap reinvestasi. */
      const saving = zone && s.coins < zone.cost && s.coins >= 0.05 * zone.cost &&
        zone.roi >= best.roi / 50 && zone.cost <= 48 * 3600 * Math.max(1, best.baseEff);
      const pick = zone && s.coins >= zone.cost ? zone
        : list.find((c) => s.coins >= c.cost &&
          !(saving && c.what !== "zone" && c.cost >= 0.12 * zone.cost && !(c.roi > 5 * zone.roi)));
      if (!pick) return;
      s.coins -= pick.cost;
      pick.apply();
      if (pick.what === "zone" && !zoneAt[s.zone]) {
        zoneAt[s.zone] = { wall: wall - t0, play: playSec };
      }
      purchases.push({
        wall: wall - t0, play: playSec, what: pick.what,
        deltaEff: pick.deltaEff, baseEff: pick.baseEff, cost: pick.cost,
      });
      claimAchievements(s);
    }
  }

  function resetRun(keepGems: boolean): void {
    s.coins = 0; s.run = 0; s.zone = 1;
    s.gens = Array(V1_GENERATORS.length).fill(0);
    s.ups = { joran: 0, umpan: 0, reel: 0, tas: 0, magnet: 0, lampu: 0 };
    s.equip = Array(V1.equipment.length).fill(0);
    s.cooking = 0; s.market = 0;
    if (!keepGems) s.gems = 0;
    /* Akuarium & pet tetap (pet turun separuh saat Pelayaran). */
  }

  function maybePrestige(wall: number): void {
    /* Pelayaran dulu bila memenuhi syarat. */
    const pearlGain = pearlGainFor(s.run, s.zone);
    if (pearlGain >= 3 && wall - lastPelayaranWall >= 3 * 86400) {
      const before = prestigeMultFor(s.gems) * pearlMultFor(s.pearls);
      const after = pearlMultFor(s.pearls + pearlGain);
      if (after >= before * 1.3) {
        pelayaranAt.push({ wall: wall - t0, gain: pearlGain, zone: s.zone });
        s.pearls += pearlGain;
        s.pelayaranCount += 1;
        s.pet = Math.floor(s.pet / 2);
        resetRun(false);
        lastPelayaranWall = wall;
        lastPrestigeWall = wall;
        purchases.push({ wall: wall - t0, play: playSec, what: "pelayaran", deltaEff: Infinity, baseEff: 1, cost: 0 });
        claimAchievements(s);
        return;
      }
    }
    const gain = prestigeGainFor(s.run);
    if (gain < 25 || s.zone < 5) return;
    if (s.zone >= 9 && gain < 120) return; // sedang mendorong zona baru
    if (wall - lastPrestigeWall < 2 * 86400 && sessionHoursPerDay < 24) return;
    if (wall - lastPrestigeWall < 6 * 3600 && sessionHoursPerDay >= 24) return;
    const before = prestigeMultFor(s.gems);
    const after = prestigeMultFor(s.gems + gain);
    if (after / before < 1.25) return;
    prestigeAt.push({ wall: wall - t0, gain, zone: s.zone });
    s.gems += gain;
    s.prestigeCount += 1;
    resetRun(true);
    lastPrestigeWall = wall;
    purchases.push({ wall: wall - t0, play: playSec, what: "prestige", deltaEff: Infinity, baseEff: 1, cost: 0 });
    claimAchievements(s);
  }

  function dailyLumps(wall: number): void {
    const day = Math.floor((wall - t0) / 86400);
    if (day <= lastDailyDay) return;
    lastDailyDay = day;
    const d = derive(s, prof);
    const lifeBefore = s.lifetime;
    if (!prof.ignoreG7) {
      /* Bos zona aktif 1x/hari (semua zona punya bos sejak G7). */
      earn(Math.min(G7.boss.hoursCps * 3600 * d.cps,
        G7.boss.capFracLifetime * Math.max(s.lifetime, 1)) * G7.boss.simWinRate, "bos");
    }
    if (!prof.ignoreG7 && s.zone >= G7.missions.unlockZone) {
      /* Hadiah tiap misi live dibatasi 1% lifetime saat dibuat;
         lump harian simulator dibatasi 2% lifetime supaya misi
         tidak meledak sesudah prestige. */
      earn(Math.min(
        (G7.missions.dailyCount * G7.missions.dailyHoursCpsEach +
          G7.missions.weeklyCount * G7.missions.weeklyHoursCpsEach / 7) *
          3600 * d.cps * G7.missions.simCompletion,
        2 * G7.missions.coinCapFracLifetime * Math.max(s.lifetime, 1)), "misi");
    }
    /* Ekspedisi Giliran H: sesudah zona 16 pernah terbuka,
       perjalanan harian persona (auto-clicker spam 0 karena
       tidak membuat keputusan). Hasil rata-rata fraksi cap
       GH; cap sendiri fraksi lifetime, jadi kontribusinya
       terbatas dan terlihat di rincian kontribusi. */
    const expeditionRuns = prof.expeditionRunsPerDay ??
      (profKey === "autoclicker" ? 0 : 1);
    if (s.maxZone >= GH.expedition.unlockZone && expeditionRuns > 0) {
      earn(expeditionRuns * GH.expedition.simHaulFracOfCap *
        GH.expedition.capFracLifetime * Math.max(s.lifetime, 1),
        "ekspedisi");
    }
    if (!prof.noMarket && !prof.ignoreG8 && s.market > 0) {
      earn(G8.market.capacityHoursCps * 3600 * d.cps *
        (1 + G8.market.capacityPerLevel * (s.market - 1)) *
        (prof.marketProfitFactor ?? 0.04), "pasar");
    }
    if (!prof.ignoreG8 && s.cooking > 0) {
      /* Biaya peluang bahan masak harian: 3 tangkapan rata-rata
         disimpan, bukan dijual. */
      s.coins = Math.max(0, s.coins - 3 * d.avgCatch);
    }
    recordMilestones(wall - t0, playSec, lifeBefore, wall - t0, playSec);
    claimAchievements(s);
  }

  let prevEnd: number | null = null;
  outer: for (const [start, end] of sessions) {
    if (start - t0 > horizon) break;
    if (prevEnd != null && start > prevEnd) {
      const d = derive(s, prof);
      const gapSec = Math.min(LIVE.offlineMaxSec, start - prevEnd);
      const lifeBefore = s.lifetime;
      earn(d.cps * gapSec * d.offlineRate, "offline");
      earn(d.petRate * gapSec * d.petOfflineFactor, "pet");
      const offlineAmount = d.cps * gapSec * d.offlineRate;
      subContributions.petIdle = (subContributions.petIdle ?? 0) +
        offlineAmount * (1 - 1 / Math.max(1, d.petIdleMult));
      subContributions.akuarium = (subContributions.akuarium ?? 0) +
        offlineAmount * (1 - 1 / Math.max(1, d.aquariumMult));
      subContributions.masak = (subContributions.masak ?? 0) +
        offlineAmount * (1 - 1 / Math.max(1, d.cookingMult));
      recordMilestones(prevEnd - t0, playSec, lifeBefore, prevEnd - t0 + gapSec, playSec);
      claimAchievements(s);
    }
    maybePrestige(start);
    dailyLumps(start);
    buyGreedy(start);
    let t = start;
    while (t < end && t - t0 <= horizon) {
      const dt = Math.min(prof.dt * debugSpeed, end - t);
      const d = derive(s, prof);
      const lifeBefore = s.lifetime;
      const playBefore = playSec;
      earn(d.cpsCore * dt, "idle");
      earn((d.cps - d.cpsCore) * dt, "sistem");
      const manualAmount = d.manualRate * prof.fishEff * dt;
      const autoAmount = d.autoRate * (1 - prof.fishEff) * dt;
      earn(manualAmount, "manual");
      earn(autoAmount, "otomatisasi");
      /* Sub-atribusi Giliran 6: porsi manual+otomatisasi yang
         berasal dari EV mutasi dan mekanik zona (tumpang tindih,
         tidak dijumlahkan ke kategori utama). */
      const castAmount = manualAmount + autoAmount;
      if (castAmount > 0) {
        subContributions.mutasi = (subContributions.mutasi ?? 0) +
          castAmount * (1 - 1 / Math.max(1, d.mutationEv));
        subContributions.mekanikZona = (subContributions.mekanikZona ?? 0) +
          castAmount * (1 - 1 / Math.max(1, d.mechanicMult));
        subContributions.peralatan = (subContributions.peralatan ?? 0) +
          castAmount * (1 - 1 / Math.max(1, d.gearMult));
        subContributions.cuaca = (subContributions.cuaca ?? 0) +
          castAmount * (1 - 1 / Math.max(1, d.weatherMult));
        subContributions.event = (subContributions.event ?? 0) +
          castAmount * (1 - 1 / Math.max(1, d.eventMult));
      }
      subContributions.premiumMinigame =
        (subContributions.premiumMinigame ?? 0) +
        d.manualPremiumRate * prof.fishEff * dt;
      earn(d.petRate * dt, "pet");
      earn(d.goldenRate * dt, "emas");
      /* Sub-atribusi Giliran 8: porsi penghasilan sesi dari
         pengali pet/akuarium/masak (tumpang tindih). */
      const sessionAmount = d.cps * dt + castAmount +
        d.petRate * dt + d.goldenRate * dt;
      if (sessionAmount > 0) {
        subContributions.petIdle = (subContributions.petIdle ?? 0) +
          sessionAmount * (1 - 1 / Math.max(1, d.petIdleMult));
        subContributions.akuarium = (subContributions.akuarium ?? 0) +
          sessionAmount * (1 - 1 / Math.max(1, d.aquariumMult));
        subContributions.masak = (subContributions.masak ?? 0) +
          sessionAmount * (1 - 1 / Math.max(1, d.cookingMult));
      }
      const casts = prof.fishEff * dt / d.castSec;
      s.catches += casts;
      s.mythic += casts * d.mythicP;
      s.goldenCaught += prof.goldenCatch * dt / 105;
      playSec += dt;
      t += dt;
      recordMilestones(t - dt - t0, playBefore, lifeBefore, t - t0, playSec);
      claimAchievements(s);
      if (sessionHoursPerDay >= 24) { maybePrestige(t); dailyLumps(t); }
      buyGreedy(t);
      if (milestoneAt.Dc) break outer;
      if (s.lifetime > 1e290) break outer;
    }
    prevEnd = end;
  }

  /* Jeda terpanjang tanpa pembelian berarti: peristiwa berarti =
     zona/prestige/pelayaran, atau akumulasi pembelian menaikkan
     penghasilan efektif >= 5% sejak peristiwa terakhir. */
  const meaningful: Purchase[] = [];
  let accDelta = 0; let accBase: number | null = null;
  for (const p of purchases) {
    if (accBase == null) accBase = p.baseEff;
    accDelta += p.deltaEff;
    if (p.what === "zone" || p.what === "prestige" || p.what === "pelayaran" ||
      accBase === 0 || accDelta >= 0.05 * accBase) {
      meaningful.push(p); accDelta = 0; accBase = null;
    }
  }
  let longestWallGap = 0; let longestPlayGap = 0;
  let longestGapFrom = 0; let longestGapTo = 0; let longestGapWhat = "";
  for (let i = 1; i < meaningful.length; i++) {
    const wallGap = (meaningful[i]?.wall ?? 0) - (meaningful[i - 1]?.wall ?? 0);
    if (wallGap > longestWallGap) {
      longestWallGap = wallGap;
      longestGapFrom = meaningful[i - 1]?.wall ?? 0;
      longestGapTo = meaningful[i]?.wall ?? 0;
      longestGapWhat = meaningful[i]?.what ?? "";
    }
    longestPlayGap = Math.max(longestPlayGap, (meaningful[i]?.play ?? 0) - (meaningful[i - 1]?.play ?? 0));
  }
  const firstMeaningful = meaningful.filter((p) => p.play <= 900);
  let firstSessionMaxGap = 0;
  for (let i = 1; i < firstMeaningful.length; i++) {
    firstSessionMaxGap = Math.max(firstSessionMaxGap,
      (firstMeaningful[i]?.play ?? 0) - (firstMeaningful[i - 1]?.play ?? 0));
  }

  return {
    profile: profKey, milestoneAt, zoneAt, prestigeAt, pelayaranAt,
    longestWallGap, longestPlayGap,
    longestGapFrom, longestGapTo, longestGapWhat,
    firstSessionMeaningful: firstMeaningful.length, firstSessionMaxGap,
    contributions, contributionsEarly: contributionsEarly ?? { ...contributions },
    subContributions,
    finalLifetime: s.lifetime,
    finalZone: Math.max(...Object.keys(zoneAt).map(Number)),
    gems: s.gems, pearls: s.pearls, prestigeCount: s.prestigeCount,
    achGems: s.achGems,
    pelayaranCount: s.pelayaranCount, horizonDays: prof.horizonDays,
  };
}

/* ---------------- laporan ---------------- */

function fmtTime(sec: number | undefined): string {
  if (sec == null || !Number.isFinite(sec)) return "—";
  if (sec < 90) return `${sec.toFixed(0)} dtk`;
  if (sec < 5400) return `${(sec / 60).toFixed(1)} mnt`;
  if (sec < 86400 * 1.5) return `${(sec / 3600).toFixed(1)} jam`;
  return `hari ke-${(sec / 86400).toFixed(1)}`;
}
function fmtNum(n: number): string {
  const suf = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Ud"];
  let t = 0; let v = n;
  while (v >= 1000 && t < suf.length - 1) { v /= 1000; t++; }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}${suf[t]}`;
}

function report(r: Result, prof: Profile): void {
  console.log(`\n-- ${prof.label} (horizon ${r.horizonDays} hari) --`);
  console.log("Milestone lifetime: " + MILESTONES.map(([name]) => {
    const m = r.milestoneAt[name];
    return m ? `${name} @ ${fmtTime(m.wall)} (main ${fmtTime(m.play)})` : `${name} @ —`;
  }).join(" | "));
  console.log("Buka zona: " + Array.from({ length: 15 }, (_, i) => i + 2).map((z) => {
    const m = r.zoneAt[z];
    return m ? `Z${z} @ ${fmtTime(m.wall)}` : `Z${z} @ —`;
  }).join(" | "));
  console.log(r.prestigeAt.length
    ? `Prestige Musim: ${r.prestigeCount}x, pertama ${fmtTime(r.prestigeAt[0]?.wall)} ` +
      `(zona ${r.prestigeAt[0]?.zone}, +${r.prestigeAt[0]?.gain} permata)`
    : "Prestige Musim: —");
  console.log(r.pelayaranAt.length
    ? `Pelayaran: ${r.pelayaranCount}x, pertama ${fmtTime(r.pelayaranAt[0]?.wall)} ` +
      `(zona ${r.pelayaranAt[0]?.zone}, +${r.pelayaranAt[0]?.gain} mutiara)`
    : "Pelayaran: — (belum memenuhi syarat dalam horizon)");
  console.log(`Sesi pertama: ${r.firstSessionMeaningful} pembelian berarti, ` +
    `jeda berarti terpanjang ${fmtTime(r.firstSessionMaxGap)}`);
  console.log(`Jeda terpanjang tanpa pembelian berarti: wall ${fmtTime(r.longestWallGap)}, ` +
    `waktu main ${fmtTime(r.longestPlayGap)} ` +
    `(dari ${fmtTime(r.longestGapFrom)} sampai ${fmtTime(r.longestGapTo)}, ` +
    `berakhir di ${r.longestGapWhat || "—"})`);
  const total = Object.values(r.contributions).reduce((a, b) => a + b, 0);
  console.log("Kontribusi penghasilan (total): " + Object.entries(r.contributions)
    .map(([k, v]) => `${k} ${total > 0 ? (100 * v / total).toFixed(1) : "0"}%`).join(" | "));
  console.log("Sub-atribusi (porsi bila sistem dicabut sendiri, tumpang tindih): " +
    Object.entries(r.subContributions)
      .map(([k, v]) => `${k} ${total > 0 ? (100 * v / total).toFixed(2) : "0"}% dari total`).join(" | "));
  const earlyTotal = Object.values(r.contributionsEarly).reduce((a, b) => a + b, 0);
  console.log("Kontribusi sampai Qi (fase awal): " + Object.entries(r.contributionsEarly)
    .map(([k, v]) => `${k} ${earlyTotal > 0 ? (100 * v / earlyTotal).toFixed(1) : "0"}%`).join(" | "));
  console.log(`Akhir: lifetime ${fmtNum(r.finalLifetime)}, zona tertinggi ${Math.max(...Object.keys(r.zoneAt).map(Number))}/16, ` +
    `permata ${r.gems} (dari achievement ${r.achGems}), mutiara ${r.pearls}`);
}

const args = process.argv.slice(2);
const debugArg = args.find((a) => a.startsWith("--debug-speed="));
const debugSpeed = debugArg ? Math.max(1, Number(debugArg.split("=")[1]) || 1) : 1;
if (debugSpeed > 1) {
  console.log(`MODE DEBUG percepatan waktu x${debugSpeed} (hanya simulator, ` +
    `tidak ada di build pemain; hasil kasar untuk pengetesan).`);
}

const profilesArg = args.find((a) => a.startsWith("--profiles="));
const profileKeys = profilesArg
  ? profilesArg.split("=")[1]?.split(",").filter(Boolean) ?? []
  : ["santai", "abaikanG8", "aktif", "idle", "autoclicker", "pasarOptimal", "tanpaMinigame", "offlineJarang"];
const results: Record<string, Result> = {};
for (const key of profileKeys) {
  const prof = PROFILES[key];
  if (!prof) continue;
  results[key] = simulate(key, prof, debugSpeed);
  report(results[key], prof);
}

/* Target vs hasil profil santai. */
if (results.santai) console.log("\n=== TARGET vs SANTAI ===");
for (const [name, , targetSec] of MILESTONES) {
  const m = results.santai?.milestoneAt[name];
  if (!m) { console.log(`${name}: target ${fmtTime(targetSec)}, hasil — (tidak tercapai)`); continue; }
  const dev = ((m.wall - targetSec) / targetSec) * 100;
  console.log(`${name}: target ${fmtTime(targetSec)}, hasil ${fmtTime(m.wall)} ` +
    `(${dev >= 0 ? "+" : ""}${dev.toFixed(0)}%${Math.abs(dev) <= 25 ? ", dalam toleransi 25%" : ", DI LUAR toleransi"})`);
}

/* Sensitivitas: target tidak boleh hanya tercapai pada gaya sempurna. */
if (!profilesArg) console.log("\n=== SENSITIVITAS (basis santai) ===");
const base = PROFILES.santai;
if (base && !profilesArg) {
  const variants: [string, Profile][] = [
    ["selalu gagal minigame", { ...base, reelPlayRate: 1, reelWinRate: 0 }],
    /* Giliran 11: label lama "berhenti mancing" menyesatkan —
       fishEff 0 membuat auto-cast mengisi 100% sesi dan bos/
       misi/pasar/pet tetap jalan. Dua varian dinyatakan apa
       adanya sekarang. */
    ["berhenti manual, auto-cast+pet+bos+misi+pasar tetap", { ...base, fishEff: 0, goldenCatch: 0, startCoins: 500 }],
    ["berhenti total selain pembantu+offline", { ...base, fishEff: 0, goldenCatch: 0, startCoins: 500, noAutoCast: true, noMarket: true, ignoreG7: true, ignoreG8: true }],
    ["pasar tidak dipakai", { ...base, noMarket: true }],
    ["abaikan sistem Giliran 7 (peralatan/cuaca/event/bos/misi)", { ...base, ignoreG7: true }],
  ];
  for (const [label, prof] of variants) {
    const r = simulate(label, prof, debugSpeed);
    console.log(`${label}: Dc @ ${fmtTime(r.milestoneAt.Dc?.wall)}, ` +
      `Qi @ ${fmtTime(r.milestoneAt.Qi?.wall)}, zona akhir ${r.finalZone}/16`);
  }
}

/* Penilaian utama Giliran F: auto-clicker spam ketuk dengan
   umpan statis terbaik (manusia memilih sekali di awal, lalu
   spam tanpa bidik/sambaran/minigame) melawan aktif terampil.
   Keempat umpan statis disimulasikan; yang tercepat ke Dc
   adalah persona yang dinilai, bukan catatan kaki. */
if (results.aktif?.milestoneAt.Dc && results.autoclicker?.milestoneAt.Dc) {
  const ak = results.aktif;
  const staticBaits: BaitId[] = ["dasar", "kilat", "aroma", "tenang"];
  const acByBait = staticBaits.map((baitId) => ({
    baitId,
    result: baitId === "dasar"
      ? results.autoclicker
      : simulate(`autoclicker-${baitId}`,
          { ...(PROFILES.autoclicker as Profile), baitStrategy: baitId },
          debugSpeed),
  }));
  console.log("\n=== PENILAIAN GILIRAN F: AUTO-CLICKER UMPAN STATIS TERBAIK ===");
  const exactDays = (r: Result | undefined): string =>
    r?.milestoneAt.Dc
      ? (r.milestoneAt.Dc.wall / 86400).toFixed(2).replace(".", ",")
      : "—";
  for (const { baitId, result } of acByBait) {
    console.log(`auto-clicker umpan ${baitId} statis: Dc @ ` +
      `${fmtTime(result?.milestoneAt.Dc?.wall)} (hari ke-${exactDays(result)})`);
  }
  const acBest = acByBait
    .filter((x) => x.result?.milestoneAt.Dc)
    .sort((a, b) =>
      (a.result?.milestoneAt.Dc?.wall ?? Infinity) -
      (b.result?.milestoneAt.Dc?.wall ?? Infinity))[0];
  const acDasar = results.autoclicker;
  const ratioBest = acBest?.result?.milestoneAt.Dc && ak.milestoneAt.Dc
    ? acBest.result.milestoneAt.Dc.wall / ak.milestoneAt.Dc.wall : 0;
  const ratioDasar = acDasar.milestoneAt.Dc && ak.milestoneAt.Dc
    ? acDasar.milestoneAt.Dc.wall / ak.milestoneAt.Dc.wall : 0;
  console.log(`aktif terampil: Dc @ ${fmtTime(ak.milestoneAt.Dc?.wall)} ` +
    `(hari ke-${exactDays(ak)})`);
  console.log(`RASIO Giliran F: auto-clicker umpan statis terbaik ` +
    `(${acBest?.baitId})/aktif terampil = ${ratioBest.toFixed(3)}x ` +
    `(target >= 1,350x): ${ratioBest >= 1.35 ? "LOLOS" : "GAGAL"}`);
  console.log(`RASIO pembanding: auto-clicker umpan dasar/aktif terampil = ` +
    `${ratioDasar.toFixed(3)}x`);
  const santai = results.santai;
  if (santai?.milestoneAt.Dc) {
    const total = Object.values(santai.contributions)
      .reduce((a, b) => a + b, 0);
    const offlinePct = total > 0
      ? 100 * (santai.contributions.offline ?? 0) / total : 0;
    const santaiDays = santai.milestoneAt.Dc.wall / 86400;
    console.log(`santai: Dc @ ${fmtTime(santai.milestoneAt.Dc.wall)} ` +
      `(target hari ke-27,8-46,0): ` +
      `${santaiDays >= 27.75 && santaiDays <= 46 ? "LOLOS" : "GAGAL"}; ` +
      `offline ${offlinePct.toFixed(1).replace(".", ",")}% ` +
      `(target < 70%): ${offlinePct < 70 ? "LOLOS" : "GAGAL"}`);
  }
  console.log(`kontribusi manual auto-clicker dasar ` +
    `${(100 * (acDasar.contributions.manual ?? 0) /
      Math.max(1, Object.values(acDasar.contributions)
        .reduce((a, b) => a + b, 0))).toFixed(1)}% dari total ` +
    `(idle+sistem mendominasi).`);
}

if (args.includes("--json")) {
  console.log(JSON.stringify(results, null, 2));
}
