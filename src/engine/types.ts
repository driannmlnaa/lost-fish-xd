import type {
  AimGrade, BaitId, BiteGrade, SeasonStyleId,
} from "../data/balance";
import type { FishShapeId, MutationId, RarityId } from "../data/gameData";
import type { PetRoleId } from "../data/balance";
import type { GearSlotId } from "../data/gear";
import type {
  ExpeditionNodeId, ExpeditionRouteId, ExpeditionSupplyId,
} from "../data/expedition";

/* Versi save eksplisit mulai Giliran 3; Giliran 5 menaikkan ke 4
   (mutiara/Pelayaran, pohon skill dua lapis, gaya musim, pengaturan
   otomatisasi); Giliran 6 menaikkan ke 5 (rekor per spesies,
   mutasi, penghitung mekanik zona 9-12, statistik Ilahi/Kosmik);
   Giliran 7 menaikkan ke 6 (peralatan, cuaca/event, bos, misi
   harian/mingguan, cerita, ikan rahasia, zona 13-16); Giliran 8
   menaikkan ke 7 (pet, akuarium, masak, pasar, keranjang spesimen).
   Save lama dimigrasi engine/save.ts ke versi ini dengan default
   aman untuk field baru — rekor/spesimen lama tidak dikarang. */
export const SAVE_VERSION = 7;

export type Notation = "suffix" | "scientific";
/* Kualitas efek visual (Giliran 9): hanya tampilan, tidak pernah
   mengubah ekonomi/peluang/waktu tangkapan. */
export type FxQuality = "rendah" | "sedang" | "tinggi";
/* The game is English-only; the saved field stays for
   save compatibility and is always "en". */
export type GameLanguage = "en";
export type { AimGrade, BaitId, BiteGrade, SeasonStyleId };

/* Statistik keahlian mancing (Giliran F): bidik tahan-lepas dan
   jendela sambaran. Hanya lemparan manual; auto-cast tidak
   pernah mengisinya. */
export type SkillStats = {
  aimTepat: number;
  aimDekat: number;
  aimMeleset: number;
  bitePerfect: number;
  biteGood: number;
  biteMiss: number;
  bestStreak: number;
};

export const defaultSkillStats = (): SkillStats => ({
  aimTepat: 0, aimDekat: 0, aimMeleset: 0,
  bitePerfect: 0, biteGood: 0, biteMiss: 0, bestStreak: 0,
});
export type AutoBuyMode = "off" | "termurah" | "payback";

export type AutomationSettings = {
  autoCast: boolean;
  autoBuyMode: AutoBuyMode;
  /* Persen koin yang disisakan auto-beli (0/10/25/50). */
  autoBuyReservePct: number;
  autoPrestige: boolean;
  /* Auto-prestige Musim berjalan bila permata yang didapat >= ini. */
  autoPrestigeMinGems: number;
  /* Waktu auto-prestige terakhir (ms) untuk cooldown anti-putaran. */
  lastAutoPrestigeAt: number;
};

export const defaultAutomation = (): AutomationSettings => ({
  autoCast: false,
  autoBuyMode: "off",
  autoBuyReservePct: 25,
  autoPrestige: false,
  autoPrestigeMinGems: 25,
  lastAutoPrestigeAt: 0,
});

/* Rekor pribadi satu spesies (Giliran 6). Tetap melewati prestige
   Musim dan Pelayaran, sama seperti koleksi. */
export type FishRecord = {
  bestWeightKg: number;
  bestLengthCm: number;
  /* Mutasi bernilai tertinggi yang pernah didapat spesies ini. */
  bestMutationId: MutationId | null;
  /* Jumlah tangkapan bermutasi per jenis mutasi. */
  mutations: Partial<Record<MutationId, number>>;
};

/* Penghitung mekanik khusus zona 9-12 (Giliran 6). Tereset saat
   prestige/pelayaran (run baru), tidak dari offline. */
export type MechanicState = {
  gema: number;
  pantulan: number;
  awan: number;
  jejak: number;
  /* Giliran 7: Panas zona 13, pantulan mutasi zona 14
     (id mutasi yang dipantulkan, "" = tidak ada), siklus
     gerbang zona 15, Denyut zona 16. */
  surya: number;
  cermin: string;
  gerbang: number;
  inti: number;
};

export const defaultMechanic = (): MechanicState => ({
  gema: 0, pantulan: 0, awan: 0, jejak: 0,
  surya: 0, cermin: "", gerbang: 0, inti: 0,
});

/* Peralatan terpasang per slot + yang sudah dimiliki (Giliran 7).
   Dimiliki selamanya, tetap melewati Musim dan Pelayaran. */
export type GearState = {
  equipped: Record<GearSlotId, string>;
  owned: string[];
};

/* Event acak: tawaran menunggu pilihan, buff aktif, cooldown.
   Waktu memakai jam efektif (high-water, tidak mundur). */
export type EventState = {
  offerId: string;
  offerExpiresAt: number;
  activeId: string;
  activeChoiceId: string;
  activeUntil: number;
  cooldownUntil: number;
  lastOfferSlot: number;
};

export const defaultEvent = (): EventState => ({
  offerId: "", offerExpiresAt: 0, activeId: "", activeChoiceId: "",
  activeUntil: 0, cooldownUntil: 0, lastOfferSlot: -1,
});

/* Bos per zona: kemenangan per zona, cooldown gagal, hari
   kemenangan terakhir per zona (kunci harian lokal). */
export type BossState = {
  wins: Record<string, number>;
  lastWinDay: Record<string, string>;
  cooldownUntil: Record<string, number>;
  attempts: number;
  perfectWins: number;
};

export const defaultBoss = (): BossState => ({
  wins: {}, lastWinDay: {}, cooldownUntil: {}, attempts: 0, perfectWins: 0,
});

export type MissionEntry = {
  templateId: string;
  target: number;
  baseline: number;
  rewardCoins: number;
  claimed: boolean;
};

/* Kontrak tertunda (Giliran H): misi harian/mingguan yang belum
   terklaim saat periodenya berganti. Progresnya tetap berjalan
   dari baseline lama dan hadiahnya tetap bisa diklaim kapan
   pun; tidak ada yang hilang diam-diam karena absen. */
export type CarryoverEntry = MissionEntry & {
  period: "daily" | "weekly";
  periodKey: string;
};

export type MissionsState = {
  dailyKey: string;
  weeklyKey: string;
  daily: MissionEntry[];
  weekly: MissionEntry[];
  carryover: CarryoverEntry[];
};

export const defaultMissions = (): MissionsState => ({
  dailyKey: "", weeklyKey: "", daily: [], weekly: [], carryover: [],
});

/* ---------- Giliran H: ekspedisi endgame ---------- */

export type ExpeditionFishRecord = {
  count: number;
  bestWeightKg: number;
};

/* Satu perjalanan yang sedang berjalan; tersimpan di save jadi
   reload/prestige di tengah jalan tidak menghapusnya. */
export type ActiveExpedition = {
  seed: number;
  routeId: ExpeditionRouteId;
  baitId: BaitId;
  supplies: ExpeditionSupplyId[];
  /* Langkah berikutnya yang akan dimainkan (0..steps). */
  step: number;
  bekal: number;
  /* Hasil koin terkumpul, belum dibayar sampai pulang. */
  haulCoins: number;
  /* Cap hadiah perjalanan ini, dikunci saat berangkat. */
  capCoins: number;
  /* Faktor menyusut harian, dikunci saat berangkat. */
  dayFactor: number;
  /* ID ikan khas yang sudah didapat perjalanan ini. */
  fishCaught: string[];
  /* Catatan langkah terakhir untuk UI (maks beberapa baris). */
  log: string[];
  startedAt: number;
};

export type ExpeditionState = {
  totalRuns: number;
  completedRuns: number;
  failedRuns: number;
  /* Jurnal ikan khas ekspedisi, kunci ID ikan ekspedisi. */
  fish: Record<string, ExpeditionFishRecord>;
  /* Perjalanan dimulai hari ini (kunci harian jam server) untuk
     faktor menyusut hadiah. */
  runsDayKey: string;
  runsToday: number;
  active: ActiveExpedition | null;
  lastResult: string;
};

export const defaultExpedition = (): ExpeditionState => ({
  totalRuns: 0, completedRuns: 0, failedRuns: 0,
  fish: {}, runsDayKey: "", runsToday: 0,
  active: null, lastResult: "",
});

export type { ExpeditionNodeId, ExpeditionRouteId, ExpeditionSupplyId };

/* Progres ikan Forgotten. auroraEpic/ready = sisa sistem
   lama (dipertahankan demi save lama, tidak dipakai lagi).
   forgotten = 4 Misi Forgotten: misi yang sudah pernah
   selesai (rantai), umpan khusus yang sedang terpasang
   (baitQuestId, satu saja), dan penghitung syarat percobaan
   berjalan per misi (kunci "<questId>:<counter>").
   Field baru tanpa bump SAVE_VERSION: save lama default
   kosong; ikan Forgotten yang sudah tertangkap di koleksi
   tetap dihitung misi selesai. */
export type SecretState = {
  auroraEpic: number;
  ready: string[];
  forgotten: {
    completed: string[];
    baitQuestId: string | null;
    counters: Record<string, number>;
  };
};

export const defaultSecret = (): SecretState => ({
  auroraEpic: 0, ready: [],
  forgotten: { completed: [], baitQuestId: null, counters: {} },
});

/* ---------- Giliran 8: pet, akuarium, masak, pasar ---------- */

export type { PetRoleId };

/* Mode keranjang: tangkapan mana yang disimpan sebagai spesimen
   fisik (koinnya dilepas) dan mana yang dijual seperti biasa.
   Default "jual" = perilaku lama persis. */
export type BasketMode = "jual" | "umum" | "pilihan" | "semua";

/* Satu ikan fisik di keranjang/pajangan. baseValue = nilai koin
   yang dilepas saat tangkapan disimpan (biaya peluangnya).
   favorite/record = terlindung: tidak bisa dijual/dimasak/dilepas
   tanpa konfirmasi eksplisit. */
export type Specimen = {
  uid: string;
  fishId: string;
  rarityId: RarityId;
  mutationId: MutationId | null;
  zoneId: string;
  weightKg: number;
  lengthCm: number;
  baseValue: number;
  caughtAt: number;
  favorite: boolean;
  record: boolean;
  /* "manual" | "auto" | "pet" — asal spesimen, untuk UI/statistik. */
  source: string;
};

export type PetProgress = {
  level: number;
  xp: number;
  catches: number;
  goldenHelps: number;
};

export type BuffCategory = "semua" | "manual" | "mutasi" | "bos";

export type CookingBuff = {
  recipeId: string;
  category: BuffCategory;
  /* Besar buff disimpan saat hidangan dipakai (fraksi, mis. 0,36
     = +36%), jadi naik level dapur sesudahnya tidak mengubahnya. */
  magnitude: number;
  until: number;
};

/* Tata akuarium (Giliran G): murni kosmetik, tidak memberi
   bonus apa pun — bonus set lama tidak berubah. Urutan
   pajangan = urutan array displays; layout per uid mengatur
   lajur renang dan arah hadap. Ukuran tampil tidak diatur
   pemain (permintaan Andrian 2 Jan 2027): semua ikan mini,
   kecuali mutasi Giant (raksasa) yang tampil besar — lihat
   DermagaScreen. Save lama yang masih menyimpan size di
   layout tetap termuat, field itu diabaikan saat migrasi.
   Field baru tanpa bump SAVE_VERSION: save lama default tema
   bambu, tanpa dekorasi, lajur diturunkan dari urutan. */
export type AquariumThemeId =
  | "bambu-pagi" | "karang-warna" | "palung-kristal" | "samudra-bintang";
export type AquariumLane = "atas" | "tengah" | "bawah";
export type AquariumLayoutEntry = {
  lane: AquariumLane;
  flip: boolean;
};

export type SystemsState = {
  basketMode: BasketMode;
  /* Auto-cast ikut menyimpan hanya bila pemain menyalakannya
     sendiri (default mati: otomatisasi tidak diam-diam menahan
     ikan langka/rekor). */
  basketAutoStore: boolean;
  inventory: Specimen[];
  pet: {
    owned: Partial<Record<PetRoleId, PetProgress>>;
    activeId: PetRoleId | null;
    /* Waktu tangkapan pet berikutnya (ms, jam sistem tersinkron). */
    nextCatchAt: number;
    lastCatchText: string;
  };
  aquarium: {
    level: number;
    displays: Specimen[];
    theme: AquariumThemeId;
    /* ID dekorasi terpasang (data/systems.ts), maks 4. */
    decor: string[];
    /* Tata per spesimen pajangan, kunci uid. Hanya uid yang
       sedang dipajang yang sah; sisanya dibuang saat migrasi. */
    layout: Record<string, AquariumLayoutEntry>;
  };
  cooking: {
    level: number;
    queue: { recipeId: string; startedAt: number; readyAt: number } | null;
    dishes: Record<string, number>;
    buffs: CookingBuff[];
    cookDayKey: string;
    cookedToday: number;
    useDayKey: string;
    usedToday: number;
    totalCooked: number;
    totalUsed: number;
  };
  market: {
    level: number;
    /* Posisi Kontrak Kotak Ikan: unit + total biaya beli. */
    units: number;
    costBasis: number;
    turnoverDayKey: string;
    turnoverUsed: number;
    lastTradeAt: number;
    totalTrades: number;
    totalProfit: number;
  };
  stats: {
    stored: number;
    displayed: number;
    petCatches: number;
    specimensSold: number;
    specimensCooked: number;
  };
};

export const defaultSystems = (): SystemsState => ({
  basketMode: "jual",
  basketAutoStore: false,
  inventory: [],
  pet: { owned: {}, activeId: null, nextCatchAt: 0, lastCatchText: "" },
  aquarium: { level: 0, displays: [], theme: "bambu-pagi", decor: [], layout: {} },
  cooking: {
    level: 0, queue: null, dishes: {}, buffs: [],
    cookDayKey: "", cookedToday: 0, useDayKey: "", usedToday: 0,
    totalCooked: 0, totalUsed: 0,
  },
  market: {
    level: 0, units: 0, costBasis: 0,
    turnoverDayKey: "", turnoverUsed: 0, lastTradeAt: 0,
    totalTrades: 0, totalProfit: 0,
  },
  stats: {
    stored: 0, displayed: 0, petCatches: 0,
    specimensSold: 0, specimensCooked: 0,
  },
});

export type GameState = {
  version: typeof SAVE_VERSION;
  coins: number;
  /* Permata yang belum dibelanjakan; hanya ini yang memberi +4%
     pasif. Membeli skill Musim mengurangi saldo ini. */
  gems: number;
  runEarned: number;
  lifetimeEarned: number;
  catches: number;
  casts: number;
  crits: number;
  goldenCaught: number;
  /* Statistik minigame tarik ikan (Giliran 2). */
  reelWins: number;
  reelFails: number;
  reelSkips: number;
  /* Zona aktif dan zona terbuka memakai ID tetap, bukan indeks. */
  zoneId: string;
  unlockedZoneIds: string[];
  prestigeCount: number;
  generators: Record<string, number>;
  upgrades: Record<string, number>;
  /* Kunci koleksi = ID ikan tetap (mis. "naga-kolam"). */
  collection: Record<string, number>;
  /* Cadangan jumlah tangkapan saat code tester mengosongkan
     index. Null = tidak sedang dalam keadaan index kosong
     hasil tester. Code tester full menggabungkan cadangan
     ini (nilai terbesar menang) lalu mengosongkannya lagi,
     jadi memeriksa preview kosong/full tidak menghapus
     jumlah tangkapan lama. Field baru tanpa bump
     SAVE_VERSION: save lama default null. */
  indexTesterBackup: Record<string, number> | null;
  claimed: string[];
  /* Hash code redeem yang sudah diklaim (data/redeem.ts);
     bertahan melewati prestige/pelayaran. Field baru tanpa
     bump SAVE_VERSION: save lama default kosong. */
  redeemedCodes: string[];
  sound: boolean;
  /* --- Giliran 9: presentasi (visual/animasi/suara) ---
     Field baru tanpa bump SAVE_VERSION: save lama tidak punya,
     migrasi mengisi default aman; progres tidak tersentuh. */
  fxQuality: FxQuality;
  language: GameLanguage;
  /* Pilihan kurangi gerak di dalam game; efektif = ini ATAU
     pengaturan reduced-motion sistem. */
  fxReducedMotion: boolean;
  /* Getar HP saat sambaran/minigame (Giliran E). Field baru
     tanpa bump SAVE_VERSION: save lama default nyala. */
  fxVibrate: boolean;
  /* Volume efek suara 0..1 (sound=false tetap mute utama). */
  sfxVolume: number;
  /* Volume ambience air 0..1; 0 = ambience mati. */
  musicVolume: number;
  notation: Notation;
  notationNoticeSeen: boolean;
  /* Versi catatan pembaruan yang banner awalnya sudah
     ditutup pemain ("" = belum pernah). Banner tampil
     sekali per versi WHATS_NEW; field baru tanpa bump
     SAVE_VERSION, save lama default "". */
  whatsNewSeenVersion: string;
  /* --- Giliran 10: onboarding ---
     Langkah tutorial 0..4; 99 = selesai/dilewati. Field baru
     tanpa bump SAVE_VERSION: pemain lama hasil migrasi langsung
     99 (tidak dipaksa tutorial), pemain baru mulai 0. */
  tutorialStep: number;
  /* --- Giliran F: keputusan & keahlian mancing ---
     Pilihan umpan (tanpa stok, bertahan melewati prestige),
     rentetan sambaran sempurna saat ini (ber-cap, putus oleh
     sambaran tidak sempurna/auto-cast/prestige), dan statistik
     keahlian. Field baru tanpa bump SAVE_VERSION: save lama
     default umpan dasar + rentetan 0. */
  baitId: BaitId;
  perfectStreak: number;
  skillStats: SkillStats;
  /* --- Giliran 5 --- */
  /* Saldo mutiara yang bisa dibelanjakan ke pohon Pelayaran. */
  pearls: number;
  /* Total mutiara seumur hidup; pengali Pelayaran dihitung dari
     ini, jadi mutiara terbelanja tetap memberi pengali. */
  pearlsTotal: number;
  pelayaranCount: number;
  /* ID skill yang dimiliki tiap lapis (data/skills.ts). */
  musimSkills: string[];
  pelayaranSkills: string[];
  /* Gaya musim run ini, dipilih saat Pindah Musim. */
  seasonStyle: SeasonStyleId;
  automation: AutomationSettings;
  /* Statistik + jejak otomatisasi terakhir (untuk panel UI). */
  autoCasts: number;
  autoBuys: number;
  autoPrestiges: number;
  lastAutoBuy: string;
  /* --- Giliran 6 --- */
  /* Rekor per spesies, kunci ID ikan tetap. */
  records: Record<string, FishRecord>;
  /* Tangkapan mendarat beruntun tanpa mutasi (pity mutasi). */
  mutationPity: number;
  /* Statistik mutasi + rarity baru + tangkapan sempurna. */
  mutationsCaught: number;
  ilahiCaught: number;
  kosmikCaught: number;
  perfectReels: number;
  mechanic: MechanicState;
  /* --- Giliran 7 --- */
  gear: GearState;
  event: EventState;
  boss: BossState;
  missions: MissionsState;
  /* Giliran H: ekspedisi endgame + jurnal ikan khasnya.
     Field baru tanpa bump SAVE_VERSION: save lama default
     belum pernah ekspedisi. */
  expedition: ExpeditionState;
  secret: SecretState;
  storyRead: string[];
  /* --- Giliran 8 --- */
  systems: SystemsState;
  /* Jam efektif high-water (ms): tidak pernah mundur walau jam
     perangkat dimundurkan; cuaca/misi/bos/event memakai ini. */
  clockMs: number;
  highestZoneEver: number;
  generatorsBought: number;
  eventChoices: number;
  dailyMissionsClaimed: number;
  weeklyMissionsClaimed: number;
  /* Penghasilan offline yang menunggu di box freezer
     belakang character: belum masuk dompet, baru nambah
     saat box dipencet (claimOfflineBox). Tersimpan di save
     supaya tidak hilang/dobel antar login; login berikutnya
     menumpuk ke box yang sama bila belum dibuka. Field baru
     tanpa bump SAVE_VERSION: save lama default null. */
  offlineBox: {
    coins: number; petGain: number; elapsedSec: number;
    capSec: number; ratePct: number;
  } | null;
  lastSeen: number;
  startedAt: number;
};

/* Ikan yang sudah ter-roll; hadiah ikan besar menunggu hasil
   minigame. value = nilai dasar sebelum pengali hasil tarik:
   fishValue (kritis, mutasi, mekanik zona) + manualBonus
   (fraksi cps dari tangan pemain/auto-cast). Spesimen keranjang
   hanya menyimpan komponen fishValue. */
export type PendingCatch = {
  fishId: string;
  name: string;
  color: string;
  shape: FishShapeId;
  rarityId: RarityId;
  value: number;
  fishValue?: number;
  manualBonus?: number;
  crit: boolean;
  isNew: boolean;
  zoneId: string;
  mutationId: MutationId | null;
  weightKg: number;
  lengthCm: number;
  /* Pengali mekanik zona yang sudah masuk value (1 = tidak ada). */
  mechanicMult: number;
  mechanicLabel: string | null;
  /* Ikan Forgotten dari lemparan penentu umpan khusus:
     secretId = ID ikannya, forgottenQuestId = misi yang
     umpannya dipakai. Menang menyelesaikan misi; gagal/
     lepas/mundur menghancurkan umpan + mereset misi. */
  secretId: string | null;
  forgottenQuestId?: string | null;
  /* Keahlian lemparan ini (Giliran F, manual saja): tingkat
     bidik/sambaran dan pengali gabungannya yang sudah masuk
     value/fishValue/manualBonus. Auto-cast tidak mengisinya. */
  aimGrade?: AimGrade;
  biteGrade?: BiteGrade;
  skillMult?: number;
  skillLabel?: string | null;
};

export type BuyAmt = 1 | 10 | 100 | "max";
