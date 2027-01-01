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
  cerah: { name: "Clear", icon: "sun", desc: "Normal conditions, no bonus and no penalty." },
  hujan: { name: "Rain", icon: "cloud-rain", desc: "Epic-and-above weight ×1.25 and mutation +10%, but tension rises 5% faster and Golden Fish are a little rarer." },
  badai: { name: "Storm", icon: "cloud-lightning", desc: "Mutation chance ×1.6 and catch value +5%, but tension rises 18% faster and Golden Fish are far rarer. A steel line or flexible rod answers it." },
  kabut: { name: "Thick Fog", icon: "cloud-fog", desc: "Epic-and-above weight ×1.35 and tension 5% slower, but Golden Fish are hard to spot and mutation dips a little." },
  aurora: { name: "Aurora", icon: "sparkles", desc: "Only matters in Zone 13 and deeper: Epic-and-above weight ×1.8 (including Secret/Divine) and mutation +30%. In lower zones the aurora is only scenery." },
};

export const PHASE_INFO: Record<DayPhaseId, { name: string; desc: string }> = {
  pagi: { name: "Morning", desc: "Golden Fish 30% more often, higher rarities dip a little." },
  siang: { name: "Midday", desc: "Catch value +3%." },
  senja: { name: "Dusk", desc: "Epic-and-above weight ×1.1 and mutation +25%." },
  malam: { name: "Night", desc: "Epic-and-above weight ×1.3 and mutation +10%, Golden Fish rarer." },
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
    id: "migrasi", name: "Fish Migration", icon: "fish",
    desc: "A school of rare fish is moving to other waters you have already unlocked.",
    choices: [
      { id: "ikuti", label: "Follow the migration", travelRandom: true,
        desc: "Travel to a random unlocked zone. For 15 minutes Epic-and-above weight ×1.5 there, but manual yield −10% because the boat keeps moving.",
        mods: { rareWeight: 1.5, manual: 0.9 } },
      { id: "tetap", label: "Stay here, sell the info", coinHoursCps: 0.25,
        desc: "Sell the migration info to other fishers: instant coins worth 0.25 hours of idle income (capped), no buff.",
        mods: {} },
    ],
  },
  {
    id: "pasang-emas", name: "Golden Tide", icon: "coins",
    desc: "The current brings golden scales to the surface. Golden Fish will pass often, but the water is rough.",
    choices: [
      { id: "kejar", label: "Chase the golden tide", coinHoursCps: 0,
        desc: "For 15 minutes Golden Fish appear 2× as often with +50% bonus, but minigame tension rises 15% faster.",
        mods: { goldenFreq: 2, goldenBonus: 1.5, tensionGain: 1.15 } },
      { id: "aman", label: "Play it safe", coinHoursCps: 0.2,
        desc: "Just gather the drifting scales: instant coins worth 0.2 hours of idle income (capped), no risk.",
        mods: {} },
    ],
  },
  {
    id: "arus-berani", name: "Bold Current", icon: "waves",
    desc: "A strong current brings big fish near the dock — and carries away the careless.",
    choices: [
      { id: "berani", label: "Charge into the current", coinHoursCps: 0,
        desc: "For 15 minutes manual catch value +40% and big fish +25% more, but tension rises 20% faster and loose scales are only half.",
        mods: { manual: 1.4, bigValue: 1.25, tensionGain: 1.2, fail: 0.5 } },
      { id: "sabar", label: "Wait patiently at the dock", coinHoursCps: 0,
        desc: "For 15 minutes idle income +20%, but manual yield −15% because the dock is crowded.",
        mods: { idle: 1.2, manual: 0.85 } },
    ],
  },
  {
    id: "kabut-mutasi", name: "Mutation Fog", icon: "sparkles",
    desc: "Strangely colored fog blankets the waters. The fish inside keep changing.",
    choices: [
      { id: "masuk", label: "Enter the fog", coinHoursCps: 0,
        desc: "For 15 minutes mutation chance ×3, but Epic-and-above weight ×0.75 — the strange come closer, the big keep away.",
        mods: { mutation: 3, rareWeight: 0.75 } },
      { id: "tepi", label: "Fish at the fog's edge", coinHoursCps: 0,
        desc: "For 15 minutes Epic-and-above weight ×1.4, but mutation chance is halved.",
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
  { id: "tangkap", metric: "catches", name: "Catch {n} fish", dailyTarget: 30, weeklyTarget: 200, minZone: 1 },
  { id: "kritis", metric: "crits", name: "Land {n} critical catches", dailyTarget: 4, weeklyTarget: 25, minZone: 1 },
  { id: "mutasi", metric: "mutations", name: "Catch {n} mutated fish", dailyTarget: 1, weeklyTarget: 6, minZone: 2 },
  { id: "emas", metric: "golden", name: "Catch {n} Golden Fish", dailyTarget: 1, weeklyTarget: 5, minZone: 2 },
  { id: "tarik", metric: "reelWins", name: "Win {n} reel minigames", dailyTarget: 3, weeklyTarget: 20, minZone: 1 },
  { id: "sempurna", metric: "perfect", name: "Land {n} perfect catches", dailyTarget: 1, weeklyTarget: 5, minZone: 3 },
  { id: "bos", metric: "bossWins", name: "Defeat {n} zone bosses", dailyTarget: 1, weeklyTarget: 4, minZone: 3 },
  { id: "pembantu", metric: "generatorsBought", name: "Buy {n} crew members", dailyTarget: 10, weeklyTarget: 60, minZone: 1 },
  { id: "peralatan", metric: "gearOwned", name: "Own {n} gear options", dailyTarget: 4, weeklyTarget: 9, minZone: 2 },
  { id: "spesies", metric: "species", name: "Own {n} species in the collection", dailyTarget: 8, weeklyTarget: 30, minZone: 1 },
  { id: "ilahi-kosmik", metric: "ilahiKosmik", name: "Catch {n} Secret/Divine fish", dailyTarget: 1, weeklyTarget: 5, minZone: 10 },
  { id: "musim", metric: "prestige", name: "Season Shift {n} times", dailyTarget: 1, weeklyTarget: 2, minZone: 5 },
  { id: "pet-buru", metric: "petCatches", name: "Let your pet catch {n} times", dailyTarget: 5, weeklyTarget: 30, minZone: 4 },
  { id: "pajang", metric: "displayed", name: "Display {n} specimens in the aquarium", dailyTarget: 1, weeklyTarget: 4, minZone: 3 },
  { id: "masak", metric: "cooked", name: "Cook {n} dishes", dailyTarget: 1, weeklyTarget: 4, minZone: 6 },
  { id: "pasar", metric: "marketTrades", name: "Make {n} market trades", dailyTarget: 1, weeklyTarget: 4, minZone: 7 },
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
