/* Misi data-driven: syaratnya metrik + target, dievaluasi fungsi
   murni di engine/economy.ts. Deskripsi memakai angka penuh supaya
   tetap benar di mode singkatan maupun notasi ilmiah. Jumlah permata
   tiap misi ada di data/balance.ts (LIVE.achievementGems). */

import { G7, LIVE } from "./balance";

export type AchievementMetric =
  | "catches" | "casts" | "crits"
  | "lifetimeEarned"
  | "generatorTotal" | "milestoneMax" | "synergyActive"
  | "unlockedZones"
  | "mythicCount" | "species" | "ilahi" | "kosmik" | "iconic"
  | "mutations" | "mutationAlbino" | "mutationEmas"
  | "mutationKristal" | "mutationRaksasa" | "biggestWeight"
  | "goldenCaught" | "reelWins" | "perfect"
  | "prestigeCount" | "pelayaranCount"
  | "bossWins" | "bossDistinct" | "gearAltOwned"
  | "eventChoices" | "dailyMissions" | "storyRead";

export type Achievement = {
  id: string;
  name: string;
  desc: string;
  gems: number;
  metric: AchievementMetric;
  target: number;
  category: string;
};

const ACHIEVEMENT_DEFS: readonly Omit<Achievement, "category">[] = [
  { id: "catch10", name: "Beginner Angler", desc: "Catch 10 fish", gems: 0, metric: "catches", target: 10 },
  { id: "catch100", name: "Seasoned Hands", desc: "Catch 100 fish", gems: 0, metric: "catches", target: 100 },
  { id: "catch1000", name: "King of the Dock", desc: "Catch 1,000 fish", gems: 0, metric: "catches", target: 1000 },
  { id: "catch10000", name: "Living Legend", desc: "Catch 10,000 fish", gems: 0, metric: "catches", target: 10000 },
  { id: "earn10k", name: "Bulging Wallet", desc: "Earn 10,000 coins in total", gems: 0, metric: "lifetimeEarned", target: 10000 },
  { id: "earn1m", name: "Pond Millionaire", desc: "Earn 1,000,000 coins in total", gems: 0, metric: "lifetimeEarned", target: 1000000 },
  { id: "earn100m", name: "Ocean Sultan", desc: "Earn 100,000,000 coins in total", gems: 0, metric: "lifetimeEarned", target: 100000000 },
  { id: "earn10b", name: "Fish Economy Ruler", desc: "Earn 10,000,000,000 coins in total", gems: 0, metric: "lifetimeEarned", target: 10000000000 },
  { id: "gen10", name: "Got a Team", desc: "Own 10 crew members", gems: 0, metric: "generatorTotal", target: 10 },
  { id: "gen50", name: "Fishing Company", desc: "Own 50 crew members", gems: 0, metric: "generatorTotal", target: 50 },
  { id: "gen150", name: "Sea Empire", desc: "Own 150 crew members", gems: 0, metric: "generatorTotal", target: 150 },
  { id: "zone3", name: "Explorer", desc: "Unlock Zone 3 (Mist Lake)", gems: 0, metric: "unlockedZones", target: 3 },
  { id: "zone6", name: "Trench Diver", desc: "Unlock Zone 6 (Deep Sea)", gems: 0, metric: "unlockedZones", target: 6 },
  { id: "zone8", name: "Reaching the Starlight Ocean", desc: "Unlock Zone 8 (Starlight Ocean)", gems: 0, metric: "unlockedZones", target: 8 },
  { id: "mythic1", name: "Mythic Touch", desc: "Catch 1 Mythic fish", gems: 0, metric: "mythicCount", target: 1 },
  { id: "mythic10", name: "Mythic Hunter", desc: "Catch 10 Mythic fish", gems: 0, metric: "mythicCount", target: 10 },
  { id: "golden1", name: "Golden Reflexes", desc: "Catch 1 passing Golden Fish", gems: 0, metric: "goldenCaught", target: 1 },
  { id: "prestige1", name: "New Season", desc: "Do your first Season Shift", gems: 0, metric: "prestigeCount", target: 1 },
  { id: "prestige3", name: "Eternal", desc: "Season Shift 3 times", gems: 0, metric: "prestigeCount", target: 3 },
];


/* 41 achievement Giliran 7 (total 60 bersama 19 lama). Kategori
   bervariasi perilaku: bukan sekadar tangga angka yang sama —
   koleksi, mutasi per jenis, rekor, minigame sempurna, bos per
   zona, peralatan, event, misi harian, cerita, dan prestige. */
const NEW_ACHIEVEMENT_DEFS: readonly Achievement[] = [
  { id: "catch50000", name: "One-Person Fleet", desc: "Catch 50,000 fish", gems: 0, metric: "catches", target: 50000, category: "Catches" },
  { id: "casts20000", name: "Steel Arm", desc: "Cast your bait 20,000 times", gems: 0, metric: "casts", target: 20000, category: "Catches" },
  { id: "crit1000", name: "A Thousand Bursts", desc: "Land 1,000 critical catches", gems: 0, metric: "crits", target: 1000, category: "Catches" },
  { id: "species25", name: "Album Filling Up", desc: "Own 25 species in your collection", gems: 0, metric: "species", target: 25, category: "Collection" },
  { id: "species50", name: "Half the Ocean", desc: "Own 50 species in your collection", gems: 0, metric: "species", target: 50, category: "Collection" },
  { id: "species80", name: "Almost Complete", desc: "Own 80 species in your collection", gems: 0, metric: "species", target: 80, category: "Collection" },
  { id: "species100", name: "One Hundred Perfect Fish", desc: "Collect 100 fish species in your collection", gems: 0, metric: "species", target: 100, category: "Collection" },
  { id: "ilahi1", name: "Divine Touch", desc: "Catch your first Divine fish (from Zone 10)", gems: 0, metric: "ilahi", target: 1, category: "Collection" },
  { id: "kosmik1", name: "Secret Touch", desc: "Catch your first Secret fish (Zone 10-16)", gems: 0, metric: "kosmik", target: 1, category: "Collection" },
  { id: "iconic1", name: "Lost Touch", desc: "Catch your first Lost fish (Zones 10–16)", gems: 0, metric: "iconic", target: 1, category: "Collection" },
  { id: "mutasi10", name: "Strange Hunter", desc: "Catch 10 mutated fish", gems: 0, metric: "mutations", target: 10, category: "Mutations & Records" },
  { id: "mutasi100", name: "Mutation Collector", desc: "Catch 100 mutated fish", gems: 0, metric: "mutations", target: 100, category: "Mutations & Records" },
  { id: "albino1", name: "Pale White", desc: "Catch your first Albino mutation", gems: 0, metric: "mutationAlbino", target: 1, category: "Mutations & Records" },
  { id: "emasMutasi1", name: "Golden Scales", desc: "Catch your first Gold mutation", gems: 0, metric: "mutationEmas", target: 1, category: "Mutations & Records" },
  { id: "kristal1", name: "See-Through", desc: "Catch your first Crystal mutation", gems: 0, metric: "mutationKristal", target: 1, category: "Mutations & Records" },
  { id: "raksasa1", name: "The Giant Wakes", desc: "Catch your first Giant mutation", gems: 0, metric: "mutationRaksasa", target: 1, category: "Mutations & Records" },
  { id: "rekor100", name: "One Hundred Kilos", desc: "Hold a species record weighing 100 kg", gems: 0, metric: "biggestWeight", target: 100, category: "Mutations & Records" },
  { id: "rekor1000", name: "One Ton", desc: "Hold a species record weighing 1,000 kg", gems: 0, metric: "biggestWeight", target: 1000, category: "Mutations & Records" },
  { id: "zone12", name: "Last Mist Archipelago", desc: "Unlock Zone 12 (Eternal Mist Archipelago)", gems: 0, metric: "unlockedZones", target: 12, category: "Zones & Crew" },
  { id: "zone16", name: "Reaching the Core of the Universe", desc: "Unlock Zone 16 (Universal Ocean Core)", gems: 0, metric: "unlockedZones", target: 16, category: "Zones & Crew" },
  { id: "gen500", name: "Angler City", desc: "Own 500 crew members at once", gems: 0, metric: "generatorTotal", target: 500, category: "Zones & Crew" },
  { id: "milestone200", name: "Two Hundred of a Kind", desc: "Own 200 of a single crew type", gems: 0, metric: "milestoneMax", target: 200, category: "Zones & Crew" },
  { id: "sinergi3", name: "Three Synergies Lit", desc: "Activate 3 crew synergies at once", gems: 0, metric: "synergyActive", target: 3, category: "Zones & Crew" },
  { id: "reel100", name: "Big Fish Conqueror", desc: "Win 100 reel-in minigames", gems: 0, metric: "reelWins", target: 100, category: "Minigame & Bosses" },
  { id: "perfect25", name: "No Red Zone", desc: "Land 25 perfect catches", gems: 0, metric: "perfect", target: 25, category: "Minigame & Bosses" },
  { id: "bos1", name: "First Boss Down", desc: "Defeat your first zone boss", gems: 0, metric: "bossWins", target: 1, category: "Minigame & Bosses" },
  { id: "bos8", name: "Eight Gates", desc: "Defeat bosses in 8 different zones", gems: 0, metric: "bossDistinct", target: 8, category: "Minigame & Bosses" },
  { id: "bos16", name: "All Bosses Down", desc: "Defeat bosses in 16 different zones", gems: 0, metric: "bossDistinct", target: 16, category: "Minigame & Bosses" },
  { id: "gear3", name: "Getting Dressed Up", desc: "Own 3 alternative gear options", gems: 0, metric: "gearAltOwned", target: 3, category: "Systems" },
  { id: "gear12", name: "Full Gear Closet", desc: "Own all 12 alternative gear options", gems: 0, metric: "gearAltOwned", target: 12, category: "Systems" },
  { id: "event5", name: "Decision Maker", desc: "Choose an answer in 5 random events", gems: 0, metric: "eventChoices", target: 5, category: "Systems" },
  { id: "harian20", name: "Dock Routine", desc: "Complete 20 daily missions", gems: 0, metric: "dailyMissions", target: 20, category: "Systems" },
  { id: "cerita8", name: "Map Reader", desc: "Read 8 zone stories", gems: 0, metric: "storyRead", target: 8, category: "Systems" },
  { id: "cerita16", name: "Every Map Page", desc: "Read 16 zone stories", gems: 0, metric: "storyRead", target: 16, category: "Systems" },
  { id: "prestige10", name: "Ten Seasons", desc: "Season Shift 10 times", gems: 0, metric: "prestigeCount", target: 10, category: "Prestige" },
  { id: "pelayaran1", name: "First Pearl", desc: "Complete your first Voyage", gems: 0, metric: "pelayaranCount", target: 1, category: "Prestige" },
  { id: "pelayaran2", name: "Sailed Twice", desc: "Complete your second Voyage", gems: 0, metric: "pelayaranCount", target: 2, category: "Prestige" },
  { id: "golden50", name: "Eternal Golden Reflexes", desc: "Catch 50 Golden Fish", gems: 0, metric: "goldenCaught", target: 50, category: "Catches" },
  { id: "mythic100", name: "One Hundred Mythics", desc: "Catch 100 Mythic fish", gems: 0, metric: "mythicCount", target: 100, category: "Collection" },
  { id: "earnSp", name: "First Septillion", desc: "Earn 1,000,000,000,000,000,000,000,000 coins in total (1 Sp)", gems: 0, metric: "lifetimeEarned", target: 1e24, category: "Catches" },
  { id: "earnNo", name: "First Nonillion", desc: "Earn 1 No coins in your lifetime", gems: 0, metric: "lifetimeEarned", target: 1e30, category: "Catches" },
  { id: "earnDc", name: "First Decillion", desc: "Earn 1 Dc coins in your lifetime", gems: 0, metric: "lifetimeEarned", target: 1e33, category: "Catches" },
];

const OLD_CATEGORY: Record<string, string> = {
  catches: "Catches", lifetimeEarned: "Catches",
  generatorTotal: "Zones & Crew", unlockedZones: "Zones & Crew",
  mythicCount: "Collection", goldenCaught: "Catches",
  prestigeCount: "Prestige",
};

/* Permata diambil dari balance.ts supaya satu sumber angka:
   19 lama dari LIVE, 42 berikutnya dari G7 (total 61
   achievement, termasuk Sentuhan Iconic). */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...ACHIEVEMENT_DEFS.map((a) => ({
    ...a,
    category: OLD_CATEGORY[a.metric] ?? "Catches",
    gems: LIVE.achievementGems[a.id as keyof typeof LIVE.achievementGems] ?? a.gems,
  })),
  ...NEW_ACHIEVEMENT_DEFS.map((a) => ({
    ...a,
    gems: G7.achievementGems[a.id as keyof typeof G7.achievementGems] ?? a.gems,
  })),
];
