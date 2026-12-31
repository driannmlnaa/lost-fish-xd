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
check("999,9 dibulatkan ke bawah", fmt(999.9), "999");
check("1.000 -> 1K", fmt(1000), "1,00K");
check("1.234", fmt(1234), "1,23K");
check("12.345", fmt(12345), "12,3K");
check("123.456", fmt(123456), "123K");
check("999.499 tetap K", fmt(999499), "999K");
check("999.949 tidak 1000K", fmt(999949), "1,00M");
check("999.999 tidak 1000K", fmt(999999), "1,00M");

/* Setiap ambang singkatan K..Qad */
for (let tier = 1; tier < SUFFIXES.length; tier++) {
  const value = Math.pow(10, tier * 3);
  check(`ambang ${SUFFIXES[tier]} (1e${tier * 3})`, fmt(value), `1,00${SUFFIXES[tier]}`);
  check(`1,5 ${SUFFIXES[tier]}`, fmt(value * 1.5), `1,50${SUFFIXES[tier]}`);
  check(`999 ${SUFFIXES[tier]}`, fmt(value * 999), `999${SUFFIXES[tier]}`);
}

/* Di atas Qad -> notasi ilmiah */
check("1e48", fmt(1e48), "1,00e48");
check("1,23e48", fmt(1.23e48), "1,23e48");
check("999,999Qad naik ilmiah", fmt(999.999e45), "1,00e48");
check("1e100", fmt(1e100), "1,00e100");

/* Negatif dan nilai khusus */
check("negatif kecil", fmt(-42), "-42");
check("negatif K", fmt(-1500), "-1,50K");
check("negatif 999.999", fmt(-999999), "-1,00M");
check("NaN", fmt(Number.NaN), "NaN");
check("Infinity", fmt(Number.POSITIVE_INFINITY), "∞");
check("-Infinity", fmt(Number.NEGATIVE_INFINITY), "-∞");

/* Mode notasi ilmiah */
check("ilmiah 0", fmt(0, "scientific"), "0");
check("ilmiah 999", fmt(999, "scientific"), "999");
check("ilmiah 1.000", fmt(1000, "scientific"), "1,00e3");
check("ilmiah 1.234.567", fmt(1234567, "scientific"), "1,23e6");
check("ilmiah 1e45", fmt(1e45, "scientific"), "1,00e45");
check("ilmiah negatif", fmt(-2500000, "scientific"), "-2,50e6");
check("ilmiah NaN", fmt(Number.NaN, "scientific"), "NaN");

console.log(`Format angka: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
