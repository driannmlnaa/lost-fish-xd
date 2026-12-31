// Generate ikon PWA, ikon launcher Android, dan splash dari SVG teks.
// Repo hanya menyimpan teks; PNG hasil generate masuk .gitignore dan
// dibuat ulang otomatis oleh script build (Pages maupun Android).
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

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

function iconSvg(size, { maskable = false, transparent = false } = {}) {
  const pad = maskable ? 0.2 : 0.08;
  const inner = size * (1 - pad * 2);
  const s = inner / 104;
  const off = (size - 104 * s) / 2;
  const bg = transparent
    ? ""
    : `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
         <stop offset="0" stop-color="#2f4ad9"/><stop offset="0.55" stop-color="#222964"/>
         <stop offset="1" stop-color="#024c96"/></linearGradient></defs>
       <rect width="${size}" height="${size}" fill="url(#g)"/>
       <circle cx="${size * 0.78}" cy="${size * 0.2}" r="${size * 0.09}" fill="#fefbcc"/>
       <path d="M0 ${size * 0.82} Q ${size * 0.25} ${size * 0.74} ${size * 0.5} ${size * 0.82}
                T ${size} ${size * 0.82} V ${size} H 0 Z" fill="#179cf1" opacity="0.55"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${bg}${fishGroup(s, off, off + size * 0.02)}</svg>`;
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
      fill="#ffffff" stroke="#1b2250" stroke-width="${Math.min(w, h) * 0.008}">GALATAMAX ABYSS</text>
  </svg>`;
}

async function writePng(rel, svg) {
  const out = join(root, rel);
  await mkdir(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(out);
}

const jobs = [];
// Ikon PWA / web
jobs.push(writePng("public/icons/icon-192.png", iconSvg(192)));
jobs.push(writePng("public/icons/icon-512.png", iconSvg(512)));
jobs.push(writePng("public/icons/icon-maskable-512.png", iconSvg(512, { maskable: true })));
jobs.push(writePng("public/icons/apple-touch-icon.png", iconSvg(180)));
// Ikon launcher Android per densitas
const densities = [
  ["mdpi", 48, 108], ["hdpi", 72, 162], ["xhdpi", 96, 216],
  ["xxhdpi", 144, 324], ["xxxhdpi", 192, 432],
];
for (const [name, size, fg] of densities) {
  const dir = `android/app/src/main/res/mipmap-${name}`;
  jobs.push(writePng(`${dir}/ic_launcher.png`, iconSvg(size)));
  jobs.push(writePng(`${dir}/ic_launcher_round.png`, iconSvg(size)));
  jobs.push(writePng(`${dir}/ic_launcher_foreground.png`, iconSvg(fg, { maskable: true, transparent: true })));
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
console.log(`generate-assets: ${jobs.length} PNG dibuat dari SVG teks`);
