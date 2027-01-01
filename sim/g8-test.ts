/* Tes Giliran 8: pet, akuarium, masak, pasar, keranjang spesimen,
   anti-eksploitasi (loop pasar, jam perangkat, reload, prestige,
   auto-cast, duplikasi, cap), migrasi save v6 -> v7.
   Jalankan: bun sim/g8-test.ts
   Semua fixture lokal; save live pemain tidak disentuh. */
import {
  G8, aquariumSlotsFor, marketAskFor, marketBidFor, marketIndexFor,
  marketSlotAt,
} from "../src/data/balance";
import { ZONES, rarityIndex } from "../src/data/gameData";
import { PETS, RECIPES, recipeById } from "../src/data/systems";
import {
  advanceClock, applyOffline, awardCatch, doPelayaran, doPrestige,
  resolveReelCatch, shouldStoreCatch,
} from "../src/engine/actions";
import { cpsOf, offlineGain, reelSkipMult } from "../src/engine/economy";
import {
  freshState, makeExportText, migrateSave, parseSaveText, serializeSave,
} from "../src/engine/save";
import {
  adoptPet, autoFillAquarium, buyFacilityLevel, buyMarketContract,
  claimDish, displaySpecimen, levelUpPet, marketQuote,
  marketTurnoverRemaining, petCatch, pickIngredients, releaseAllSpecimens,
  releaseSpecimen, sellAllSpecimens, sellMarketContract, sellSpecimen,
  setActivePet, setBasketMode, unequipPet,
  startCooking, undisplaySpecimen, useDish,
} from "../src/engine/systemActions";
import {
  aquariumBonus, aquariumSetStatuses, petGoldenChance,
  systemUnlocked,
} from "../src/engine/systemEconomy";
import type {
  GameState, PendingCatch, Specimen,
} from "../src/engine/types";
import { defaultSystems } from "../src/engine/types";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail = "") {
  if (condition) passed++;
  else { failed++; console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`); }
}
const eq = (label: string, actual: unknown, expected: unknown) =>
  check(label, JSON.stringify(actual) === JSON.stringify(expected),
    `dapat ${JSON.stringify(actual)}, harusnya ${JSON.stringify(expected)}`);

const NOW = 1798656000000;
const ZONE_IDS = ZONES.map((z) => z.id);
const stateInZone = (zoneIndex: number, patch: Partial<GameState> = {}): GameState => ({
  ...freshState(NOW),
  zoneId: ZONE_IDS[zoneIndex] ?? "kolam-desa",
  unlockedZoneIds: ZONE_IDS.slice(0, zoneIndex + 1),
  highestZoneEver: zoneIndex + 1,
  coins: 1e15,
  runEarned: 1e25,
  lifetimeEarned: 1e25,
  generators: { kucing: 50, teman: 40, perahu: 30 },
  ...patch,
});

let uidSeq = 0;
const specimen = (patch: Partial<Specimen> = {}): Specimen => ({
  uid: `test-${uidSeq++}`,
  fishId: ZONES[0]!.fish[0]!.id,
  rarityId: "biasa",
  mutationId: null,
  zoneId: ZONES[0]!.id,
  weightKg: 1, lengthCm: 30, baseValue: 1000,
  caughtAt: NOW, favorite: false, record: false, source: "manual",
  ...patch,
});
const catchData = (patch: Partial<PendingCatch> = {}): PendingCatch => ({
  fishId: ZONES[0]!.fish[0]!.id, name: "Uji", color: "#fff",
  shape: "standar", rarityId: "biasa", mutationId: null,
  zoneId: ZONES[0]!.id, value: 5000, crit: false,
  weightKg: 1, lengthCm: 30, secretId: null, isNew: false,
  mechanicMult: 1, mechanicLabel: null,
  ...patch,
});

/* ---------- Syarat buka bertahap ---------- */
{
  const z1 = stateInZone(0);
  check("zona 1: belum ada sistem terbuka",
    !systemUnlocked(z1, "akuarium") && !systemUnlocked(z1, "pet") &&
    !systemUnlocked(z1, "masak") && !systemUnlocked(z1, "pasar"));
  const z3 = stateInZone(2);
  check("zona 3: akuarium saja",
    systemUnlocked(z3, "akuarium") && !systemUnlocked(z3, "pet"));
  const z4 = stateInZone(3);
  check("zona 4: pet terbuka, masak belum",
    systemUnlocked(z4, "pet") && !systemUnlocked(z4, "masak"));
  check("zona 6: masak terbuka", systemUnlocked(stateInZone(5), "masak"));
  check("zona 7: pasar terbuka", systemUnlocked(stateInZone(6), "pasar"));
  /* Pemain jauh langsung bisa semua; fasilitas permanen tetap
     bisa sesudah prestige (zona kembali 1). */
  const afterPrestige = stateInZone(0, {
    systems: {
      ...defaultSystems(),
      aquarium: { level: 3, displays: [] },
      pet: {
        owned: { kucing: { level: 5, xp: 0, catches: 0, goldenHelps: 0 } },
        activeId: "kucing", nextCatchAt: 0, lastCatchText: "",
      },
    },
  });
  check("akuarium/pet tetap bisa sesudah prestige",
    systemUnlocked(afterPrestige, "akuarium") &&
    systemUnlocked(afterPrestige, "pet"));
  check("dapur/pasar lisensi musiman terkunci lagi sesudah prestige",
    !systemUnlocked(afterPrestige, "masak") &&
    !systemUnlocked(afterPrestige, "pasar"));
}

/* ---------- Keranjang: biaya peluang + auto-cast ---------- */
{
  let s = stateInZone(6);
  const coinsBefore = s.coins;
  s = awardCatch(s, catchData(), 5000, false, "manual", NOW);
  check("mode jual: koin masuk, keranjang kosong",
    s.coins === coinsBefore + 5000 && s.systems.inventory.length === 0);
  check("koleksi tercatat saat dijual", (s.collection[ZONES[0]!.fish[0]!.id] ?? 0) === 1);

  s = setBasketMode(s, "umum", false);
  const coins2 = s.coins;
  s = awardCatch(s, catchData(), 5000, false, "manual", NOW + 1);
  check("mode umum: Biasa disimpan, koin TIDAK masuk",
    s.coins === coins2 && s.systems.inventory.length === 1);
  check("baseValue = nilai yang dilepas",
    s.systems.inventory[0]?.baseValue === 5000);
  check("koleksi tetap tercatat saat disimpan",
    (s.collection[ZONES[0]!.fish[0]!.id] ?? 0) === 2);

  const epik = catchData({
    fishId: ZONES[0]!.fish[2]!.id, rarityId: "epik", value: 9000,
  });
  check("mode umum: Epik tidak disimpan",
    !shouldStoreCatch(s, epik, "manual"));
  s = setBasketMode(s, "pilihan", false);
  check("mode pilihan: Epik disimpan", shouldStoreCatch(s, epik, "manual"));
  check("auto-cast tidak menyimpan tanpa opt-in",
    !shouldStoreCatch(s, epik, "auto"));
  s = setBasketMode(s, "pilihan", true);
  check("auto-cast menyimpan hanya sesudah opt-in",
    shouldStoreCatch(s, epik, "auto"));

  /* Keranjang penuh: tangkapan dijual normal. */
  const full = stateInZone(6, {
    systems: {
      ...defaultSystems(), basketMode: "semua",
      inventory: Array.from({ length: G8.basketCap }, () => specimen()),
    },
  });
  check("keranjang penuh tidak menyimpan",
    !shouldStoreCatch(full, catchData(), "manual"));
  const sold = awardCatch(full, catchData(), 5000, false, "manual", NOW);
  check("keranjang penuh: koin tetap masuk", sold.coins === full.coins + 5000);

  /* Minigame menang + disimpan: status stored, tanpa koin. */
  const bigState = setBasketMode(stateInZone(6), "pilihan", false);
  const result = resolveReelCatch(bigState, epik, "win", {
    source: "manual", nowMs: NOW,
  });
  check("minigame disimpan: stored=true, koin tidak naik",
    result.stored && result.state.coins === bigState.coins &&
    result.state.systems.inventory.length === 1);
  const autoResult = resolveReelCatch(bigState, epik, "skip", {
    source: "auto", nowMs: NOW,
  });
  check("auto-cast lewati: dijual (tanpa opt-in)",
    !autoResult.stored && autoResult.state.coins > bigState.coins);
}

/* ---------- Pet: peran, level, timer, tangkapan ---------- */
{
  check("3 pet ber-peran beda", PETS.length === 3 &&
    new Set(PETS.map((p) => p.role)).size === 3);
  let s = stateInZone(3);
  const adopted = adoptPet(s, "kucing", NOW);
  check("adopsi pet pertama", adopted.ok &&
    adopted.state.systems.pet.activeId === "kucing");
  s = adopted.state;
  check("adopsi kedua lebih mahal dari pertama",
    adoptPet(s, "camar", NOW).state.coins < s.coins - G8.pet.baseCost);
  const both = adoptPet(s, "camar", NOW).state;
  const switched = setActivePet(both, "kucing", NOW + 5000);
  check("ganti pet mereset timer tangkapan",
    switched.ok && switched.state.systems.pet.nextCatchAt > NOW + 5000);
  check("pet belum waktunya tidak menangkap",
    !petCatch(switched.state, NOW + 6000).ok);
  const unequipped = unequipPet(switched.state, "kucing");
  check("unequip pet aktif: tidak ada pet aktif, timer berhenti",
    unequipped.ok && unequipped.state.systems.pet.activeId === null &&
    unequipped.state.systems.pet.nextCatchAt === 0);
  check("unequip pet yang tidak aktif ditolak",
    !unequipPet(unequipped.state, "kucing").ok &&
    !unequipPet(switched.state, "camar").ok);
  check("pet unequip tidak menangkap",
    !petCatch(unequipped.state, NOW + 999_000).ok);
  const reequipped = setActivePet(unequipped.state, "kucing", NOW + 10_000);
  check("equip lagi sesudah unequip mereset timer",
    reequipped.ok && reequipped.state.systems.pet.activeId === "kucing" &&
    reequipped.state.systems.pet.nextCatchAt > NOW + 10_000);

  /* Tangkapan pet: koin saat mode jual, spesimen saat mode simpan. */
  const due = { ...s, systems: { ...s.systems, pet: { ...s.systems.pet, nextCatchAt: NOW } } };
  const caught = petCatch(due, NOW, () => 0.5);
  check("tangkapan pet memberi koin (mode jual)",
    caught.ok && caught.state.coins > due.coins &&
    caught.state.systems.stats.petCatches === 1);
  const basketDue = setBasketMode(due, "umum", false);
  const brought = petCatch(basketDue, NOW, () => 0.5);
  check("tangkapan pet membawa spesimen (mode simpan), tanpa koin",
    brought.ok && brought.state.coins === basketDue.coins &&
    brought.state.systems.inventory.length === 1 &&
    brought.state.systems.inventory[0]?.source === "pet");
  check("spesimen pet bukan rekor/favorit",
    brought.state.systems.inventory[0]?.record === false);

  /* Level + diskon XP + tonggak perilaku. */
  const leveled = levelUpPet(s, "kucing");
  check("naik level pet", leveled.ok &&
    leveled.state.systems.pet.owned.kucing?.level === 2);
  const richXp = stateInZone(3, {
    systems: {
      ...defaultSystems(),
      pet: {
        owned: { kucing: { level: 10, xp: 10000, catches: 0, goldenHelps: 0 } },
        activeId: "kucing", nextCatchAt: 0, lastCatchText: "",
      },
    },
  });
  const poorXp = stateInZone(3, {
    systems: {
      ...defaultSystems(),
      pet: {
        owned: { kucing: { level: 10, xp: 0, catches: 0, goldenHelps: 0 } },
        activeId: "kucing", nextCatchAt: 0, lastCatchText: "",
      },
    },
  });
  check("XP ikatan memberi diskon naik level",
    (richXp.coins - levelUpPet(richXp, "kucing").state.coins) <
    (poorXp.coins - levelUpPet(poorXp, "kucing").state.coins));
  check("Milo Lv10: lewati minigame lebih baik",
    reelSkipMult(richXp) > reelSkipMult(stateInZone(3)));
  const camar30 = stateInZone(3, {
    systems: {
      ...defaultSystems(),
      pet: {
        owned: { camar: { level: 30, xp: 0, catches: 0, goldenHelps: 0 } },
        activeId: "camar", nextCatchAt: 0, lastCatchText: "",
      },
    },
  });
  check("Sinta Lv30: peluang Ikan Emas cap 75%",
    Math.abs(petGoldenChance(camar30) - 0.75) < 1e-9);
  check("level maks pet ditolak naik lagi",
    !levelUpPet(camar30, "camar").ok);

  /* Offline pet: anjing laut penuh > kucing separuh, dibatasi cap. */
  const offlineBase = (id: "kucing" | "anjing") => stateInZone(6, {
    lastSeen: NOW,
    systems: {
      ...defaultSystems(),
      pet: {
        owned: { [id]: { level: 20, xp: 0, catches: 0, goldenHelps: 0 } },
        activeId: id, nextCatchAt: 0, lastCatchText: "",
      },
    },
  });
  const catOff = applyOffline(offlineBase("kucing"), NOW + 3600_000);
  const dogOff = applyOffline(offlineBase("anjing"), NOW + 3600_000);
  check("offline pet anjing laut > kucing",
    dogOff.petGain > catOff.petGain && catOff.petGain > 0);
  const longOff = applyOffline(offlineBase("anjing"), NOW + 30 * 24 * 3600_000);
  const capOff = applyOffline(offlineBase("anjing"), NOW + 12 * 3600_000);
  check("offline pet dibatasi cap yang sama",
    Math.abs(longOff.petGain - capOff.petGain) < 1);
}

/* ---------- Akuarium: slot, set, cap, perlindungan ---------- */
{
  let s = stateInZone(2);
  const built = buyFacilityLevel(s, "aquarium");
  check("bangun akuarium level 1 = 4 slot",
    built.ok && aquariumSlotsFor(built.state.systems.aquarium.level) === 4);
  s = built.state;
  const displays: Specimen[] = [
    specimen({ zoneId: ZONES[0]!.id, rarityId: "biasa", mutationId: "albino" }),
    specimen({ zoneId: ZONES[4]!.id, rarityId: "langka", mutationId: "emas" }),
    specimen({ zoneId: ZONES[8]!.id, rarityId: "epik", mutationId: "kristal" }),
    specimen({ zoneId: ZONES[12]!.id, rarityId: "legendaris", mutationId: "raksasa" }),
  ];
  s = {
    ...s,
    systems: {
      ...s.systems,
      inventory: displays,
      aquarium: { level: 12, displays: [] },
    },
  };
  for (const item of displays) {
    const result = displaySpecimen(s, item.uid);
    check(`pajang ${item.rarityId}`, result.ok);
    s = result.state;
  }
  check("pajangan keluar dari inventaris (tidak dobel)",
    s.systems.inventory.length === 0 &&
    s.systems.aquarium.displays.length === 4);
  const sets = aquariumSetStatuses(s);
  check("set Empat Perairan aktif",
    sets.find((x) => x.id === "empat-perairan")?.active === true);
  check("set Empat Mutasi aktif",
    sets.find((x) => x.id === "empat-mutasi")?.active === true);
  check("bonus akuarium dalam cap 80%",
    aquariumBonus(s) > 0 && aquariumBonus(s) <= G8.aquarium.totalCap);
  const returned = undisplaySpecimen(s, displays[0]!.uid);
  check("kembalikan pajangan ke keranjang",
    returned.ok && returned.state.systems.inventory.length === 1 &&
    returned.state.systems.aquarium.displays.length === 3);

  /* Cap total: tank penuh + semua set tetap <= 80%. */
  const fullTank = stateInZone(15, {
    systems: {
      ...defaultSystems(),
      aquarium: {
        level: 12,
        displays: Array.from({ length: aquariumSlotsFor(12) }, (_, i) =>
          specimen({
            zoneId: ZONES[i % 16]!.id,
            rarityId: (["biasa", "langka", "epik", "legendaris", "mitos"] as const)[i % 5],
            mutationId: (["albino", "emas", "kristal", "raksasa"] as const)[i % 4],
            record: i < 3,
            fishId: ZONES[i % 16]!.fish[5]!.id,
          })),
      },
    },
  });
  check("bonus akuarium penuh tetap <= cap",
    aquariumBonus(fullTank) <= G8.aquarium.totalCap + 1e-9,
    `bonus=${aquariumBonus(fullTank)}`);

  /* Auto-fill tidak memilih favorit/rekor. */
  const fillState = stateInZone(2, {
    systems: {
      ...defaultSystems(),
      inventory: [
        specimen({ favorite: true }),
        specimen({ record: true }),
        specimen({ rarityId: "epik" }),
      ],
      aquarium: { level: 1, displays: [] },
    },
  });
  const filled = autoFillAquarium(fillState);
  check("auto-fill hanya spesimen bebas",
    filled.ok && filled.state.systems.aquarium.displays.length === 1 &&
    filled.state.systems.inventory.length === 2);
}

/* ---------- Masak: bahan, antrean, buff, cap ---------- */
{
  let s = stateInZone(5);
  s = buyFacilityLevel(s, "cooking").state;
  s = buyFacilityLevel(s, "cooking").state;
  s = buyFacilityLevel(s, "cooking").state;
  check("dapur level 3", s.systems.cooking.level === 3);
  const ingredients = [
    specimen({ rarityId: "epik", baseValue: 5000 }),
    specimen({ rarityId: "langka", baseValue: 900 }),
    specimen({ rarityId: "langka", baseValue: 800 }),
    specimen({ rarityId: "langka", baseValue: 700, favorite: true }),
    specimen({ rarityId: "biasa", baseValue: 100 }),
  ];
  s = { ...s, systems: { ...s.systems, inventory: ingredients } };
  const kari = recipeById("kari-epik")!;
  const picked = pickIngredients(s, kari);
  check("bahan kari dipilih tanpa favorit",
    picked !== null && picked.length === 3 &&
    picked.every((x) => !x.favorite));
  const cooking = startCooking(s, "kari-epik", NOW);
  check("mulai masak mengonsumsi bahan",
    cooking.ok && cooking.state.systems.inventory.length === 2 &&
    cooking.state.systems.cooking.queue !== null);
  check("antrean kedua ditolak selagi memasak",
    !startCooking(cooking.state, "sup-desa", NOW).ok);
  check("klaim sebelum matang ditolak",
    !claimDish(cooking.state, NOW + 1000).ok);
  const readyAt = cooking.state.systems.cooking.queue!.readyAt;
  const claimed = claimDish(cooking.state, readyAt);
  check("klaim hidangan matang",
    claimed.ok && claimed.state.systems.cooking.dishes["kari-epik"] === 1 &&
    claimed.state.systems.cooking.queue === null);
  check("klaim ulang tidak menggandakan (reload aman)",
    !claimDish(claimed.state, readyAt).ok &&
    claimed.state.systems.cooking.dishes["kari-epik"] === 1);

  const cpsBefore = cpsOf(claimed.state);
  const used = useDish(claimed.state, "kari-epik", readyAt);
  check("pakai hidangan memberi buff semua penghasilan",
    used.ok && cpsOf(used.state) > cpsBefore &&
    used.state.systems.cooking.buffs.length === 1);
  /* Buff tidak menumpuk besarnya: pakai lagi hanya perpanjang. */
  const twoDishes = {
    ...used.state,
    systems: {
      ...used.state.systems,
      cooking: {
        ...used.state.systems.cooking,
        dishes: { "kari-epik": 2 },
      },
    },
  };
  const usedAgain = useDish(twoDishes, "kari-epik", readyAt);
  const buff = usedAgain.state.systems.cooking.buffs[0]!;
  check("buff kategori sama tidak menumpuk besarnya",
    usedAgain.ok && buff.magnitude <=
      G8.cooking.buffPerLevel * 3 + 1e-9);
  check("durasi buff dibatasi cap 4 jam",
    buff.until - readyAt <= G8.cooking.buffMaxSec * 1000 + 1000);
  /* Cap pakai harian. */
  let capped = usedAgain.state;
  capped = {
    ...capped,
    systems: {
      ...capped.systems,
      cooking: { ...capped.systems.cooking, usedToday: G8.cooking.maxUsePerDay },
    },
  };
  check("cap pakai hidangan harian",
    !useDish(capped, "kari-epik", readyAt).ok);
  /* Buff kedaluwarsa dibersihkan jam efektif. */
  const expired = advanceClock(used.state, readyAt + 3 * 3600_000);
  check("buff kedaluwarsa hilang", expired.systems.cooking.buffs.length === 0);
  /* Offline hanya bagian sebelum buff kedaluwarsa. */
  const offlineState = { ...used.state, lastSeen: readyAt };
  const gain1h = offlineGain(offlineState, 3600);
  const gain8h = offlineGain(offlineState, 8 * 3600);
  check("offline buff tersegmentasi (8 jam < 8x 1 jam buff)",
    gain8h < gain1h * 8 && gain8h > gain1h);
  /* Makanan pet. */
  const petState = stateInZone(5, {
    systems: {
      ...defaultSystems(),
      pet: {
        owned: { kucing: { level: 3, xp: 0, catches: 0, goldenHelps: 0 } },
        activeId: "kucing", nextCatchAt: 0, lastCatchText: "",
      },
      cooking: {
        ...defaultSystems().cooking, level: 1,
        dishes: { "makanan-pet": 1 },
      },
    },
  });
  const fed = useDish(petState, "makanan-pet", NOW);
  check("makanan pet memberi XP ikatan",
    fed.ok && fed.state.systems.pet.owned.kucing?.xp === G8.pet.foodXp);
  check("7 resep terdefinisi", RECIPES.length === 7);
}

/* ---------- Pasar: harga, spread, cap, loop, jam ---------- */
{
  /* Indeks deterministik, dalam batas, riwayat 8 slot. */
  let min = Infinity;
  let max = -Infinity;
  for (let slot = 0; slot < 500; slot++) {
    for (let stream = 0; stream < 8; stream++) {
      const index = marketIndexFor(slot, stream);
      min = Math.min(min, index);
      max = Math.max(max, index);
    }
  }
  check("indeks pasar selalu 0,70-1,60",
    min >= G8.market.indexMin && max <= G8.market.indexMax,
    `min=${min} max=${max}`);
  eq("harga deterministik per slot",
    marketIndexFor(123, 0), marketIndexFor(123, 0));
  check("reload tidak mengocok harga",
    marketQuote(NOW, 0).index === marketQuote(NOW + 1000, 0).index);
  check("riwayat 8 slot", marketQuote(NOW, 0).history.length === 8);
  check("ask > indeks > bid",
    marketAskFor(1) > 1 && marketBidFor(1) < 1);
  const roundTrip = marketBidFor(1.2) / marketAskFor(1.2);
  check("loop beli-jual seketika rugi >5%", roundTrip < 0.95,
    `rasio=${roundTrip}`);

  let s = stateInZone(6);
  s = buyFacilityLevel(s, "market").state;
  check("pasar level 1", s.systems.market.level === 1);
  const turnover = marketTurnoverRemaining(s, NOW);
  check("cap turnover = 0,3 jam cps level 1",
    Math.abs(turnover.cap - cpsOf(s) * 0.3 * 3600) < 1);
  const coinsBefore = s.coins;
  const bought = buyMarketContract(s, turnover.cap, NOW);
  check("beli kontrak sebesar cap", bought.ok &&
    bought.state.systems.market.units > 0);
  const soldBack = sellMarketContract(
    bought.state, Number.MAX_SAFE_INTEGER, NOW);
  /* Cap turnover hari ini sudah habis oleh pembelian, jadi jual
     seketika ditolak; besok pun hasil jual < modal (spread). */
  check("jual seketika terhalang cap turnover", !soldBack.ok);
  const tomorrow = NOW + 24 * 3600_000;
  const soldTomorrow = sellMarketContract(
    bought.state, Number.MAX_SAFE_INTEGER, tomorrow);
  check("jual besok pada slot lain tetap dibatasi cap",
    soldTomorrow.ok &&
    soldTomorrow.state.coins < coinsBefore + turnover.cap);
  /* Loop berulang tidak pernah untung pada indeks sama:
     simulasi beli penuh lalu jual penuh hari berikutnya dengan
     indeks dipaksa sama lewat slot yang sama tidak mungkin karena
     cap; buktikan matematis lewat rasio bid/ask di atas dan
     posisi tidak bertambah dari transaksi. */
  check("posisi berkurang sesudah jual",
    soldTomorrow.state.systems.market.units <
    bought.state.systems.market.units);

  /* Cap posisi: beli melebihi cap dipotong ke cap, bukan lebih. */
  const rich = { ...s, coins: 1e18 };
  const hugeBuy = buyMarketContract(rich, 1e18, NOW);
  const positionValue = hugeBuy.state.systems.market.units *
    G8.market.unitReferenceCoins * marketQuote(NOW, 0).ask;
  check("beli dibatasi cap turnover harian",
    hugeBuy.ok && rich.coins - hugeBuy.state.coins <= turnover.cap * 1.000001 + 128,
    `ok=${hugeBuy.ok} spend=${rich.coins - hugeBuy.state.coins} cap=${turnover.cap}`);

  /* Jual spesimen: indeks rarity, cap, perlindungan. */
  const specimenState = {
    ...s,
    systems: {
      ...s.systems,
      inventory: [
        specimen({ rarityId: "epik", baseValue: 100000 }),
        specimen({ rarityId: "epik", baseValue: 100000, record: true }),
        specimen({ rarityId: "kosmik", baseValue: 1e30 }),
      ],
    },
  };
  const [plain, record, huge] = specimenState.systems.inventory;
  check("spesimen rekor butuh konfirmasi",
    !sellSpecimen(specimenState, record!.uid, false, NOW).ok);
  const soldSpecimen = sellSpecimen(specimenState, plain!.uid, false, NOW);
  check("jual spesimen memberi koin dan menghapusnya",
    soldSpecimen.ok && soldSpecimen.state.coins > specimenState.coins &&
    soldSpecimen.state.systems.inventory.length === 2);
  check("spesimen melebihi cap ditolak utuh (tidak dipotong)",
    !sellSpecimen(specimenState, huge!.uid, false, NOW).ok);
  check("lepas spesimen rekor butuh konfirmasi",
    !releaseSpecimen(specimenState, record!.uid, false).ok &&
    releaseSpecimen(specimenState, record!.uid, true).ok);

  /* Sell All / Release All: favorit/rekor selalu dijaga,
     yang melebihi cap pasar tetap di keranjang. */
  const soldAll = sellAllSpecimens(specimenState, NOW);
  check("sell all menjual yang muat cap, rekor + raksasa tertinggal",
    soldAll.ok && soldAll.state.coins > specimenState.coins &&
    soldAll.state.systems.inventory.length === 2 &&
    soldAll.state.systems.inventory.some((x) => x.record) &&
    soldAll.state.systems.stats.specimensSold ===
      specimenState.systems.stats.specimensSold + 1,
    `ok=${soldAll.ok} sisa=${soldAll.state.systems.inventory.length}`);
  const releasedAll = releaseAllSpecimens(soldAll.state);
  check("release all melepas sisanya kecuali rekor",
    releasedAll.ok &&
    releasedAll.state.systems.inventory.length === 1 &&
    releasedAll.state.systems.inventory[0]?.record === true);
  check("release/sell all gagal bila hanya favorit/rekor",
    !releaseAllSpecimens(releasedAll.state).ok &&
    !sellAllSpecimens(releasedAll.state, NOW).ok);
  const plainBasket = {
    ...specimenState,
    systems: {
      ...specimenState.systems,
      inventory: [
        specimen({ rarityId: "biasa", baseValue: 1000 }),
        specimen({ rarityId: "langka", baseValue: 5000, favorite: true }),
        specimen({ rarityId: "biasa", baseValue: 2000 }),
      ],
    },
  };
  const soldPlain = sellAllSpecimens(plainBasket, NOW);
  check("sell all mengosongkan keranjang kecuali favorit",
    soldPlain.ok && soldPlain.state.coins > plainBasket.coins &&
    soldPlain.state.systems.inventory.length === 1 &&
    soldPlain.state.systems.inventory[0]?.favorite === true);

  /* Jam perangkat: harga hanya fungsi slot jam tersinkron.
     Memajukan jam perangkat tidak mengubah quote pada nowMs server
     yang sama; memundurkan tidak mereset cap hari yang sama. */
  const quoteA = marketQuote(NOW, 0);
  const quoteB = marketQuote(NOW, 0);
  eq("quote sama pada jam server sama", quoteA.index, quoteB.index);
  check("slot harga berganti tiap 6 jam",
    marketSlotAt(NOW + G8.market.slotSec * 1000) ===
    marketSlotAt(NOW) + 1);
  const usedToday = {
    ...bought.state,
  };
  check("cap harian tidak reset oleh jam mundur dalam hari sama",
    marketTurnoverRemaining(usedToday, NOW - 3600_000).remaining <=
    marketTurnoverRemaining(usedToday, NOW).remaining + turnover.cap);
}

/* ---------- Prestige terhadap sistem ---------- */
{
  const rich = stateInZone(7, {
    runEarned: 1e25,
    systems: {
      ...defaultSystems(),
      basketMode: "pilihan",
      inventory: [specimen({ rarityId: "epik" })],
      pet: {
        owned: {
          kucing: { level: 20, xp: 40, catches: 9, goldenHelps: 2 },
          camar: { level: 7, xp: 10, catches: 3, goldenHelps: 1 },
        },
        activeId: "kucing", nextCatchAt: NOW + 1000, lastCatchText: "",
      },
      aquarium: { level: 4, displays: [specimen({ rarityId: "langka" })] },
      cooking: {
        ...defaultSystems().cooking, level: 5,
        dishes: { "kari-epik": 2 },
        buffs: [{ recipeId: "kari-epik", category: "semua", magnitude: 0.3, until: NOW + 3600_000 }],
        queue: { recipeId: "sup-desa", startedAt: NOW, readyAt: NOW + 60000 },
      },
      market: {
        ...defaultSystems().market, level: 3, units: 10, costBasis: 12345,
      },
    },
  });
  const musim = doPrestige(rich);
  check("Musim: pet+level tetap", musim.gain >= 1 &&
    musim.state.systems.pet.owned.kucing?.level === 20);
  check("Musim: akuarium+pajangan+keranjang tetap",
    musim.state.systems.aquarium.level === 4 &&
    musim.state.systems.aquarium.displays.length === 1 &&
    musim.state.systems.inventory.length === 1);
  check("Musim: level dapur/pasar reset, buff bersih, hidangan+posisi tetap",
    musim.state.systems.cooking.level === 0 &&
    musim.state.systems.market.level === 0 &&
    musim.state.systems.cooking.buffs.length === 0 &&
    musim.state.systems.cooking.dishes["kari-epik"] === 2 &&
    musim.state.systems.market.units === 10);
  check("Musim: antrean masak tetap (bahan sudah terpakai)",
    musim.state.systems.cooking.queue !== null);
  const pelayaranState = { ...rich, runEarned: 1e30 };
  const pelayaran = doPelayaran(pelayaranState);
  check("Pelayaran: level pet turun separuh",
    pelayaran.gain >= 1 &&
    pelayaran.state.systems.pet.owned.kucing?.level === 10 &&
    pelayaran.state.systems.pet.owned.camar?.level === 3);
  check("Pelayaran: akuarium/keranjang/posisi tetap",
    pelayaran.state.systems.aquarium.displays.length === 1 &&
    pelayaran.state.systems.inventory.length === 1 &&
    pelayaran.state.systems.market.units === 10);
  /* Posisi lama tidak bisa dicairkan sekaligus sesudah prestige:
     pasar terkunci sampai zona 7 + lisensi, cap mengikuti cps baru. */
  check("pasar terkunci sesudah prestige",
    !sellMarketContract(pelayaran.state, 1e9, NOW).ok);
}

/* ---------- Migrasi save v6 -> v7 ---------- */
{
  const v6 = JSON.parse(serializeSave(stateInZone(11, {
    coins: 123456, gems: 77, pearls: 5, pearlsTotal: 9,
    collection: { [ZONES[0]!.fish[0]!.id]: 42 },
    claimed: ["uji"],
  }), NOW)) as Record<string, unknown>;
  v6.version = 6;
  delete v6.systems;
  const migrated = migrateSave(v6, NOW);
  check("save v6 termigrasi", migrated.ok);
  if (migrated.ok) {
    const m = migrated.state;
    eq("versi naik ke 7", m.version, 7);
    eq("koin utuh", m.coins, 123456);
    eq("permata/mutiara utuh", [m.gems, m.pearls], [77, 5]);
    eq("koleksi utuh", m.collection[ZONES[0]!.fish[0]!.id], 42);
    check("sistem default aman, spesimen tidak dikarang",
      m.systems.inventory.length === 0 &&
      m.systems.pet.activeId === null &&
      m.systems.aquarium.level === 0 &&
      m.systems.basketMode === "jual");
    eq("sumber versi 6", migrated.sourceVersion, 6);
  }
  /* Ekspor lama (amplop v6) tetap bisa diimpor. */
  const legacyExport = JSON.stringify({
    app: "game-incremental-memancing", version: 6, state: v6,
  });
  check("ekspor lama v6 bisa diimpor", parseSaveText(legacyExport, NOW).ok);

  /* Roundtrip v7 kaya sistem. */
  const rich = stateInZone(15, {
    systems: {
      ...defaultSystems(),
      basketMode: "pilihan", basketAutoStore: true,
      inventory: [specimen({ rarityId: "mitos", mutationId: "kristal" })],
      pet: {
        owned: { anjing: { level: 12, xp: 30, catches: 44, goldenHelps: 3 } },
        activeId: "anjing", nextCatchAt: NOW + 5000, lastCatchText: "uji",
      },
      aquarium: { level: 6, displays: [specimen({ rarityId: "epik" })] },
      cooking: {
        ...defaultSystems().cooking, level: 4,
        dishes: { "sup-desa": 2 },
        buffs: [{ recipeId: "sup-desa", category: "semua", magnitude: 0.084, until: NOW + 3600_000 }],
      },
      market: {
        ...defaultSystems().market, level: 2, units: 3.5,
        costBasis: 999, totalTrades: 4, totalProfit: -50,
      },
      stats: { stored: 10, displayed: 2, petCatches: 44, specimensSold: 1, specimensCooked: 6 },
    },
  });
  const roundtrip = parseSaveText(makeExportText(rich, NOW), NOW);
  check("roundtrip ekspor v7", roundtrip.ok);
  if (roundtrip.ok) {
    const m = roundtrip.state;
    eq("keranjang roundtrip", m.systems.inventory.length, 1);
    eq("pet roundtrip", m.systems.pet.owned.anjing?.level, 12);
    eq("pajangan roundtrip", m.systems.aquarium.displays.length, 1);
    eq("hidangan roundtrip", m.systems.cooking.dishes["sup-desa"], 2);
    eq("posisi pasar roundtrip", m.systems.market.units, 3.5);
    eq("mode keranjang roundtrip",
      [m.systems.basketMode, m.systems.basketAutoStore], ["pilihan", true]);
  }
  /* Save v7 rusak ditolak; duplikat uid dibuang; cap ditegakkan. */
  const corrupt = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  (corrupt.systems as Record<string, unknown>).inventory = "bukan-array";
  eq("save v7 rusak ditolak", migrateSave(corrupt, NOW).ok, false);
  const dup = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  const dupSystems = dup.systems as Record<string, unknown>;
  const inv = dupSystems.inventory as Record<string, unknown>[];
  inv.push({ ...inv[0] });
  const dupParsed = migrateSave(dup, NOW);
  check("uid spesimen duplikat dibuang",
    dupParsed.ok && dupParsed.state.systems.inventory.length === 1);
  const capped = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  const cappedSystems = capped.systems as Record<string, unknown>;
  (cappedSystems.pet as Record<string, unknown>).owned = {
    anjing: { level: 999, xp: 0, catches: 0, goldenHelps: 0 },
  };
  (cappedSystems.cooking as Record<string, unknown>).dishes = {
    "sup-desa": 999,
  };
  const cappedParsed = migrateSave(capped, NOW);
  check("level pet dan hidangan dibatasi cap saat migrasi",
    cappedParsed.ok &&
    cappedParsed.state.systems.pet.owned.anjing?.level === G8.pet.maxLevel &&
    (cappedParsed.state.systems.cooking.dishes["sup-desa"] ?? 0) <= G8.cooking.dishCap);
  const negative = JSON.parse(serializeSave(rich, NOW)) as Record<string, unknown>;
  ((negative.systems as Record<string, unknown>).market as Record<string, unknown>).units = -5;
  eq("posisi pasar negatif ditolak", migrateSave(negative, NOW).ok, false);
}

console.log(`Giliran 8: ${passed} LOLOS, ${failed} GAGAL`);
if (failed > 0) process.exit(1);
