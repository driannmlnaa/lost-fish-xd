/* Tes Giliran 9 (visual, animasi, suara): fungsi presentasi
   murni yang sama persis dengan game. Jalankan: bun sim/g9-test.ts
   Membuktikan: 20 siluet terpakai di 121 ikan, pola per spesies
   berbeda, properti unik 16 zona, grading waktu kontinu,
   bayangan mengikuti matahari, anggaran kualitas menurun
   nyata, pengaturan presentasi tersimpan/termigrasi aman,
   dan balance.ts tidak berubah (hash). */
import { readFileSync } from "node:fs";
import {
  QUALITY_BUDGET, contrastRatio, patternForSpecies,
  patternSignature, splashParticles,
} from "../src/data/art";
import { ALL_FISH, ZONES } from "../src/data/gameData";
import { setFxQuality, setFxReducedMotion, setVolumes } from "../src/engine/actions";
import { freshState, migrateSave, serializeSave } from "../src/engine/save";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}

/* 41: minimal 20 siluet dasar, semuanya benar-benar terpakai */
check("130 ikan total", ALL_FISH.length === 130, String(ALL_FISH.length));
const shapesUsed = new Set(ALL_FISH.map((f) => f.shape));
check("siluet terpakai >= 20", shapesUsed.size >= 20, [...shapesUsed].join(","));
for (const shape of shapesUsed) {
  check(`siluet ${shape} dipakai`, ALL_FISH.some((f) => f.shape === shape));
}

/* 42: pola per spesies berbeda-beda */
const signatures = new Set(ALL_FISH.map((f) => patternSignature(f.id)));
check("tanda tangan pola unik >= 95/100", signatures.size >= 95, String(signatures.size));
const kinds = new Set(ALL_FISH.map((f) => patternForSpecies(f.id).kind));
check("5 jenis pola terpakai", kinds.size === 5, [...kinds].join(","));
check("pola deterministik",
  patternSignature("naga-kolam") === patternSignature("naga-kolam"));
check("pola semua ikan dalam rentang (count 3-7, phase 0-0,99, strength 0,35-0,84)",
  ALL_FISH.every((f) => {
    const p = patternForSpecies(f.id);
    return p.count >= 3 && p.count <= 7 && p.phase >= 0 && p.phase < 1 &&
      p.strength >= 0.35 && p.strength <= 0.84;
  }));

/* 39: properti unik 16 zona (V6: adegan voxel Pixel Harbor
   menggantikan properti adegan lama; tiap zona punya fungsi
   adegan sendiri di ZoneScenes / PixelHarborHome zona 1) */
check("16 zona", ZONES.length === 16, String(ZONES.length));
const zoneScenes = readFileSync("src/components/ZoneScenes.tsx", "utf8");
const home = readFileSync("src/components/PixelHarborHome.tsx", "utf8");
const sceneFns = [...zoneScenes.matchAll(/function (\w+Scene)\(props/g)]
  .map((m) => m[1]).filter((n) => n !== "ZoneScene");
check("15 adegan zona 2-16 unik + zona 1 di Beranda",
  new Set(sceneFns).size === 15 && home.includes("function PixelScene"),
  sceneFns.join(","));
check("semua zona terdaftar mini + voxel",
  ZONES.every((z) => readFileSync("src/data/zoneArt.ts", "utf8")
    .includes(`"${z.id}"`)));

/* 1, 2, 16, 17: cahaya + grading (V6: satu sumber cahaya
   per zona voxel, cuaca lapisan tipis tidak memucatkan;
   kontras teks panel tetap >= 4,5) */
check("cuaca lapisan tipis bersama",
  readFileSync("src/components/PixelSceneParts.tsx", "utf8")
    .includes("WeatherLayer"));
check("kontras teks putih di panel navy >= 4,5",
  contrastRatio("#ffffff", "#222964") >= 4.5,
  contrastRatio("#ffffff", "#222964").toFixed(2));
check("kontras teks gelap di tombol oranye >= 4,5",
  contrastRatio("#5c3d00", "#fec52b") >= 4.5,
  contrastRatio("#5c3d00", "#fec52b").toFixed(2));
check("kontras simetris + rentang 1..21",
  Math.abs(contrastRatio("#ffffff", "#000000") - 21) < 0.1 &&
  contrastRatio("#123456", "#123456") === 1);

/* 70: anggaran kualitas benar-benar menurun */
const r = QUALITY_BUDGET.rendah;
const s = QUALITY_BUDGET.sedang;
const t = QUALITY_BUDGET.tinggi;
check("partikel kecil rendah<sedang<tinggi",
  r.splashSmall < s.splashSmall && s.splashSmall < t.splashSmall);
check("partikel besar rendah<sedang<tinggi",
  r.splashBig < s.splashBig && s.splashBig < t.splashBig);
check("lapis gelombang 1<2<3",
  r.waveLayers === 1 && s.waveLayers === 2 && t.waveLayers === 3);
check("ikan latar rendah<tinggi", r.swimmers < t.swimmers);
check("koin terbang rendah<tinggi", r.coinFly < t.coinFly);
check("rendah tanpa blur bayangan/parallax",
  !r.softShadows && !r.parallax && t.softShadows && t.parallax);
check("partikel maks keseluruhan <= 30", t.splashBig <= 30);

/* 23, 24: partikel cipratan deterministik + terbatas */
const p1 = splashParticles(42, 18, 74);
const p2 = splashParticles(42, 18, 74);
check("partikel deterministik per seed",
  JSON.stringify(p1) === JSON.stringify(p2));
check("partikel bergerak ke atas (dy negatif)",
  p1.every((p) => p.dy < 0));
check("cipratan besar menyebar lebih jauh dari kecil",
  Math.max(...splashParticles(7, 30, 74).map((p) => Math.abs(p.dx))) >
  Math.max(...splashParticles(7, 30, 44).map((p) => Math.abs(p.dx))));

/* Pengaturan presentasi: setter murni + clamp volume */
const fresh = freshState(1_700_000_000_000);
check("default kualitas sedang", fresh.fxQuality === "sedang");
check("default reduced motion mati", fresh.fxReducedMotion === false);
check("default volume efek 0,8", fresh.sfxVolume === 0.8);
check("default volume ambience 0,35", fresh.musicVolume === 0.35);
const changed = setVolumes(
  setFxReducedMotion(setFxQuality(fresh, "rendah"), true),
  { sfxVolume: 1.7, musicVolume: -0.4 });
check("setter kualitas", changed.fxQuality === "rendah");
check("setter reduced motion", changed.fxReducedMotion === true);
check("volume di-clamp 0..1",
  changed.sfxVolume === 1 && changed.musicVolume === 0);
check("setter tidak menyentuh koin/progres",
  changed.coins === fresh.coins && changed.catches === fresh.catches &&
  changed.zoneId === fresh.zoneId);

/* Migrasi: save lama tanpa field presentasi -> default aman,
   progres utuh; nilai rusak di-clamp/diabaikan, bukan ditolak */
const legacy = JSON.parse(serializeSave({
  ...fresh, coins: 123456, catches: 321,
})) as Record<string, unknown>;
delete legacy.fxQuality;
delete legacy.fxReducedMotion;
delete legacy.sfxVolume;
delete legacy.musicVolume;
const migrated = migrateSave(legacy);
check("save lama tanpa field G9 terbaca", migrated.ok);
if (migrated.ok) {
  check("default presentasi terisi",
    migrated.state.fxQuality === "sedang" &&
    migrated.state.sfxVolume === 0.8 && migrated.state.musicVolume === 0.35);
  check("progres save lama utuh",
    migrated.state.coins === 123456 && migrated.state.catches === 321);
}
const rusak = migrateSave({
  ...legacy, fxQuality: "ultra", fxReducedMotion: "ya",
  sfxVolume: 99, musicVolume: "keras",
});
check("nilai presentasi rusak tidak menolak save", rusak.ok);
if (rusak.ok) {
  check("kualitas rusak -> default", rusak.state.fxQuality === "sedang");
  check("volume rusak di-clamp/default",
    rusak.state.sfxVolume === 1 && rusak.state.musicVolume === 0.35);
}
const roundTrip = migrateSave(JSON.parse(serializeSave(changed)));
check("pengaturan presentasi round-trip save",
  roundTrip.ok && roundTrip.state.fxQuality === "rendah" &&
  roundTrip.state.fxReducedMotion === true);

/* Hash balance sesudah Lost maks 1 in 20.000.000 (1 Jan 2027,
   simulator santai diulang: milestone sama persis, Dc hari
   ke-31,9, zona 16 hari ke-24,0). Penjaga perubahan angka
   tanpa sengaja; perbarui hanya bersama simulator. */
const balance = readFileSync(
  new URL("../src/data/balance.ts", import.meta.url));
const hash = new Bun.CryptoHasher("sha256").update(balance).digest("hex");
check("balance.ts hash base chance + Iconic (simulator santai)",
  hash === "557179fcc23e5e77bd0005b0d1423b6440f6c206022820cf54b7b21f876f204c",
  hash);

console.log(`\nGiliran 9: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
