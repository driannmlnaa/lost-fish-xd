/* Tes PNG Forgotten index + misi (1-2 Jan 2027): 4 PNG
   kiriman Andrian (Forgotten_Fish_Icons_Simple_HD_41_nvv4.zip)
   dipakai langsung sebagai <img> di card + detail Fish
   Index DAN tab Forgotten menu Misi (pemetaan bersama
   data/forgottenArt), bukan digambar ulang jadi SVG/kode.
   File di assets/forgotten/ diperkecil 1024 -> 512 px,
   tetap PNG transparan. Pemetaan ID save lama -> file PNG
   harus persis nama ikannya, tidak boleh ketukar. Di menu
   Misi, sebelum zona misi tercapai gambar + nama ikan/NPC
   jadi ??? (questRevealed: zona tercapai atau sudah punya).
   Jalankan: bun sim/forgotten-png-test.ts */
import { readFileSync } from "node:fs";
import { SECRET_FISH } from "../src/data/gameData";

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
  { id: "saksi-aurora-terakhir", name: "Aetherial Relic", file: "Aetherial_Relic.png" },
  { id: "penjaga-empat-gerbang", name: "Chrono Leviathan", file: "Chrono_Leviathan.png" },
  { id: "ratu-empat-mutasi", name: "Solaris Sovereign", file: "Solaris_Sovereign.png" },
  { id: "anak-pelayaran-kedua", name: "Singularity Remnant", file: "Singularity_Remnant.png" },
] as const;

const collection = readFileSync(
  "src/screens/CollectionScreen.tsx", "utf8");
const art = readFileSync("src/data/forgottenArt.ts", "utf8");
const mission = readFileSync(
  "src/components/ForgottenQuests.tsx", "utf8");
const globals = readFileSync("src/vite-env.d.ts", "utf8");

check("4 ikan Forgotten", SECRET_FISH.length === 4);

for (const exp of EXPECTED) {
  const fish = SECRET_FISH.find((f) => f.id === exp.id);
  check(`${exp.name} ID save lama tetap`,
    fish?.name === exp.name && !!fish?.secret,
    `${fish?.id}:${fish?.name}`);
  check(`${exp.name} terpetakan ke ${exp.file}`,
    art.includes(`from "../assets/forgotten/${exp.file}"`) &&
    art.includes(`"${exp.id}":`));
  /* Header PNG: signature 8 byte + IHDR lebar/tinggi
     big-endian di byte 16..24. */
  const bytes = readFileSync(`src/assets/forgotten/${exp.file}`);
  const signature = [...bytes.subarray(0, 8)];
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  check(`${exp.file} PNG 512x512 asli (bukan SVG/kode)`,
    signature.join(",") === "137,80,78,71,13,10,26,10" &&
    width === 512 && height === 512 && bytes.length > 100_000,
    `${width}x${height} ${bytes.length} byte`);
}

check("index card + detail render <img> PNG Forgotten",
  (collection.match(/<img src=\{forgottenPng\}/g) ?? []).length === 2 &&
  collection.includes("const forgottenPng = FORGOTTEN_PNG[fish.id]"));
check("deklarasi modul *.png ada",
  globals.includes('declare module "*.png"'));
check("nama ikan belum tertangkap tidak bocor lewat alt",
  !collection.includes("alt={fish.name}") &&
  (collection.match(/<img src=\{forgottenPng\} alt=""/g) ?? []).length === 2);
check("index + misi pakai pemetaan PNG yang sama",
  collection.includes('from "../data/forgottenArt"') &&
  mission.includes('from "../data/forgottenArt"') &&
  mission.includes("FORGOTTEN_PNG[quest.fishId]"));
check("menu Misi Forgotten render <img> PNG, bukan FishShape/latar ungu lama",
  mission.includes("<img src={png}") &&
  !mission.includes("FishShape") &&
  !mission.includes("#2b1055") &&
  mission.includes("#131315"));
check("menu Misi: ??? sebelum zona misi tercapai, nama NPC/umpan ikut disembunyikan",
  mission.includes("questRevealed(state, quest)") &&
  mission.includes("???") &&
  mission.includes("revealed ?") &&
  mission.includes('const baitLabel = revealed ? quest.baitName : "???"'));

console.log(`forgotten-png-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
