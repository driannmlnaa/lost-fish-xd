/* Tes Equip Best Aquarium (1 Jan 2027): set terbaik
   dipilih dari display+backpack menurut bonus akuarium
   asli, yang kalah tukar kembali (tidak hilang), favorit/
   rekor boleh tampil, sudah-optimal dilaporkan.
   Jalankan: bun sim/aquarium-equip-best-test.ts */
import { freshState } from "../src/engine/save";
import { equipBestAquarium } from "../src/engine/systemActions";
import { aquariumBonus } from "../src/engine/systemEconomy";
import type { GameState, Specimen } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}`);
  }
}

const spec = (partial: Partial<Specimen> & { uid: string }): Specimen => ({
  fishId: "lele-kampung",
  rarityId: "biasa",
  mutationId: null,
  zoneId: "kolam-desa",
  weightKg: 1,
  lengthCm: 30,
  baseValue: 100,
  caughtAt: 0,
  favorite: false,
  record: false,
  source: "manual",
  ...partial,
});

function stateWith(
  displays: Specimen[], inventory: Specimen[], level = 1,
): GameState {
  const s = freshState(0);
  return {
    ...s,
    systems: {
      ...s.systems,
      inventory,
      aquarium: { ...s.systems.aquarium, level, displays, layout: {} },
    },
  };
}

/* Belum dibangun: gagal dengan alasan jelas. */
check("belum dibangun gagal jelas",
  !equipBestAquarium(stateWith([], [spec({ uid: "a" })], 0)).ok);

/* Kosong total: gagal jelas. */
check("tanpa spesimen gagal jelas",
  !equipBestAquarium(stateWith([], [])).ok);

/* Display lemah ditukar spesimen backpack yang lebih baik;
   total spesimen tidak berubah (tidak ada yang hilang). */
{
  const weak = [
    spec({ uid: "w1" }), spec({ uid: "w2" }),
    spec({ uid: "w3" }), spec({ uid: "w4" }),
  ];
  /* Set kuat menyelesaikan Four Waters (4 grup zona) +
     Four Mutations, jadi bonusnya jelas di atas set lemah
     One-Zone Family. */
  const strong = [
    spec({ uid: "s1", rarityId: "mitos", zoneId: "palung-matahari",
      fishId: "naga-palung", mutationId: "emas", baseValue: 90000 }),
    spec({ uid: "s2", rarityId: "legendaris", zoneId: "pantai-karang",
      fishId: "putri-karang", mutationId: "kristal", baseValue: 40000 }),
    spec({ uid: "s3", rarityId: "epik", zoneId: "danau-obsidian",
      fishId: "ratu-rawa", mutationId: "albino", record: true,
      favorite: true, baseValue: 9000 }),
    spec({ uid: "s4", rarityId: "langka", zoneId: "sungai-desa",
      fishId: "lele-sungai", mutationId: "raksasa", baseValue: 5000 }),
  ];
  const before = stateWith(weak, strong);
  const result = equipBestAquarium(before);
  const after = result.state;
  const displayIds = after.systems.aquarium.displays.map((d) => d.uid);
  check("equip best berhasil", result.ok);
  check("spesimen kuat masuk display",
    ["s1", "s2", "s3", "s4"].every((uid) => displayIds.includes(uid)));
  check("favorit/rekor boleh tampil", displayIds.includes("s3"));
  check("tidak ada spesimen hilang",
    after.systems.aquarium.displays.length +
      after.systems.inventory.length === 8);
  check("yang kalah kembali ke backpack",
    after.systems.inventory.some((d) => d.uid.startsWith("w")));
  check("bonus tidak turun",
    aquariumBonus(after) >= aquariumBonus(before));
  check("layout semua display ada",
    after.systems.aquarium.displays.every(
      (d) => after.systems.aquarium.layout[d.uid]));

  /* Sekali lagi saat sudah optimal: dilaporkan, state sama. */
  const again = equipBestAquarium(after);
  check("sudah optimal dilaporkan",
    !again.ok && again.reason.includes("already shows your best"));
}

/* Slot kosong ikut terisi set terbaik. */
{
  const result = equipBestAquarium(stateWith([], [
    spec({ uid: "a" }),
    spec({ uid: "b", rarityId: "epik", zoneId: "danau-kabut",
      fishId: "hantu-danau" }),
  ]));
  check("slot kosong terisi dari backpack",
    result.ok && result.state.systems.aquarium.displays.length === 2 &&
    result.state.systems.inventory.length === 0);
}

console.log(`aquarium-equip-best-test: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
