/* Tes popup Blessing tidak hilang otomatis.
   Jalankan: bun sim/blessing-popup-test.ts
   Membuktikan: ketuk chip Blessing/mekanik zona membuka
   popup rincian sticky, showNotice sticky tidak memasang
   timer hilang otomatis dan tidak tergusur notifikasi
   sekilas lain, dan tombol X tetap menutupnya
   (dismissNotice di NoticeStack). Notifikasi biasa tetap
   hilang sendiri 600-900 ms seperti sebelumnya. */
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

const home = src("src/components/PixelHarborHome.tsx");
check("chip Blessing cuma angka sekian/10, ketuk membuka popup Blessing",
  home.includes("`${m.gema}/${G6.zoneMechanics.gema.maxStacks}`") &&
  !home.includes("Blessing ${m.gema}") &&
  home.includes("<PopupCard title={mechanic.name}") &&
  home.includes("popup Blessing"));

const controller = src("src/hooks/useGameController.ts");
check("showNotice menerima opsi sticky",
  controller.includes("opts?: { sticky?: boolean }"));
check("sticky tidak dipasang timer hilang otomatis",
  controller.includes("if (sticky) return;") &&
  controller.indexOf("if (sticky) return;") <
    controller.indexOf("window.setTimeout(() => dismissNotice(id), durationMs)"));
check("sticky tidak tergusur notifikasi sekilas",
  controller.includes("withoutSame.filter((n) => n.sticky)") &&
  controller.includes("fleeting.slice(-2)"));
check("notifikasi biasa tetap hilang sendiri",
  controller.includes("Math.min(900, Math.max(600, 450 + text.length * 3))"));

const modals = src("src/components/Modals.tsx");
check("tombol X hanya untuk notifikasi sticky, fastclose tanpa X",
  modals.includes("{notice.sticky && (") &&
  modals.indexOf("{notice.sticky && (") <
    modals.indexOf('aria-label="Close notification"') &&
  modals.includes("controller.dismissNotice(notice.id)"));
check("kotak toast tidak menangkap ketukan, hanya X sticky yang bisa dipencet",
  modals.includes('} pointer-events-none ph-notice') &&
  !modals.includes('"anim-pop-in pointer-events-auto"') &&
  modals.includes('className="pointer-events-auto grid h-11 w-11'));

console.log(`blessing-popup-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
