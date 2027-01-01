/* Format buff singkat (31 Des 2026, permintaan Andrian):
   deskripsi di kartu/daftar hanya buff-nya saja, gaya
   "+10% luck • +2% mutasi". Rincian panjang hanya di
   tombol info/detail. Satu formatter buat semua permukaan
   (joran, item, umpan, cuaca, event, gaya musim) supaya
   label dan angkanya tidak beda-beda antar menu.
   Pengali ditulis sebagai persen perubahan (×1,15 luck =
   +15% luck, ×0,88 tegangan = −12% tegangan); penambah
   peluang ditulis apa adanya (+4% kritis). Minus tetap
   ditampilkan: tradeoff tidak disembunyikan. */

import type { Modifiers } from "./gear";

/* Angka persen rapi: maks 1 desimal, koma desimal,
   tanpa nol ekor (10 bukan 10,0; 1,5 tetap 1,5). */
export function pctNum(v: number): string {
  const rounded = Math.round(v * 10) / 10;
  return String(rounded);
}

/* Pengali -> "+15% luck" / "−12% tegangan". */
export function multBuff(factor: number, label: string): string {
  const v = (factor - 1) * 100;
  return `${v >= 0 ? "+" : "−"}${pctNum(Math.abs(v))}% ${label}`;
}

/* Penambah fraksi -> "+4% kritis" / "−2% kritis". */
export function addBuff(frac: number, label: string): string {
  return `${frac >= 0 ? "+" : "−"}${pctNum(Math.abs(frac * 100))}% ${label}`;
}

/* Semua buff satu Modifiers sebagai daftar pendek.
   Kosong = tidak ada buff (pemanggil menulis "balanced"). */
export function buffParts(m: Modifiers): string[] {
  const parts: string[] = [];
  if (m.manual && m.manual !== 1) parts.push(multBuff(m.manual, "manual"));
  if (m.idle && m.idle !== 1) parts.push(multBuff(m.idle, "idle"));
  if (m.rareWeight && m.rareWeight !== 1) parts.push(multBuff(m.rareWeight, "luck"));
  if (m.mutation && m.mutation !== 1) parts.push(multBuff(m.mutation, "mutation"));
  if (m.critChanceAdd) parts.push(addBuff(m.critChanceAdd, "crit"));
  if (m.critMultAdd) {
    parts.push(`${m.critMultAdd > 0 ? "+" : "−"}${pctNum(Math.abs(m.critMultAdd))}× crit value`);
  }
  if (m.castFactor && m.castFactor !== 1) parts.push(multBuff(m.castFactor, "cast time"));
  if (m.tensionGain && m.tensionGain !== 1) parts.push(multBuff(m.tensionGain, "tension"));
  if (m.tensionRecover && m.tensionRecover !== 1) parts.push(multBuff(m.tensionRecover, "tension recovery"));
  if (m.reelRate && m.reelRate !== 1) parts.push(multBuff(m.reelRate, "reel speed"));
  if (m.win && m.win !== 1) parts.push(multBuff(m.win, "win value"));
  if (m.skip && m.skip !== 1) parts.push(multBuff(m.skip, "skip value"));
  if (m.fail && m.fail !== 1) parts.push(multBuff(m.fail, "fail value"));
  if (m.goldenFreq && m.goldenFreq !== 1) parts.push(multBuff(m.goldenFreq, "golden fish"));
  if (m.goldenBonus && m.goldenBonus !== 1) parts.push(multBuff(m.goldenBonus, "golden bonus"));
  if (m.bigValue && m.bigValue !== 1) parts.push(multBuff(m.bigValue, "big fish"));
  if (m.smallValue && m.smallValue !== 1) parts.push(multBuff(m.smallValue, "small fish"));
  if (m.bossReward && m.bossReward !== 1) parts.push(multBuff(m.bossReward, "boss reward"));
  if (m.offlineRateAdd) parts.push(addBuff(m.offlineRateAdd, "offline"));
  return parts;
}

/* Satu baris buff singkat; tanpa buff = "balanced". */
export function shortBuff(m: Modifiers): string {
  const parts = buffParts(m);
  return parts.length ? parts.join(" • ") : "balanced";
}
