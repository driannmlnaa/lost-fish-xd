import { G7, G8 } from "../data/balance";
import { GENERATORS, UPGRADES, ZONES } from "../data/gameData";
import { SKILL_BRANCHES, type SkillDef } from "../data/skills";
import {
  LEVEL_CAP, cpsOf, effIncomePerSec, generatorPurchase,
  generatorUnlocked, nextZone, up, upgradeCost,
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
  if (!Number.isFinite(sec) || sec < 0) return "cannot be estimated yet";
  if (sec < 1) return "now";
  if (sec < 60) return `±${Math.ceil(sec)} sec`;
  if (sec < 3600) {
    const mins = Math.ceil(sec / 60);
    return `±${mins} min`;
  }
  if (sec < 86400) {
    const hours = Math.floor(sec / 3600);
    const mins = Math.round((sec % 3600) / 60);
    return mins > 0 ? `±${hours} hr ${mins} min` : `±${hours} hr`;
  }
  const days = Math.floor(sec / 86400);
  const hours = Math.round((sec % 86400) / 3600);
  return hours > 0 && hours < 24
    ? `±${days} days ${hours} hr`
    : `±${days} days`;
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
  if (sec === null) return "";
  if (sec === 0) return "affordable now";
  return `affordable in ${durationText(sec)}`;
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
      kind: "lempar", label: "Cast your first bait",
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
      kind: "zona", label: `Unlock ${zone.name}`, cost: zone.cost, tab: "peta",
    });
  }
  for (const g of GENERATORS) {
    if (!generatorUnlocked(s, g)) continue;
    if ((s.generators[g.id] ?? 0) >= LEVEL_CAP) continue;
    const purchase = generatorPurchase(g, s.generators[g.id] ?? 0, s.coins, 1);
    candidates.push({
      kind: "pembantu", label: `Buy ${g.name}`, cost: purchase.cost,
      tab: "kru",
    });
  }
  for (const u of UPGRADES) {
    if (up(s, u.id) >= LEVEL_CAP) continue;
    candidates.push({
      kind: "upgrade", label: `Upgrade ${u.name}`,
      cost: upgradeCost(u.cost, u.growth, up(s, u.id)), tab: "talenta",
    });
  }
  if (candidates.length === 0) {
    return {
      kind: "selesai", label: "All zones unlocked • Crew & Talents MAX 500",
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

/* Posisi node: grid lurus 3 kolom x 4 tingkat — semua node
   satu tingkat sejajar persis, semua node satu cabang satu
   garis vertikal (zigzag lama bikin pohon terlihat miring/
   aneh di screenshot 2 Jan 2027, dihapus). Capstone tepat
   di tengah kolom dan sedikit lebih besar. Deterministik
   dari cabang+tingkat. Jarak tingkat 160: lingkaran (64/72)
   + label 46 + celah garis penghubung, label capstone
   terbawah berakhir di 574+36+6+46=662, di dalam peta 680. */
export function skillNodePos(def: SkillDef): { x: number; y: number; r: number } {
  const branches = SKILL_BRANCHES.filter((b) => b.layer === def.layer);
  const col = Math.max(0, branches.findIndex((b) => b.id === def.branch));
  const colX = [72, 216, 360][col] ?? 216;
  const y = [94, 254, 414, 574][def.tier - 1] ?? 94;
  return { x: colX, y, r: def.tier === 4 ? 36 : 32 };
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

/* Skala fit layar penuh (Season/Voyage Skills): pohon harus
   muat UTUH lebar DAN tinggi di viewport HP mana pun,
   termasuk layar pendek/landscape Android. Karena itu
   batas bawah SKILL_SCALE_MIN tidak berlaku di sini —
   dengan batas itu pohon di layar pendek tetap kepotong
   dan tidak bisa digeser (fullscreen tanpa pan). Hanya
   batas atas yang dipertahankan supaya tidak membesar
   berlebihan di layar lebar. */
export const skillFullscreenFitScale = (
  viewW: number, viewH: number,
): number => {
  const raw = Math.min(
    viewW / SKILL_MAP.width, viewH / SKILL_MAP.height);
  return Number.isFinite(raw) && raw > 0
    ? Math.min(SKILL_SCALE_MAX, raw)
    : SKILL_SCALE_MIN;
};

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
   keduanya layar penuh dari ikon HUD (papan misi/gerigi), supaya
   bilah bawah tidak sesak dan Pengaturan & Save terpisah dari
   Misi. Semua layar tetap maksimal 2 ketukan dari tab relevan
   (FEATURE_MAP di bawah, dites sim/ux-nav-test.ts). */
/* "mancing" = home default tanpa panel (bukan menu bawah);
   "peta" = popup dari banner preview map kiri atas (bukan menu bawah);
   "koleksi" = popup tengah dari ikon adegan di bawah Pasar
   (bukan menu bawah). Menu bawah empat: item, kru, talenta,
   dermaga. */
export type MainTab =
  | "mancing" | "peta" | "joran" | "item" | "kru" | "talenta" | "koleksi" | "dermaga";
export type ScreenId = MainTab | "misi" | "skill" | "pet" | "pengaturan";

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
      reason: "Catch 1 fish first.",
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
      reason: `Reach Zone ${G8.aquarium.unlockZone} first (${s.unlockedZoneIds.length}/${ZONES.length}).`,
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
      reason: `Reach Zone ${G7.weather.unlockZone} first.`,
    };
  }
  if (panel === "event" && zonesNow < G7.event.unlockZone) {
    return {
      unlocked: false,
      reason: `Reach Zone ${G7.event.unlockZone} first.`,
    };
  }
  if (panel === "pasar" && zonesNow < G8.market.unlockZone &&
      s.systems.market.level === 0) {
    return {
      unlocked: false,
      reason: `Reach Zone ${G8.market.unlockZone} first.`,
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
  const tabName = goal.tab === "mancing" ? "Fishing"
    : goal.tab === "peta" ? "Map"
    : goal.tab === "kru" ? "Crew" : "Talent";
  const onGoalScreen = current === goal.tab;
  if (goal.kind === "lempar") {
    return onGoalScreen
      ? "tap the orange Cast button below the scene"
      : "tap this card to go back home, then Cast";
  }
  if (goal.kind === "selesai") {
    return onGoalScreen
      ? "all zones are unlocked — chase records & your collection"
      : "tap this card to see the Waters Map";
  }
  if (goal.affordable) {
    return onGoalScreen
      ? goal.tab === "peta"
        ? "can be unlocked now on this map"
        : "can be bought now in this menu"
      : `affordable now — tap to go to the ${tabName} menu`;
  }
  return goal.etaSec === null
    ? "time cannot be estimated yet"
    : `affordable in ${durationText(goal.etaSec)} if you keep fishing`;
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
  { feature: "Cast bait / tap water", from: "Fishing", path: "Cast button below the scene", taps: 1 },
  { feature: "Reel practice", from: "Fishing", path: "Reel Practice button below the stats", taps: 1 },
  { feature: "Auto-cast on/off", from: "Fishing", path: "Auto-cast chip below the stats (after its skill)", taps: 1 },
  { feature: "Weather + forecast", from: "Fishing", path: "Weather icon in the scene", taps: 1 },
  { feature: "Decision events", from: "Fishing", path: "Event icon in the scene (badge when an offer waits)", taps: 1 },
  { feature: "Zone boss", from: "Fishing", path: "Boss icon in the scene, then Challenge", taps: 2 },
  { feature: "Fish market (summary + buff/backpack/pet)", from: "Fishing", path: "Market icon in the scene, then Open Market in Dock", taps: 2 },
  { feature: "Zone 9-16 special mechanics", from: "Fishing", path: "mechanics strip below the stats", taps: 0 },
  { feature: "Unlock/travel zones", from: "Map", path: "Map tab", taps: 1 },
  { feature: "Crew + synergies", from: "Crew", path: "Crew menu", taps: 1 },
  { feature: "Talents up to level 500", from: "Talent", path: "Talent menu", taps: 1 },
  { feature: "16 rarity-ladder rods + art", from: "Rod", path: "leftmost Rod menu", taps: 1 },
  { feature: "Gear options", from: "Item", path: "Item menu, then Reel/Line/Special Bait/Hook/Boat submenu", taps: 2 },
  { feature: "Fish collection + rarity/mutation/records", from: "Collection", path: "Collection icon in the scene, below Market", taps: 1 },
  { feature: "Forgotten fish", from: "Collection", path: "Collection icon in the scene, Forgotten Fish section", taps: 1 },
  { feature: "Backpack", from: "Dock", path: "Dock tab, top section", taps: 1 },
  { feature: "Aquarium", from: "Dock", path: "Dock tab, Aquarium subtab", taps: 2 },
  { feature: "Pet", from: "Dock", path: "Dock tab, Pet subtab", taps: 2 },
  { feature: "Kitchen", from: "Dock", path: "Dock tab, Cooking subtab", taps: 2 },
  { feature: "Fish market (buy/sell positions)", from: "Dock", path: "Dock tab, Market subtab", taps: 2 },
  { feature: "Season Shift (prestige 1)", from: "any tab", path: "mission board icon in the HUD", taps: 1 },
  { feature: "Voyage (prestige 2)", from: "any tab", path: "mission board icon in the HUD, Voyage card", taps: 1 },
  { feature: "Automation", from: "any tab", path: "mission board icon in the HUD, Automation panel", taps: 1 },
  { feature: "Season skill tree", from: "any tab", path: "Skill icon in the header, Season Skills button", taps: 2 },
  { feature: "Voyage skill tree", from: "any tab", path: "Skill icon in the header, Voyage Skills button", taps: 2 },
  { feature: "Daily missions + weekly/pending contracts + claim all", from: "any tab", path: "mission board icon in the HUD (badge = reward ready)", taps: 1 },
  { feature: "Endgame Expedition + Expedition Fish Journal", from: "any tab", path: "mission board icon in the HUD, Sky's End Expedition section", taps: 1 },
  { feature: "Achievements", from: "any tab", path: "mission board icon in the HUD, Achievements section", taps: 1 },
  { feature: "Statistics", from: "any tab", path: "mission board icon in the HUD, Statistics section", taps: 1 },
  { feature: "Sound/format/quality/motion settings", from: "any tab", path: "Settings gear icon in the HUD", taps: 1 },
  { feature: "Export/import/download save", from: "any tab", path: "Settings gear icon in the HUD, save section", taps: 1 },
  { feature: "Server backups + restore/delete", from: "any tab", path: "Settings gear icon in the HUD, Server backups", taps: 1 },
  { feature: "Replay tutorial", from: "any tab", path: "Settings gear icon in the HUD", taps: 1 },
  { feature: "Delete save and start over", from: "any tab", path: "Settings gear icon in the HUD, very bottom", taps: 1 },
  { feature: "Quick sound mute", from: "any tab", path: "Settings gear icon in the HUD, Sound button", taps: 2 },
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
