/* Tes 2 Jan 2027: toast/notifikasi fastclose tidak bisa
   dipencet dan tanpa X — seluruh kotaknya pointer-events-none
   supaya tombol upgrade di bawahnya tetap bisa diklik selama
   notifikasi masih tampil (sentuhan tembus ke tombol itu).
   Notifikasi sticky/Blessing yang tidak hilang sendiri tetap
   punya X yang berfungsi, tetapi badan kotaknya juga tembus:
   hanya tombol X-nya yang menangkap ketukan. Banner update
   (tidak hilang sendiri) sama: badan tembus, Details + X tetap
   bisa dipencet. Kartu catch ikan juga tembus.
   Jalankan: bun sim/toast-passthrough-test.ts */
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

check("wadah toast pointer-events-none",
  noticeStack.includes(
    "pointer-events-none fixed inset-x-0 z-40 flex flex-col items-center"));
check("kotak toast selalu pointer-events-none (fastclose, sticky, maupun leaving)",
  noticeStack.includes("} pointer-events-none ph-notice") &&
  !noticeStack.includes("pointer-events-auto\"") &&
  !noticeStack.includes("anim-pop-in pointer-events-auto"));
check("fastclose tanpa X, X hanya untuk sticky",
  noticeStack.includes("{notice.sticky && (") &&
  noticeStack.indexOf("{notice.sticky && (") <
    noticeStack.indexOf('aria-label="Close notification"') &&
  (noticeStack.match(/Close notification/g) ?? []).length === 1);
check("X sticky tetap bisa dipencet dan menutup notifikasi",
  noticeStack.includes(
    'className="pointer-events-auto grid h-11 w-11') &&
  noticeStack.includes("controller.dismissNotice(notice.id)"));

const banner = modals.slice(
  modals.indexOf("export function WhatsNewBanner"),
  modals.indexOf("export function SaveConflictModal"));
check("badan banner update tembus sentuhan",
  banner.includes("ph-sheet pointer-events-none box-border flex") &&
  !banner.includes("ph-sheet pointer-events-auto"));
check("tombol Details + X banner update tetap bisa dipencet",
  banner.includes(
    'className="btn-sambal font-game pointer-events-auto flex min-h-11') &&
  banner.includes(
    'className="pointer-events-auto grid h-11 w-10') &&
  banner.includes("controller.dismissWhatsNew"));

const home = src("src/components/PixelHarborHome.tsx");
check("kartu catch ikan tembus sentuhan, tanpa X",
  home.includes(
    "anim-pop-in pointer-events-none absolute left-1/2 top-[24%]") &&
  home.includes(
    "ph-notice ph-notice-catch pointer-events-none flex max-w-[210px]"));
check("popup Blessing tetap PopupCard dengan X (tidak ikut rusak)",
  home.includes("<PopupCard title={mechanic.name}") &&
  src("src/components/PopupCard.tsx").includes("<X size={26}"));

const controller = src("src/hooks/useGameController.ts");
check("fastclose tetap hilang sendiri, sticky tetap tanpa timer",
  controller.includes("if (sticky) return;") &&
  controller.includes(
    "Math.min(900, Math.max(600, 450 + text.length * 3))"));

console.log(`toast-passthrough-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
