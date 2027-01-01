// Generate aset binary dari sumber teks saja, supaya repo hanya
// berisi file teks:
// - logo + 16 gambar joran WebP didekode dari base64 teks di
//   scripts/webp-sources/ (manifest.json memuat SHA-256 tiap berkas;
//   hasil decode diverifikasi hash-nya, jadi byte-nya persis sama).
// - PNG Forgotten + sprite pixel-fisher didekode dari base64
//   teks di scripts/png-sources/ (hash SHA-256 diverifikasi).
// - ikon PWA + ikon launcher Android dibuat dari logo Lost Fish
//   pilihan pemilik (background putih, stroke biru pastel);
//   splash digambar dari SVG.
// Semua hasil generate masuk .gitignore dan dibuat ulang otomatis
// oleh script build/test/dev (Pages maupun Android).
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

async function writeWebpAssets() {
  const srcDir = join(root, "scripts/webp-sources");
  const manifest = JSON.parse(
    await readFile(join(srcDir, "manifest.json"), "utf8"));
  const entries = Object.entries(manifest);
  const rods = entries.filter(([rel]) => rel.startsWith("rods/"));
  if (!manifest["logo-lost-fish.webp"] ||
      !manifest["logo-lost-fish-loading.webp"] || rods.length !== 16 ||
      entries.length !== 18) {
    throw new Error(
      `manifest WebP harus berisi 2 logo Lost Fish + 16 joran, ditemukan ${entries.length} entri`);
  }
  for (const [rel, sha256] of entries) {
    const b64 = await readFile(join(srcDir, `${rel}.b64`), "utf8");
    const bytes = Buffer.from(b64.replace(/\s+/g, ""), "base64");
    if (bytes.subarray(0, 4).toString("ascii") !== "RIFF" ||
        bytes.subarray(8, 12).toString("ascii") !== "WEBP") {
      throw new Error(`${rel}: hasil decode bukan WebP (header RIFF/WEBP tidak ada)`);
    }
    const actual = createHash("sha256").update(bytes).digest("hex");
    if (actual !== sha256) {
      throw new Error(`${rel}: SHA-256 hasil decode ${actual} != manifest ${sha256}`);
    }
    const out = join(root, "src/assets", rel);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, bytes);
  }
  return entries.length;
}

// Backsound CC0 "First Light Particles" — Yoiyami (OpenGameArt,
// CC0 1.0): MP3 didekode dari base64 teks, hash diverifikasi.
async function writeAudioAssets() {
  const srcDir = join(root, "scripts/audio-sources");
  const manifest = JSON.parse(
    await readFile(join(srcDir, "manifest.json"), "utf8"));
  const entries = Object.entries(manifest);
  for (const [rel, sha256] of entries) {
    const b64 = await readFile(join(srcDir, `${rel}.b64`), "utf8");
    const bytes = Buffer.from(b64.replace(/\s+/g, ""), "base64");
    const actual = createHash("sha256").update(bytes).digest("hex");
    if (actual !== sha256) {
      throw new Error(`${rel}: SHA-256 hasil decode ${actual} != manifest ${sha256}`);
    }
    const out = join(root, "src/assets/audio", rel);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, bytes);
  }
  return entries.length;
}

// Ikan oranye + pelampung di atas laut navy, digambar sebagai SVG.
function fishGroup(scale, tx, ty) {
  return `<g transform="translate(${tx} ${ty}) scale(${scale})">
    <path d="M8 50 Q38 18 74 34 L96 16 L90 50 L96 84 L74 66 Q38 82 8 50 Z"
      fill="#fe9f07" stroke="#1b2250" stroke-width="5" stroke-linejoin="round"/>
    <path d="M34 32 Q46 50 34 68" fill="none" stroke="#1b2250" stroke-width="5" stroke-linecap="round"/>
    <circle cx="26" cy="44" r="5" fill="#1b2250"/>
    <circle cx="28" cy="42" r="1.8" fill="#ffffff"/>
  </g>`;
}


function splashSvg(w, h) {
  const s = Math.min(w, h) / 260;
  const fw = 104 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f4ad9"/><stop offset="0.5" stop-color="#222964"/>
      <stop offset="1" stop-color="#024c96"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <circle cx="${w * 0.8}" cy="${h * 0.18}" r="${Math.min(w, h) * 0.07}" fill="#fefbcc"/>
    ${fishGroup(s, (w - fw) / 2, h / 2 - 50 * s - Math.min(w, h) * 0.06)}
    <text x="${w / 2}" y="${h / 2 + Math.min(w, h) * 0.16}" text-anchor="middle"
      font-family="sans-serif" font-weight="bold" font-size="${Math.min(w, h) * 0.075}"
      fill="#ffffff" stroke="#1b2250" stroke-width="${Math.min(w, h) * 0.008}">LOST FISH</text>
  </svg>`;
}

async function writePng(rel, svg) {
  const out = join(root, rel);
  await mkdir(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(out);
}

// Ikon aplikasi = logo Lost Fish pilihan pemilik: huruf putih
// stroke biru pastel di background putih. Logo sumber punya
// margin putih besar, jadi di-trim dulu lalu ditaruh di tengah
// kanvas persegi putih dengan padding aman.
let trimmedLogo = null;
async function writeLogoIcon(rel, size, pad, transparent = false) {
  if (!trimmedLogo) {
    trimmedLogo = await sharp(join(root, "src/assets/logo-lost-fish.webp"))
      .trim({ threshold: 10 }).png().toBuffer();
  }
  const inner = Math.max(1, Math.round(size * (1 - pad * 2)));
  const { data, info } = await sharp(trimmedLogo)
    .resize(inner, inner, { fit: "inside" })
    .png().toBuffer({ resolveWithObject: true });
  const out = join(root, rel);
  await mkdir(dirname(out), { recursive: true });
  await sharp({
    create: {
      width: size, height: size, channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: transparent ? 0 : 1 },
    },
  }).composite([{
    input: data,
    left: Math.round((size - info.width) / 2),
    top: Math.round((size - info.height) / 2),
  }]).png().toFile(out);
}

// PNG game (4 Forgotten + sprite pixel-fisher) dari base64 teks.
async function writePngAssets() {
  const srcDir = join(root, "scripts/png-sources");
  const manifest = JSON.parse(
    await readFile(join(srcDir, "manifest.json"), "utf8"));
  const entries = Object.entries(manifest);
  for (const [rel, sha256] of entries) {
    const b64 = await readFile(join(srcDir, `${rel}.b64`), "utf8");
    const bytes = Buffer.from(b64.replace(/\s+/g, ""), "base64");
    if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
      throw new Error(`${rel}: hasil decode bukan PNG (header tidak ada)`);
    }
    const actual = createHash("sha256").update(bytes).digest("hex");
    if (actual !== sha256) {
      throw new Error(`${rel}: SHA-256 hasil decode ${actual} != manifest ${sha256}`);
    }
    const out = join(root, "src/assets", rel);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, bytes);
  }
  return entries.length;
}

// Logo harus ter-decode dulu sebelum ikon dibuat darinya.
const webpCount = await writeWebpAssets();
const audioCount = await writeAudioAssets();
const pngCount = await writePngAssets();

const jobs = [];
// Ikon PWA / web
jobs.push(writeLogoIcon("public/icons/icon-192.png", 192, 0.07));
jobs.push(writeLogoIcon("public/icons/icon-512.png", 512, 0.07));
jobs.push(writeLogoIcon("public/icons/icon-maskable-512.png", 512, 0.2));
jobs.push(writeLogoIcon("public/icons/apple-touch-icon.png", 180, 0.07));
// Ikon launcher Android per densitas. Foreground adaptif
// transparan dengan padding besar (zona aman lingkaran),
// background adaptif putih dari values/ic_launcher_background.
const densities = [
  ["mdpi", 48, 108], ["hdpi", 72, 162], ["xhdpi", 96, 216],
  ["xxhdpi", 144, 324], ["xxxhdpi", 192, 432],
];
for (const [name, size, fg] of densities) {
  const dir = `android/app/src/main/res/mipmap-${name}`;
  jobs.push(writeLogoIcon(`${dir}/ic_launcher.png`, size, 0.07));
  jobs.push(writeLogoIcon(`${dir}/ic_launcher_round.png`, size, 0.07));
  jobs.push(writeLogoIcon(`${dir}/ic_launcher_foreground.png`, fg, 0.2, true));
}
// Splash Android
const splashes = [
  ["drawable/splash.png", 480, 320],
  ["drawable-land-mdpi/splash.png", 480, 320],
  ["drawable-land-hdpi/splash.png", 800, 480],
  ["drawable-land-xhdpi/splash.png", 1280, 720],
  ["drawable-land-xxhdpi/splash.png", 1600, 960],
  ["drawable-land-xxxhdpi/splash.png", 1920, 1280],
  ["drawable-port-mdpi/splash.png", 320, 480],
  ["drawable-port-hdpi/splash.png", 480, 800],
  ["drawable-port-xhdpi/splash.png", 720, 1280],
  ["drawable-port-xxhdpi/splash.png", 960, 1600],
  ["drawable-port-xxxhdpi/splash.png", 1280, 1920],
];
for (const [rel, w, h] of splashes) {
  jobs.push(writePng(`android/app/src/main/res/${rel}`, splashSvg(w, h)));
}

await Promise.all(jobs);
console.log(
  `generate-assets: ${webpCount} WebP + ${audioCount} MP3 + ${pngCount} PNG didekode dari ` +
  `base64 teks (SHA-256 cocok), ${jobs.length} PNG ikon/splash dibuat ` +
  `(ikon dari logo Lost Fish)`);
