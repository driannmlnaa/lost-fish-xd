/* Tes cek update (2 Jan 2027): versi game disamakan ke
   Release terbit 1.1.1, repo publik lost-fish-xd, tombol
   Later diingat per versi. Jalankan: bun sim/update-check-test.ts */
import { readFileSync } from "node:fs";
import {
  GAME_VERSION, GITHUB_REPO, WHATS_NEW, compareVersions,
} from "../src/data/version";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean) {
  if (ok) passed++;
  else { failed++; console.log(`GAGAL ${label}`); }
}

check("GAME_VERSION sama dengan Release terbit 1.1.1",
  GAME_VERSION === "1.1.1");
check("GAME_VERSION sama dengan versi catatan What's New",
  GAME_VERSION === WHATS_NEW.version);
check("repo cek update lost-fish-xd",
  GITHUB_REPO === "driannmlnaa/lost-fish-xd");

/* Perbandingan versi yang dipakai cek update + Later. */
check("1.1.1 tidak lebih baru dari 1.1.1 (popup tidak muncul)",
  compareVersions("1.1.1", GAME_VERSION) === 0);
check("1.1.2 lebih baru dari 1.1.1",
  compareVersions("v1.1.2", GAME_VERSION) > 0);
check("1.1.0 lebih lama dari 1.1.1",
  compareVersions("1.1.0", GAME_VERSION) < 0);
/* Later versi 1.1.2: versi sama ditahan, 1.1.3 tetap muncul. */
check("Later 1.1.2 menahan popup 1.1.2",
  compareVersions("1.1.2", "1.1.2") <= 0);
check("Later 1.1.2 tidak menahan popup 1.1.3",
  compareVersions("1.1.3", "1.1.2") > 0);

const hook = readFileSync("src/hooks/useUpdateCheck.ts", "utf8");
check("Later disimpan ke localStorage per versi",
  hook.includes("lost-fish-dismissed-update-version") &&
  hook.includes("storeDismissedVersion(update.version)"));
check("cek otomatis diam bila versi sudah ditolak Later",
  hook.includes("alreadyDismissed") &&
  hook.includes("compareVersions(info.version, dismissed) <= 0"));
check("cek manual tetap menampilkan hasil walau pernah ditolak",
  hook.includes("!manual && dismissed !== null") &&
  hook.includes("checkManually"));
check("cek otomatis sekali per sesi, ditunda 2,5 detik",
  hook.includes("checkedRef") && hook.includes("2500"));

/* Popup Update Available wajib memperingatkan export save
   sebelum update (uninstall APK lama menghapus save lokal)
   dan menyediakan Export Save langsung dari popup itu. */
const app = readFileSync("src/App.tsx", "utf8");
check("popup update memperingatkan export save sebelum update",
  app.includes("Export your save before updating!") &&
  app.includes("uninstalling deletes your local save"));
check("popup update punya tombol Export Save langsung",
  app.includes("Export Save First") &&
  app.includes("controller.doExport()") &&
  app.includes("controller.downloadExport"));
check("peringatan export tampil sebelum tombol Download APK",
  app.indexOf("Export your save before updating!") <
    app.indexOf("aria-label={`Download APK"));

console.log(`update-check-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
