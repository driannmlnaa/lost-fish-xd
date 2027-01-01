/* Tes 7 ikan Lost zona 10-16 (1 Jan 2027): nama beda tiap
   zona, ikon SVG vektor file kiriman Andrian
   7_Rare_Fish_Ultra-Detailed_SVG_Showcase_33_5wh6.html
   terpasang semua (300x300 di LostFishArt), ID save lama
   tetap "forgotten-<zona>", rarity
   Lost 1 in 5.000.000 – maks 1 in 20.000.000, dan outline
   card Lost gradasi ungu-hitam.
   Jalankan: bun sim/lost-icons-test.ts */
import { readFileSync } from "node:fs";
import { fishChanceOneIn } from "../src/data/balance";
import { RARITIES, ZONES } from "../src/data/gameData";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}

const EXPECTED = [
  { zone: "danau-obsidian", name: "Obsidian Leviathan", marker: 'd="M30 156 C24 122 52 92 104 82' },
  { zone: "laut-awan", name: "Aether Manta", marker: 'd="M52 186 C60 144 84 94 108 66' },
  { zone: "kepulauan-kabut-abadi", name: "Mistborn Kraken", marker: 'd="M96 122 C90 64 114 36 150 36' },
  { zone: "palung-matahari", name: "Solaris Megalodon", marker: 'd="M24 156 C32 128 80 104 146 104' },
  { zone: "samudra-cermin", name: "Prism Leviathan", marker: "pri_holoGrad" },
  { zone: "gerbang-akhir-langit", name: "Astral Seraph", marker: 'd="M86 168 C94 126 132 104 188 108' },
  { zone: "inti-samudra-semesta", name: "Singularity Whale", marker: 'd="M30 144 C36 116 86 112 138 124' },
] as const;

const fishShape = readFileSync("src/components/FishShape.tsx", "utf8") +
  readFileSync("src/components/LostFishArt.tsx", "utf8");
const theme = readFileSync("src/theme.css", "utf8");
const collection = readFileSync("src/screens/CollectionScreen.tsx", "utf8");

EXPECTED.forEach((exp, i) => {
  const zone = ZONES[9 + i];
  const lost = zone?.fish.filter((f) => f.rarityId === "iconic") ?? [];
  check(`zona ${10 + i} ${exp.name}`,
    zone?.id === exp.zone && lost.length === 1 &&
    lost[0]?.name === exp.name &&
    lost[0]?.id === `forgotten-${exp.zone}`,
    `${zone?.id} ${lost.map((f) => `${f.id}:${f.name}`).join(",")}`);
  check(`ikon SVG ${exp.name} terpasang`,
    fishShape.includes(`"forgotten-${exp.zone}"`) &&
    fishShape.includes(exp.marker));
});

check("zona 1-9 tanpa ikan Lost",
  ZONES.slice(0, 9).every((z) =>
    z.fish.every((f) => f.rarityId !== "iconic")));
check("nama Lost semua beda",
  new Set(EXPECTED.map((e) => e.name)).size === 7);
check("gradasi SVG file zona 10-16 persis kiriman",
  fishShape.includes('obs_finGrad') &&
  fishShape.includes('stopColor="#fde047"') &&
  fishShape.includes('aet_bodyGrad') &&
  fishShape.includes('stopColor="#38bdf8"') &&
  fishShape.includes('mis_headGrad') &&
  fishShape.includes('mis_eyeGrad') &&
  fishShape.includes('stopColor="#0284c7"') &&
  fishShape.includes('sol_bodyGrad') &&
  fishShape.includes('pri_holoGrad') &&
  fishShape.includes('ast_bodyGrad') &&
  fishShape.includes('sin_bodyGrad') &&
  fishShape.includes('sin_ringGrad'));
check("rarity Lost 5 juta – maks 20 juta, tanpa Infinity",
  fishChanceOneIn(10, 8) === 5000000 &&
  fishChanceOneIn(16, 8) === 20000000 &&
  [10, 11, 12, 13, 14, 15, 16].every((z) => {
    const oneIn = fishChanceOneIn(z, 8);
    return oneIn !== null && Number.isFinite(oneIn) && oneIn <= 20000000;
  }));
check("outline card Lost gradasi ungu-hitam",
  theme.includes(".rarity-frame-iconic::before") &&
  theme.includes("#a855f7 22%") &&
  theme.includes("#6d28d9 48%") &&
  theme.includes("#312e81 72%"));
check("card kayak tombol menu, latar warna zona 20% opacity",
  collection.includes("ph-fish-card") &&
  collection.includes('"--zone-top": fishZone ? `${fishZone.sky[0]}33`') &&
  collection.includes('"--zone-mid": fishZone ? `${fishZone.water[0]}33`') &&
  collection.includes('"--zone-bottom": fishZone ? `${fishZone.water[1]}33`') &&
  theme.includes(".ph-fish-card") &&
  theme.includes("border-radius: 12px 12px 8px 8px") &&
  theme.includes("var(--zone-top) 0%, var(--zone-mid) 55%, var(--zone-bottom) 100%"));

check("rarity Secret (indeks 5, sebelum Divine) abu-hijau, card hijau menyala",
  RARITIES[5]?.id === "kosmik" && RARITIES[5]?.name === "Secret" &&
  RARITIES[5]?.color === "#93b89b" && RARITIES[6]?.name === "Divine" &&
  collection.includes('kosmik: { top: "#6ee7b7", bottom: "#10b981", accent: "#3dffb0" }'));
check("card index gelap, outline + nama warna rarity (accent)",
  collection.includes("border-2") &&
  collection.includes("borderColor: forgotten ? \"#d4d4d8\" : RARITY_CARD[fish.rarityId].accent") &&
  collection.includes("color: forgotten ? \"#f4f4f5\" : RARITY_CARD[fish.rarityId].accent"));

console.log(`lost-icons-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
