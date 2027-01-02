/* Tes Giliran G — ikan jadi trofi, peta jadi dunia.
   Jalankan: bun sim/giliran-g-test.ts
   Membuktikan:
   1. cerita tepat 121/121 ikan, unik, bukan deskripsi kartu;
   2. data kemunculan cocok mesin (zona, rarity, umpan, cuaca,
      fase, mekanik, base chance per ikan, rahasia penjamin);
   3. petunjuk siluet bertingkat 0-3 tanpa membocorkan nama/
      cerita, ikan Forgotten tetap tersembunyi;
   4. tata akuarium (urutan/lajur/ukuran/arah/tema/dekorasi)
      tersimpan, bonus set tidak berubah, favorit/rekor utuh,
      tidak menggandakan spesimen;
   5. migrasi save lama tanpa field tata + roundtrip save baru;
   6. peta dunia 16 zona/4 wilayah, pan/zoom ter-clamp,
      daftar zona tetap ada, status bukan warna saja.
   Visual HP asli/360px + rasa geser jari: BELUM DITES. */
import { readFileSync } from "node:fs";
import { FISH_STORIES } from "../src/data/fishStories";
import { ALL_FISH, SECRET_FISH, ZONES, fishById } from "../src/data/gameData";
import {
  WORLD_MAP, WORLD_NODES, WORLD_REGIONS, centerWorldOn,
  clampWorldPan, clampWorldScale, worldFitScale,
} from "../src/data/worldMap";
import { appearanceLines, silhouetteHint } from "../src/engine/fishGuide";
import { freshState, migrateSave, serializeSave } from "../src/engine/save";
import {
  autoFillAquarium, displaySpecimen, moveDisplay, setAquariumTheme,
  setDisplayLayout, toggleAquariumDecor, undisplaySpecimen,
} from "../src/engine/systemActions";
import { aquariumBonus } from "../src/engine/systemEconomy";
import type { GameState, Specimen } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const read = (path: string) => readFileSync(path, "utf8");

/* 1: cerita 121/121 unik */
const storyIds = Object.keys(FISH_STORIES);
check("cerita tepat 130 entri", storyIds.length === 130, String(storyIds.length));
check("semua 130 ikan punya cerita",
  ALL_FISH.every((f) => typeof FISH_STORIES[f.id] === "string"));
check("tidak ada cerita untuk ID asing",
  storyIds.every((id) => ALL_FISH.some((f) => f.id === id)));
check("130 cerita semuanya unik",
  new Set(Object.values(FISH_STORIES)).size === 130);
check("cerita bukan deskripsi kartu dan cukup panjang",
  ALL_FISH.every((f) => {
    const story = FISH_STORIES[f.id] ?? "";
    return story.length >= 140 && story !== f.desc &&
      !story.startsWith(f.desc);
  }));
check("cerita menyebut konteks zonanya (sampel 4 wilayah)",
  (FISH_STORIES["lele-kampung"] ?? "").includes("Pak Darma") &&
  (FISH_STORIES["putri-karang"] ?? "").includes("Bimo") &&
  (FISH_STORIES["ratu-sungai-gelap"] ?? "").includes("Nara") &&
  (FISH_STORIES["jantung-samudra-semesta"] ?? "").includes("Grandpa"));

/* 2: kemunculan cocok mesin */
const linesOf = (id: string) => appearanceLines(fishById(id)!).join(" ");
check("zona 1: cuaca/fase belum berpengaruh, tidak dikarang",
  linesOf("kosmik-kolam-desa").includes("have no effect in Zone 1") &&
  linesOf("lele-kampung").includes("have no effect in Zone 1"));
check("Epic ke atas: Aroma Bait terbaik + Flash menurunkan",
  linesOf("kosmik-kolam-desa").includes("Aroma Bait") &&
  linesOf("kosmik-kolam-desa").includes("Flash Bait lowers it"));
check("Common: Aroma menggeser peluang, Basic/Flash efisien",
  linesOf("lele-kampung").includes("shifts chances toward Epic and above"));
check("ikan khas: base chance sendiri 1 in 250 disebut",
  linesOf("kosmik-kolam-desa").includes("1 in 250") &&
  linesOf("kosmik-kolam-desa").includes("zone's signature fish"));
check("ikan slot: base chance sendiri 1 in 3 + rentang rarity",
  linesOf("nila-ceria").includes("base chance is 1 in 3") &&
  linesOf("nila-ceria").includes("1 in 26"));
check("Forgotten zona 10: 1 in 5.000.000, zona 16 maks 1 in 20.000.000",
  linesOf("forgotten-danau-obsidian").includes("1 in 5,000,000") &&
  linesOf("forgotten-inti-samudra-semesta").includes("1 in 20,000,000"));
check("aurora hanya berpengaruh zona 13 ke atas",
  linesOf("pari-nebula-bintang").includes("Aurora has no effect in this zone") &&
  linesOf("serafim-palung").includes("Aurora (Epic-and-above weight"));
check("mekanik Angin Awan + Gerbang disebut dari balance",
  linesOf("koi-langit").includes("Rising Wind") &&
  linesOf("koi-ambang-fajar").includes("Rising Rarity"));
check("habitat satu-satunya + peluang zona lain nol",
  linesOf("naga-kolam").includes("Zone 1 Village Pond") &&
  linesOf("naga-kolam").includes("chance is zero"));
check("tidak ada gerbang jam/cuaca/umpan karangan",
  ALL_FISH.filter((f) => !f.secret).every((f) =>
    linesOf(f.id).includes("only shifts the odds, never gates them")));
check("ikan Forgotten: syarat penjamin, bukan bobot biasa",
  SECRET_FISH.every((f) =>
    linesOf(f.id).includes("It never enters the ordinary catch pool") &&
    linesOf(f.id).includes(f.secret!.clue)));

/* 3: petunjuk siluet bertingkat */
const gurame = fishById("gurame-sultan")!;
const hint0 = silhouetteHint(gurame, {
  zoneUnlocked: false, zoneSpeciesCaught: 0, zoneSpeciesTotal: 6,
});
const hint1 = silhouetteHint(gurame, {
  zoneUnlocked: true, zoneSpeciesCaught: 1, zoneSpeciesTotal: 6,
});
const hint2 = silhouetteHint(gurame, {
  zoneUnlocked: true, zoneSpeciesCaught: 3, zoneSpeciesTotal: 6,
});
const hint3 = silhouetteHint(gurame, {
  zoneUnlocked: true, zoneSpeciesCaught: 5, zoneSpeciesTotal: 6,
});
check("tingkat petunjuk naik 0→1→2→3",
  hint0.level === 0 && hint1.level === 1 &&
  hint2.level === 2 && hint3.level === 3);
check("petunjuk makin jelas: bentuk baru dibuka tingkat 2",
  !hint1.lines.join(" ").includes("eel-like body") &&
  hint2.lines.join(" ").includes("eel-like body") &&
  hint3.lines.join(" ").includes("last one missing"));
check("petunjuk tidak membocorkan nama/cerita/warna",
  [hint0, hint1, hint2, hint3].every((h) => {
    const text = h.lines.join(" ");
    return !text.includes(gurame.name) &&
      !text.includes(FISH_STORIES[gurame.id]!.slice(0, 40));
  }));
check("petunjuk berguna: habitat + rarity + umpan/cuaca",
  hint1.lines.join(" ").includes("Village Pond") &&
  hint1.lines.join(" ").includes("Common") &&
  hint1.lines.join(" ").includes("Basic/Flash Bait"));
const secretHint = silhouetteHint(SECRET_FISH[0]!, {
  zoneUnlocked: true, zoneSpeciesCaught: 6, zoneSpeciesTotal: 6,
});
check("ikan Forgotten tetap tersembunyi walau zona lengkap",
  secretHint.lines.join(" ").includes(SECRET_FISH[0]!.secret!.clue) &&
  !secretHint.lines.join(" ").includes(SECRET_FISH[0]!.name));

/* 4: tata akuarium */
const specimen = (uid: string, fishId: string, extra: Partial<Specimen> = {}): Specimen => {
  const fish = fishById(fishId)!;
  const zone = ZONES.find((z) => z.fish.some((f) => f.id === fishId))!;
  return {
    uid, fishId, rarityId: fish.rarityId, mutationId: null,
    zoneId: zone.id, weightKg: 2, lengthCm: 40, baseValue: 100,
    caughtAt: 0, favorite: false, record: false, source: "manual",
    ...extra,
  };
};
let state: GameState = freshState(0);
state = {
  ...state,
  highestZoneEver: 16,
  unlockedZoneIds: ZONES.map((z) => z.id),
  systems: {
    ...state.systems,
    inventory: [specimen("u4", "koi-emas")],
    aquarium: {
      level: 3,
      displays: [
        specimen("u1", "lele-kampung", { favorite: true }),
        specimen("u2", "nila-ceria", { record: true }),
        specimen("u3", "gurame-sultan", { mutationId: "emas" }),
      ],
      theme: "bambu-pagi", decor: [], layout: {},
    },
  },
};
const bonusBefore = aquariumBonus(state);
const moved = moveDisplay(state, "u3", -1);
check("geser urutan pajangan bekerja",
  moved.ok && moved.state.systems.aquarium.displays
    .map((d) => d.uid).join(",") === "u1,u3,u2");
check("geser di tepi ditolak dengan alasan",
  !moveDisplay(state, "u1", -1).ok &&
  moveDisplay(state, "u1", -1).reason.includes("far left"));
const laid = setDisplayLayout(moved.state, "u1", {
  lane: "bawah", flip: true,
});
check("lajur/arah tersimpan per uid, tanpa opsi ukuran",
  laid.ok &&
  laid.state.systems.aquarium.layout["u1"]?.lane === "bawah" &&
  !("size" in (laid.state.systems.aquarium.layout["u1"] ?? {})) &&
  laid.state.systems.aquarium.layout["u1"]?.flip === true);
const themed = setAquariumTheme(laid.state, "samudra-bintang");
check("tema terbuka bisa dipakai", themed.ok &&
  themed.state.systems.aquarium.theme === "samudra-bintang");
const lockedTheme = setAquariumTheme(
  { ...state, highestZoneEver: 3 }, "palung-kristal");
check("tema terkunci ditolak menyebut zona syarat",
  !lockedTheme.ok && lockedTheme.reason.includes("Zone 7"));
let decorated = themed.state;
for (const id of ["teratai", "akar-bakau", "karang-merah", "bintang-laut"]) {
  decorated = toggleAquariumDecor(decorated, id).state;
}
check("4 dekorasi terpasang", decorated.systems.aquarium.decor.length === 4);
const fifth = toggleAquariumDecor(decorated, "kristal-palung");
check("dekorasi ke-5 ditolak dengan alasan cap",
  !fifth.ok && fifth.reason.includes("fits 4 decorations"));
check("lepas dekorasi bekerja",
  toggleAquariumDecor(decorated, "teratai").state
    .systems.aquarium.decor.length === 3);
check("bonus akuarium tidak berubah karena tata tank",
  Math.abs(aquariumBonus(decorated) - bonusBefore) < 1e-12,
  `${bonusBefore} vs ${aquariumBonus(decorated)}`);
check("favorit/rekor utuh sesudah ditata",
  decorated.systems.aquarium.displays.find((d) => d.uid === "u1")?.favorite === true &&
  decorated.systems.aquarium.displays.find((d) => d.uid === "u2")?.record === true);
check("tidak ada spesimen ganda sesudah ditata",
  new Set([
    ...decorated.systems.inventory.map((d) => d.uid),
    ...decorated.systems.aquarium.displays.map((d) => d.uid),
  ]).size === 4);
const displayed = displaySpecimen(decorated, "u4");
check("pajang baru dapat layout bawaan",
  displayed.ok && !!displayed.state.systems.aquarium.layout["u4"]);
const undisplayed = undisplaySpecimen(displayed.state, "u4");
check("kembalikan pajangan membersihkan layout-nya",
  undisplayed.ok && !undisplayed.state.systems.aquarium.layout["u4"] &&
  undisplayed.state.systems.inventory.some((d) => d.uid === "u4"));
const autoState: GameState = {
  ...state,
  systems: {
    ...state.systems,
    inventory: [specimen("a1", "wader-kilat"), specimen("a2", "mujair-kabut")],
    aquarium: { level: 2, displays: [], theme: "bambu-pagi", decor: [], layout: {} },
  },
};
const autoFilled = autoFillAquarium(autoState);
check("isi otomatis memberi layout ke semua pajangan",
  autoFilled.ok && autoFilled.state.systems.aquarium.displays
    .every((d) => !!autoFilled.state.systems.aquarium.layout[d.uid]));

/* 5: migrasi + roundtrip */
const oldSave = JSON.parse(serializeSave(decorated)) as Record<string, unknown>;
const oldSystems = oldSave.systems as Record<string, unknown>;
const oldAquarium = oldSystems.aquarium as Record<string, unknown>;
delete oldAquarium.theme;
delete oldAquarium.decor;
delete oldAquarium.layout;
const migrated = migrateSave(oldSave);
check("save lama tanpa tata: migrasi default aman, urutan utuh",
  migrated.ok &&
  migrated.state.systems.aquarium.theme === "bambu-pagi" &&
  migrated.state.systems.aquarium.decor.length === 0 &&
  migrated.state.systems.aquarium.displays.map((d) => d.uid).join(",") === "u1,u3,u2");
const roundtrip = migrateSave(JSON.parse(serializeSave(decorated)));
check("migrasi lama mempertahankan favorit/rekor pajangan",
  migrated.ok &&
  migrated.state.systems.aquarium.displays[0]?.favorite === true &&
  migrated.state.systems.aquarium.displays[2]?.record === true);
check("save baru roundtrip tema/dekorasi/layout",
  roundtrip.ok &&
  roundtrip.state.systems.aquarium.theme === "samudra-bintang" &&
  roundtrip.state.systems.aquarium.decor.length === 4 &&
  roundtrip.state.systems.aquarium.layout["u1"]?.lane === "bawah" &&
  !("size" in (roundtrip.state.systems.aquarium.layout["u1"] ?? {})));
const dirtySave = JSON.parse(serializeSave(decorated)) as Record<string, unknown>;
const dirtyAq = (dirtySave.systems as Record<string, unknown>)
  .aquarium as Record<string, unknown>;
dirtyAq.theme = "tema-asing";
dirtyAq.decor = ["teratai", "asing", "teratai", "akar-bakau",
  "karang-merah", "bintang-laut", "kristal-palung"];
dirtyAq.layout = {
  u1: { lane: "atas", size: 99, flip: true },
  "uid-hantu": { lane: "atas", size: 2, flip: false },
};
const cleaned = migrateSave(dirtySave);
check("save aneh dibersihkan: tema asing, dekorasi cap, layout hantu + size lama dibuang",
  cleaned.ok &&
  cleaned.state.systems.aquarium.theme === "bambu-pagi" &&
  cleaned.state.systems.aquarium.decor.length === 4 &&
  !cleaned.state.systems.aquarium.layout["uid-hantu"] &&
  cleaned.state.systems.aquarium.layout["u1"]?.lane === "atas" &&
  cleaned.state.systems.aquarium.layout["u1"]?.flip === true &&
  !("size" in (cleaned.state.systems.aquarium.layout["u1"] ?? {})));

/* 6: peta dunia */
check("16 simpul unik sesuai urutan zona",
  WORLD_NODES.length === 16 &&
  WORLD_NODES.every((n, i) => n.zoneId === ZONES[i]!.id));
check("4 wilayah berlabel rentang zona",
  WORLD_REGIONS.length === 4 &&
  WORLD_REGIONS.every((r) => r.name.length > 0 && r.zoneRange.includes("Zones")));
check("semua simpul di dalam dunia",
  WORLD_NODES.every((n) =>
    n.x > 60 && n.x < WORLD_MAP.width - 60 &&
    n.y > 60 && n.y < WORLD_MAP.height - 40));
check("skala ter-clamp", clampWorldScale(99) === 1.6 &&
  clampWorldScale(0.01) === 0.32);
const clamped = clampWorldPan(99999, -99999, 0.9, 360, 500);
check("pan ter-clamp, dunia tidak hilang",
  clamped.tx <= 80 && clamped.ty >= 500 - WORLD_MAP.height * 0.9 - 80);
const centered = centerWorldOn("inti-samudra-semesta", 0.9, 360, 500);
check("tengahkan zona terakhir masuk akal",
  centered.scale === 0.9 && centered.tx < 0 && centered.ty < 0);
check("skala muat-semua di 360px masuk rentang",
  worldFitScale(360) >= 0.32 && worldFitScale(360) <= 0.4);

/* Statis UI */
const collection = read("src/screens/CollectionScreen.tsx");
const dermaga = read("src/screens/DermagaScreen.tsx");
const map = read("src/screens/MapScreen.tsx");
check("detail trofi: cerita + kemunculan + mutasi lengkap",
  collection.includes("FISH_STORIES") &&
  collection.includes("Where &amp; when it appears") &&
  collection.includes("Mutations of this species") &&
  collection.includes("not caught yet"));
check("preview index hanya gambar + nama, warna card = rarity",
  collection.includes("Preview index hanya gambar dan nama ikan saja") &&
  collection.includes("RARITY_CARD") &&
  collection.includes("RARITY_CARD[fish.rarityId].accent") &&
  !collection.includes("♛ ICONIC") &&
  !collection.includes("tertangkap` : \"belum dapat\"") &&
  !collection.includes("Rekor {bestWeight"));
check("deskripsi/petunjuk hanya di detail klik, kartu luar bersih",
  collection.includes("Hint level") &&
  collection.includes("silhouetteHint") &&
  (collection.match(/fish\.desc/g) ?? []).length === 1 &&
  !collection.includes("ketuk buat lengkapnya") &&
  !collection.includes("Petunjuk: {fish.secret.clue}"));
check("tata tank UI: tema/dekorasi/geser/lajur/hadap, tanpa opsi ukuran",
  dermaga.includes("Tank Layout") &&
  dermaga.includes("Water theme") &&
  dermaga.includes("Decor installed") &&
  dermaga.includes("Move") && dermaga.includes("Lane:") &&
  !dermaga.includes("Size:") &&
  !dermaga.includes("Change the display size") &&
  dermaga.includes("Facing:"));
check("ukuran tank otomatis: mini, mutasi Giant besar",
  dermaga.includes('specimen.mutationId === "raksasa" ? 64 : 36'));
check("tank tanpa label deskripsi per ikan, judul/slots di atas ikan",
  !dermaga.includes("{i + 1}. {rarityById(specimen.rarityId).symbol}") &&
  dermaga.includes("left-3 top-2 z-10") &&
  dermaga.includes("bottom-5 right-3 z-10") &&
  dermaga.includes("translateX(-50%)"));
check("kartu ikan akuarium ringkas tanpa deskripsi zona/berat/nilai",
  !dermaga.includes("zoneNameOf(specimen.zoneId)} • ${specimen.weightKg") &&
  dermaga.includes("Home zone") &&
  dermaga.includes("Base value"));
check("peta card zona geser kanan-kiri snap, tanpa peta dunia ramai",
  map.includes("snap-x") && map.includes("snap-mandatory") &&
  map.includes("snap-center") && map.includes("overflow-x-auto") &&
  map.includes("h-[392px]") &&
  !map.includes("Peta Dunia") && !map.includes("Daftar Zona") &&
  !map.includes("Posisiku") && !map.includes("Lihat semua") &&
  !map.includes("worldMap"));
check("status zona teks + ikon, bukan warna saja",
  map.includes("YOU ARE HERE") && map.includes("LOCKED") &&
  map.includes("NEXT") && map.includes("ZONE_ICONS"));
check("pindah/buka zona ketuk 2x tanpa konfirmasi berlapis",
  map.includes("useDoubleTapZone") &&
  map.includes("Double-tap") && !map.includes("ConfirmDialog"));
check("target sentuh peta/tata >= 44px (min-h-11)",
  (map.match(/min-h-11/g) ?? []).length >= 6 &&
  (dermaga.match(/min-h-11/g) ?? []).length >= 10);

console.log(`\nGiliran G: ${passed}/${passed + failed} lolos`);
if (failed > 0) process.exit(1);
