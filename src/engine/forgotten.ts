import {
  FORGOTTEN_QUESTS, forgottenQuestById, forgottenQuestForFish,
  type ForgottenQuest,
} from "../data/forgottenQuests";
import { ZONES, fishById } from "../data/gameData";
import { gearById } from "../data/gear";
import { weatherAt } from "../data/world";
import { rareWeightFactor, up } from "./economy";
import type { GameState, PendingCatch } from "./types";

/* Mesin 4 Misi Forgotten (rancangan Andrian): syarat dihitung
   dari counter percobaan berjalan (secret.forgotten.counters)
   + data turunan yang sudah ada (koleksi codex, spesimen fisik
   di backpack). Klaim umpan mengonsumsi ikan serahan; gagal
   minigame ekstrem mengosongkan counter misi itu saja.
   Definisi yang disesuaikan ke game ini (ditulis juga di UI):
   - Kabut Tebal = cuaca Thick Fog (kabut).
   - Joran tingkat akhir = tier 13+ (Mirror Ocean Rod,
     Sky Gate Rod, Universe Core Rod); Ghostfin/Element Rod
     tidak ada di game ini.
   - Total Luck = level Scented Bait x faktor luck rarity
     atas saat ini; syarat Misi 4 di atas 500x.
   - Universal Core Pity Meter: +1 per tangkapan mendarat di
     Zona 16 selama Singularity Whale ada di backpack, maks
     100.
   - Buff luck aktif (Misi 1): faktor luck rarity atas di
     atas 1,05, atau buff masakan aktif, atau event aktif. */

export const FINAL_ROD_MIN_TIER = 13;
export const FINAL_ROD_NAMES =
  "Mirror Ocean Rod, Sky Gate Rod, or Universe Core Rod";
export const TOTAL_LUCK_TARGET = 500;

const counterKey = (questId: string, name: string): string =>
  `${questId}:${name}`;

export const forgottenCounter = (
  s: GameState, questId: string, name: string,
): number => s.secret.forgotten.counters[counterKey(questId, name)] ?? 0;

export function questCompleted(
  s: GameState, quest: ForgottenQuest,
): boolean {
  return s.secret.forgotten.completed.includes(quest.id) ||
    (s.collection[quest.fishId] ?? 0) > 0;
}

/* Pemain sudah pernah mencapai zona misi ini (Zona
   10/12/14/16)? Di menu Misi, sebelum zonanya tercapai
   gambar + nama ikan/NPC misi ditampilkan sebagai ???
   saja; sesudah sampai, gambar Forgotten yang benar
   ditampilkan. Pakai zona tertinggi yang PERNAH dibuka
   (highestZoneEver, sama kayak highestZoneReached di
   ux.ts) supaya Pindah Musim tidak menyembunyikannya
   lagi. */
export const questZoneReached = (
  s: GameState, quest: ForgottenQuest,
): boolean =>
  Math.max(s.unlockedZoneIds.length, s.highestZoneEver) >=
    quest.zoneNumber;

/* Terbuka di menu Misi kalau zonanya sudah pernah dicapai
   ATAU misinya sudah selesai/ikannya sudah punya (klaim
   tester/redeem bisa memberi ikan sebelum zonanya
   tercatat tercapai — yang sudah punya tidak disembunyikan
   jadi ???). Pemain biasa tetap ??? sampai zonanya. */
export const questRevealed = (
  s: GameState, quest: ForgottenQuest,
): boolean => questZoneReached(s, quest) || questCompleted(s, quest);

export function questUnlocked(
  s: GameState, quest: ForgottenQuest,
): boolean {
  if (quest.order <= 1) return true;
  const prev = FORGOTTEN_QUESTS.find((q) => q.order === quest.order - 1);
  return prev ? questCompleted(s, prev) : false;
}

export const totalLuck = (s: GameState): number =>
  up(s, "umpan") * rareWeightFactor(s);

export const luckBuffActive = (s: GameState): boolean =>
  rareWeightFactor(s) > 1.05 ||
  s.systems.cooking.buffs.some((b) => b.until > s.clockMs) ||
  (!!s.event.activeId && s.clockMs < s.event.activeUntil);

export const finalRodEquipped = (s: GameState): boolean =>
  (gearById(s.gear.equipped.joran)?.tier ?? 0) >= FINAL_ROD_MIN_TIER;

const heldCount = (s: GameState, fishId: string): number =>
  s.systems.inventory.filter((x) => x.fishId === fishId).length;

const fishName = (fishId: string): string =>
  fishById(fishId)?.name ?? fishId;

export type RequirementLine = {
  label: string;
  current: number;
  target: number;
  done: boolean;
  note?: string;
};

const line = (
  label: string, current: number, target: number, note?: string,
): RequirementLine => ({
  label, current: Math.min(current, target), target,
  done: current >= target, note,
});

function surrenderLines(
  s: GameState, quest: ForgottenQuest,
): RequirementLine[] {
  return quest.surrenderFishIds.map((fishId) => line(
    `Surrender 1 ${fishName(fishId)} from your backpack`,
    heldCount(s, fishId), 1,
    "Consumed when you claim the bait",
  ));
}

export function questRequirements(
  s: GameState, quest: ForgottenQuest,
): RequirementLine[] {
  const c = (name: string) => forgottenCounter(s, quest.id, name);
  switch (quest.id) {
    case "forgotten-1":
      return [
        line("Catch fish in Obsidian Lake without changing zone",
          c("zoneStreak"), 500,
          "Changing zone resets this count to 0"),
        ...surrenderLines(s, quest),
        line("Catch a fish with the Abyssal Quartz mutation",
          c("abyssalQuartz"), 1, "Only in Obsidian Lake"),
        line("Land consecutive casts with a luck buff active, no miss",
          c("luckStreak"), 10,
          "Manual casts only; a miss or escaped fish resets it"),
      ];
    case "forgotten-2": {
      const zone = ZONES.find((z) => z.id === quest.zoneId);
      const codex = zone
        ? zone.fish.filter((f) => (s.collection[f.id] ?? 0) > 0).length
        : 0;
      return [
        line("Complete the Eternal Mist Archipelago Codex (Common to Lost)",
          codex, zone?.fish.length ?? 9, "Including Mistborn Kraken"),
        ...surrenderLines(s, quest),
        line("Catch fish while Thick Fog is active in Zone 12",
          c("mist"), 250),
        line("Catch a fish with the Temporal Brass mutation",
          c("temporalBrass"), 1, "Only in Eternal Mist Archipelago"),
        line("Land consecutive casts with a final-tier rod",
          c("finalRodStreak"), 100, FINAL_ROD_NAMES),
      ];
    }
    case "forgotten-3":
      return [
        ...surrenderLines(s, quest),
        line("Catch Mirror Ocean fish with Galaxy or Prismatic Mirror mutation",
          c("mutatedTotal"), 1000,
          `Galaxy ${c("galaxy")} • Prismatic Mirror ${c("prismaticMirror")} (at least 1 of each)`),
        line("Galaxy mutation fish", c("galaxy"), 1),
        line("Prismatic Mirror mutation fish", c("prismaticMirror"), 1),
        line("Hold a Reflection Goddess in your backpack",
          heldCount(s, "reflection-goddess"), 1, "Not consumed"),
        line("Hold a Prism Leviathan in your backpack",
          heldCount(s, "forgotten-samudra-cermin"), 1, "Not consumed"),
        line("Perfect Sweet-Spot Reels in a row on big fish",
          c("perfectStreak"), 3,
          "A non-perfect reel, skip, or escape resets it"),
      ];
    case "forgotten-4": {
      const codexZones = ZONES.slice(0, 15);
      const codexTotal = codexZones.reduce((n, z) => n + z.fish.length, 0);
      const codex = codexZones.reduce(
        (n, z) => n + z.fish.filter(
          (f) => (s.collection[f.id] ?? 0) > 0).length, 0);
      const lostZones = ZONES.slice(9, 15);
      const lost = lostZones.filter((z) => z.fish.some(
        (f) => f.rarityId === "iconic" &&
          (s.collection[f.id] ?? 0) > 0)).length;
      return [
        ...surrenderLines(s, quest),
        line("Complete the Codex of Zones 1-15", codex, codexTotal),
        line("Own every Lost fish from Zones 10-15", lost, 6),
        line("Catch fish in Universal Ocean Core above 500x Total Luck",
          c("luckCatches"), 2500,
          `Total Luck now ${Math.floor(totalLuck(s))}x ` +
          `(Scented Bait Lv${up(s, "umpan")} x luck factor)`),
        line("Catch a fish with the Event Horizon mutation",
          c("eventHorizon"), 1, "Only in Universal Ocean Core"),
        line("Hold a Singularity Whale in your backpack",
          heldCount(s, "forgotten-inti-samudra-semesta"), 1,
          "Not consumed"),
        line("Universal Core Pity Meter", c("pity"), 100,
          "+1 per Zone 16 catch while Singularity Whale is held"),
      ];
    }
  }
}

export const questReady = (s: GameState, quest: ForgottenQuest): boolean =>
  questUnlocked(s, quest) &&
  questRequirements(s, quest).every((r) => r.done);

/* Klaim Umpan Khusus dari NPC: ikan serahan dikonsumsi
   (spesimen bernilai dasar terendah dulu, yang terbaik
   dipertahankan), satu umpan terpasang saja. */
export function claimForgottenBait(
  s: GameState, questId: string,
): { state: GameState; ok: boolean; message: string } {
  const quest = forgottenQuestById(questId);
  if (!quest) return { state: s, ok: false, message: "Unknown quest." };
  if (s.secret.forgotten.baitQuestId) {
    const armed = forgottenQuestById(s.secret.forgotten.baitQuestId);
    return {
      state: s, ok: false,
      message: `${armed?.baitName ?? "A special bait"} is already armed. ` +
        "Use it before claiming another.",
    };
  }
  if (!questUnlocked(s, quest)) {
    return {
      state: s, ok: false,
      message: `Complete the previous Forgotten mission first.`,
    };
  }
  const missing = questRequirements(s, quest).filter((r) => !r.done);
  if (missing.length > 0) {
    return {
      state: s, ok: false,
      message: `${quest.npcName} shakes their head: ` +
        `${missing[0]?.label} (${missing[0]?.current}/${missing[0]?.target}).`,
    };
  }
  let inventory = [...s.systems.inventory];
  for (const fishId of quest.surrenderFishIds) {
    const candidates = inventory
      .filter((x) => x.fishId === fishId)
      .sort((a, b) => a.baseValue - b.baseValue);
    const victim = candidates[0];
    if (!victim) {
      return {
        state: s, ok: false,
        message: `You need a ${fishName(fishId)} in your backpack to surrender.`,
      };
    }
    inventory = inventory.filter((x) => x.uid !== victim.uid);
  }
  return {
    ok: true,
    message: `${quest.npcName} gives you the ${quest.baitName}. ` +
      `Your next manual cast in ${quest.zoneName} is the decisive one: ` +
      `land the extreme reel or the bait is destroyed and the whole ` +
      `mission resets.`,
    state: {
      ...s,
      systems: { ...s.systems, inventory },
      secret: {
        ...s.secret,
        forgotten: { ...s.secret.forgotten, baitQuestId: quest.id },
      },
    },
  };
}

function withCounters(
  s: GameState, updates: Record<string, number>,
): GameState {
  if (Object.keys(updates).length === 0) return s;
  return {
    ...s,
    secret: {
      ...s.secret,
      forgotten: {
        ...s.secret.forgotten,
        counters: { ...s.secret.forgotten.counters, ...updates },
      },
    },
  };
}

export function resetForgottenQuest(
  s: GameState, questId: string,
): GameState {
  const counters = { ...s.secret.forgotten.counters };
  for (const key of Object.keys(counters)) {
    if (key.startsWith(`${questId}:`)) delete counters[key];
  }
  return {
    ...s,
    secret: {
      ...s.secret,
      forgotten: {
        ...s.secret.forgotten,
        counters,
        baitQuestId: s.secret.forgotten.baitQuestId === questId
          ? null : s.secret.forgotten.baitQuestId,
      },
    },
  };
}

export function completeForgottenQuest(
  s: GameState, questId: string,
): GameState {
  const reset = resetForgottenQuest(s, questId);
  const completed = reset.secret.forgotten.completed.includes(questId)
    ? reset.secret.forgotten.completed
    : [...reset.secret.forgotten.completed, questId];
  return {
    ...reset,
    secret: {
      ...reset.secret,
      forgotten: { ...reset.secret.forgotten, completed },
    },
  };
}

/* Pindah zona memutus rentetan 500 Misi 1. */
export function forgottenAfterTravel(
  s: GameState, fromZoneId: string, toZoneId: string,
): GameState {
  if (fromZoneId === toZoneId) return s;
  return withCounters(s, { [counterKey("forgotten-1", "zoneStreak")]: 0 });
}

/* Satu tangkapan mendarat (manual/auto/skip) menggerakkan
   counter misi yang sudah terbuka. biteGrade hanya ada di
   lemparan manual; rentetan luck Misi 1 hanya manual. */
export function trackForgottenCatch(
  s: GameState, data: PendingCatch,
  opts: { source: "manual" | "auto"; biteGrade?: string | null },
): GameState {
  if (data.forgottenQuestId) return s;
  const updates: Record<string, number> = {};
  const get = (questId: string, name: string) =>
    updates[counterKey(questId, name)] ??
    forgottenCounter(s, questId, name);
  const set = (questId: string, name: string, value: number) => {
    updates[counterKey(questId, name)] = value;
  };
  const unlocked = (order: number) => {
    const q = FORGOTTEN_QUESTS.find((x) => x.order === order);
    return q ? questUnlocked(s, q) : false;
  };

  if (unlocked(1)) {
    if (data.zoneId === "danau-obsidian") {
      set("forgotten-1", "zoneStreak",
        get("forgotten-1", "zoneStreak") + 1);
      if (data.mutationId === "abyssal-quartz") {
        set("forgotten-1", "abyssalQuartz",
          get("forgotten-1", "abyssalQuartz") + 1);
      }
    }
    if (opts.source === "manual") {
      const goodBite = opts.biteGrade === "bagus" ||
        opts.biteGrade === "sempurna";
      set("forgotten-1", "luckStreak",
        luckBuffActive(s) && goodBite
          ? get("forgotten-1", "luckStreak") + 1 : 0);
    }
  }
  if (unlocked(2)) {
    if (data.zoneId === "kepulauan-kabut-abadi") {
      if (weatherAt(s.clockMs) === "kabut") {
        set("forgotten-2", "mist", get("forgotten-2", "mist") + 1);
      }
      if (data.mutationId === "temporal-brass") {
        set("forgotten-2", "temporalBrass",
          get("forgotten-2", "temporalBrass") + 1);
      }
    }
    set("forgotten-2", "finalRodStreak",
      finalRodEquipped(s)
        ? get("forgotten-2", "finalRodStreak") + 1 : 0);
  }
  if (unlocked(3) && data.zoneId === "samudra-cermin") {
    if (data.mutationId === "galaxy" ||
        data.mutationId === "prismatic-mirror") {
      set("forgotten-3", "mutatedTotal",
        get("forgotten-3", "mutatedTotal") + 1);
      const name = data.mutationId === "galaxy"
        ? "galaxy" : "prismaticMirror";
      set("forgotten-3", name, get("forgotten-3", name) + 1);
    }
  }
  if (unlocked(4) && data.zoneId === "inti-samudra-semesta") {
    if (totalLuck(s) > TOTAL_LUCK_TARGET) {
      set("forgotten-4", "luckCatches",
        get("forgotten-4", "luckCatches") + 1);
    }
    if (data.mutationId === "event-horizon") {
      set("forgotten-4", "eventHorizon",
        get("forgotten-4", "eventHorizon") + 1);
    }
    if (heldCount(s, "forgotten-inti-samudra-semesta") > 0) {
      set("forgotten-4", "pity",
        Math.min(100, get("forgotten-4", "pity") + 1));
    }
  }
  return withCounters(s, updates);
}

/* Rentetan Perfect Reel Misi 3: hanya reel ikan besar manual. */
export function trackPerfectReel(
  s: GameState, perfect: boolean,
): GameState {
  const q3 = FORGOTTEN_QUESTS[2];
  if (!q3 || !questUnlocked(s, q3)) return s;
  return withCounters(s, {
    [counterKey("forgotten-3", "perfectStreak")]: perfect
      ? forgottenCounter(s, "forgotten-3", "perfectStreak") + 1 : 0,
  });
}

/* Kompatibel dengan UI Koleksi lama. */
export function secretProgress(s: GameState, secretId: string): {
  current: number; target: number; ready: boolean; caught: boolean;
  lines: string[];
} {
  const quest = forgottenQuestForFish(secretId);
  const caught = (s.collection[secretId] ?? 0) > 0;
  if (!quest) {
    return { current: 0, target: 1, ready: false, caught, lines: [] };
  }
  const reqs = questRequirements(s, quest);
  return {
    current: reqs.reduce((n, r) => n + r.current, 0),
    target: reqs.reduce((n, r) => n + r.target, 0),
    ready: questReady(s, quest),
    caught,
    lines: reqs.map((r) => `${r.label}: ${r.current}/${r.target}`),
  };
}
