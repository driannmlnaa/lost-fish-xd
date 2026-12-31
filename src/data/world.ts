/* Dunia hidup (Giliran 7): cuaca + fase jam, event keputusan,
   dan template misi harian/mingguan. Semua deterministik dari
   waktu (hash slot), jadi ramalan bisa ditampilkan dan reload
   tidak mengocok ulang. Angka efek ada di balance.ts (G7). */

import { G7 } from "./balance";
import type { Modifiers } from "./gear";

/* ---------- Cuaca & jam ---------- */

export type WeatherId = "cerah" | "hujan" | "badai" | "kabut" | "aurora";
export type DayPhaseId = "pagi" | "siang" | "senja" | "malam";

export const WEATHER_INFO: Record<WeatherId, { name: string; icon: string; desc: string }> = {
  cerah: { name: "Cerah", icon: "sun", desc: "Kondisi normal, tanpa bonus dan tanpa hukuman." },
  hujan: { name: "Hujan", icon: "cloud-rain", desc: "Bobot Epik ke atas ×1,25 dan mutasi +10%, tetapi tegangan naik 5% lebih cepat dan Ikan Emas sedikit lebih jarang." },
  badai: { name: "Badai", icon: "cloud-lightning", desc: "Peluang mutasi ×1,6 dan nilai tangkapan +5%, tetapi tegangan naik 18% lebih cepat dan Ikan Emas jauh lebih jarang. Senar baja/joran lentur menjawabnya." },
  kabut: { name: "Kabut Tebal", icon: "cloud-fog", desc: "Bobot Epik ke atas ×1,35 dan tegangan 5% lebih lambat, tetapi Ikan Emas sulit terlihat dan mutasi sedikit turun." },
  aurora: { name: "Aurora", icon: "sparkles", desc: "Hanya berpengaruh di zona 13 ke atas: bobot Epik ke atas ×1,8 (termasuk Ilahi/Kosmik) dan mutasi +30%. Di zona bawah aurora hanya pemandangan." },
};

export const PHASE_INFO: Record<DayPhaseId, { name: string; desc: string }> = {
  pagi: { name: "Pagi", desc: "Ikan Emas 30% lebih sering, rarity atas sedikit turun." },
  siang: { name: "Siang", desc: "Nilai tangkapan +3%." },
  senja: { name: "Senja", desc: "Bobot Epik ke atas ×1,1 dan mutasi +25%." },
  malam: { name: "Malam", desc: "Bobot Epik ke atas ×1,3 dan mutasi +10%, Ikan Emas lebih jarang." },
};

/* Hash integer stabil untuk slot waktu (bukan Math.random). */
export function slotHash(slot: number, salt: number): number {
  /* splitmix32 atas (slot, salt): semua aritmetika 32-bit lewat
     Math.imul supaya distribusinya rata di slot besar. */
  let h = (Math.imul(slot | 0, 0x9e3779b1) + Math.imul(salt | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h / 4294967296;
}

export function weatherSlotAt(nowMs: number): number {
  return Math.floor(nowMs / (G7.weather.slotSec * 1000));
}

/* Cuaca satu slot 2 jam UTC: cerah 35%, hujan 25%, kabut 20%,
   badai 12%, aurora 8%. */
export function weatherForSlot(slot: number): WeatherId {
  const r = slotHash(slot, 7);
  if (r < 0.35) return "cerah";
  if (r < 0.6) return "hujan";
  if (r < 0.8) return "kabut";
  if (r < 0.92) return "badai";
  return "aurora";
}

export function weatherAt(nowMs: number): WeatherId {
  return weatherForSlot(weatherSlotAt(nowMs));
}

export function weatherForecast(nowMs: number, count = 3): { weather: WeatherId; startsAt: number }[] {
  const slot = weatherSlotAt(nowMs);
  return Array.from({ length: count }, (_, i) => ({
    weather: weatherForSlot(slot + i + 1),
    startsAt: (slot + i + 1) * G7.weather.slotSec * 1000,
  }));
}

export function dayPhaseAt(nowMs: number): DayPhaseId {
  const hour = new Date(nowMs).getHours();
  if (hour >= 5 && hour < 11) return "pagi";
  if (hour >= 11 && hour < 16) return "siang";
  if (hour >= 16 && hour < 19) return "senja";
  return "malam";
}

/* ---------- Event keputusan ---------- */

export type EventChoice = {
  id: string;
  label: string;
  desc: string;
  mods: Modifiers;
  /* Hadiah koin langsung = jam-cps ini (dibatasi lifetime). */
  coinHoursCps?: number;
  /* Pindah ke zona acak yang sudah terbuka. */
  travelRandom?: boolean;
};

export type EventDef = {
  id: string;
  name: string;
  icon: string;
  desc: string;
  choices: [EventChoice, EventChoice];
};

/* Event bukan popup bonus: tiap pilihan punya risiko/harga yang
   tertulis jujur, buff 15 menit, dan auto-cast tidak memilih
   sendiri (tawaran menunggu keputusanmu, lalu kedaluwarsa). */
export const EVENT_DEFS: readonly EventDef[] = [
  {
    id: "migrasi", name: "Migrasi Ikan", icon: "fish",
    desc: "Kawanan ikan langka terlihat bergerak ke perairan lain yang sudah kamu buka.",
    choices: [
      { id: "ikuti", label: "Ikuti migrasi", travelRandom: true,
        desc: "Pindah ke zona acak yang sudah terbuka. Selama 15 menit bobot Epik ke atas ×1,5 di sana, tetapi hasil manual −10% karena perahu terus bergerak.",
        mods: { rareWeight: 1.5, manual: 0.9 } },
      { id: "tetap", label: "Tetap di sini, jual info", coinHoursCps: 0.25,
        desc: "Jual info migrasi ke nelayan lain: koin langsung senilai 0,25 jam penghasilan otomatis (dibatasi), tanpa buff.",
        mods: {} },
    ],
  },
  {
    id: "pasang-emas", name: "Pasang Emas", icon: "coins",
    desc: "Arus membawa sisik emas ke permukaan. Ikan Emas akan sering lewat, tetapi airnya bergejolak.",
    choices: [
      { id: "kejar", label: "Kejar pasang emas", coinHoursCps: 0,
        desc: "Selama 15 menit Ikan Emas 2× lebih sering dan bonusnya +50%, tetapi tegangan minigame naik 15% lebih cepat.",
        mods: { goldenFreq: 2, goldenBonus: 1.5, tensionGain: 1.15 } },
      { id: "aman", label: "Main aman", coinHoursCps: 0.2,
        desc: "Pungut sisik yang hanyut saja: koin langsung 0,2 jam penghasilan otomatis (dibatasi), tanpa risiko.",
        mods: {} },
    ],
  },
  {
    id: "arus-berani", name: "Arus Berani", icon: "waves",
    desc: "Arus kuat membawa ikan besar ke dekat dermaga — dan membawa pergi yang ceroboh.",
    choices: [
      { id: "berani", label: "Terjang arus", coinHoursCps: 0,
        desc: "Selama 15 menit nilai tangkapan manual +40% dan ikan besar +25% lagi, tetapi tegangan naik 20% lebih cepat dan sisik ikan lepas hanya separuh.",
        mods: { manual: 1.4, bigValue: 1.25, tensionGain: 1.2, fail: 0.5 } },
      { id: "sabar", label: "Sabar di dermaga", coinHoursCps: 0,
        desc: "Selama 15 menit penghasilan otomatis +20%, tetapi hasil manual −15% karena dermaga ramai.",
        mods: { idle: 1.2, manual: 0.85 } },
    ],
  },
  {
    id: "kabut-mutasi", name: "Kabut Mutasi", icon: "sparkles",
    desc: "Kabut berwarna aneh menyelimuti perairan. Ikan di dalamnya berubah-ubah.",
    choices: [
      { id: "masuk", label: "Masuk kabut", coinHoursCps: 0,
        desc: "Selama 15 menit peluang mutasi ×3, tetapi bobot Epik ke atas ×0,75 — yang aneh mendekat, yang besar menjauh.",
        mods: { mutation: 3, rareWeight: 0.75 } },
      { id: "tepi", label: "Mancing di tepi kabut", coinHoursCps: 0,
        desc: "Selama 15 menit bobot Epik ke atas ×1,4, tetapi peluang mutasi separuh.",
        mods: { rareWeight: 1.4, mutation: 0.5 } },
    ],
  },
];

export const eventById = (id: string): EventDef | undefined =>
  EVENT_DEFS.find((e) => e.id === id);

/* Tawaran event untuk satu slot 30 menit: deterministik dari
   slot, jadi reload/memajukan-mundurkan jam tidak mengocok
   tawaran baru untuk slot yang sama. */
export function eventOfferForSlot(slot: number): EventDef | null {
  if (slotHash(slot, 31) >= G7.event.offerChance) return null;
  const idx = Math.floor(slotHash(slot, 37) * EVENT_DEFS.length) % EVENT_DEFS.length;
  return EVENT_DEFS[idx] ?? null;
}

export const eventSlotAt = (nowMs: number): number =>
  Math.floor(nowMs / (G7.event.slotSec * 1000));

/* ---------- Misi harian/mingguan ---------- */

export type MissionMetric =
  | "catches" | "crits" | "mutations" | "golden" | "reelWins"
  | "perfect" | "bossWins" | "generatorsBought" | "gearOwned"
  | "species" | "ilahiKosmik" | "prestige"
  | "petCatches" | "displayed" | "cooked" | "marketTrades"
  | "petLevel" | "aquariumFilled";

export type MissionTemplate = {
  id: string;
  metric: MissionMetric;
  name: string;
  /* Target harian / mingguan (mingguan jauh lebih besar). */
  dailyTarget: number;
  weeklyTarget: number;
  /* Syarat zona terbuka supaya misi masuk akal. */
  minZone: number;
};

export const MISSION_TEMPLATES: readonly MissionTemplate[] = [
  { id: "tangkap", metric: "catches", name: "Tangkap {n} ikan", dailyTarget: 30, weeklyTarget: 200, minZone: 1 },
  { id: "kritis", metric: "crits", name: "Dapatkan {n} tangkapan kritis", dailyTarget: 4, weeklyTarget: 25, minZone: 1 },
  { id: "mutasi", metric: "mutations", name: "Tangkap {n} ikan bermutasi", dailyTarget: 1, weeklyTarget: 6, minZone: 2 },
  { id: "emas", metric: "golden", name: "Tangkap {n} Ikan Emas", dailyTarget: 1, weeklyTarget: 5, minZone: 2 },
  { id: "tarik", metric: "reelWins", name: "Menangkan {n} minigame tarik ikan", dailyTarget: 3, weeklyTarget: 20, minZone: 1 },
  { id: "sempurna", metric: "perfect", name: "Raih {n} tangkapan sempurna", dailyTarget: 1, weeklyTarget: 5, minZone: 3 },
  { id: "bos", metric: "bossWins", name: "Kalahkan {n} bos zona", dailyTarget: 1, weeklyTarget: 4, minZone: 3 },
  { id: "pembantu", metric: "generatorsBought", name: "Beli {n} pembantu otomatis", dailyTarget: 10, weeklyTarget: 60, minZone: 1 },
  { id: "peralatan", metric: "gearOwned", name: "Miliki {n} pilihan peralatan", dailyTarget: 4, weeklyTarget: 9, minZone: 2 },
  { id: "spesies", metric: "species", name: "Miliki {n} spesies di koleksi", dailyTarget: 8, weeklyTarget: 30, minZone: 1 },
  { id: "ilahi-kosmik", metric: "ilahiKosmik", name: "Tangkap {n} ikan Ilahi/Kosmik", dailyTarget: 1, weeklyTarget: 5, minZone: 13 },
  { id: "musim", metric: "prestige", name: "Pindah Musim {n} kali", dailyTarget: 1, weeklyTarget: 2, minZone: 5 },
  { id: "pet-buru", metric: "petCatches", name: "Biarkan pet menangkap {n} kali", dailyTarget: 5, weeklyTarget: 30, minZone: 4 },
  { id: "pajang", metric: "displayed", name: "Pajang {n} spesimen di akuarium", dailyTarget: 1, weeklyTarget: 4, minZone: 3 },
  { id: "masak", metric: "cooked", name: "Masak {n} hidangan", dailyTarget: 1, weeklyTarget: 4, minZone: 6 },
  { id: "pasar", metric: "marketTrades", name: "Lakukan {n} transaksi pasar", dailyTarget: 1, weeklyTarget: 4, minZone: 7 },
];

export const missionTemplateById = (id: string): MissionTemplate | undefined =>
  MISSION_TEMPLATES.find((m) => m.id === id);

/* Kunci periode lokal: harian YYYY-MM-DD, mingguan = Senin
   minggu itu (YYYY-MM-DD). Jam perangkat menentukan zona waktu;
   UI menyebutkannya. */
export function dailyKeyAt(nowMs: number): string {
  const d = new Date(nowMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function weeklyKeyAt(nowMs: number): string {
  const d = new Date(nowMs);
  const day = (d.getDay() + 6) % 7; // Senin = 0
  d.setDate(d.getDate() - day);
  return dailyKeyAt(d.getTime());
}
