/* Tes batas format angka Giliran 3. Jalankan: bun sim/format-test.ts
   Mengimpor fungsi yang sama persis dengan game (engine/format.ts). */
import { SUFFIXES, fmt } from "../src/engine/format";

let passed = 0;
let failed = 0;
function check(label: string, actual: string, expected: string) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    console.log(`GAGAL ${label}: dapat "${actual}", harusnya "${expected}"`);
  }
}

/* Dasar + batas K */
check("0", fmt(0), "0");
check("999", fmt(999), "999");
check("999.9 dibulatkan ke bawah", fmt(999.9), "999");
check("1.000 -> 1K bukan 1.00K", fmt(1000), "1K");
check("1.234", fmt(1234), "1.23K");
check("12.345", fmt(12345), "12.3K");
check("123.456", fmt(123456), "123K");
check("1T bukan 1.00T", fmt(1e12), "1T");
check("40T bukan 40.0T", fmt(40e12), "40T");
check("54Ud bukan 54.0Ud", fmt(54e36), "54Ud");
check("54.1Ud desimal berarti tetap", fmt(54.1e36), "54.1Ud");
check("1.20K jadi 1.2K", fmt(1200), "1.2K");
check("999.499 tetap K", fmt(999499), "999K");
check("999.949 tidak 1000K", fmt(999949), "1M");
check("999.999 tidak 1000K", fmt(999999), "1M");

/* Setiap ambang singkatan K..Qad */
for (let tier = 1; tier < SUFFIXES.length; tier++) {
  const value = Math.pow(10, tier * 3);
  check(`ambang ${SUFFIXES[tier]} (1e${tier * 3})`, fmt(value), `1${SUFFIXES[tier]}`);
  check(`1.5 ${SUFFIXES[tier]}`, fmt(value * 1.5), `1.5${SUFFIXES[tier]}`);
  check(`999 ${SUFFIXES[tier]}`, fmt(value * 999), `999${SUFFIXES[tier]}`);
}

/* Di atas Qad -> notasi ilmiah */
check("1e48", fmt(1e48), "1e48");
check("1.23e48", fmt(1.23e48), "1.23e48");
check("999.999Qad naik ilmiah", fmt(999.999e45), "1e48");
check("1e100", fmt(1e100), "1e100");

/* Negatif dan nilai khusus */
check("negatif kecil", fmt(-42), "-42");
check("negatif K", fmt(-1500), "-1.5K");
check("negatif 999.999", fmt(-999999), "-1M");
check("NaN", fmt(Number.NaN), "NaN");
check("Infinity", fmt(Number.POSITIVE_INFINITY), "∞");
check("-Infinity", fmt(Number.NEGATIVE_INFINITY), "-∞");

/* Mode notasi ilmiah */
check("ilmiah 0", fmt(0, "scientific"), "0");
check("ilmiah 999", fmt(999, "scientific"), "999");
check("ilmiah 1.000", fmt(1000, "scientific"), "1e3");
check("ilmiah 1.234.567", fmt(1234567, "scientific"), "1.23e6");
check("ilmiah 1e45", fmt(1e45, "scientific"), "1e45");
check("ilmiah negatif", fmt(-2500000, "scientific"), "-2.5e6");
check("ilmiah NaN", fmt(Number.NaN, "scientific"), "NaN");

console.log(`Format angka: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
