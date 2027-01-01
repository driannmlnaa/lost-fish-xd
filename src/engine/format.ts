import type { Notation } from "./types";

/* Format angka Giliran 3:
   K 1e3, M 1e6 (juta), B 1e9 (miliar), T 1e12, Qa 1e15, Qi 1e18,
   Sx 1e21, Sp 1e24, Oc 1e27, No 1e30, Dc 1e33, Ud 1e36, Dd 1e39,
   Td 1e42, Qad 1e45, di atas itu notasi ilmiah.
   Pembulatan tidak pernah menghasilkan "1000K": nilai yang membulat
   ke 1000 naik ke singkatan berikutnya (999999 -> 1M).
   Nol desimal di belakang dibuang (permintaan Andrian 1 Jan
   2027): 1T bukan 1.00T, 1.5K bukan 1.50K, 54Ud bukan 54.0Ud.
   Mode notasi ilmiah: angka >= 1000 tampil seperti 1.23e6.
   Desimal memakai titik (en-US). Fungsi murni, dites di
   sim/format-test.ts. */

export const SUFFIXES = [
  "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc",
  "Ud", "Dd", "Td", "Qad",
] as const;

/* Buang nol desimal tak berarti: "1.00" -> "1", "1.50" -> "1.5",
   "54.0" -> "54"; desimal berarti ("1.23", "12.3") tetap. */
function trimZeros(text: string): string {
  return text.includes(".")
    ? text.replace(/0+$/, "").replace(/\.$/, "")
    : text;
}

function scientific(abs: number): string {
  if (abs === 0) return "0";
  let exponent = Math.floor(Math.log10(abs));
  let mantissa = abs / Math.pow(10, exponent);
  /* Jaga-jaga galat floating point di ambang pangkat 10. */
  if (mantissa >= 10) { mantissa /= 10; exponent += 1; }
  if (mantissa < 1) { mantissa *= 10; exponent -= 1; }
  let text = mantissa.toFixed(2);
  if (Number(text) >= 10) {
    text = (mantissa / 10).toFixed(2);
    exponent += 1;
  }
  return `${trimZeros(text)}e${exponent}`;
}

export function fmt(n: number, notation: Notation = "suffix"): string {
  if (Number.isNaN(n)) return "NaN";
  if (!Number.isFinite(n)) return n < 0 ? "-∞" : "∞";
  if (n === 0) return "0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs < 1000) return sign + String(Math.floor(abs));
  if (notation === "scientific") return sign + scientific(abs);

  let tier = Math.floor(Math.log10(abs) / 3);
  if (tier > SUFFIXES.length - 1) return sign + scientific(abs);
  let value = abs / Math.pow(1000, tier);
  /* Galat floating point bisa membuat value sedikit di bawah 1 atau
     mencapai 1000 di ambang; normalkan sebelum membulatkan. */
  if (value >= 1000) {
    tier += 1;
    value /= 1000;
    if (tier > SUFFIXES.length - 1) return sign + scientific(abs);
  } else if (value < 1 && tier > 0) {
    tier -= 1;
    value *= 1000;
  }
  const decimals = value < 10 ? 2 : value < 100 ? 1 : 0;
  let text = value.toFixed(decimals);
  if (Number(text) >= 1000) {
    /* 999.999 -> bukan "1000K", naik jadi 1M. Di tier terakhir
       (Qad) naiknya ke notasi ilmiah. */
    if (tier >= SUFFIXES.length - 1) return sign + scientific(abs);
    tier += 1;
    text = (value / 1000).toFixed(2);
  }
  return sign + trimZeros(text) + (SUFFIXES[tier] ?? "");
}

/* Angka penuh dengan pemisah ribuan en-US, untuk hitungan eksak
   kecil (permata, jumlah ikan) yang memang tidak disingkat. */
export const fmtFull = (n: number): string =>
  Number.isFinite(n) ? Math.floor(n).toLocaleString("en-US") : fmt(n);
