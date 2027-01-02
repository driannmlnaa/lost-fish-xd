/* Tes 2 Jan 2027: (1) notifikasi fastclose tanpa tombol X,
   (2) toast tepat di bawah header (safe-area + 108px),
   (3) capstone Season/Voyage yang mengunci capstone lain
   wajib popup konfirmasi Sure/Cancel sebelum diambil.
   Jalankan: bun sim/capstone-confirm-test.ts */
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

const modals = src("src/components/Modals.tsx");
const noticeStack = modals.slice(
  modals.indexOf("export function NoticeStack"),
  modals.indexOf("export function OfflineEarningBox"));
check("toast di bawah header (inset-x-0, top safe-area + 108px)",
  noticeStack.includes("pointer-events-none fixed inset-x-0 z-40 flex flex-col items-center") &&
  noticeStack.includes('top: "calc(env(safe-area-inset-top, 0px) + 108px)"') &&
  !noticeStack.includes("justify-center") &&
  !noticeStack.includes("bottom-56"));
check("X hanya untuk sticky, fastclose tanpa X",
  modals.indexOf("{notice.sticky && (") >= 0 &&
  modals.indexOf("{notice.sticky && (") <
    modals.indexOf('aria-label="Close notification"'));

const tree = src("src/components/SkillTreeMap.tsx");
check("ambil capstone membuka konfirmasi, bukan langsung beli",
  tree.includes("if (selected.tier === 4) setConfirmCapstone(true);") &&
  tree.includes("else controller.buySkill(selected.id);"));
check("popup konfirmasi Sure/Cancel menyebut locks other capstones",
  tree.includes('confirmLabel="Sure, take it"') &&
  tree.includes('cancelLabel="Cancel"') &&
  tree.includes("locks the other") &&
  tree.includes("capstones\n                    .filter((cap) => cap.id !== selected.id)"));
check("beli hanya sesudah Sure, Cancel tidak membeli",
  tree.includes("onCancel={() => setConfirmCapstone(false)}") &&
  tree.indexOf("onConfirm={() => {") <
    tree.lastIndexOf("controller.buySkill(selected.id);"));
check("konfirmasi hanya saat capstone available",
  tree.includes('selected.tier === 4\n        && selectedStatus === "available"'));

console.log(`capstone-confirm-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
