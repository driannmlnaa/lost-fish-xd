/* Tes kerapian Season/Voyage Skills (screenshot Andrian
   2 Jan 2027 "kok jelek ya aneh gitu"): grid node lurus
   tanpa zigzag, tiga kolom cabang sama ukuran, label node
   sama tinggi, warna status ikut cabang, seluruh pohon
   muat di HP. Jalankan: bun sim/skill-tree-layout-test.ts */
import { readFileSync } from "node:fs";
import { SKILLS, SKILL_BRANCHES } from "../src/data/skills";
import {
  SKILL_MAP, skillFullscreenFitScale, skillNodePos,
} from "../src/engine/ux";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}`);
  }
}

const src = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const tree = src("src/components/SkillTreeMap.tsx");
const popup = src("src/components/PopupCard.tsx");

for (const layer of ["musim", "pelayaran"] as const) {
  const defs = SKILLS.filter((s) => s.layer === layer);
  const branches = SKILL_BRANCHES.filter((b) => b.layer === layer);
  /* Satu tingkat = satu garis horizontal persis. */
  for (let tier = 1; tier <= 4; tier++) {
    const ys = defs.filter((d) => d.tier === tier)
      .map((d) => skillNodePos(d).y);
    check(`${layer} tingkat ${tier} sejajar horizontal`,
      ys.length === 3 && new Set(ys).size === 1);
  }
  /* Satu cabang = satu garis vertikal persis di tengah kolom. */
  branches.forEach((branch, i) => {
    const xs = defs.filter((d) => d.branch === branch.id)
      .map((d) => skillNodePos(d).x);
    check(`${layer} cabang ${branch.name} lurus di x=${72 + i * 144}`,
      xs.length === 4 && xs.every((x) => x === 72 + i * 144));
  });
  /* Label terbawah (capstone) tidak kepotong dasar peta:
     pusat + jari-jari + jarak 6 + label 46 <= tinggi peta. */
  const cap = defs.filter((d) => d.tier === 4)
    .map((d) => skillNodePos(d));
  check(`${layer} label capstone muat di dalam peta`,
    cap.every((p) => p.y + p.r + 6 + 46 <= SKILL_MAP.height));
  /* Label tidak keluar kolom: lebar 124 < jarak kolom 144. */
  check(`${layer} label node tidak menabrak kolom sebelah`,
    defs.every((d) => {
      const p = skillNodePos(d);
      return p.x - 62 >= 0 && p.x + 62 <= SKILL_MAP.width;
    }));
}

/* Seluruh pohon terlihat di HP: skala fit memuat lebar
   DAN tinggi viewport, termasuk layar pendek. */
for (const [w, h] of [[360, 640], [390, 700], [412, 780], [360, 520]] as const) {
  const scale = skillFullscreenFitScale(w, h);
  check(`pohon utuh di viewport ${w}x${h}`,
    SKILL_MAP.width * scale <= w + 0.01 &&
    SKILL_MAP.height * scale <= h + 0.01);
}

/* Header: X sebaris judul, toolbar saldo+Reset h-11 sama. */
check("X layar penuh sebaris judul (bukan absolut melayang)",
  popup.includes("ph-settings-close z-30 grid h-12 w-12 shrink-0") &&
  popup.includes('className="h-12 w-12 shrink-0" aria-hidden="true"') &&
  !popup.includes("ph-settings-close absolute right-3"));
check("toolbar saldo dan Reset sama-sama h-11, tanpa pr-14",
  tree.includes("flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-base") &&
  tree.includes("ml-auto flex h-11 shrink-0 items-center gap-1.5") &&
  !tree.includes("pr-14"));

/* Kolom cabang: panel sama ukuran + pill kepala cabang. */
check("tiga panel cabang sama ukuran dengan garis tepi cabang",
  tree.includes("x={8 + i * 144} y={10} width={128}") &&
  tree.includes("stroke={colors[i]} strokeOpacity={0.35}") &&
  tree.includes("height={27} rx={13.5} fill={colors[i]}"));

/* Status node ikut warna cabang, bukan oranye untuk semua. */
check("node available cincin warna cabang, bukan oranye",
  tree.includes("`0 0 0 3.5px ${color}, 0 0 0 7px ${color}2e") &&
  !tree.includes("0 0 0 3px #f59e0b"));
check("garis penghubung warna cabang, titik-titik saat siap",
  tree.includes("stroke={active || ready ? branchColor : \"#c7d2f2\"}") &&
  tree.includes('strokeDasharray={ready ? "0.1 11" : undefined}'));

/* Label node seragam 124x46, nama satu baris. */
check("label node seragam h-[46px] nama whitespace-nowrap",
  tree.includes("mt-1.5 flex h-[46px] w-full") &&
  tree.includes("whitespace-nowrap text-center font-bold"));

console.log(`skill-tree-layout-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
