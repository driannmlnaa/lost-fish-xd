/* Turunan ekonomi Giliran 8 yang tidak butuh cps/avgCatch:
   pet aktif, bonus akuarium + set, buff masakan, syarat buka,
   dan aturan reset prestige. Dipakai engine/economy.ts (pengali
   penghasilan) dan engine/systemActions.ts (transisi). */

import { G8, V1, aquariumSlotsFor, levelCostFor, type PetRoleId } from "../data/balance";
import { ZONES, fishById, rarityIndex } from "../data/gameData";
import { AQUARIUM_SETS, petRoleParams, type SystemId } from "../data/systems";
import { weatherAt } from "../data/world";
import type { BuffCategory, GameState, Specimen, SystemsState } from "./types";

export const unlockedZoneCount = (s: GameState): number =>
  s.unlockedZoneIds.length;

/* Sistem terbuka bertahap dari zona yang SEDANG terbuka, kecuali
   fasilitas permanen yang sudah dibangun (akuarium/pet) tetap bisa
   dipakai sesudah prestige. Dapur/pasar adalah lisensi musiman:
   levelnya tereset saat prestige dan harus dibuka lagi di zonanya,
   tetapi inventaris/posisi/hidangan tidak hilang. */
export function systemUnlocked(s: GameState, id: SystemId): boolean {
  const zones = unlockedZoneCount(s);
  switch (id) {
    case "akuarium":
      return zones >= G8.aquarium.unlockZone || s.systems.aquarium.level > 0;
    case "pet":
      return zones >= G8.pet.unlockZone ||
        Object.keys(s.systems.pet.owned).length > 0;
    case "masak":
      return zones >= G8.cooking.unlockZone;
    case "pasar":
      return zones >= G8.market.unlockZone;
  }
}

export function nextSystemObjective(s: GameState): string {
  const zones = unlockedZoneCount(s);
  if (!systemUnlocked(s, "akuarium")) {
    return `Buka zona ${G8.aquarium.unlockZone} untuk membangun Akuarium (sekarang ${zones} zona).`;
  }
  if (!systemUnlocked(s, "pet")) {
    return `Buka zona ${G8.pet.unlockZone} untuk mengadopsi pet pertamamu.`;
  }
  if (!systemUnlocked(s, "masak")) {
    return `Buka zona ${G8.cooking.unlockZone} untuk membuka Dapur Masak. Simpan ikan umum di keranjang mulai sekarang.`;
  }
  if (!systemUnlocked(s, "pasar")) {
    return `Buka zona ${G8.market.unlockZone} untuk membuka Pasar Ikan.`;
  }
  if (s.systems.aquarium.level === 0) return "Bangun Akuarium lalu simpan tangkapan pilihan untuk dipajang.";
  if (!s.systems.pet.activeId) return "Adopsi pet di tab Pet: tiap peran mengubah cara mainmu.";
  if (s.systems.cooking.level === 0) return "Bangun Dapur Masak: ubah ikan simpanan jadi buff.";
  if (s.systems.market.level === 0) return "Buka lisensi Pasar Ikan: beli saat indeks rendah, jual saat tinggi.";
  return "Keempat sistem terbuka. Putuskan: ikan langka berikutnya dijual, dipajang, atau dimasak?";
}

/* ---------- Pet ---------- */

export const activePetId = (s: GameState): PetRoleId | null =>
  s.systems.pet.activeId;

export const petLevel = (s: GameState, id?: PetRoleId | null): number => {
  const petId = id ?? s.systems.pet.activeId;
  if (!petId) return 0;
  return s.systems.pet.owned[petId]?.level ?? 0;
};

export const petHasMilestone = (
  s: GameState, id: PetRoleId, level: number,
): boolean => s.systems.pet.activeId === id && petLevel(s, id) >= level;

/* Pengali penghasilan otomatis dari pet aktif. */
export function petIdleMult(s: GameState): number {
  const id = s.systems.pet.activeId;
  if (!id) return 1;
  return 1 + petRoleParams(id).idlePerLevel * petLevel(s, id);
}

/* Peluang pet mengambilkan Ikan Emas yang sedang lewat. */
export function petGoldenChance(s: GameState): number {
  const id = s.systems.pet.activeId;
  if (!id) return 0;
  const params = petRoleParams(id);
  const level = petLevel(s, id);
  if (id === "camar" && level >= 30) {
    return Math.min(0.75, params.goldenChancePerLevel * level + 0.15);
  }
  return Math.min(
    params.goldenChanceCap, params.goldenChancePerLevel * level);
}

/* Faktor nilai satu tangkapan pet terhadap nilai manual rata-rata:
   0,012 x level x faktor peran, Milo level 30 x1,5. */
export function petCatchValueFactor(s: GameState): number {
  const id = s.systems.pet.activeId;
  if (!id) return 0;
  const level = petLevel(s, id);
  let factor = V1.pet.valueFracPerLevel * level * petRoleParams(id).catchValueFactor;
  if (id === "kucing" && level >= 30) factor *= 1.5;
  return factor;
}

export const petIntervalMs = (s: GameState): number => {
  const id = s.systems.pet.activeId;
  return id ? petRoleParams(id).intervalSec * 1000 : 0;
};

/* Biaya adopsi pet berikutnya / naik level (dengan diskon XP). */
export function petAdoptCost(s: GameState): number {
  const owned = Object.keys(s.systems.pet.owned).length;
  return Math.ceil(
    G8.pet.baseCost * Math.pow(G8.pet.adoptExtraFactor, owned));
}

export function petLevelUpCost(s: GameState, id: PetRoleId): number {
  const progress = s.systems.pet.owned[id];
  if (!progress || progress.level >= G8.pet.maxLevel) return 0;
  const base = levelCostFor(G8.pet.baseCost, G8.pet.growth, progress.level);
  const threshold = Math.max(1, progress.level * G8.pet.xpPerLevel);
  const discount = G8.pet.xpMaxDiscount *
    Math.min(1, progress.xp / threshold);
  return Math.ceil(base * (1 - discount));
}

/* ---------- Akuarium ---------- */

export type AquariumSetStatus = {
  id: string;
  name: string;
  desc: string;
  bonus: number;
  current: number;
  target: number;
  active: boolean;
};

const zoneGroupOf = (zoneId: string): number => {
  const idx = ZONES.findIndex((z) => z.id === zoneId);
  return idx < 0 ? -1 : Math.floor(idx / 4);
};

export function aquariumSetStatuses(s: GameState): AquariumSetStatus[] {
  const displays = s.systems.aquarium.displays;
  const progressOf = (kind: string): number => {
    switch (kind) {
      case "zoneGroups":
        return new Set(displays.map((d) => zoneGroupOf(d.zoneId))).size;
      case "rarities":
        return new Set(displays.map((d) => d.rarityId)).size;
      case "mutations":
        return new Set(displays.map((d) => d.mutationId).filter(Boolean)).size;
      case "sameZone": {
        const counts = new Map<string, number>();
        for (const d of displays) counts.set(d.zoneId, (counts.get(d.zoneId) ?? 0) + 1);
        return Math.max(0, ...counts.values());
      }
      case "sixth":
        return displays.filter((d) => fishById(d.fishId)?.sixth).length;
      case "records":
        return displays.filter((d) => d.record).length;
      default:
        return 0;
    }
  };
  return AQUARIUM_SETS.map((set) => {
    const current = Math.min(set.target, progressOf(set.kind));
    return {
      id: set.id, name: set.name, desc: set.desc, bonus: set.bonus,
      current, target: set.target, active: current >= set.target,
    };
  });
}

/* Bonus akuarium total (fraksi): dasar per slot + set, dibatasi
   cap 12%. Bimo level 20 menaikkan bagian set 25% relatif,
   tetap di dalam cap. */
export function aquariumBonus(s: GameState): number {
  const { level, displays } = s.systems.aquarium;
  if (level <= 0 || displays.length === 0) return 0;
  const filled = Math.min(displays.length, aquariumSlotsFor(level));
  const base = Math.min(G8.aquarium.slotBonusCap, filled * G8.aquarium.perSlot);
  let setBonus = aquariumSetStatuses(s)
    .filter((set) => set.active)
    .reduce((sum, set) => sum + set.bonus, 0);
  if (petHasMilestone(s, "anjing", 20)) setBonus *= 1.25;
  setBonus = Math.min(G8.aquarium.setBonusCap, setBonus);
  return Math.min(G8.aquarium.totalCap, base + setBonus);
}

export const aquariumMult = (s: GameState): number => 1 + aquariumBonus(s);

/* ---------- Buff masakan ---------- */

export function activeBuffs(s: GameState, nowMs: number = s.clockMs) {
  return s.systems.cooking.buffs.filter((b) => b.until > nowMs);
}

export function buffMagnitude(
  s: GameState, category: BuffCategory, nowMs: number = s.clockMs,
): number {
  return activeBuffs(s, nowMs)
    .filter((b) => b.category === category)
    .reduce((max, b) => Math.max(max, b.magnitude), 0);
}

/* Pengali buff untuk penghasilan otomatis / manual. Kategori
   "semua" berlaku ke keduanya; "manual" hanya tangkapan. */
export const cookingIdleMult = (s: GameState): number =>
  1 + buffMagnitude(s, "semua");
export const cookingManualMult = (s: GameState): number =>
  1 + buffMagnitude(s, "semua") + buffMagnitude(s, "manual");

/* Faktor peluang mutasi dari buff Puding Mutasi + pet. */
export function systemsMutationFactor(s: GameState): number {
  let factor = 1 + buffMagnitude(s, "mutasi");
  if (petHasMilestone(s, "kucing", 5)) factor *= 1.25;
  if (petHasMilestone(s, "camar", 20)) {
    const weather = weatherAt(s.clockMs);
    if (weather === "badai" || weather === "aurora") factor *= 1.25;
  }
  return factor;
}

/* Faktor bobot rarity atas dari pet camar saat cuaca berkabut. */
export function systemsRareWeightFactor(s: GameState): number {
  if (petHasMilestone(s, "camar", 5)) {
    const weather = weatherAt(s.clockMs);
    if (weather === "hujan" || weather === "kabut") return 1.15;
  }
  return 1;
}

/* ---------- Aturan prestige ---------- */

/* Musim: pet + akuarium + keranjang + hidangan + posisi pasar
   tetap; level dapur/pasar (lisensi musiman) dan buff tereset.
   Pelayaran: sama, plus level semua pet turun separuh (dibulatkan
   ke bawah, minimal 1 bila sudah dimiliki) supaya ikatan tidak
   putus tetapi kekuatan lapis lama tidak dibawa penuh.
   Antrean masak tetap (bahan sudah terpakai; hidangan bisa
   diambil sesudahnya), cap harian tetap berjalan. */
export function systemsAfterPrestige(
  systems: SystemsState, layer: "musim" | "pelayaran",
): SystemsState {
  const owned = { ...systems.pet.owned };
  if (layer === "pelayaran") {
    for (const [id, progress] of Object.entries(owned)) {
      if (progress) {
        owned[id as PetRoleId] = {
          ...progress,
          level: Math.max(1, Math.floor(progress.level / 2)),
          xp: Math.floor(progress.xp / 2),
        };
      }
    }
  }
  return {
    ...systems,
    pet: { ...systems.pet, owned, nextCatchAt: 0 },
    cooking: { ...systems.cooking, level: 0, buffs: [] },
    market: { ...systems.market, level: 0 },
  };
}

/* Spesimen terlindung tidak boleh hilang tanpa konfirmasi. */
export const specimenProtected = (specimen: Specimen): boolean =>
  specimen.favorite || specimen.record;

export const specimenRarityIndex = (specimen: Specimen): number =>
  rarityIndex(specimen.rarityId);
