/* Tes tampil berurutan Kru/Talenta/Item (31 Des 2026 malam).
   Jalankan: bun sim/visible-options-test.ts
   Membuktikan: opsi terkunci jauh tidak ditampilkan semua —
   yang dimiliki plus satu opsi berikutnya di paling bawah;
   opsi sesudahnya baru muncul setelah yang paling bawah
   dibeli (Kru/Talenta) atau dibeli/terbuka zonanya (Item
   per slot). Yang sudah dimiliki di urutan mana pun tetap
   tampil. Badge hanya menghitung opsi yang tampil.
   Ini tes logika, BUKAN bukti visual HP asli. */
import { GENERATORS, UPGRADES, ZONES } from "../src/data/gameData";
import {
  anyGeneratorAffordable, anyUpgradeAffordable,
  visibleGearOptions, visibleGenerators, visibleUpgrades,
} from "../src/engine/economy";
import { freshState } from "../src/engine/save";
import type { GameState } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const ids = (rows: readonly { id: string }[]) => rows.map((r) => r.id).join(",");
const base = (): GameState => freshState(0);

/* Kru: pemain baru hanya melihat kru pertama. */
check("kru baru: hanya opsi pertama tampil",
  ids(visibleGenerators(base())) === "kucing",
  ids(visibleGenerators(base())));

/* Kru: dimiliki + satu berikutnya; sesudahnya sembunyi. */
const kru = { ...base(), generators: { kucing: 49, teman: 9 } };
check("kru dimiliki + satu berikutnya di paling bawah",
  ids(visibleGenerators(kru)) === "kucing,teman,perahu",
  ids(visibleGenerators(kru)));
const kruBeli = { ...kru, generators: { ...kru.generators, perahu: 1 } };
check("kru berikutnya muncul setelah yang paling bawah dibeli",
  ids(visibleGenerators(kruBeli)) === "kucing,teman,perahu,jaring",
  ids(visibleGenerators(kruBeli)));

/* Kru: save lama yang melompat — yang dimiliki tetap tampil,
   berikutnya adalah yang pertama belum dimiliki. */
const kruLompat = { ...base(), generators: { kucing: 3, jaring: 2 } };
check("kru save melompat: dimiliki tetap tampil + berikutnya",
  ids(visibleGenerators(kruLompat)) === "kucing,teman,jaring",
  ids(visibleGenerators(kruLompat)));

/* Kru: semua dimiliki = semua tampil; tier terkunci zona
   tampil sebagai berikutnya dengan syaratnya (kartu
   Terkunci), bukan semua tier terkunci sekaligus. */
const kruHampir = {
  ...base(),
  generators: Object.fromEntries(
    GENERATORS.slice(0, 9).map((g) => [g.id, 1])),
};
check("kru tier terkunci hanya satu berikutnya yang tampil",
  ids(visibleGenerators(kruHampir)) ===
    `${GENERATORS.slice(0, 9).map((g) => g.id).join(",")},pelabuhan-terapung`,
  ids(visibleGenerators(kruHampir)));
const kruPenuh = {
  ...base(),
  generators: Object.fromEntries(GENERATORS.map((g) => [g.id, 1])),
};
check("kru semua dimiliki: semua tampil",
  visibleGenerators(kruPenuh).length === GENERATORS.length);

/* Talenta: pemain baru hanya melihat talenta pertama. */
check("talenta baru: hanya opsi pertama tampil",
  ids(visibleUpgrades(base())) === "joran",
  ids(visibleUpgrades(base())));
const tal = { ...base(), upgrades: { joran: 7, umpan: 2 } };
check("talenta berlevel + satu berikutnya",
  ids(visibleUpgrades(tal)) === "joran,umpan,reel",
  ids(visibleUpgrades(tal)));
const talBeli = { ...tal, upgrades: { ...tal.upgrades, reel: 1 } };
check("talenta berikutnya muncul setelah yang paling bawah dibeli",
  ids(visibleUpgrades(talBeli)) === "joran,umpan,reel,tas",
  ids(visibleUpgrades(talBeli)));
const talLompat = { ...base(), upgrades: { joran: 1, magnet: 3 } };
check("talenta save melompat: berlevel tetap tampil + berikutnya",
  ids(visibleUpgrades(talLompat)) === "joran,umpan,magnet",
  ids(visibleUpgrades(talLompat)));
const talPenuh = {
  ...base(),
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 1])),
};
check("talenta semua berlevel: semua tampil",
  visibleUpgrades(talPenuh).length === UPGRADES.length);

/* Item per slot: starter dimiliki + satu terkunci
   berikutnya; terkunci sesudahnya sembunyi. */
check("item joran baru: starter + satu terkunci berikutnya",
  ids(visibleGearOptions(base(), "joran")) === "joran-bambu,joran-lentur",
  ids(visibleGearOptions(base(), "joran")));
check("item perahu baru: starter + satu terkunci berikutnya",
  ids(visibleGearOptions(base(), "perahu")) ===
    "perahu-sampan,perahu-layar",
  ids(visibleGearOptions(base(), "perahu")));

/* Item: sesudah yang paling bawah dibeli, terkunci
   berikutnya muncul. */
const gearBeli = base();
gearBeli.gear = {
  ...gearBeli.gear,
  owned: [...gearBeli.gear.owned, "joran-lentur"],
};
check("item terkunci berikutnya muncul setelah dibeli",
  ids(visibleGearOptions(gearBeli, "joran")) ===
    "joran-bambu,joran-lentur,joran-kabut",
  ids(visibleGearOptions(gearBeli, "joran")));

/* Item: zona terbuka menampilkan yang terbuka plus satu
   terkunci berikutnya; semua zona terbuka = semua tampil. */
const gearZona2 = {
  ...base(),
  unlockedZoneIds: ZONES.slice(0, 2).map((z) => z.id),
};
check("item zona 2 terbuka: terbuka + satu terkunci berikutnya",
  ids(visibleGearOptions(gearZona2, "joran")) ===
    "joran-bambu,joran-lentur,joran-kabut",
  ids(visibleGearOptions(gearZona2, "joran")));
const gearPenuh = {
  ...base(),
  unlockedZoneIds: ZONES.map((z) => z.id),
};
check("item semua zona terbuka: semua pilihan tampil",
  visibleGearOptions(gearPenuh, "joran").length === 16 &&
  visibleGearOptions(gearPenuh, "perahu").length === 3);

/* Badge tidak menyala karena opsi tersembunyi: koin cukup
   buat opsi tersembunyi tetapi tidak buat yang tampil. */
const badgeKru = { ...base(), coins: 600, generators: { kucing: 100 } };
/* Kucing berikutnya mahal (45 x 1,15^100), Teman tampil
   520 terjangkau -> badge menyala dari yang tampil. */
check("badge kru dari opsi tampil yang terjangkau",
  anyGeneratorAffordable(badgeKru, 1) === true);
const badgeKruSembunyi = {
  ...base(), coins: 600, generators: { kucing: 100, teman: 100 },
};
/* Yang tampil: Kucing/Teman mahal, Perahu 9.000 belum
   cukup; Jaring tersembunyi juga belum cukup — badge mati
   walau koin ada. */
check("badge kru mati bila yang tampil belum terjangkau",
  anyGeneratorAffordable(badgeKruSembunyi, 1) === false);
const badgeTal = { ...base(), coins: 350, upgrades: { joran: 10 } };
/* Joran berikutnya jauh di atas 350; Umpan tampil 300
   terjangkau -> badge menyala. */
check("badge talenta dari opsi tampil yang terjangkau",
  anyUpgradeAffordable(badgeTal) === true);
const badgeTalSembunyi = {
  ...base(), coins: 350, upgrades: { joran: 10, umpan: 10 },
};
/* Yang tampil: Joran/Umpan mahal, Reel 200 terjangkau
   sebenarnya — pakai koin 150: Reel belum cukup, Tas/
   Magnet/Lampu tersembunyi tidak dihitung. */
check("badge talenta mati bila yang tampil belum terjangkau",
  anyUpgradeAffordable({ ...badgeTalSembunyi, coins: 150 }) === false);

console.log(`visible-options-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
