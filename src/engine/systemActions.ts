/* Transisi murni Giliran 8: pet, akuarium, masak, pasar, keranjang.
   Semua aksi mengembalikan alasan gagal berbahasa Indonesia yang
   bisa ditampilkan UI; tidak ada tombol mati tanpa penjelasan.
   Waktu yang masuk (nowMs) adalah jam sistem tersinkron server dari
   controller, bukan jam perangkat mentah. */

import {
  G8, aquariumSlotsFor, levelCostFor, marketAskFor, marketBidFor,
  marketIndexFor, marketSlotAt, marketTurnoverCapFor, type PetRoleId,
} from "../data/balance";
import {
  ZONES, fishById, mutationById, rarityById, rarityIndex, zoneById,
} from "../data/gameData";
import {
  AQUARIUM_DECOR_MAX, RECIPES, aquariumDecorById, aquariumThemeById,
  petById, petRoleParams, recipeById, type RecipeDef,
} from "../data/systems";
import { dailyKeyAt } from "../data/world";
import { cpsOf, petCatchValue } from "./economy";
import {
  petAdoptCost, petLevel, petLevelUpCost, specimenProtected,
  systemUnlocked,
} from "./systemEconomy";
import type {
  AquariumLane, AquariumLayoutEntry, AquariumThemeId,
  BasketMode, GameState, PendingCatch, Specimen,
} from "./types";
import { rollSize, specimenFromCatch } from "./actions";

export type SystemActionResult = {
  state: GameState;
  ok: boolean;
  reason: string;
  text: string;
};

const fail = (s: GameState, reason: string): SystemActionResult => ({
  state: s, ok: false, reason, text: "",
});
const done = (state: GameState, text: string): SystemActionResult => ({
  state, ok: true, reason: "", text,
});

const earn = (s: GameState, value: number): GameState => ({
  ...s,
  coins: s.coins + value,
  runEarned: s.runEarned + value,
  lifetimeEarned: s.lifetimeEarned + value,
});

/* ---------- Keranjang ---------- */

export function setBasketMode(
  s: GameState, mode: BasketMode, autoStore: boolean,
): GameState {
  return {
    ...s,
    systems: { ...s.systems, basketMode: mode, basketAutoStore: autoStore },
  };
}

export function toggleFavorite(
  s: GameState, uid: string, inAquarium: boolean,
): SystemActionResult {
  const flip = (list: Specimen[]) => list.map((x) =>
    x.uid === uid ? { ...x, favorite: !x.favorite } : x);
  const exists = (inAquarium
    ? s.systems.aquarium.displays : s.systems.inventory)
    .some((x) => x.uid === uid);
  if (!exists) return fail(s, "Spesimen tidak ditemukan.");
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: inAquarium ? s.systems.inventory : flip(s.systems.inventory),
      aquarium: {
        ...s.systems.aquarium,
        displays: inAquarium ? flip(s.systems.aquarium.displays)
          : s.systems.aquarium.displays,
      },
    },
  }, "Favorit diperbarui.");
}

/* Lepas spesimen kembali ke air: tanpa koin. Terlindung butuh
   konfirmasi eksplisit dari UI (confirmed=true). */
export function releaseSpecimen(
  s: GameState, uid: string, confirmed: boolean,
): SystemActionResult {
  const specimen = s.systems.inventory.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "Spesimen tidak ada di keranjang.");
  if (specimenProtected(specimen) && !confirmed) {
    return fail(s, "Spesimen favorit/rekor: konfirmasi dulu sebelum melepas.");
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => x.uid !== uid),
    },
  }, `${fishById(specimen.fishId)?.name ?? "Ikan"} dilepas kembali.`);
}

/* ---------- Pet ---------- */

export function adoptPet(
  s: GameState, id: PetRoleId, nowMs: number,
): SystemActionResult {
  if (!systemUnlocked(s, "pet")) {
    return fail(s, `Buka zona ${G8.pet.unlockZone} dulu untuk mengadopsi pet.`);
  }
  if (s.systems.pet.owned[id]) return fail(s, "Pet ini sudah diadopsi.");
  const cost = petAdoptCost(s);
  if (s.coins < cost) return fail(s, "Koin belum cukup untuk adopsi.");
  const def = petById(id);
  return done({
    ...s,
    coins: s.coins - cost,
    systems: {
      ...s.systems,
      pet: {
        owned: {
          ...s.systems.pet.owned,
          [id]: { level: 1, xp: 0, catches: 0, goldenHelps: 0 },
        },
        activeId: id,
        nextCatchAt: nowMs + petRoleParams(id).intervalSec * 1000,
        lastCatchText: `${def.name} bergabung di dermaga.`,
      },
    },
  }, `${def.name} si ${def.species} diadopsi dan jadi pet aktif.`);
}

export function setActivePet(
  s: GameState, id: PetRoleId, nowMs: number,
): SystemActionResult {
  if (!s.systems.pet.owned[id]) return fail(s, "Pet belum diadopsi.");
  if (s.systems.pet.activeId === id) return fail(s, "Pet ini sudah aktif.");
  /* Ganti pet mereset timer tangkapan: tidak bisa farming dengan
     berganti-ganti pet yang timernya hampir habis. */
  return done({
    ...s,
    systems: {
      ...s.systems,
      pet: {
        ...s.systems.pet,
        activeId: id,
        nextCatchAt: nowMs + petRoleParams(id).intervalSec * 1000,
      },
    },
  }, `${petById(id).name} sekarang pet aktif. Timer tangkapannya mulai dari awal.`);
}

export function levelUpPet(
  s: GameState, id: PetRoleId,
): SystemActionResult {
  const progress = s.systems.pet.owned[id];
  if (!progress) return fail(s, "Pet belum diadopsi.");
  if (progress.level >= G8.pet.maxLevel) {
    return fail(s, "Level pet sudah maksimum.");
  }
  const cost = petLevelUpCost(s, id);
  if (s.coins < cost) return fail(s, "Koin belum cukup untuk naik level.");
  const level = progress.level + 1;
  const milestone = petById(id).milestones.find((m) => m.level === level);
  return done({
    ...s,
    coins: s.coins - cost,
    systems: {
      ...s.systems,
      pet: {
        ...s.systems.pet,
        owned: {
          ...s.systems.pet.owned,
          [id]: { ...progress, level, xp: 0 },
        },
      },
    },
  }, milestone
    ? `${petById(id).name} naik ke level ${level}. Kemampuan baru: ${milestone.text}`
    : `${petById(id).name} naik ke level ${level}.`);
}

/* Tangkapan pet berkala. Nilai dari rata-rata tangkapan zona aktif;
   bila mode keranjang mengizinkan dan ada ruang, pet membawa pulang
   spesimen bahan (Biasa/Langka; Milo level 20 bisa Epik) dan koin
   tidak diberikan. Pet tidak menyentuh koleksi/rekor/ikan rahasia:
   itu tetap hasil lemparan pemain sendiri. */
export function petCatch(
  s: GameState, nowMs: number, rng: () => number = Math.random,
): SystemActionResult {
  const id = s.systems.pet.activeId;
  if (!id) return fail(s, "Belum ada pet aktif.");
  if (nowMs < s.systems.pet.nextCatchAt) {
    return fail(s, "Pet masih berburu.");
  }
  const params = petRoleParams(id);
  const level = petLevel(s, id);
  const value = petCatchValue(s);
  const progress = s.systems.pet.owned[id]!;
  const nextCatchAt = nowMs + params.intervalSec * 1000;
  const baseSystems = {
    ...s.systems,
    pet: {
      ...s.systems.pet,
      nextCatchAt,
      owned: {
        ...s.systems.pet.owned,
        [id]: {
          ...progress,
          catches: progress.catches + 1,
          xp: progress.xp + 1,
        },
      },
    },
    stats: { ...s.systems.stats, petCatches: s.systems.stats.petCatches + 1 },
  };

  const wantsSpecimen =
    s.systems.basketMode !== "jual" &&
    s.systems.inventory.length < G8.basketCap;
  if (wantsSpecimen) {
    const zone = zoneById(s.zoneId);
    const maxRarity = id === "kucing" && level >= 20 ? 2 : 1;
    const pool = zone.fish.filter((f) => rarityIndex(f.rarityId) <= maxRarity);
    const fish = pool[Math.floor(rng() * pool.length)] ?? zone.fish[0]!;
    const size = rollSize(rarityIndex(fish.rarityId), fish.sizeFactor, null, rng);
    const data: PendingCatch = {
      fishId: fish.id, name: fish.name, color: fish.color, shape: fish.shape,
      rarityId: fish.rarityId, mutationId: null, zoneId: zone.id,
      value, crit: false,
      weightKg: size.weightKg, lengthCm: size.lengthCm, secretId: null,
      isNew: false, mechanicMult: 1, mechanicLabel: null,
    };
    const specimen = {
      ...specimenFromCatch(s, data, value, "pet", nowMs),
      favorite: false, record: false,
    };
    const text = `${petById(id).name} membawa pulang ${fish.name} ke keranjang.`;
    return done({
      ...s,
      systems: {
        ...baseSystems,
        inventory: [...s.systems.inventory, specimen],
        pet: { ...baseSystems.pet, lastCatchText: text },
        stats: { ...baseSystems.stats, stored: baseSystems.stats.stored + 1 },
      },
    }, text);
  }

  const text = `${petById(id).name} menangkap ikan dan menjualnya untukmu.`;
  return done({
    ...earn(s, value),
    systems: {
      ...baseSystems,
      pet: { ...baseSystems.pet, lastCatchText: text },
    },
  }, text);
}

export function recordPetGoldenHelp(s: GameState): GameState {
  const id = s.systems.pet.activeId;
  if (!id) return s;
  const progress = s.systems.pet.owned[id];
  if (!progress) return s;
  return {
    ...s,
    systems: {
      ...s.systems,
      pet: {
        ...s.systems.pet,
        owned: {
          ...s.systems.pet.owned,
          [id]: {
            ...progress,
            goldenHelps: progress.goldenHelps + 1,
            xp: progress.xp + 3,
          },
        },
        lastCatchText: `${petById(id).name} mengambilkan Ikan Emas untukmu.`,
      },
    },
  };
}

/* ---------- Fasilitas: akuarium, dapur, pasar ---------- */

export function facilityCost(
  kind: "aquarium" | "cooking" | "market", level: number,
): number {
  const cfg = G8[kind];
  return levelCostFor(cfg.baseCost, cfg.growth, level);
}

export function buyFacilityLevel(
  s: GameState, kind: "aquarium" | "cooking" | "market",
): SystemActionResult {
  const unlockZone = G8[kind].unlockZone;
  const systemId = kind === "aquarium" ? "akuarium"
    : kind === "cooking" ? "masak" : "pasar";
  if (!systemUnlocked(s, systemId)) {
    return fail(s, `Buka zona ${unlockZone} dulu.`);
  }
  const level = s.systems[kind].level;
  if (level >= G8[kind].maxLevel) return fail(s, "Level fasilitas sudah maksimum.");
  const cost = facilityCost(kind, level);
  if (s.coins < cost) return fail(s, "Koin belum cukup.");
  const names = {
    aquarium: "Akuarium", cooking: "Dapur Masak", market: "Pasar Ikan",
  } as const;
  return done({
    ...s,
    coins: s.coins - cost,
    systems: {
      ...s.systems,
      [kind]: { ...s.systems[kind], level: level + 1 },
    },
  }, level === 0
    ? `${names[kind]} dibangun (level 1).`
    : `${names[kind]} naik ke level ${level + 1}.`);
}

/* ---------- Akuarium ---------- */

export function displaySpecimen(
  s: GameState, uid: string,
): SystemActionResult {
  const specimen = s.systems.inventory.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "Spesimen tidak ada di keranjang.");
  const slots = aquariumSlotsFor(s.systems.aquarium.level);
  if (slots <= 0) return fail(s, "Bangun Akuarium dulu.");
  if (s.systems.aquarium.displays.length >= slots) {
    return fail(s, "Akuarium penuh. Naikkan level atau kembalikan pajangan lain.");
  }
  const lane: AquariumLane =
    (["atas", "tengah", "bawah"] as const)[
      s.systems.aquarium.displays.length % 3] ?? "tengah";
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => x.uid !== uid),
      aquarium: {
        ...s.systems.aquarium,
        displays: [...s.systems.aquarium.displays, specimen],
        layout: {
          ...(s.systems.aquarium.layout ?? {}),
          [uid]: (s.systems.aquarium.layout ?? {})[uid] ??
            { lane, size: 2, flip: false },
        },
      },
      stats: { ...s.systems.stats, displayed: s.systems.stats.displayed + 1 },
    },
  }, `${fishById(specimen.fishId)?.name ?? "Ikan"} dipajang di akuarium.`);
}

export function undisplaySpecimen(
  s: GameState, uid: string,
): SystemActionResult {
  const specimen = s.systems.aquarium.displays.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "Spesimen tidak sedang dipajang.");
  /* Boleh melebihi cap keranjang: tangkapan baru tidak disimpan
     sampai inventaris kembali di bawah cap. */
  const layout = { ...(s.systems.aquarium.layout ?? {}) };
  delete layout[uid];
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: [...s.systems.inventory, specimen],
      aquarium: {
        ...s.systems.aquarium,
        displays: s.systems.aquarium.displays.filter((x) => x.uid !== uid),
        layout,
      },
    },
  }, `${fishById(specimen.fishId)?.name ?? "Ikan"} dikembalikan ke keranjang.`);
}

/* Isi slot kosong dari keranjang dengan pilihan terbaik menurut
   diversitas rarity/zona/mutasi. Aksi eksplisit pemain, bukan
   otomatisasi diam-diam; spesimen favorit/rekor tidak dipilih. */
export function autoFillAquarium(s: GameState): SystemActionResult {
  const slots = aquariumSlotsFor(s.systems.aquarium.level);
  if (slots <= 0) return fail(s, "Bangun Akuarium dulu.");
  let displays = [...s.systems.aquarium.displays];
  let inventory = [...s.systems.inventory];
  let added = 0;
  while (displays.length < slots) {
    const candidates = inventory.filter((x) => !specimenProtected(x));
    if (candidates.length === 0) break;
    const score = (x: Specimen): number => {
      let value = rarityIndex(x.rarityId) * 2;
      if (!displays.some((d) => d.rarityId === x.rarityId)) value += 5;
      if (!displays.some((d) => d.zoneId === x.zoneId)) value += 3;
      if (x.mutationId &&
          !displays.some((d) => d.mutationId === x.mutationId)) value += 6;
      if (fishById(x.fishId)?.sixth) value += 4;
      return value;
    };
    const best = [...candidates].sort((a, b) => score(b) - score(a))[0]!;
    displays = [...displays, best];
    inventory = inventory.filter((x) => x.uid !== best.uid);
    added += 1;
  }
  if (added === 0) {
    return fail(s, displays.length >= slots
      ? "Akuarium sudah penuh."
      : "Tidak ada spesimen bebas di keranjang (favorit/rekor tidak dipilih otomatis).");
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory,
      aquarium: {
        ...s.systems.aquarium,
        displays,
        layout: Object.fromEntries(displays.map((d, i) => [
          d.uid,
          (s.systems.aquarium.layout ?? {})[d.uid] ?? {
            lane: (["atas", "tengah", "bawah"] as const)[i % 3] ?? "tengah",
            size: 2 as const, flip: false,
          },
        ])),
      },
      stats: { ...s.systems.stats, displayed: s.systems.stats.displayed + added },
    },
  }, `${added} spesimen dipajang dari keranjang.`);
}


/* ---------- Tata akuarium (Giliran G) ----------
   Kosmetik saja: urutan/lajur/ukuran/arah/tema/dekorasi tidak
   mengubah bonus set, tidak menggandakan spesimen, dan tidak
   menyentuh flag favorit/rekor. Tema/dekorasi terbuka dari
   zona tertinggi yang pernah dicapai (prestige tidak
   mengunci lagi). */

export function moveDisplay(
  s: GameState, uid: string, direction: -1 | 1,
): SystemActionResult {
  const displays = [...s.systems.aquarium.displays];
  const index = displays.findIndex((x) => x.uid === uid);
  if (index < 0) return fail(s, "Spesimen tidak sedang dipajang.");
  const target = index + direction;
  if (target < 0 || target >= displays.length) {
    return fail(s, direction < 0
      ? "Sudah paling kiri di tank." : "Sudah paling kanan di tank.");
  }
  const [moved] = displays.splice(index, 1);
  if (!moved) return fail(s, "Spesimen tidak sedang dipajang.");
  displays.splice(target, 0, moved);
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, displays },
    },
  }, `${fishById(moved.fishId)?.name ?? "Ikan"} digeser ke posisi ${target + 1} dari ${displays.length}.`);
}

export function setDisplayLayout(
  s: GameState, uid: string, patch: Partial<AquariumLayoutEntry>,
): SystemActionResult {
  const index = s.systems.aquarium.displays.findIndex((x) => x.uid === uid);
  if (index < 0) return fail(s, "Spesimen tidak sedang dipajang.");
  const current: AquariumLayoutEntry = (s.systems.aquarium.layout ?? {})[uid] ?? {
    lane: (["atas", "tengah", "bawah"] as const)[index % 3] ?? "tengah",
    size: 2, flip: false,
  };
  const next: AquariumLayoutEntry = {
    lane: patch.lane === "atas" || patch.lane === "bawah" ||
      patch.lane === "tengah" ? patch.lane : current.lane,
    size: patch.size === 1 || patch.size === 3 ? patch.size
      : patch.size === 2 ? 2 : current.size,
    flip: typeof patch.flip === "boolean" ? patch.flip : current.flip,
  };
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: {
        ...s.systems.aquarium,
        layout: { ...(s.systems.aquarium.layout ?? {}), [uid]: next },
      },
    },
  }, "Tata pajangan diperbarui.");
}

export function setAquariumTheme(
  s: GameState, themeId: AquariumThemeId,
): SystemActionResult {
  const theme = aquariumThemeById(themeId);
  if (theme.id !== themeId) return fail(s, "Tema akuarium tidak dikenal.");
  if (s.highestZoneEver < theme.unlockZone) {
    return fail(s,
      `Tema ${theme.name} terbuka sesudah mencapai zona ${theme.unlockZone} ${ZONES[theme.unlockZone - 1]?.name ?? ""}.`);
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, theme: theme.id },
    },
  }, `Tema akuarium diganti ke ${theme.name}.`);
}

export function toggleAquariumDecor(
  s: GameState, decorId: string,
): SystemActionResult {
  const def = aquariumDecorById(decorId);
  if (!def) return fail(s, "Dekorasi tidak dikenal.");
  const installed = (s.systems.aquarium.decor ?? []).includes(decorId);
  if (!installed && s.highestZoneEver < def.unlockZone) {
    return fail(s,
      `${def.name} terbuka sesudah mencapai zona ${def.unlockZone} ${ZONES[def.unlockZone - 1]?.name ?? ""}.`);
  }
  if (!installed && (s.systems.aquarium.decor ?? []).length >= AQUARIUM_DECOR_MAX) {
    return fail(s,
      `Tank hanya muat ${AQUARIUM_DECOR_MAX} dekorasi. Lepas satu dulu sebelum memasang ${def.name}.`);
  }
  const decor = installed
    ? (s.systems.aquarium.decor ?? []).filter((id) => id !== decorId)
    : [...(s.systems.aquarium.decor ?? []), decorId];
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, decor },
    },
  }, installed ? `${def.name} dilepas dari tank.` : `${def.name} dipasang di tank.`);
}

/* ---------- Masak ---------- */

/* Pilih bahan untuk resep: yang paling murah dulu (nilai dasar
   terkecil), favorit/rekor tidak pernah dipilih. Null bila kurang. */
export function pickIngredients(
  s: GameState, recipe: RecipeDef,
): Specimen[] | null {
  const pool = [...s.systems.inventory]
    .filter((x) => !specimenProtected(x))
    .sort((a, b) => a.baseValue - b.baseValue);
  const used = new Set<string>();
  const picked: Specimen[] = [];
  for (const req of recipe.ingredients) {
    let need = req.count;
    for (const candidate of pool) {
      if (need <= 0) break;
      if (used.has(candidate.uid)) continue;
      if (req.exactRarity && candidate.rarityId !== req.exactRarity) continue;
      if (req.minRarity !== undefined &&
          rarityIndex(candidate.rarityId) < req.minRarity) continue;
      if (req.mutation && !candidate.mutationId) continue;
      /* Bahan umum tidak memakai ikan bermutasi kecuali diminta. */
      if (!req.mutation && candidate.mutationId) continue;
      used.add(candidate.uid);
      picked.push(candidate);
      need -= 1;
    }
    if (need > 0) return null;
  }
  return picked;
}

export function startCooking(
  s: GameState, recipeId: string, nowMs: number,
): SystemActionResult {
  const recipe = recipeById(recipeId);
  if (!recipe) return fail(s, "Resep tidak dikenal.");
  if (!systemUnlocked(s, "masak")) {
    return fail(s, `Buka zona ${G8.cooking.unlockZone} dulu untuk memasak.`);
  }
  if (s.systems.cooking.level < recipe.unlockKitchenLevel) {
    return fail(s, `Butuh Dapur level ${recipe.unlockKitchenLevel}.`);
  }
  if (s.systems.cooking.queue) {
    return fail(s, "Dapur sedang memasak. Ambil hidangan yang selesai dulu.");
  }
  const dayKey = dailyKeyAt(nowMs);
  const cookedToday = s.systems.cooking.cookDayKey === dayKey
    ? s.systems.cooking.cookedToday : 0;
  if (cookedToday >= G8.cooking.maxCookPerDay) {
    return fail(s, `Batas masak hari ini (${G8.cooking.maxCookPerDay} hidangan) sudah tercapai.`);
  }
  const ingredients = pickIngredients(s, recipe);
  if (!ingredients) {
    return fail(s, "Bahan di keranjang belum cukup (favorit/rekor tidak dipakai).");
  }
  const used = new Set(ingredients.map((x) => x.uid));
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => !used.has(x.uid)),
      cooking: {
        ...s.systems.cooking,
        queue: {
          recipeId,
          startedAt: nowMs,
          readyAt: nowMs + recipe.cookSec * 1000,
        },
        cookDayKey: dayKey,
        cookedToday: cookedToday + 1,
      },
      stats: {
        ...s.systems.stats,
        specimensCooked: s.systems.stats.specimensCooked + ingredients.length,
      },
    },
  }, `Memasak ${recipe.name}. Bahan terpakai: ${ingredients
    .map((x) => fishById(x.fishId)?.name ?? x.fishId).join(", ")}.`);
}

/* Klaim hidangan selesai: antrean dikosongkan dalam transisi yang
   sama, jadi reload/klaim ulang tidak menggandakan. */
export function claimDish(
  s: GameState, nowMs: number,
): SystemActionResult {
  const queue = s.systems.cooking.queue;
  if (!queue) return fail(s, "Tidak ada hidangan di dapur.");
  if (nowMs < queue.readyAt) return fail(s, "Hidangan belum matang.");
  const recipe = recipeById(queue.recipeId);
  if (!recipe) return fail(s, "Resep antrean tidak dikenal.");
  const totalDishes = Object.values(s.systems.cooking.dishes)
    .reduce((a, b) => a + b, 0);
  if (totalDishes >= G8.cooking.dishCap) {
    return fail(s, `Lemari hidangan penuh (${G8.cooking.dishCap}). Pakai hidangan dulu.`);
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      cooking: {
        ...s.systems.cooking,
        queue: null,
        dishes: {
          ...s.systems.cooking.dishes,
          [recipe.id]: (s.systems.cooking.dishes[recipe.id] ?? 0) + 1,
        },
        totalCooked: s.systems.cooking.totalCooked + 1,
      },
    },
  }, `${recipe.name} selesai dan masuk lemari hidangan.`);
}

export function useDish(
  s: GameState, recipeId: string, nowMs: number,
): SystemActionResult {
  const recipe = recipeById(recipeId);
  if (!recipe) return fail(s, "Resep tidak dikenal.");
  if ((s.systems.cooking.dishes[recipeId] ?? 0) <= 0) {
    return fail(s, "Hidangan ini tidak ada di lemari.");
  }
  const dayKey = dailyKeyAt(nowMs);
  const usedToday = s.systems.cooking.useDayKey === dayKey
    ? s.systems.cooking.usedToday : 0;
  if (usedToday >= G8.cooking.maxUsePerDay) {
    return fail(s, `Batas memakai hidangan hari ini (${G8.cooking.maxUsePerDay}) sudah tercapai.`);
  }
  const dishes = {
    ...s.systems.cooking.dishes,
    [recipeId]: (s.systems.cooking.dishes[recipeId] ?? 0) - 1,
  };
  const cookingBase = {
    ...s.systems.cooking,
    dishes,
    useDayKey: dayKey,
    usedToday: usedToday + 1,
    totalUsed: s.systems.cooking.totalUsed + 1,
  };

  if (recipe.category === "pet") {
    const petId = s.systems.pet.activeId;
    if (!petId) return fail(s, "Adopsi dan aktifkan pet dulu.");
    const progress = s.systems.pet.owned[petId]!;
    return done({
      ...s,
      systems: {
        ...s.systems,
        cooking: cookingBase,
        pet: {
          ...s.systems.pet,
          owned: {
            ...s.systems.pet.owned,
            [petId]: { ...progress, xp: progress.xp + G8.pet.foodXp },
          },
        },
      },
    }, `${petById(petId).name} makan ${recipe.name}: +${G8.pet.foodXp} XP ikatan.`);
  }

  if (s.systems.cooking.level <= 0) {
    return fail(s, "Bangun lagi Dapur Masak musim ini untuk memakai hidangan buff.");
  }
  const magnitude = G8.cooking.buffPerLevel *
    s.systems.cooking.level * recipe.factor;
  let durationSec = G8.cooking.buffSec * recipe.durationFactor;
  if (s.systems.pet.activeId === "anjing" &&
      petLevel(s, "anjing") >= 30) {
    durationSec *= 1.25;
  }
  const category = recipe.category;
  const existing = s.systems.cooking.buffs
    .find((b) => b.category === category && b.until > nowMs);
  /* Satu buff per kategori: memakai lagi memperpanjang durasi
     (maks cap total) dan mengambil besar yang lebih tinggi,
     tidak menumpuk besarnya. */
  const newUntil = Math.min(
    nowMs + G8.cooking.buffMaxSec * 1000,
    Math.max(nowMs, existing?.until ?? nowMs) + durationSec * 1000,
  );
  const buffs = [
    ...s.systems.cooking.buffs.filter(
      (b) => b.category !== category && b.until > nowMs),
    {
      recipeId,
      category,
      magnitude: Math.max(magnitude, existing?.magnitude ?? 0),
      until: newUntil,
    },
  ];
  const hours = Math.round((newUntil - nowMs) / 360000) / 10;
  return done({
    ...s,
    systems: {
      ...s.systems,
      cooking: { ...cookingBase, buffs },
    },
  }, `${recipe.name} dipakai: buff +${Math.round(Math.max(magnitude, existing?.magnitude ?? 0) * 100)}% selama ±${String(hours).replace(".", ",")} jam.`);
}

/* ---------- Pasar ---------- */

export type MarketQuote = {
  slot: number;
  index: number;
  ask: number;
  bid: number;
  history: number[];
  direction: "naik" | "turun" | "tetap";
  nextSlotAt: number;
};

/* Aliran harga: 0 = Kontrak Campuran, 1..7 = rarity. */
export function marketQuote(nowMs: number, stream: number): MarketQuote {
  const slot = marketSlotAt(nowMs);
  const index = marketIndexFor(slot, stream);
  const history = Array.from(
    { length: G8.market.historySlots },
    (_, i) => marketIndexFor(slot - (G8.market.historySlots - 1 - i), stream),
  );
  const prev = history[history.length - 2] ?? index;
  return {
    slot,
    index,
    ask: marketAskFor(index),
    bid: marketBidFor(index),
    history,
    direction: index > prev + 0.005 ? "naik"
      : index < prev - 0.005 ? "turun" : "tetap",
    nextSlotAt: (slot + 1) * G8.market.slotSec * 1000,
  };
}

export const marketUnitPrice = (indexFactor: number): number =>
  G8.market.unitReferenceCoins * indexFactor;

export function marketTurnoverRemaining(
  s: GameState, nowMs: number,
): { cap: number; used: number; remaining: number } {
  const cap = marketTurnoverCapFor(cpsOf(s), s.systems.market.level);
  const used = s.systems.market.turnoverDayKey === dailyKeyAt(nowMs)
    ? s.systems.market.turnoverUsed : 0;
  return { cap, used, remaining: Math.max(0, cap - used) };
}

export const marketPositionCap = (s: GameState, nowMs: number): number =>
  marketTurnoverRemaining(s, nowMs).cap * G8.market.positionCapFactor;

function marketGate(s: GameState): string | null {
  if (!systemUnlocked(s, "pasar")) {
    return `Buka zona ${G8.market.unlockZone} dulu untuk berdagang.`;
  }
  if (s.systems.market.level <= 0) {
    return "Bangun lisensi Pasar Ikan musim ini dulu.";
  }
  return null;
}

function withTurnover(
  s: GameState, nowMs: number, amount: number,
): GameState["systems"]["market"] {
  const dayKey = dailyKeyAt(nowMs);
  const used = s.systems.market.turnoverDayKey === dayKey
    ? s.systems.market.turnoverUsed : 0;
  return {
    ...s.systems.market,
    turnoverDayKey: dayKey,
    turnoverUsed: used + amount,
    lastTradeAt: nowMs,
    totalTrades: s.systems.market.totalTrades + 1,
  };
}

/* Beli Kontrak Kotak Ikan Campuran senilai `spendCoins` (dibatasi
   cap turnover harian dan cap posisi). Harga beli memakai ask
   (indeks x1,03): jual seketika selalu rugi karena bid + biaya. */
export function buyMarketContract(
  s: GameState, spendCoins: number, nowMs: number,
): SystemActionResult {
  const gate = marketGate(s);
  if (gate) return fail(s, gate);
  if (!Number.isFinite(spendCoins) || spendCoins <= 0) {
    return fail(s, "Jumlah beli tidak valid.");
  }
  const quote = marketQuote(nowMs, 0);
  const askPrice = marketUnitPrice(quote.ask);
  const { remaining } = marketTurnoverRemaining(s, nowMs);
  const positionValue = s.systems.market.units * askPrice;
  const positionRoom = Math.max(0, marketPositionCap(s, nowMs) - positionValue);
  const spend = Math.min(spendCoins, s.coins, remaining, positionRoom);
  if (spend <= 0) {
    return fail(s, remaining <= 0
      ? "Cap transaksi pasar hari ini sudah habis."
      : positionRoom <= 0
        ? "Posisi kontrak sudah mencapai cap. Jual dulu sebelum beli lagi."
        : "Koin belum cukup.");
  }
  const units = spend / askPrice;
  return done({
    ...s,
    coins: s.coins - spend,
    systems: {
      ...s.systems,
      market: {
        ...withTurnover(s, nowMs, spend),
        units: s.systems.market.units + units,
        costBasis: s.systems.market.costBasis + spend,
      },
    },
  }, `Membeli kontrak kotak ikan. Indeks ${quote.index.toFixed(2).replace(".", ",")} (harga beli ${quote.ask.toFixed(2).replace(".", ",")}).`);
}

/* Jual kontrak senilai target koin (atau semua bila sellAll),
   dibatasi cap turnover harian. */
export function sellMarketContract(
  s: GameState, targetCoins: number, nowMs: number,
): SystemActionResult {
  const gate = marketGate(s);
  if (gate) return fail(s, gate);
  if (s.systems.market.units <= 0) return fail(s, "Tidak ada kontrak untuk dijual.");
  const quote = marketQuote(nowMs, 0);
  const bidPrice = marketUnitPrice(quote.bid);
  const positionValue = s.systems.market.units * bidPrice;
  const { remaining } = marketTurnoverRemaining(s, nowMs);
  const proceeds = Math.min(
    Number.isFinite(targetCoins) && targetCoins > 0
      ? targetCoins : positionValue,
    positionValue, remaining,
  );
  if (proceeds <= 0) {
    return fail(s, "Cap transaksi pasar hari ini sudah habis.");
  }
  const unitsSold = proceeds / bidPrice;
  const fraction = unitsSold / s.systems.market.units;
  const costSold = s.systems.market.costBasis * fraction;
  const profit = proceeds - costSold;
  const next = earn(s, proceeds);
  return done({
    ...next,
    systems: {
      ...s.systems,
      market: {
        ...withTurnover(s, nowMs, proceeds),
        units: Math.max(0, s.systems.market.units - unitsSold),
        costBasis: Math.max(0, s.systems.market.costBasis - costSold),
        totalProfit: s.systems.market.totalProfit + profit,
      },
    },
  }, profit >= 0
    ? "Kontrak terjual dengan untung."
    : "Kontrak terjual dengan rugi. Harga beli selalu di atas harga jual pada indeks yang sama.");
}

/* Jual satu spesimen keranjang di pasar: nilai dasar x indeks
   rarity x bid. Dibatasi cap turnover; bila cap tidak cukup untuk
   nilai penuh, penjualan ditolak (tidak dipotong diam-diam).
   Terlindung butuh konfirmasi. */
export function sellSpecimen(
  s: GameState, uid: string, confirmed: boolean, nowMs: number,
): SystemActionResult {
  const gate = marketGate(s);
  if (gate) return fail(s, gate);
  const specimen = s.systems.inventory.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "Spesimen tidak ada di keranjang.");
  if (specimenProtected(specimen) && !confirmed) {
    return fail(s, "Spesimen favorit/rekor: konfirmasi dulu sebelum menjual.");
  }
  const quote = marketQuote(nowMs, 1 + rarityIndex(specimen.rarityId));
  const proceeds = specimen.baseValue * quote.bid;
  const { remaining } = marketTurnoverRemaining(s, nowMs);
  if (proceeds > remaining) {
    return fail(s, "Nilai spesimen melebihi sisa cap transaksi hari ini. Tunggu besok atau naikkan level pasar.");
  }
  const next = earn(s, proceeds);
  return done({
    ...next,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => x.uid !== uid),
      market: {
        ...withTurnover(s, nowMs, proceeds),
        totalProfit: s.systems.market.totalProfit +
          (proceeds - specimen.baseValue),
      },
      stats: {
        ...s.systems.stats,
        specimensSold: s.systems.stats.specimensSold + 1,
      },
    },
  }, `${fishById(specimen.fishId)?.name ?? "Ikan"} terjual di pasar (indeks ${rarityById(specimen.rarityId).name} ${quote.index.toFixed(2).replace(".", ",")}).`);
}

export const specimenMarketValue = (
  specimen: Specimen, nowMs: number,
): number => specimen.baseValue *
  marketQuote(nowMs, 1 + rarityIndex(specimen.rarityId)).bid;

export const specimenLabel = (specimen: Specimen): string => {
  const fish = fishById(specimen.fishId);
  const mutation = specimen.mutationId
    ? `${mutationById(specimen.mutationId).symbol} ` : "";
  return `${mutation}${fish?.name ?? specimen.fishId}`;
};

export const zoneNameOf = (zoneId: string): string =>
  ZONES.find((z) => z.id === zoneId)?.name ?? zoneId;

export { RECIPES };
