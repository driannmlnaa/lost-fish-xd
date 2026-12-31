import { G7, G8 } from "../data/balance";
import { GENERATORS, UPGRADES, ZONES } from "../data/gameData";
import { SKILL_BRANCHES, type SkillDef } from "../data/skills";
import {
  cpsOf, effIncomePerSec, generatorPurchase, generatorUnlocked,
  nextZone, up, upgradeCost,
} from "./economy";
import type { GameState } from "./types";

/* Helper presentasi Giliran 10 (UI/UX): perkiraan waktu mampu
   membeli, tujuan berikutnya di HUD, dan geometri peta pohon
   skill. Semua angka dibaca dari engine yang sama dengan game
   (harga, cps, penghasilan efektif) — file ini tidak mengubah
   ekonomi, peluang, atau progres apa pun. */

/* Durasi ramah Bahasa Indonesia. Nilai tidak valid/tidak
   terhingga tidak pernah ditampilkan sebagai angka pasti. */
export function durationText(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "belum bisa diperkirakan";
  if (sec < 1) return "sekarang";
  if (sec < 60) return `±${Math.ceil(sec)} dtk`;
  if (sec < 3600) {
    const mins = Math.ceil(sec / 60);
    return `±${mins} mnt`;
  }
  if (sec < 86400) {
    const hours = Math.floor(sec / 3600);
    const mins = Math.round((sec % 3600) / 60);
    return mins > 0 ? `±${hours} jam ${mins} mnt` : `±${hours} jam`;
  }
  const days = Math.floor(sec / 86400);
  const hours = Math.round((sec % 86400) / 3600);
  return hours > 0 && hours < 24
    ? `±${days} hari ${hours} jam`
    : `±${days} hari`;
}

/* Detik sampai mampu membeli pada laju penghasilan saat ini.
   null = tidak bisa diperkirakan (penghasilan nol/tidak
   terhingga/NaN); 0 = sudah mampu. Perkiraan ini mengasumsikan
   laju sekarang tetap — mancing manual, offline, dan pembelian
   lain bisa mengubahnya, jadi UI selalu menuliskannya "±". */
export function timeToAffordSec(
  cost: number, coins: number, incomePerSec: number,
): number | null {
  if (!Number.isFinite(cost) || !Number.isFinite(coins)) return null;
  if (coins >= cost) return 0;
  if (!Number.isFinite(incomePerSec) || incomePerSec <= 0) return null;
  const sec = (cost - coins) / incomePerSec;
  return Number.isFinite(sec) && sec >= 0 ? sec : null;
}

export function etaText(
  cost: number, coins: number, incomePerSec: number,
): string {
  const sec = timeToAffordSec(cost, coins, incomePerSec);
  if (sec === null) return "waktu belum bisa diperkirakan";
  if (sec === 0) return "bisa dibeli sekarang";
  return `mampu dalam ${durationText(sec)}`;
}

export type NextGoal = {
  kind: "lempar" | "zona" | "pembantu" | "upgrade" | "selesai";
  label: string;
  cost: number;
  progress: number; // 0..1
  etaSec: number | null;
  affordable: boolean;
  tab: "mancing" | "peta" | "kru" | "talenta";
};

/* Tujuan berikutnya buat HUD: pembelian berarti terdekat
   (zona berikutnya, pembantu ×1 termurah yang belum mampu,
   upgrade termurah yang belum mampu). Bila ada yang sudah
   mampu, yang ditampilkan adalah yang termahal di antara
   yang mampu — langkah terbesar yang bisa diambil sekarang.
   ETA memakai penghasilan efektif engine (otomatis + asumsi
   mancing manual 35% sesi, sama seperti payback auto-beli). */
export function nextGoal(s: GameState): NextGoal {
  /* "Lempar pertama" hanya untuk save yang benar-benar kosong.
     Save lama hasil migrasi bisa punya koin/progres tetapi
     penghitung casts/catches masih 0 (field itu belum ada di
     versi save lama, diisi 0 saat migrasi) — pemain seperti itu
     sudah pernah bermain, jadi tujuannya pembelian berikutnya,
     bukan lemparan pertama dengan bar kosong (Giliran A). */
  const trulyFresh =
    s.casts === 0 && s.catches === 0 && s.coins <= 0 &&
    s.lifetimeEarned <= 0 && s.runEarned <= 0 && s.gems <= 0 &&
    s.prestigeCount === 0 && s.unlockedZoneIds.length <= 1 &&
    Object.values(s.generators).every((n) => !n) &&
    Object.values(s.upgrades).every((n) => !n);
  if (trulyFresh) {
    return {
      kind: "lempar", label: "Lempar umpan pertamamu",
      cost: 0, progress: 0, etaSec: null, affordable: true,
      tab: "mancing",
    };
  }
  const income = effIncomePerSec(s);
  type Candidate = Omit<NextGoal, "progress" | "etaSec" | "affordable">;
  const candidates: Candidate[] = [];
  const zone = nextZone(s);
  if (zone) {
    candidates.push({
      kind: "zona", label: `Buka ${zone.name}`, cost: zone.cost, tab: "peta",
    });
  }
  for (const g of GENERATORS) {
    if (!generatorUnlocked(s, g)) continue;
    const purchase = generatorPurchase(g, s.generators[g.id] ?? 0, s.coins, 1);
    candidates.push({
      kind: "pembantu", label: `Beli ${g.name}`, cost: purchase.cost,
      tab: "kru",
    });
  }
  for (const u of UPGRADES) {
    candidates.push({
      kind: "upgrade", label: `Naikkan ${u.name}`,
      cost: upgradeCost(u.cost, u.growth, up(s, u.id)), tab: "talenta",
    });
  }
  if (candidates.length === 0) {
    return {
      kind: "selesai", label: "Semua zona terbuka",
      cost: 0, progress: 1, etaSec: null, affordable: false, tab: "peta",
    };
  }
  const affordable = candidates.filter((c) => s.coins >= c.cost);
  const chosen = affordable.length > 0
    ? affordable.reduce((a, b) => (b.cost > a.cost ? b : a))
    : candidates.reduce((a, b) =>
        (b.cost - s.coins < a.cost - s.coins ? b : a));
  return {
    ...chosen,
    progress: chosen.cost > 0
      ? Math.max(0, Math.min(1, s.coins / chosen.cost)) : 1,
    etaSec: timeToAffordSec(chosen.cost, s.coins, income),
    affordable: s.coins >= chosen.cost,
  };
}

/* Penghasilan otomatis saja (tanpa asumsi manual) buat label
   ETA yang jujur di kartu: pemain yang berhenti mancing tetap
   sampai, hanya lebih lama. */
export const autoIncomePerSec = (s: GameState): number => cpsOf(s);

/* ---------- Geometri peta pohon skill (nomor 82) ---------- */

/* Peta sempit-tinggi supaya pohon muat UTUH di layar
   penuh HP (tidak kepotong/offside): lebar 432 diskala
   ±0,85 di 390px, label 15px tampil ±13px. */
export const SKILL_MAP = { width: 432, height: 680 } as const;

/* Posisi node: 3 kolom cabang rapi, 4 tingkat ke bawah,
   zigzag sangat kecil, capstone tepat di tengah kolom dan
   sedikit lebih besar. Deterministik dari cabang+tingkat. */
export function skillNodePos(def: SkillDef): { x: number; y: number; r: number } {
  const branches = SKILL_BRANCHES.filter((b) => b.layer === def.layer);
  const col = Math.max(0, branches.findIndex((b) => b.id === def.branch));
  const colX = [72, 216, 360][col] ?? 216;
  const zigzag = [-8, 8, -6, 0][def.tier - 1] ?? 0;
  const y = [96, 258, 420, 582][def.tier - 1] ?? 96;
  return { x: colX + zigzag, y, r: def.tier === 4 ? 36 : 32 };
}

export const SKILL_SCALE_MIN = 0.55;
export const SKILL_SCALE_MAX = 2.4;

export const clampSkillScale = (scale: number): number =>
  Math.min(SKILL_SCALE_MAX, Math.max(SKILL_SCALE_MIN,
    Number.isFinite(scale) ? scale : 1));

/* Batasi geser peta supaya peta tidak hilang dari layar:
   tepi konten boleh melewati tepi viewport paling jauh
   sebesar margin, dan bila konten lebih kecil dari viewport
   ia ditengahkan. */
export function clampSkillPan(
  tx: number, ty: number, scale: number,
  viewW: number, viewH: number,
): { tx: number; ty: number } {
  const margin = 40;
  const contentW = SKILL_MAP.width * scale;
  const contentH = SKILL_MAP.height * scale;
  const clampAxis = (t: number, content: number, view: number): number => {
    if (!Number.isFinite(t)) return 0;
    if (content <= view) return (view - content) / 2;
    return Math.min(margin, Math.max(view - content - margin, t));
  };
  return {
    tx: clampAxis(tx, contentW, viewW),
    ty: clampAxis(ty, contentH, viewH),
  };
}

/* Skala yang memuat seluruh lebar peta di viewport: di
   layar penuh HP 390px skalanya ±0,85, label 15px tampil
   ±13px dan seluruh pohon terlihat utuh. */
export const skillFitScale = (viewW: number): number =>
  clampSkillScale(viewW / SKILL_MAP.width);

/* Skala awal peta non-layar-penuh: tidak pernah di bawah
   0,95 supaya label terbaca. Di layar penuh skala awal =
   fit utuh (lihat SkillTreeMap), pohon tidak kepotong. */
export const SKILL_INITIAL_MIN_SCALE = 0.95;
export const skillInitialScale = (viewW: number): number =>
  clampSkillScale(Math.max(skillFitScale(viewW), SKILL_INITIAL_MIN_SCALE));

/* Pohon Pelayaran hanya ditampilkan penuh sesudah pemain
   benar-benar pernah berlayar (punya mutiara / pernah
   Pelayaran / sudah punya skill-nya). Sebelum itu cukup satu
   petunjuk cara membukanya; syarat berlayarnya sendiri ada di
   kartu Pelayaran (zona >= 8 dan run >= 1 Sx, balance.ts). */
export const pelayaranTreeUnlocked = (s: GameState): boolean =>
  s.pearlsTotal > 0 || s.pelayaranCount > 0 ||
  s.pelayaranSkills.length > 0;

/* ---------- Navigasi & unlock bertahap (Giliran B) ---------- */

/* Lima tab utama di bilah bawah. Misi dan Pengaturan bukan tab:
   keduanya layar penuh dari ikon HUD (trofi/gerigi), supaya
   bilah bawah tidak sesak dan Pengaturan & Save terpisah dari
   Misi. Semua layar tetap maksimal 2 ketukan dari tab relevan
   (FEATURE_MAP di bawah, dites sim/ux-nav-test.ts). */
/* "mancing" = home default tanpa panel (bukan menu bawah);
   "peta" = popup dari ikon di atas Auto (bukan menu bawah);
   "koleksi" = popup tengah dari ikon adegan di bawah Pasar
   (bukan menu bawah). Menu bawah empat: item, kru, talenta,
   dermaga. */
export type MainTab =
  | "mancing" | "peta" | "joran" | "item" | "kru" | "talenta" | "koleksi" | "dermaga";
export type ScreenId = MainTab | "misi" | "pengaturan";

export const MAIN_TABS: readonly MainTab[] = [
  "mancing", "peta", "joran", "item", "kru", "talenta", "koleksi", "dermaga",
];

export type UnlockState = { unlocked: boolean; reason: string };

const OPEN: UnlockState = { unlocked: true, reason: "" };

/* Zona tertinggi yang PERNAH dibuka (bukan musim ini): pemain
   lama dan pemain yang baru Pindah Musim tidak pernah dikunci
   lagi dari tab/sistem yang sudah pernah ia buka. Save lama
   hasil migrasi mengisi highestZoneEver dari zona terbukanya. */
export const highestZoneReached = (s: GameState): number =>
  Math.max(s.unlockedZoneIds.length, s.highestZoneEver);

const zoneNameAt = (zoneNumber: number): string =>
  ZONES[zoneNumber - 1]?.name ?? `zona ${zoneNumber}`;

/* Tab terbuka bertahap: Mancing/Peta/Joran/Item/Kru/Talenta selalu terbuka
   (inti menit pertama + tutorial). Koleksi relevan sesudah
   tangkapan pertama; Dermaga relevan saat sistem pertamanya
   (Akuarium, zona 3) mendekat. Tab terkunci tetap terlihat
   bergembok dengan alasan — pratinjau tujuan, bukan jalan
   buntu — dan ketukan padanya menjelaskan syaratnya. */
export function tabUnlock(s: GameState, tab: MainTab): UnlockState {
  if (tab === "koleksi") {
    const played = s.catches > 0 ||
      Object.keys(s.collection).length > 0 || s.lifetimeEarned > 0;
    return played ? OPEN : {
      unlocked: false,
      reason: "Koleksi terbuka sesudah tangkapan pertamamu. " +
        "Lempar umpan dulu di tab Mancing.",
    };
  }
  if (tab === "dermaga") {
    const systemsTouched =
      s.systems.aquarium.level > 0 ||
      Object.keys(s.systems.pet.owned).length > 0 ||
      s.systems.cooking.level > 0 || s.systems.market.level > 0 ||
      s.systems.inventory.length > 0;
    return highestZoneReached(s) >= G8.aquarium.unlockZone ||
      systemsTouched ? OPEN : {
      unlocked: false,
      reason: `Dermaga terbuka di zona ${G8.aquarium.unlockZone} ` +
        `(${zoneNameAt(G8.aquarium.unlockZone)}): di sana ada ` +
        "akuarium, pet, dapur masak, dan pasar ikan. " +
        `Sekarang kamu di zona ${s.unlockedZoneIds.length} ` +
        `dari ${ZONES.length}.`,
    };
  }
  return OPEN;
}

export type ScenePanelId = "cuaca" | "event" | "bos" | "pasar";

/* Ikon adegan (cuaca/event/bos/pasar) selalu terlihat di
   adegan; panelnya menjelaskan keadaan terkunci dengan syarat
   persis dari balance.ts. Cuaca/event/pasar mengikuti zona
   musim ini karena efeknya memang mati di bawah zona syarat
   (economy.ts), jadi sesudah Pindah Musim panelnya jujur
   menyebut zona yang harus dibuka lagi — ikonnya tidak hilang
   dan pemain lama tidak kehilangan jalurnya. */
export function scenePanelUnlock(
  s: GameState, panel: ScenePanelId,
): UnlockState {
  const zonesNow = s.unlockedZoneIds.length;
  if (panel === "cuaca" && zonesNow < G7.weather.unlockZone) {
    return {
      unlocked: false,
      reason: `Cuaca mulai berpengaruh di zona ` +
        `${G7.weather.unlockZone} (${zoneNameAt(G7.weather.unlockZone)}). ` +
        "Di Kolam Desa langitnya selalu ramah: tangkapanmu " +
        "tidak kena bonus maupun hukuman cuaca.",
    };
  }
  if (panel === "event" && zonesNow < G7.event.unlockZone) {
    return {
      unlocked: false,
      reason: `Event keputusan mulai muncul di zona ` +
        `${G7.event.unlockZone} (${zoneNameAt(G7.event.unlockZone)}). ` +
        "Nanti ada tawaran pilihan berhadiah yang harus kamu " +
        "putuskan sendiri dalam 10 menit.",
    };
  }
  if (panel === "pasar" && zonesNow < G8.market.unlockZone &&
      s.systems.market.level === 0) {
    return {
      unlocked: false,
      reason: `Pasar Ikan terbuka di zona ${G8.market.unlockZone} ` +
        `(${zoneNameAt(G8.market.unlockZone)}). Di sana ikan ` +
        "spesimen di keranjang bisa dijual mengikuti harga " +
        "pasar yang naik-turun.",
    };
  }
  return OPEN;
}

/* Petunjuk kartu tujuan yang menyesuaikan layar aktif:
   tidak pernah menyuruh mengetuk tombol yang tidak ada di
   layar itu. Di layar tujuan sendiri petunjuknya menyebut
   aksi di layar itu; di layar lain kartu ini sendiri yang
   diketuk buat pindah. */
export function goalHint(goal: NextGoal, current: ScreenId): string {
  const tabName = goal.tab === "mancing" ? "Mancing"
    : goal.tab === "peta" ? "Peta"
    : goal.tab === "kru" ? "Kru" : "Talenta";
  const onGoalScreen = current === goal.tab;
  if (goal.kind === "lempar") {
    return onGoalScreen
      ? "ketuk tombol oranye Lempar Umpan di bawah adegan"
      : "ketuk kartu ini buat kembali ke home, lalu Lempar Umpan";
  }
  if (goal.kind === "selesai") {
    return onGoalScreen
      ? "semua zona sudah terbuka — kejar rekor & koleksi"
      : "ketuk kartu ini buat melihat Peta Perairan";
  }
  if (goal.affordable) {
    return onGoalScreen
      ? goal.tab === "peta"
        ? "bisa dibuka sekarang di peta ini"
        : "bisa dibeli sekarang di menu ini"
      : `bisa dibeli sekarang — ketuk buat ke menu ${tabName}`;
  }
  return goal.etaSec === null
    ? "waktu belum bisa diperkirakan"
    : `mampu dalam ${durationText(goal.etaSec)} bila terus mancing`;
}

/* Peta ketukan fitur lama -> lokasi baru (Giliran B).
   taps = ketukan dari tab utama yang relevan sampai fitur
   terlihat/bisa dipakai; semuanya <= 2. Dites di
   sim/ux-nav-test.ts supaya tidak ada fitur yang hilang
   atau menjauh diam-diam saat navigasi berubah lagi. */
export type FeatureRoute = {
  feature: string;
  from: string;
  path: string;
  taps: number;
};

export const FEATURE_MAP: readonly FeatureRoute[] = [
  { feature: "Lempar umpan / ketuk air", from: "Mancing", path: "tombol Lempar Umpan di bawah adegan", taps: 1 },
  { feature: "Latihan tarik ikan", from: "Mancing", path: "tombol Latihan Tarik Ikan di bawah statistik", taps: 1 },
  { feature: "Auto-cast nyala/mati", from: "Mancing", path: "chip Auto-cast di bawah statistik (sesudah skill-nya)", taps: 1 },
  { feature: "Cuaca + ramalan", from: "Mancing", path: "ikon Cuaca di adegan", taps: 1 },
  { feature: "Event keputusan", from: "Mancing", path: "ikon Event di adegan (badge saat ada tawaran)", taps: 1 },
  { feature: "Bos zona", from: "Mancing", path: "ikon Bos di adegan, lalu Tantang", taps: 2 },
  { feature: "Pasar ikan (ringkasan + buff/keranjang/pet)", from: "Mancing", path: "ikon Pasar di adegan, lalu Buka Pasar di Dermaga", taps: 2 },
  { feature: "Mekanik khusus zona 9-16", from: "Mancing", path: "strip mekanik di bawah statistik", taps: 0 },
  { feature: "Buka/pindah zona", from: "Peta", path: "tab Peta", taps: 1 },
  { feature: "Pembantu otomatis + sinergi", from: "Kru", path: "menu Kru", taps: 1 },
  { feature: "Talenta tanpa batas", from: "Talenta", path: "menu Talenta", taps: 1 },
  { feature: "16 joran tangga rarity + gambar", from: "Joran", path: "menu Joran paling kiri", taps: 1 },
  { feature: "Peralatan pilihan", from: "Item", path: "menu Item", taps: 1 },
  { feature: "Koleksi ikan + rarity/mutasi/rekor", from: "Koleksi", path: "ikon Koleksi di adegan, di bawah Pasar", taps: 1 },
  { feature: "Ikan rahasia legenda", from: "Koleksi", path: "ikon Koleksi di adegan, bagian Ikan Rahasia Legenda", taps: 1 },
  { feature: "Keranjang spesimen", from: "Dermaga", path: "tab Dermaga, bagian atas", taps: 1 },
  { feature: "Akuarium", from: "Dermaga", path: "tab Dermaga, subtab Akuarium", taps: 2 },
  { feature: "Pet", from: "Dermaga", path: "tab Dermaga, subtab Pet", taps: 2 },
  { feature: "Dapur masak", from: "Dermaga", path: "tab Dermaga, subtab Masak", taps: 2 },
  { feature: "Pasar ikan (jual/beli posisi)", from: "Dermaga", path: "tab Dermaga, subtab Pasar", taps: 2 },
  { feature: "Pindah Musim (prestige 1)", from: "tab mana pun", path: "ikon trofi Misi di HUD", taps: 1 },
  { feature: "Pelayaran (prestige 2)", from: "tab mana pun", path: "ikon trofi Misi di HUD, kartu Pelayaran", taps: 1 },
  { feature: "Otomatisasi", from: "tab mana pun", path: "ikon trofi Misi di HUD, panel Otomatisasi", taps: 1 },
  { feature: "Pohon skill Musim", from: "Talenta", path: "menu Talenta, tombol Skill Musim di atas", taps: 2 },
  { feature: "Pohon skill Pelayaran", from: "tab mana pun", path: "ikon trofi Misi di HUD, gulir ke pohon skill", taps: 1 },
  { feature: "Misi harian + kontrak mingguan/tertunda + klaim semua", from: "tab mana pun", path: "ikon trofi Misi di HUD (badge = hadiah siap)", taps: 1 },
  { feature: "Ekspedisi endgame + Jurnal Ikan Ekspedisi", from: "tab mana pun", path: "ikon trofi Misi di HUD, bagian Ekspedisi Akhir Langit", taps: 1 },
  { feature: "Achievement", from: "tab mana pun", path: "ikon trofi Misi di HUD, bagian Achievement", taps: 1 },
  { feature: "Statistik", from: "tab mana pun", path: "ikon trofi Misi di HUD, bagian Statistik", taps: 1 },
  { feature: "Pengaturan suara/format/kualitas/gerak", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD", taps: 1 },
  { feature: "Ekspor/impor/unduh save", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD, bagian save", taps: 1 },
  { feature: "Cadangan server + pulihkan/hapus", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD, Cadangan server", taps: 1 },
  { feature: "Ulangi tutorial", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD", taps: 1 },
  { feature: "Hapus save mulai dari nol", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD, paling bawah", taps: 1 },
  { feature: "Mute suara cepat", from: "tab mana pun", path: "ikon gerigi Pengaturan di HUD, tombol Suara", taps: 2 },
];

/* Model tinggi layar mancing 360x800 (px) sesudah strip
   cuaca/event/bos/pasar pindah jadi ikon adegan. Angka ini
   mencerminkan kelas Tailwind di Hud/FishingScreen/TabBar;
   tesnya menjaga totalnya <= 800 supaya layar mancing muat
   tanpa gulir. Ini model, BUKAN bukti visual viewport persis
   — itu tetap BELUM DITES sampai difoto di HP asli. */
export const FISHING_HEIGHT_MODEL = {
  hud: 126, // baris koin/ikon 52 + kartu tujuan 52 + padding/gap 22
  scene: 272, // 34dvh dari 800
  castButton: 68, // mt-2 + tombol ~60
  stats: 60, // pt-2 + kartu ~52
  mechanicStrip: 62, // hanya zona bermekanik (9-16), termasuk mb-2
  practiceRow: 52, // tombol 44 + pb-1 + sisa napas
  tabBar: 64, // ikon 23 + label 12 + padding, tanpa safe-area
  pagePadding: 16, // pb-4 layar mancing
} as const;

export const fishingHeightTotal = (withMechanic: boolean): number =>
  FISHING_HEIGHT_MODEL.hud + FISHING_HEIGHT_MODEL.scene +
  FISHING_HEIGHT_MODEL.castButton + FISHING_HEIGHT_MODEL.stats +
  (withMechanic ? FISHING_HEIGHT_MODEL.mechanicStrip : 0) +
  FISHING_HEIGHT_MODEL.practiceRow + FISHING_HEIGHT_MODEL.tabBar +
  FISHING_HEIGHT_MODEL.pagePadding;
