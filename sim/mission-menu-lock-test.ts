/* Tes menu popup Misi terkunci + tanpa tombol Back.
   Jalankan: bun sim/mission-menu-lock-test.ts
   Permintaan Andrian 2 Jan 2027: "remove the back button
   and lock the menu so the menu cant hide the x button
   when i scroll". Membuktikan: tombol Back hilang dari
   MissionsScreen, menu 4 tab berada di luar area gulir
   (bukan sticky di dalam guliran, jadi tidak bergerak
   naik menutupi X), isi tab yang digulir, dan tombol X
   PopupCard selalu lapisan teratas (z-30). */
import { readFileSync } from "node:fs";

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

const missions = src("src/screens/MissionsScreen.tsx");
check("tidak ada tombol Back di popup Misi",
  !missions.includes("Back to the previous tab") &&
  !missions.includes("ArrowLeft"));
check("menu tab tidak sticky di dalam guliran",
  !missions.includes("sticky top-0"));
check("menu tab terkunci di luar area gulir (sebelum scrollRef)",
  missions.indexOf('aria-label="Missions popup menu"') > -1 &&
  missions.indexOf('aria-label="Missions popup menu"') <
    missions.indexOf("ref={scrollRef}"));
check("yang digulir hanya isi di bawah menu",
  missions.includes(
    'className="ph-panel-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-4"'));
check("empat tab menu tetap ada",
  ["Daily Missions", "Achievements", "Season", "Forgotten"]
    .every((label) => missions.includes(label)));

const popup = src("src/components/PopupCard.tsx");
check("tombol X popup selalu lapisan teratas (z-30, dua varian)",
  (popup.match(/z-30 grid h-12 w-12/g) ?? []).length === 2 &&
  !popup.includes("z-10 grid h-12 w-12"));

console.log(`mission-menu-lock-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
