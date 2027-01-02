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
  ZONES, fishById, fishRarityName, mutationById, rarityIndex, zoneById,
} from "../data/gameData";
import {
  AQUARIUM_DECOR_MAX, RECIPES, aquariumDecorById, aquariumThemeById,
  petById, petRoleParams, recipeById, type RecipeDef,
} from "../data/systems";
import { dailyKeyAt } from "../data/world";
import { cpsOf, petCatchValue } from "./economy";
import { fmt } from "./format";
import {
  aquariumBonus, petAdoptCost, petLevel, petLevelUpCost,
  specimenProtected, systemUnlocked,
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
  if (!exists) return fail(s, "Specimen not found.");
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
  }, "Favorite updated.");
}

/* Lepas spesimen kembali ke air: tanpa koin. Terlindung butuh
   konfirmasi eksplisit dari UI (confirmed=true). */
export function releaseSpecimen(
  s: GameState, uid: string, confirmed: boolean,
): SystemActionResult {
  const specimen = s.systems.inventory.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "That specimen is not in the backpack.");
  if (specimenProtected(specimen) && !confirmed) {
    return fail(s, "Favorite/record specimen: confirm before releasing it.");
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => x.uid !== uid),
    },
  }, `${fishById(specimen.fishId)?.name ?? "Fish"} was released.`);
}

/* Release All: lepas semua spesimen keranjang sekaligus,
   kecuali favorit/rekor yang selalu dijaga (sama seperti
   masak otomatis dan isi akuarium otomatis). Tanpa koin. */
export function releaseAllSpecimens(s: GameState): SystemActionResult {
  const kept = s.systems.inventory.filter(specimenProtected);
  const released = s.systems.inventory.length - kept.length;
  if (released <= 0) {
    return fail(s, s.systems.inventory.length > 0
      ? "Only favorites/records are in the backpack — they are kept safe. Release them one by one if you really want."
      : "The backpack is empty.");
  }
  return done({
    ...s,
    systems: { ...s.systems, inventory: kept },
  }, `Released ${released} fish back into the water.` +
    (kept.length > 0
      ? ` ${kept.length} favorite/record kept safe.` : ""));
}

/* ---------- Pet ---------- */

export function adoptPet(
  s: GameState, id: PetRoleId, nowMs: number,
): SystemActionResult {
  if (!systemUnlocked(s, "pet")) {
    return fail(s, `Unlock Zone ${G8.pet.unlockZone} first to adopt a pet.`);
  }
  if (s.systems.pet.owned[id]) return fail(s, "This pet is already adopted.");
  const cost = petAdoptCost(s);
  if (s.coins < cost) return fail(s, "Not enough coins for adoption.");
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
        lastCatchText: `${def.name} joined the dock.`,
      },
    },
  }, `${def.name} the ${def.species} was adopted and is now your active pet.`);
}

export function setActivePet(
  s: GameState, id: PetRoleId, nowMs: number,
): SystemActionResult {
  if (!s.systems.pet.owned[id]) return fail(s, "That pet is not adopted yet.");
  if (s.systems.pet.activeId === id) return fail(s, "This pet is already active.");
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
  }, `${petById(id).name} is now your active pet. Its catch timer starts over.`);
}

export function unequipPet(
  s: GameState, id: PetRoleId,
): SystemActionResult {
  if (s.systems.pet.activeId !== id) {
    return fail(s, "This pet is not equipped.");
  }
  /* Unequip: tidak ada pet aktif, timer tangkapan berhenti.
     Equip lagi nanti mereset timer dari awal (setActivePet),
     jadi tidak bisa farming dengan equip/unequip berulang. */
  return done({
    ...s,
    systems: {
      ...s.systems,
      pet: { ...s.systems.pet, activeId: null, nextCatchAt: 0 },
    },
  }, `${petById(id).name} was unequipped. No pet is active now.`);
}

export function levelUpPet(
  s: GameState, id: PetRoleId,
): SystemActionResult {
  const progress = s.systems.pet.owned[id];
  if (!progress) return fail(s, "That pet is not adopted yet.");
  if (progress.level >= G8.pet.maxLevel) {
    return fail(s, "Pet level is already maxed.");
  }
  const cost = petLevelUpCost(s, id);
  if (s.coins < cost) return fail(s, "Not enough coins to level up.");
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
    ? `${petById(id).name} reached level ${level}. New ability: ${milestone.text}`
    : `${petById(id).name} reached level ${level}.`);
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
  if (!id) return fail(s, "No active pet yet.");
  if (nowMs < s.systems.pet.nextCatchAt) {
    return fail(s, "Your pet is still hunting.");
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
    const text = `${petById(id).name} brought a ${fish.name} home to the backpack.`;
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

  const text = `${petById(id).name} caught a fish and sold it for you.`;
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
        lastCatchText: `${petById(id).name} fetched a Golden Fish for you.`,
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
    return fail(s, `Unlock Zone ${unlockZone} first.`);
  }
  const level = s.systems[kind].level;
  if (level >= G8[kind].maxLevel) return fail(s, "Facility level is already maxed.");
  const cost = facilityCost(kind, level);
  if (s.coins < cost) return fail(s, "Not enough coins yet.");
  const names = {
    aquarium: "Aquarium", cooking: "Kitchen", market: "Fish Market",
  } as const;
  return done({
    ...s,
    coins: s.coins - cost,
    systems: {
      ...s.systems,
      [kind]: { ...s.systems[kind], level: level + 1 },
    },
  }, level === 0
    ? `${names[kind]} built (level 1).`
    : `${names[kind]} reached level ${level + 1}.`);
}

/* ---------- Akuarium ---------- */

export function displaySpecimen(
  s: GameState, uid: string,
): SystemActionResult {
  const specimen = s.systems.inventory.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "That specimen is not in the backpack.");
  const slots = aquariumSlotsFor(s.systems.aquarium.level);
  if (slots <= 0) return fail(s, "Build the Aquarium first.");
  if (s.systems.aquarium.displays.length >= slots) {
    return fail(s, "The aquarium is full. Level it up or return another display.");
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
            { lane, flip: false },
        },
      },
      stats: { ...s.systems.stats, displayed: s.systems.stats.displayed + 1 },
    },
  }, `${fishById(specimen.fishId)?.name ?? "Fish"} is now displayed in the aquarium.`);
}

export function undisplaySpecimen(
  s: GameState, uid: string,
): SystemActionResult {
  const specimen = s.systems.aquarium.displays.find((x) => x.uid === uid);
  if (!specimen) return fail(s, "That specimen is not on display.");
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
  }, `${fishById(specimen.fishId)?.name ?? "Fish"} was returned to the backpack.`);
}

/* Isi slot kosong dari keranjang dengan pilihan terbaik menurut
   diversitas rarity/zona/mutasi. Aksi eksplisit pemain, bukan
   otomatisasi diam-diam; spesimen favorit/rekor tidak dipilih. */
export function autoFillAquarium(s: GameState): SystemActionResult {
  const slots = aquariumSlotsFor(s.systems.aquarium.level);
  if (slots <= 0) return fail(s, "Build the Aquarium first.");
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
      ? "The aquarium is already full."
      : "No free specimens in the backpack (favorites/records are not picked automatically).");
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
            flip: false,
          },
        ])),
      },
      stats: { ...s.systems.stats, displayed: s.systems.stats.displayed + added },
    },
  }, `${added} specimens displayed from the backpack.`);
}

/* Equip Best (permintaan Andrian 1 Jan 2027): susun ulang
   isi akuarium jadi set terbaik dari gabungan display +
   backpack. Greedy per slot memaksimalkan bonus akuarium
   ASLI (bonus slot terisi + set diversitas, dihitung
   aquariumBonus yang sama dengan ekonomi), seri dipecah
   kualitas spesimen (rarity, mutasi, signature, rekor,
   nilai). Favorit/rekor BOLEH dipilih — ditampilkan itu
   aman, tidak dikonsumsi; yang kalah tukar kembali ke
   backpack, tidak ada yang hilang. Layout per spesimen
   dipertahankan.
   Filter rarity backpack dihormati sebagai BATAS BAWAH
   (bug + klarifikasi Andrian 2 Jan 2027), bukan rarity
   persis: filter Common berarti Common ke atas (semua),
   filter Epic berarti Epic ke atas, filter Divine berarti
   Divine ke atas. Mode yang ada: "pilihan" (Keep chosen)
   batas bawahnya Epic — Common/Rare bermutasi/rekor pun
   tidak dipakai mengisi slot, slot dibiarkan kosong;
   "umum" (Keep common) batas bawahnya Common, jadi semua
   rarity boleh; Auto Sell/Keep all tanpa batas bawah.
   Display lama di bawah batas tukar kembali ke backpack. */
export function equipBestAquarium(s: GameState): SystemActionResult {
  const slots = aquariumSlotsFor(s.systems.aquarium.level);
  if (slots <= 0) return fail(s, "Build the Aquarium first.");
  const allSpecimens = [
    ...s.systems.aquarium.displays,
    ...s.systems.inventory,
  ];
  if (allSpecimens.length === 0) {
    return fail(s, "No specimens yet — catch fish and keep them in the backpack first.");
  }
  /* Batas bawah rarity dari filter aktif: pilihan = Epic
     (indeks 2), mode lain = Common (indeks 0, semua lolos). */
  const minRarityIdx = s.systems.basketMode === "pilihan" ? 2 : 0;
  const filterLabel = minRarityIdx > 0
    ? "Epic+ only (Keep chosen filter)"
    : null;
  const pool = allSpecimens.filter(
    (x) => rarityIndex(x.rarityId) >= minRarityIdx);
  if (pool.length === 0) {
    return fail(s,
      `Equip Best follows your ${filterLabel} — no matching ` +
      "specimens in the backpack or aquarium yet, so no slot " +
      "is filled with fish outside the filter.");
  }
  const bonusOf = (displays: Specimen[]): number => aquariumBonus({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, displays },
    },
  });
  const quality = (x: Specimen): number =>
    rarityIndex(x.rarityId) * 1000 +
    (x.mutationId
      ? 300 + Math.log10(Math.max(1, mutationById(x.mutationId).valueMult)) * 120
      : 0) +
    (fishById(x.fishId)?.sixth ? 180 : 0) +
    (x.record ? 220 : 0) +
    (x.favorite ? 60 : 0) +
    Math.log10(Math.max(1, x.baseValue)) * 12 +
    Math.min(40, x.weightKg);
  /* Objektif: bonus asli diutamakan mutlak, kualitas
     spesimen pemecah seri. Multi-start (set sekarang yang
     lolos filter, top-kualitas, greedy marginal) +
     hill-climb tukar satu-satu: di dalam pool yang lolos
     filter bonus hasil tidak di bawah set sekarang yang
     lolos filter, dan set bonus (mis. 4 ikan se-zona)
     tidak dikorbankan demi ikan cantik. */
  const objective = (displays: Specimen[]): number =>
    bonusOf(displays) * 10000000 +
    displays.reduce((sum, d) => sum + quality(d), 0);
  const greedyFill = (start: Specimen[]): Specimen[] => {
    const set = [...start];
    const rest = pool.filter((x) => !set.some((d) => d.uid === x.uid));
    while (set.length < slots && rest.length > 0) {
      const baseBonus = bonusOf(set);
      let bestIdx = 0;
      let bestScore = -Infinity;
      for (let i = 0; i < rest.length; i++) {
        const candidate = rest[i]!;
        const score =
          (bonusOf([...set, candidate]) - baseBonus) * 10000000 +
          quality(candidate);
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      set.push(rest.splice(bestIdx, 1)[0]!);
    }
    return set;
  };
  const hillClimb = (start: Specimen[]): Specimen[] => {
    let set = [...start];
    let bestObjective = objective(set);
    for (let iter = 0; iter < 48; iter++) {
      const outside = pool.filter(
        (x) => !set.some((d) => d.uid === x.uid));
      let improved: Specimen[] | null = null;
      let improvedObjective = bestObjective;
      for (let i = 0; i < set.length; i++) {
        for (const candidate of outside) {
          const trial = set.map((d, j) => (j === i ? candidate : d));
          const value = objective(trial);
          if (value > improvedObjective + 0.001) {
            improvedObjective = value;
            improved = trial;
          }
        }
      }
      if (!improved) break;
      set = improved;
      bestObjective = improvedObjective;
    }
    return set;
  };
  const byQuality = [...pool]
    .sort((a, b) => quality(b) - quality(a))
    .slice(0, slots);
  const starts = [
    greedyFill(s.systems.aquarium.displays
      .filter((d) => pool.some((x) => x.uid === d.uid))
      .slice(0, slots)),
    byQuality,
    greedyFill([]),
  ];
  let chosen = starts[0]!;
  let chosenObjective = -Infinity;
  for (const start of starts) {
    const climbed = hillClimb(start);
    const value = objective(climbed);
    if (value > chosenObjective) {
      chosenObjective = value;
      chosen = climbed;
    }
  }
  /* Urutkan display terbaik dulu. */
  chosen = [...chosen].sort((a, b) => quality(b) - quality(a));
  const remaining = allSpecimens.filter(
    (x) => !chosen.some((d) => d.uid === x.uid));
  const beforeIds = new Set(s.systems.aquarium.displays.map((d) => d.uid));
  const afterIds = new Set(chosen.map((d) => d.uid));
  const sameSet = beforeIds.size === afterIds.size &&
    [...beforeIds].every((uid) => afterIds.has(uid));
  if (sameSet) {
    return fail(s,
      "The aquarium already shows your best set" +
      (filterLabel ? ` for the ${filterLabel}` : "") +
      ` (+${(bonusOf(chosen) * 100).toFixed(1)}% bonus).`);
  }
  const newlyDisplayed = chosen.filter((d) => !beforeIds.has(d.uid)).length;
  const swappedBack = s.systems.aquarium.displays
    .filter((d) => !afterIds.has(d.uid)).length;
  return done({
    ...s,
    systems: {
      ...s.systems,
      inventory: remaining,
      aquarium: {
        ...s.systems.aquarium,
        displays: chosen,
        layout: Object.fromEntries(chosen.map((d, i) => [
          d.uid,
          (s.systems.aquarium.layout ?? {})[d.uid] ?? {
            lane: (["atas", "tengah", "bawah"] as const)[i % 3] ?? "tengah",
            flip: false,
          },
        ])),
      },
      stats: {
        ...s.systems.stats,
        displayed: s.systems.stats.displayed + newlyDisplayed,
      },
    },
  }, `Equip Best${filterLabel ? ` (${filterLabel})` : ""}: ` +
    `${chosen.length} best specimens displayed` +
    (swappedBack > 0 ? `, ${swappedBack} swapped back to the backpack` : "") +
    `. Aquarium bonus +${(bonusOf(chosen) * 100).toFixed(1)}%.`);
}


/* ---------- Tata akuarium (Giliran G) ----------
   Kosmetik saja: urutan/lajur/arah/tema/dekorasi tidak
   mengubah bonus set, tidak menggandakan spesimen, dan tidak
   menyentuh flag favorit/rekor. Tema/dekorasi terbuka dari
   zona tertinggi yang pernah dicapai (prestige tidak
   mengunci lagi). */

export function moveDisplay(
  s: GameState, uid: string, direction: -1 | 1,
): SystemActionResult {
  const displays = [...s.systems.aquarium.displays];
  const index = displays.findIndex((x) => x.uid === uid);
  if (index < 0) return fail(s, "That specimen is not on display.");
  const target = index + direction;
  if (target < 0 || target >= displays.length) {
    return fail(s, direction < 0
      ? "Already at the far left of the tank." : "Already at the far right of the tank.");
  }
  const [moved] = displays.splice(index, 1);
  if (!moved) return fail(s, "That specimen is not on display.");
  displays.splice(target, 0, moved);
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, displays },
    },
  }, `${fishById(moved.fishId)?.name ?? "Fish"} moved to position ${target + 1} of ${displays.length}.`);
}

export function setDisplayLayout(
  s: GameState, uid: string, patch: Partial<AquariumLayoutEntry>,
): SystemActionResult {
  const index = s.systems.aquarium.displays.findIndex((x) => x.uid === uid);
  if (index < 0) return fail(s, "That specimen is not on display.");
  const current: AquariumLayoutEntry = (s.systems.aquarium.layout ?? {})[uid] ?? {
    lane: (["atas", "tengah", "bawah"] as const)[index % 3] ?? "tengah",
    flip: false,
  };
  const next: AquariumLayoutEntry = {
    lane: patch.lane === "atas" || patch.lane === "bawah" ||
      patch.lane === "tengah" ? patch.lane : current.lane,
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
  }, "Display layout updated.");
}

export function setAquariumTheme(
  s: GameState, themeId: AquariumThemeId,
): SystemActionResult {
  const theme = aquariumThemeById(themeId);
  if (theme.id !== themeId) return fail(s, "Unknown aquarium theme.");
  if (s.highestZoneEver < theme.unlockZone) {
    return fail(s,
      `The ${theme.name} theme unlocks after reaching Zone ${theme.unlockZone} ${ZONES[theme.unlockZone - 1]?.name ?? ""}.`);
  }
  return done({
    ...s,
    systems: {
      ...s.systems,
      aquarium: { ...s.systems.aquarium, theme: theme.id },
    },
  }, `Aquarium theme changed to ${theme.name}.`);
}

export function toggleAquariumDecor(
  s: GameState, decorId: string,
): SystemActionResult {
  const def = aquariumDecorById(decorId);
  if (!def) return fail(s, "Unknown decoration.");
  const installed = (s.systems.aquarium.decor ?? []).includes(decorId);
  if (!installed && s.highestZoneEver < def.unlockZone) {
    return fail(s,
      `${def.name} unlocks after reaching Zone ${def.unlockZone} ${ZONES[def.unlockZone - 1]?.name ?? ""}.`);
  }
  if (!installed && (s.systems.aquarium.decor ?? []).length >= AQUARIUM_DECOR_MAX) {
    return fail(s,
      `The tank only fits ${AQUARIUM_DECOR_MAX} decorations. Remove one before installing ${def.name}.`);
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
  }, installed ? `${def.name} removed from the tank.` : `${def.name} installed in the tank.`);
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
  if (!recipe) return fail(s, "Unknown recipe.");
  if (!systemUnlocked(s, "masak")) {
    return fail(s, `Unlock Zone ${G8.cooking.unlockZone} first to cook.`);
  }
  if (s.systems.cooking.level < recipe.unlockKitchenLevel) {
    return fail(s, `Needs Kitchen level ${recipe.unlockKitchenLevel}.`);
  }
  if (s.systems.cooking.queue) {
    return fail(s, "The kitchen is cooking. Collect the finished dish first.");
  }
  const dayKey = dailyKeyAt(nowMs);
  const cookedToday = s.systems.cooking.cookDayKey === dayKey
    ? s.systems.cooking.cookedToday : 0;
  if (cookedToday >= G8.cooking.maxCookPerDay) {
    return fail(s, `Today's cooking limit (${G8.cooking.maxCookPerDay} dishes) has been reached.`);
  }
  const ingredients = pickIngredients(s, recipe);
  if (!ingredients) {
    return fail(s, "Not enough ingredients in the backpack (favorites/records are not used).");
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
  if (!queue) return fail(s, "There is no dish in the kitchen.");
  if (nowMs < queue.readyAt) return fail(s, "The dish is not ready yet.");
  const recipe = recipeById(queue.recipeId);
  if (!recipe) return fail(s, "Unknown queued recipe.");
  const totalDishes = Object.values(s.systems.cooking.dishes)
    .reduce((a, b) => a + b, 0);
  if (totalDishes >= G8.cooking.dishCap) {
    return fail(s, `Dish cabinet is full (${G8.cooking.dishCap}). Use a dish first.`);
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
  }, `${recipe.name} is done and in the dish cabinet.`);
}

export function useDish(
  s: GameState, recipeId: string, nowMs: number,
): SystemActionResult {
  const recipe = recipeById(recipeId);
  if (!recipe) return fail(s, "Unknown recipe.");
  if ((s.systems.cooking.dishes[recipeId] ?? 0) <= 0) {
    return fail(s, "That dish is not in the cabinet.");
  }
  const dayKey = dailyKeyAt(nowMs);
  const usedToday = s.systems.cooking.useDayKey === dayKey
    ? s.systems.cooking.usedToday : 0;
  if (usedToday >= G8.cooking.maxUsePerDay) {
    return fail(s, `Today's dish-use limit (${G8.cooking.maxUsePerDay}) has been reached.`);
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
    if (!petId) return fail(s, "Adopt and activate a pet first.");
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
    }, `${petById(petId).name} ate ${recipe.name}: +${G8.pet.foodXp} bond XP.`);
  }

  if (s.systems.cooking.level <= 0) {
    return fail(s, "Rebuild the Kitchen this season to use buff dishes.");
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
  }, `${recipe.name} used: buff +${Math.round(Math.max(magnitude, existing?.magnitude ?? 0) * 100)}% for ±${String(hours)} hours.`);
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
    return `Unlock Zone ${G8.market.unlockZone} first to trade.`;
  }
  if (s.systems.market.level <= 0) {
    return "Build the Fish Market license this season first.";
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
    return fail(s, "Invalid buy amount.");
  }
  const quote = marketQuote(nowMs, 0);
  const askPrice = marketUnitPrice(quote.ask);
  const { remaining } = marketTurnoverRemaining(s, nowMs);
  const positionValue = s.systems.market.units * askPrice;
  const positionRoom = Math.max(0, marketPositionCap(s, nowMs) - positionValue);
  const spend = Math.min(spendCoins, s.coins, remaining, positionRoom);
  if (spend <= 0) {
    return fail(s, remaining <= 0
      ? "Today's market transaction cap is used up."
      : positionRoom <= 0
        ? "Contract position has reached the cap. Sell before buying more."
        : "Not enough coins yet.");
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
  }, `Bought a fish-crate contract. Index ${quote.index.toFixed(2)} (buy price ${quote.ask.toFixed(2)}).`);
}

/* Jual kontrak senilai target koin (atau semua bila sellAll),
   dibatasi cap turnover harian. */
export function sellMarketContract(
  s: GameState, targetCoins: number, nowMs: number,
): SystemActionResult {
  const gate = marketGate(s);
  if (gate) return fail(s, gate);
  if (s.systems.market.units <= 0) return fail(s, "No contract to sell.");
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
    return fail(s, "Today's market transaction cap is used up.");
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
    ? "Contract sold at a profit."
    : "Contract sold at a loss. The buy price is always above the sell price at the same index.");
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
  if (!specimen) return fail(s, "That specimen is not in the backpack.");
  if (specimenProtected(specimen) && !confirmed) {
    return fail(s, "Favorite/record specimen: confirm before selling it.");
  }
  const quote = marketQuote(nowMs, 1 + rarityIndex(specimen.rarityId));
  const proceeds = specimen.baseValue * quote.bid;
  const { remaining } = marketTurnoverRemaining(s, nowMs);
  if (proceeds > remaining) {
    return fail(s, "The specimen's value exceeds today's remaining transaction cap. Wait until tomorrow or level up the market.");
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
  }, `${fishById(specimen.fishId)?.name ?? "Fish"} sold at the market (${fishRarityName(specimen.fishId, specimen.rarityId)} index ${quote.index.toFixed(2)}).`);
}

export const specimenMarketValue = (
  specimen: Specimen, nowMs: number,
): number => specimen.baseValue *
  marketQuote(nowMs, 1 + rarityIndex(specimen.rarityId)).bid;

/* Sell All: jual semua spesimen keranjang sekaligus di
   pasar, kecuali favorit/rekor yang selalu dijaga. Dibatasi
   cap turnover harian: yang termurah dijual duluan supaya
   keranjang secepatnya kosong; yang tidak muat cap tetap di
   keranjang dan dilaporkan, tidak dipotong diam-diam. */
export function sellAllSpecimens(
  s: GameState, nowMs: number,
): SystemActionResult {
  const gate = marketGate(s);
  if (gate) return fail(s, gate);
  const candidates = s.systems.inventory
    .filter((x) => !specimenProtected(x));
  const keptProtected = s.systems.inventory.length - candidates.length;
  if (candidates.length === 0) {
    return fail(s, s.systems.inventory.length > 0
      ? "Only favorites/records are in the backpack — they are kept safe. Sell them one by one if you really want."
      : "The backpack is empty.");
  }
  const priced = candidates
    .map((specimen) => ({
      specimen, proceeds: specimenMarketValue(specimen, nowMs),
    }))
    .sort((a, b) => a.proceeds - b.proceeds);
  let budget = marketTurnoverRemaining(s, nowMs).remaining;
  const soldUids = new Set<string>();
  let total = 0;
  let baseTotal = 0;
  for (const { specimen, proceeds } of priced) {
    if (proceeds > budget) continue;
    soldUids.add(specimen.uid);
    budget -= proceeds;
    total += proceeds;
    baseTotal += specimen.baseValue;
  }
  if (soldUids.size === 0) {
    return fail(s, "Today's market transaction cap is used up. Wait until tomorrow or level up the market.");
  }
  const keptCap = candidates.length - soldUids.size;
  const next = earn(s, total);
  return done({
    ...next,
    systems: {
      ...s.systems,
      inventory: s.systems.inventory.filter((x) => !soldUids.has(x.uid)),
      market: {
        ...withTurnover(s, nowMs, total),
        totalProfit: s.systems.market.totalProfit + (total - baseTotal),
      },
      stats: {
        ...s.systems.stats,
        specimensSold: s.systems.stats.specimensSold + soldUids.size,
      },
    },
  }, `Sold ${soldUids.size} fish for ${fmt(total, s.notation)} coins.` +
    (keptCap > 0
      ? ` ${keptCap} kept: today's market cap is full.` : "") +
    (keptProtected > 0
      ? ` ${keptProtected} favorite/record kept safe.` : ""));
}

export const specimenLabel = (specimen: Specimen): string => {
  const fish = fishById(specimen.fishId);
  const mutation = specimen.mutationId
    ? `${mutationById(specimen.mutationId).symbol} ` : "";
  return `${mutation}${fish?.name ?? specimen.fishId}`;
};

export const zoneNameOf = (zoneId: string): string =>
  ZONES.find((z) => z.id === zoneId)?.name ?? zoneId;

export { RECIPES };
