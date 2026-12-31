/* Tes isolasi render tick (Giliran 3). Jalankan: bun sim/store-test.ts
   Membuktikan tick penghasilan hanya mengubah coins/runEarned/
   lifetimeEarned: selector komponen lain (koleksi, zona, cps,
   misi, pengaturan) menghasilkan nilai/referensi yang sama persis,
   sehingga useSyncExternalStore tidak me-render ulang mereka.
   Hanya selector penampil koin yang nilainya berubah. */
import { applyTick } from "../src/engine/actions";
import { claimableAchievements, cpsOf } from "../src/engine/economy";
import { freshState } from "../src/engine/save";
import { createGameStore, shallowEqual } from "../src/engine/store";
import type { GameState } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean) {
  if (condition) passed++;
  else { failed++; console.log(`GAGAL ${label}`); }
}

const base: GameState = {
  ...freshState(1798656000000),
  coins: 1000,
  generators: { kucing: 10 },
  collection: { "lele-kampung": 5 },
  claimed: ["catch10"],
  catches: 50,
};
const store = createGameStore(base);

let notifications = 0;
store.subscribe(() => { notifications++; });

const selectors: Record<string, (s: GameState) => unknown> = {
  "angka koin (HUD)": (s) => s.coins,
  "cps (HUD/statistik)": (s) => cpsOf(s),
  "permata (HUD)": (s) => s.gems,
  "suara (HUD)": (s) => s.sound,
  "zona aktif (adegan)": (s) => s.zoneId,
  "zona terbuka (peta/koleksi)": (s) => s.unlockedZoneIds,
  "koleksi (layar koleksi)": (s) => s.collection,
  "pembantu (kartu upgrade)": (s) => s.generators,
  "upgrade (kartu upgrade)": (s) => s.upgrades,
  "misi terklaim (layar misi)": (s) => s.claimed,
  "jumlah misi bisa diklaim (badge)": (s) => claimableAchievements(s).length,
  "format angka (pengaturan)": (s) => s.notation,
};

const before = new Map(
  Object.entries(selectors).map(([name, sel]) => [name, sel(store.getState()!)]),
);

/* 100 tick x 0,1 detik = 10 detik penghasilan. */
for (let i = 0; i < 100; i++) {
  store.setState((prev) => (prev ? applyTick(prev, 0.1) : prev));
}
const after = store.getState()!;

check("store memberi tahu subscriber tiap tick", notifications === 100);
check("koin bertambah oleh tick", after.coins > base.coins);
check("runEarned bertambah", after.runEarned > base.runEarned);
check("lifetimeEarned bertambah", after.lifetimeEarned > base.lifetimeEarned);

for (const [name, sel] of Object.entries(selectors)) {
  const valueAfter = sel(after);
  if (name.startsWith("angka koin")) {
    check(`${name} berubah (memang harus render ulang)`,
      !Object.is(before.get(name), valueAfter));
  } else {
    check(`${name} tidak berubah (tidak render ulang)`,
      Object.is(before.get(name), valueAfter) || shallowEqual(before.get(name), valueAfter));
  }
}

/* Referensi objek yang tidak disentuh tick tetap sama persis. */
check("referensi collection sama", after.collection === base.collection);
check("referensi generators sama", after.generators === base.generators);
check("referensi unlockedZoneIds sama", after.unlockedZoneIds === base.unlockedZoneIds);
check("referensi claimed sama", after.claimed === base.claimed);

console.log(`Isolasi tick: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exitCode = 1;
