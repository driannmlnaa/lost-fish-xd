/* Game content data: every fish and zone has a permanent ID.
   IDs never change even when display names/order do, because
   IDs are what player saves store (the 1 Jan 2027 English
   fish list reuses the old slot IDs, Lost keeps
   "forgotten-<zone>", Forgotten keeps its four old IDs).
   Economy numbers come from data/balance.ts.

   Collection: 130 fish = 126 zone fish (Zone 1-9 have 7,
   Zone 10-16 have 9; rarity order Common, Rare, Epic,
   Legendary, Mythic, Secret, Divine, Lost) + 4 Forgotten
   outside the RNG pool, caught by guaranteed cast. */

import { LIVE, V1 } from "./balance";

export type RarityId =
  | "biasa" | "langka" | "epik" | "legendaris" | "mitos" | "kosmik" | "ilahi"
  | "iconic";

export type Rarity = {
  id: RarityId;
  name: string;
  symbol: string;
  base: number;
  /* Rentang base chance per ikan tingkat ini: "1 in X" dengan X
     di antara kedua angka ini (angka persis per ikan dari
     zoneFishChances di balance.ts). */
  chanceOneIn: readonly [number, number];
  color: string;
  /* Zona minimum (1-based) rarity ini bisa muncul. */
  zoneGate: number;
};

const RARITY_PRESENTATION: Record<RarityId, { name: string; symbol: string; color: string }> = {
  biasa: { name: "Common", symbol: "●", color: "#a8cfd6" },
  langka: { name: "Rare", symbol: "◆", color: "#4cc9f0" },
  epik: { name: "Epic", symbol: "✦", color: "#b388ff" },
  legendaris: { name: "Legendary", symbol: "★", color: "#ffc93c" },
  mitos: { name: "Mythic", symbol: "☾", color: "#ff5d8f" },
  /* Secret (dulu Kosmik): abu campur hijau sage. ID
     internal tetap "kosmik" demi save lama. */
  kosmik: { name: "Secret", symbol: "✧", color: "#93b89b" },
  ilahi: { name: "Divine", symbol: "☀", color: "#ffe9a8" },
  /* Tingkat ke-8 di atas Kosmik: Lost, tujuh ikan ikonik
     berbeda di zona 10-16 (Obsidian Leviathan sampai
     Singularity Whale, ikon SVG sendiri-sendiri di
     FishShape). Warna rarity-nya kuning menyala; kartu
     Koleksi menggradasikannya ke hitam pekat. */
  iconic: { name: "Lost", symbol: "♛", color: "#ffd60a" },
};

export const RARITIES: readonly Rarity[] = V1.rarities.map((r, i) => ({
  id: r.id,
  name: RARITY_PRESENTATION[r.id].name,
  symbol: RARITY_PRESENTATION[r.id].symbol,
  base: r.base,
  chanceOneIn: r.chanceOneIn,
  color: RARITY_PRESENTATION[r.id].color,
  zoneGate: V1.rarityZoneGate[i] ?? 1,
}));

export const rarityById = (id: RarityId): Rarity =>
  RARITIES.find((r) => r.id === id) ?? RARITIES[0]!;

export const rarityIndex = (id: RarityId): number =>
  Math.max(0, RARITIES.findIndex((r) => r.id === id));

/* Mutasi (Giliran 6): angka peluang/pengali mutasi umum dari
   V1.mutations di balance.ts; file ini hanya nama/simbol/warna
   tampil. Satu mutasi per ikan, tidak menumpuk. Mutasi quest
   Forgotten (Abyssal Quartz, Temporal Brass, Galaxy,
   Prismatic Mirror, Event Horizon) hanya muncul di zona
   quest-nya dan di-roll terpisah di engine/actions.ts, tidak
   masuk kolam mutasi umum. */
export type MutationId =
  | "albino" | "emas" | "kristal" | "raksasa"
  | "abyssal-quartz" | "temporal-brass" | "galaxy"
  | "prismatic-mirror" | "event-horizon";

export type Mutation = {
  id: MutationId;
  name: string;
  symbol: string;
  color: string;
  desc: string;
  chance: number;
  valueMult: number;
  weightMult: number;
};

const MUTATION_PRESENTATION: Record<MutationId, { name: string; symbol: string; color: string; desc: string }> = {
  albino: { name: "Albino", symbol: "○", color: "#f8f9fa", desc: "Pale white with soft pink eyes." },
  emas: { name: "Gold", symbol: "✪", color: "#ffd700", desc: "Its scales glitter like a bar of solid gold." },
  kristal: { name: "Crystal", symbol: "◇", color: "#a5f3fc", desc: "Its body lets light through, faceted like a gemstone." },
  raksasa: { name: "Giant", symbol: "⬢", color: "#ff9e6d", desc: "Far bigger than its species. Three times the weight." },
  "abyssal-quartz": { name: "Abyssal Quartz", symbol: "◆", color: "#c77dff", desc: "Forgotten quest mutation of Obsidian Lake (Zone 10): violet quartz grows through black glass scales." },
  "temporal-brass": { name: "Temporal Brass", symbol: "◷", color: "#e0aa3e", desc: "Forgotten quest mutation of Eternal Mist Archipelago (Zone 12): brass rings tick inside its body, out of step with time." },
  galaxy: { name: "Galaxy", symbol: "✦", color: "#7b2cbf", desc: "Forgotten quest mutation of Mirror Ocean (Zone 14): a whole galaxy turns across its mirrored scales." },
  "prismatic-mirror": { name: "Prismatic Mirror", symbol: "◇", color: "#ff8fab", desc: "Forgotten quest mutation of Mirror Ocean (Zone 14): rainbow light splits and rejoins on every scale." },
  "event-horizon": { name: "Event Horizon", symbol: "◉", color: "#4361ee", desc: "Forgotten quest mutation of Universal Ocean Core (Zone 16): a black gravity vortex rings its body." },
};

/* Mutasi umum (semua zona), urutan sama dengan V1.mutations. */
export const BASE_MUTATIONS: readonly Mutation[] = V1.mutations.map((m) => ({
  id: m.id,
  name: MUTATION_PRESENTATION[m.id].name,
  symbol: MUTATION_PRESENTATION[m.id].symbol,
  color: MUTATION_PRESENTATION[m.id].color,
  desc: MUTATION_PRESENTATION[m.id].desc,
  chance: m.chance,
  valueMult: m.valueMult,
  weightMult: m.weightMult,
}));

/* Mutasi quest Forgotten per zona quest. chance = peluang
   dasar per tangkapan mendarat di zona itu (faktor mutasi
   eksternal ikut mengali, dibatasi di engine). */
export const QUEST_MUTATIONS: readonly (Mutation & { zoneId: string })[] = [
  { id: "abyssal-quartz", zoneId: "danau-obsidian", chance: 0.01, valueMult: 18, weightMult: 1.4,
    ...MUTATION_PRESENTATION["abyssal-quartz"] },
  { id: "temporal-brass", zoneId: "kepulauan-kabut-abadi", chance: 0.01, valueMult: 20, weightMult: 1.5,
    ...MUTATION_PRESENTATION["temporal-brass"] },
  { id: "galaxy", zoneId: "samudra-cermin", chance: 0.08, valueMult: 8, weightMult: 1.3,
    ...MUTATION_PRESENTATION.galaxy },
  { id: "prismatic-mirror", zoneId: "samudra-cermin", chance: 0.04, valueMult: 16, weightMult: 1.4,
    ...MUTATION_PRESENTATION["prismatic-mirror"] },
  { id: "event-horizon", zoneId: "inti-samudra-semesta", chance: 0.008, valueMult: 30, weightMult: 1.8,
    ...MUTATION_PRESENTATION["event-horizon"] },
];

export const MUTATIONS: readonly Mutation[] = [
  ...BASE_MUTATIONS, ...QUEST_MUTATIONS,
];

export const mutationById = (id: MutationId): Mutation =>
  MUTATIONS.find((m) => m.id === id) ?? MUTATIONS[0]!;

/* Siluet ikan per spesies (bentuk digambar components/FishShape).
   Giliran 9: 20 siluet dasar — 10 lama + berkumis/belut/pari/
   hiu/torpedo/kuda-laut/tentakel/kapak/layar/mahkota. Ini
   murni presentasi: ID ikan/zona dan save tidak berubah. */
export type FishShapeId =
  | "standar" | "panjang" | "bulat" | "sirip-besar" | "ekor-panjang"
  | "bertanduk" | "pipih" | "segitiga" | "berduri" | "bercahaya"
  | "berkumis" | "belut" | "pari" | "hiu" | "torpedo"
  | "kuda-laut" | "tentakel" | "kapak" | "layar" | "mahkota";

export type FishSpecies = {
  id: string;
  name: string;
  desc: string;
  color: string;
  rarityId: RarityId;
  shape: FishShapeId;
  /* Faktor ukuran spesies terhadap basis panjang rarity-nya. */
  sizeFactor: number;
  /* Ikan keenam = penghuni khas zona. */
  sixth?: boolean;
  /* Ikan Forgotten: tidak masuk bobot biasa; petunjuk syarat
     berlapisnya tampil di Koleksi dan lemparan penjaminnya
     diatur engine. Kartunya hitam-abu di Koleksi. */
  secret?: { clue: string; zoneNumber: number; zoneName: string };
};

export type ZoneMechanicId =
  | "gema" | "pantulan" | "angin-awan" | "jejak-kabut"
  | "surya" | "cermin" | "gerbang" | "inti";

export type Zone = {
  id: string;
  name: string;
  desc: string;
  mult: number;
  cost: number;
  sky: [string, string];
  water: [string, string];
  hill: string;
  sun: string;
  fish: FishSpecies[];
  mechanic?: { id: ZoneMechanicId; name: string; desc: string };
  /* Cerita pendek zona: terbuka saat zona dibuka, bisa dibaca
     ulang di Peta, tidak menghalangi gameplay. */
  story: { title: string; npc: string; body: string };
  /* Bos zona: ditantang manual dari Peta/layar mancing. */
  boss: { name: string; desc: string; color: string; shape: FishShapeId };
};

const fish = (
  id: string,
  name: string,
  desc: string,
  color: string,
  rarityId: RarityId,
  shape: FishShapeId,
  sizeFactor: number,
  sixth = false,
): FishSpecies => ({ id, name, desc, color, rarityId, shape, sizeFactor, sixth });

const zoneEcon = (index: number): { mult: number; cost: number } => {
  const z = index < LIVE.zones.length
    ? LIVE.zones[index]
    : V1.zones9to16[index - LIVE.zones.length];
  const fallback = LIVE.zones[0];
  return { mult: z?.mult ?? fallback.mult, cost: z?.cost ?? fallback.cost };
};

/* Definisi zona dengan 6 ikan aslinya (5 slot + ikan keenam
   khas). Ikan Kosmik (zona 1-14) dan Lost Iconic (zona
   10-16) ditambahkan di bawah, jadi ZONES final berisi 7-8
   ikan per zona. */
const ZONE_DEFS: readonly Zone[] = [
  {
    id: "kolam-desa", name: "Village Pond", desc: "Where every legendary angler starts out.", ...zoneEcon(0),
    sky: ["#7dd3fc", "#e0f7fa"], water: ["#0e7490", "#083344"], hill: "#2f855a", sun: "#fde68a",
    fish: [
      fish("lele-kampung", "Meadow Catfish", "Long whiskers, simple tastes: it bites any bait you offer.", "#8a7f72", "biasa", "berkumis", 0.9),
      fish("nila-ceria", "Barnacle Perch", "Its rough scales look crusted with tiny pond barnacles.", "#a3a380", "biasa", "standar", 0.8),
      fish("gurame-sultan", "Duckweed Loach", "It threads through duckweed like a green ribbon come alive.", "#7fb069", "biasa", "belut", 0.7),
      fish("koi-emas", "Homestead Carp", "The pond's oldest resident, fat and entirely unbothered.", "#c97b4a", "biasa", "bulat", 1.0),
      fish("naga-kolam", "Reed Minnow", "It darts between the reeds faster than your eye can follow.", "#90e0ef", "langka", "torpedo", 0.6),
      fish("sepat-pelangi-kolam", "Sunlit Tilapia", "It schools in the warm shallows, flashing gold at noon.", "#f2a65a", "langka", "standar", 0.85),
      fish("kosmik-kolam-desa", "Regal Gourami", "It drifts slowly, convinced the whole pond belongs to it.", "#b388ff", "epik", "bulat", 1.15, true),
    ],
    story: { title: "Grandpa's First Note", npc: "Pak Darma, dock keeper", body: "Grandpa left a bamboo rod and a map drawn on the back of a calendar. He said the village pond was only the first page; even the most patient fish eventually wonders about the next one." },
    boss: { name: "Old Pond Dragon", desc: "Guardian of the pond since your great-grandfather's time; its horns are mossy.", color: "#b388ff", shape: "bulat" },
  },
  {
    id: "sungai-jernih", name: "Clear River", desc: "Fast currents, quick fish, coins flowing downstream.", ...zoneEcon(1),
    sky: ["#38bdf8", "#fef9c3"], water: ["#0891b2", "#164e63"], hill: "#15803d", sun: "#fef08a",
    fish: [
      fish("wader-kilat", "Brook Darter", "Small, quick, and always first to inspect a new bait.", "#94a3b8", "biasa", "torpedo", 0.6),
      fish("ikan-mas-sungai", "Crystal Minnow", "Nearly transparent, with a spine like a thread of glass.", "#caf0f8", "biasa", "segitiga", 0.6),
      fish("baung-perak", "Current Wraith", "You never see it arrive; the line just suddenly tightens.", "#06b6d4", "biasa", "ekor-panjang", 0.9),
      fish("arwana-sungai", "Pebble Chub", "Mottled like river stones, it hides in plain sight.", "#a8a29e", "langka", "bulat", 0.85),
      fish("siluman-arus", "Silver Mystus", "Its silver whiskers tremble whenever bait drifts near.", "#cbd5e1", "langka", "berkumis", 1.1),
      fish("belanak-arus-jernih", "Rapid Trout", "Muscular from fighting the current under the bamboo bridge.", "#fb923c", "epik", "torpedo", 1.0),
      fish("kosmik-sungai-jernih", "River Arowana", "It leaps at dusk just to show off its crimson scales.", "#f43f5e", "legendaris", "layar", 1.2, true),
    ],
    story: { title: "The Current That Remembers", npc: "Sari, coffee courier", body: "This river remembers every bait that ever passed. Sari says its fish do not chase the fastest bait, only the angler who does not panic when the current pulls." },
    boss: { name: "Mother Current Wraith", desc: "The river current itself, wearing the shape of a giant fish.", color: "#f43f5e", shape: "layar" },
  },
  {
    id: "danau-kabut", name: "Mist Lake", desc: "Thick fog hides the moon fish.", ...zoneEcon(2),
    sky: ["#818cf8", "#e0e7ff"], water: ["#155e75", "#0c2d3e"], hill: "#365314", sun: "#e7e5e4",
    fish: [
      fish("mujair-kabut", "Fog Perch", "Its colors melt into the morning fog without a trace.", "#a3a380", "biasa", "standar", 0.9),
      fish("patin-bulan", "Vapor Minnow", "A sliver of mist that occasionally remembers to swim.", "#ced4da", "biasa", "pipih", 0.6),
      fish("belida-kaca", "Stillwater Gudgeon", "It hovers motionless until the bait is directly overhead.", "#8d99ae", "biasa", "standar", 0.8),
      fish("koi-kabut-abadi", "Haze Dace", "It slips through the haze in short, silent bursts.", "#b8c0ff", "langka", "torpedo", 0.75),
      fish("hantu-danau", "Moon Pangasius", "Its pale belly glows like a moon that overslept.", "#e2e8f0", "langka", "berkumis", 1.2),
      fish("sepat-kabut-perak", "Dewdrop Carp", "Every scale holds a bead of water that never falls.", "#67e8f9", "epik", "bulat", 1.0),
      fish("kosmik-danau-kabut", "Veil Koi", "It appears only when the fog swallows the far shore.", "#fda4af", "legendaris", "sirip-besar", 1.0, true),
    ],
    story: { title: "The Bell in the Middle of the Lake", npc: "Mbah Wiryo, boat keeper", body: "When the fog is thickest, a small bell rings from the middle of the lake. Nobody admits to ringing it. Mbah Wiryo only warns: if you hear it, do not reel in too fast." },
    boss: { name: "Crowned Lake Ghost", desc: "Lake fog condensed into a ruler of these waters.", color: "#fda4af", shape: "sirip-besar" },
  },
  {
    id: "rawa-bakau", name: "Mangrove Swamp", desc: "Mangrove roots, brackish water, swamp predators.", ...zoneEcon(3),
    sky: ["#f59e0b", "#fde68a"], water: ["#166534", "#052e16"], hill: "#14532d", sun: "#fb923c",
    fish: [
      fish("gabus-rawa", "Mire Snakehead", "It can breathe in mud and refuses to die dramatically.", "#78716c", "biasa", "panjang", 1.0),
      fish("belut-listrik", "Brine Goby", "It guards its burrow among the roots like a tiny landlord.", "#6a994e", "biasa", "standar", 0.7),
      fish("toman-raksasa", "Silt Catfish", "It tastes the swamp through whiskers caked in silt.", "#9c6644", "biasa", "berkumis", 1.0),
      fish("arwana-bakau", "Root Loach", "It weaves through mangrove roots without touching one.", "#588157", "langka", "belut", 0.9),
      fish("ratu-rawa", "Volt Eel", "Do not grab its tail. Seriously. This is not a joke.", "#facc15", "langka", "belut", 1.15),
      fish("kakap-bakau-kecil", "Stilt Perch", "It perches on root stilts, staring down predators twice its size.", "#e76f51", "epik", "standar", 0.9),
      fish("kosmik-rawa-bakau", "Root Arowana", "Its orange scales burn between the dark mangrove roots.", "#f97316", "legendaris", "layar", 1.15, true),
    ],
    story: { title: "Roots That Guard", npc: "Rani, mangrove climber", body: "Mangrove roots keep the way home for anyone lost in the swamp. Rani marks the safe roots with red ribbon, and the swamp predators seem to respect the mark." },
    boss: { name: "Ancient Swamp Queen", desc: "The swamp's oldest predator; every mangrove root bows to her.", color: "#f97316", shape: "layar" },
  },
  {
    id: "pantai-karang", name: "Coral Coast", desc: "Colorful reefs and red snappers.", ...zoneEcon(4),
    sky: ["#fb7185", "#fde68a"], water: ["#0369a1", "#082f49"], hill: "#0f766e", sun: "#fdba74",
    fish: [
      fish("kerapu-karang", "Reef Grouper", "It waits in its coral cave, mouth open like a small door.", "#a16207", "biasa", "bulat", 1.0),
      fish("kakap-merah", "Sandbar Blenny", "It pops out of the sand to judge your casting form.", "#e9c46a", "biasa", "panjang", 0.7),
      fish("tuna-karang", "Tide Wrasses", "They ride the tide in and out like a punctual parade.", "#2a9d8f", "biasa", "standar", 0.8),
      fish("hiu-karang", "Lagoon Damsel", "Electric blue and fiercely protective of one coral head.", "#4cc9f0", "langka", "pipih", 0.65),
      fish("putri-karang", "Atoll Tuna", "A living torpedo that never stops circling the atoll.", "#38bdf8", "epik", "torpedo", 1.35),
      fish("bawal-karang-emas", "Reef Shark", "Its fin slices the surface like a knife that knows the way.", "#64748b", "legendaris", "hiu", 1.5),
      fish("kosmik-pantai-karang", "Coral Siren", "Its tail blooms like a ballgown at the reef's grand ball.", "#ec4899", "mitos", "ekor-panjang", 1.1, true),
    ],
    story: { title: "A Garden Under the Waves", npc: "Bimo, reef diver", body: "The reef here grows like a garden tended by invisible hands. Bimo found an old coin in a crevice, engraved with a fish he had never seen." },
    boss: { name: "Grand Coral Siren", desc: "Her gown of a tail is a living, moving reef.", color: "#ec4899", shape: "ekor-panjang" },
  },
  {
    id: "laut-dalam", name: "Deep Sea", desc: "Dark, cold, and full of strange lights.", ...zoneEcon(5),
    sky: ["#1e1b4b", "#312e81"], water: ["#0c4a6e", "#020617"], hill: "#111827", sun: "#e0e7ff",
    fish: [
      fish("ikan-lentera", "Glowfin", "It carries its own lantern everywhere it goes.", "#fde047", "biasa", "bercahaya", 0.7),
      fish("anglerfish", "Pelagic Fry", "Lost fry from the surface, braver than it looks.", "#90e0ef", "biasa", "standar", 0.6),
      fish("cumi-raksasa", "Bathyal Lanternfish", "Rows of lights blink along its sides in slow patterns.", "#ffd60a", "biasa", "bercahaya", 0.75),
      fish("naga-palung", "Abyssal Angler", "It fishes with a glowing lure. The irony is not lost on anyone.", "#475569", "langka", "berduri", 0.95),
      fish("leviathan-mini", "Dread Squid", "Its tentacles are longer than your boat. It waves, shyly.", "#e879f9", "epik", "tentakel", 1.6),
      fish("ikan-kapak-perak", "Trench Drake", "Green scales smolder softly in the eternal dark.", "#2dd4bf", "legendaris", "bertanduk", 1.4),
      fish("kosmik-laut-dalam", "Pocket Leviathan", "The mini version of the legend. Still enormous.", "#818cf8", "mitos", "bulat", 1.6, true),
    ],
    story: { title: "The Light That Never Goes Out", npc: "Dr. Laksmi, trench researcher", body: "At this depth, light is a language. The lanternfish blink the same pattern every midnight, as if answering something far larger below." },
    boss: { name: "The True Leviathan", desc: "The version that is not mini. Not mini at all.", color: "#818cf8", shape: "bulat" },
  },
  {
    id: "palung-kristal", name: "Crystal Trench", desc: "Gemstone fish swim in the darkness.", ...zoneEcon(6),
    sky: ["#4a044e", "#701a75"], water: ["#581c87", "#17082e"], hill: "#2e1065", sun: "#f0abfc",
    fish: [
      fish("ikan-kristal", "Quartz Darter", "It sparkles whenever dock light finds the trench wall.", "#a5f3fc", "biasa", "segitiga", 0.8),
      fish("ubur-permata", "Facet Minnow", "Cut like a gemstone that decided to swim instead.", "#e0f2fe", "biasa", "segitiga", 0.6),
      fish("kuda-laut-berlian", "Prism Sculpin", "Light entering its spines leaves as a small rainbow.", "#c77dff", "langka", "berduri", 0.8),
      fish("phoenix-laut", "Gem Jelly", "It pulses slowly, like a hanging lamp in a glass hall.", "#f0abfc", "langka", "tentakel", 0.9),
      fish("inti-bumi", "Diamond Seahorse", "Upright, glittering, and unwilling to lose a style contest.", "#e0f2fe", "epik", "kuda-laut", 0.75),
      fish("belut-permata-palung", "Brine Phoenix", "Its fins are flames that refuse to go out underwater.", "#fb7185", "legendaris", "sirip-besar", 1.2),
      fish("kosmik-palung-kristal", "Mantle Core", "Its belly glows like magma trapped under glass.", "#f97316", "mitos", "bercahaya", 1.4, true),
    ],
    story: { title: "The Earth's Glass Room", npc: "Dr. Laksmi, trench researcher", body: "Crystals in the trench wall split torchlight into thousands of points. One point always moves against the current, and it has never been photographed." },
    boss: { name: "Awakened Mantle Core", desc: "Magma that learned to swim and refuses to sleep again.", color: "#f97316", shape: "bercahaya" },
  },
  {
    id: "samudra-bintang", name: "Starlight Ocean", desc: "The edge of the old map. Here fish swim through galaxies.", ...zoneEcon(7),
    sky: ["#020617", "#1e3a8a"], water: ["#1d4ed8", "#020617"], hill: "#0f172a", sun: "#fef9c3",
    fish: [
      fish("ikan-nebula", "Dustfin", "Star dust settled on its fins and never washed off.", "#c084fc", "biasa", "bercahaya", 0.85),
      fish("paus-bintang", "Nova Sprat", "It flashes once, brightly, then pretends nothing happened.", "#ffd6ff", "biasa", "torpedo", 0.65),
      fish("koi-galaksi", "Starfall Whale", "Its song sounds like a radio tuned to deep space.", "#60a5fa", "langka", "bulat", 1.7),
      fish("naga-kosmik", "Atoll Starlit Ray", "Its wings are mapped with stars that exist on no chart.", "#b388ff", "epik", "pari", 1.3),
      fish("dewa-samudra", "Cosmos Koi", "Its spots form constellations nobody has named yet.", "#f472b6", "epik", "sirip-besar", 1.0),
      fish("pari-nebula-bintang", "Astral Wyrm", "Its tail leaves a comet's trail across the dark water.", "#34d399", "legendaris", "ekor-panjang", 1.45),
      fish("kosmik-samudra-bintang", "Ocean Warden", "Its eyes are two small suns keeping watch over the deep.", "#fbbf24", "mitos", "bertanduk", 1.5, true),
    ],
    story: { title: "Edge of the Old Map", npc: "Captain Arka, old sailor", body: "Grandpa's map ends at this ocean, with small writing: here the sky begins to swim. Captain Arka swears he once saw a fish cross the moon without touching water." },
    boss: { name: "First Ocean Warden", desc: "Its eyes are two small suns, its tail sweeps constellations.", color: "#fbbf24", shape: "bertanduk" },
  },
  {
    id: "sungai-bawah-tanah", name: "Subterranean River", desc: "A dark river under the mountain; your catches echo larger.", ...zoneEcon(8),
    sky: ["#0b2530", "#123a3a"], water: ["#0e4d4e", "#041e24"], hill: "#12332b", sun: "#7ef0c1",
    mechanic: {
      id: "gema", name: "Cave Blessing",
      desc: "Consecutive catches here stack Blessing (max 10); each stack adds +3% value to the next catch. Changing zone or losing a big fish empties Blessing, so camping here beats hopping around.",
    },
    fish: [
      fish("lele-gua-buta", "Blind Cavern Catfish", "The dark took its eyes; its whiskers became its sight.", "#9aa5a1", "biasa", "berkumis", 0.9),
      fish("sidat-gema", "Dripstone Loach", "It slips between stalactites, counting drips as it goes.", "#b7b7a4", "biasa", "belut", 0.85),
      fish("pari-batu-sungai", "Echo Moray", "It navigates by the echo of its own slow heartbeat.", "#57cc99", "langka", "belut", 1.2),
      fish("arwana-kristal-gua", "Slate Ray", "Flat as a river stone, waiting for prey to drift over.", "#6c757d", "epik", "pari", 1.25),
      fish("naga-bawah-tanah", "Geode Arowana", "Cave crystals scatter rainbows across its scales.", "#b8f1cc", "legendaris", "layar", 1.15),
      fish("ratu-sungai-gelap", "Stygian Empress", "Her tail is a gown of night without a single star.", "#e0aaff", "legendaris", "ekor-panjang", 1.2),
      fish("kosmik-sungai-bawah-tanah", "Underdark Drake", "Its horns scrape the cavern roof on every upstream run.", "#2ec4b6", "mitos", "bertanduk", 1.5, true),
    ],
    story: { title: "River Under the Mountain", npc: "Nara, cave guide", body: "Echoes in the subterranean river return sounds larger than they left. Nara says that is how the cave teaches anglers: repeated patience carries far." },
    boss: { name: "Grand Underdark Drake", desc: "Its horns scrape the cave roof; its echo becomes a storm.", color: "#2ec4b6", shape: "bertanduk" },
  },
  {
    id: "danau-obsidian", name: "Obsidian Lake", desc: "Water black as volcanic glass, reflecting everything.", ...zoneEcon(9),
    sky: ["#1a1025", "#3b1d4d"], water: ["#241332", "#07030d"], hill: "#170b24", sun: "#e0aaff",
    mechanic: {
      id: "pantulan", name: "Obsidian Reflection",
      desc: "Every 5th cast in this zone is worth x2.2. The counter is visible while fishing: turn off auto-cast before the 5th cast so the reflection is not wasted, and do not let the big fish escape.",
    },
    fish: [
      fish("ikan-kaca-hitam", "Blackglass Minnow", "A shard of volcanic glass that learned to swim.", "#343a40", "biasa", "segitiga", 0.8),
      fish("belut-obsidian", "Cinder Fry", "Born in warm ash, it still smells faintly of smoke.", "#6c5849", "biasa", "standar", 0.6),
      fish("kakap-cermin-danau", "Basalt Eel", "Slick, black, and edged like a stone knife.", "#5a189a", "langka", "belut", 1.15),
      fish("pari-obsidian", "Mirror Bass", "Its scales show your face before it strikes the bait.", "#adb5bd", "epik", "kapak", 1.1),
      fish("leviathan-kaca", "Obsidian Ray", "Its wings part the black water without a sound.", "#7209b7", "legendaris", "pari", 1.35),
      fish("mahkota-obsidian", "Glass Leviathan", "A transparent giant with a violet heart burning inside.", "#4361ee", "mitos", "bertanduk", 1.65, true),
      fish("kosmik-danau-obsidian", "Void Eel", "It swims through the lake's reflection, not the lake.", "#7b2cbf", "kosmik", "belut", 1.45),
      fish("obsidian-seraph", "Obsidian Seraph", "Black glass wings fold around a core of violet light.", "#e0aaff", "ilahi", "sirip-besar", 1.5),
      fish("forgotten-danau-obsidian", "Obsidian Leviathan", "Jet-black leviathan; orange lava cracks glow across its body.", "#f97316", "iconic", "bertanduk", 1.6),
    ],
    story: { title: "First Black Mirror", npc: "Vera, glass artisan", body: "Obsidian Lake reflects a face older than its owner. Vera is not afraid; she says the reflection only shows the angler you will become if you do not give up." },
    boss: { name: "Cracked Glass Leviathan", desc: "Its violet heart pulses behind a transparent body.", color: "#4361ee", shape: "bertanduk" },
  },
  {
    id: "laut-awan", name: "Cloud Sea", desc: "Sailing above the clouds; its fish swim in the sky.", ...zoneEcon(10),
    sky: ["#7cc7ff", "#e8f7ff"], water: ["#5aa9e6", "#1d4e89"], hill: "#bfe3ff", sun: "#fff3b0",
    mechanic: {
      id: "angin-awan", name: "Cloud Wind",
      desc: "An 8-cast cycle: the first 3 casts are Rising Wind, boosting Epic-and-above weight (x1.35). The window is visible while fishing: fish manually during Rising Wind and do not let auto-cast spend it.",
    },
    fish: [
      fish("ikan-awan-kecil", "Cirrus Fry", "Soft as cotton, quick as the morning wind.", "#e0fbfc", "biasa", "bulat", 0.7),
      fish("layur-angin", "Cumulus Darter", "It darts from cloud to cloud like a thrown snowball.", "#caf0f8", "biasa", "torpedo", 0.7),
      fish("pari-awan", "Gale Cutlass", "Long and thin, a ribbon the wind refuses to drop.", "#90e0ef", "langka", "belut", 1.25),
      fish("koi-langit", "Nimbus Ray", "It glides over the cloud sea like a living kite.", "#a2d2ff", "epik", "pari", 1.3),
      fish("naga-awan", "Skybound Koi", "Its fins beat like a gull's wings at takeoff.", "#ffb4a2", "legendaris", "sirip-besar", 1.05),
      fish("ikan-sayap-senja", "Tempest Wyrm", "Its body coils like a storm cloud that decided to be tame.", "#ffd6ff", "mitos", "ekor-panjang", 1.55, true),
      fish("kosmik-laut-awan", "Comet Cutlass", "Its tail streaks behind it like a comet that got lost.", "#e0aaff", "kosmik", "ekor-panjang", 1.45),
      fish("stratosphere-angel", "Stratosphere Angel", "It circles above the clouds, haloed in thin sunlight.", "#fff3b0", "ilahi", "sirip-besar", 1.5),
      fish("forgotten-laut-awan", "Aether Manta", "A pale giant ray; its tail trails like a thread of sky.", "#38bdf8", "iconic", "pari", 1.6),
    ],
    story: { title: "Dock Above the Clouds", npc: "Pilot Bara, sky mail courier", body: "Sky mail delivers letters to docks that do not exist on land. Bara once received a reply with no sender, containing only a drawing of a dusk-winged fish." },
    boss: { name: "Storm Cloud Wyrm", desc: "A storm cloud, tame until somebody challenges it.", color: "#ffd6ff", shape: "ekor-panjang" },
  },
  {
    id: "kepulauan-kabut-abadi", name: "Eternal Mist Archipelago", desc: "Islands that never escape the mist.", ...zoneEcon(11),
    sky: ["#5b7a8c", "#c7d8dc"], water: ["#2c5f6e", "#0b2b33"], hill: "#33565a", sun: "#e8f6f3",
    mechanic: {
      id: "jejak-kabut", name: "Mist Trail",
      desc: "Catches without a mutation stack Trail (max 20); each stack adds +10% to the next mutation chance. Landing a mutation empties the Trail: this is the zone to hunt Albino, Gold, Crystal and Giant.",
    },
    fish: [
      fish("mujair-kabut-abadi", "Shroud Tilapia", "It has never seen the sun and does not care to.", "#a3b18a", "biasa", "standar", 0.95),
      fish("belida-kabut", "Haze Sprat", "It vanishes into haze before you can raise a camera.", "#ced4da", "biasa", "torpedo", 0.65),
      fish("kerapu-pulau-hantu", "Fog Featherback", "A feather of fog with a spine, drifting island to island.", "#dee2e6", "langka", "belut", 1.1),
      fish("arwana-kabut-perak", "Phantom Cay Grouper", "It guards a wreck that appears on no map ever drawn.", "#588157", "epik", "bulat", 1.2),
      fish("penguasa-kabut", "Silvermist Arowana", "Silver scales glimmer faintly behind the mist curtain.", "#e9ecef", "legendaris", "layar", 1.15),
      fish("putri-kepulauan-kabut", "Mist Archon", "Its horns are the last lighthouse in the archipelago.", "#84a98c", "mitos", "bertanduk", 1.5, true),
      fish("kosmik-kepulauan-kabut-abadi", "Aurora Arowana", "Aurora light runs down its back like a slow river.", "#c77dff", "kosmik", "layar", 1.45),
      fish("timeless-sovereign", "Timeless Sovereign", "The mist ages around it; it does not age at all.", "#ffe9a8", "ilahi", "mahkota", 1.55),
      fish("forgotten-kepulauan-kabut-abadi", "Mistborn Kraken", "Born of eternal mist, its tentacles hang like smoke curtains.", "#94a3b8", "iconic", "tentakel", 1.6),
    ],
    story: { title: "Islands That Move", npc: "Grandma Sinta, lighthouse keeper", body: "The islands here are never in the same place two mornings in a row. Grandma Sinta's lighthouse is the only thing that does not move with them." },
    boss: { name: "Eternal Mist Archon", desc: "Its horns are the last lighthouse; the mist is its cloak.", color: "#84a98c", shape: "bertanduk" },
  },
  {
    id: "palung-matahari", name: "Sun Trench", desc: "A glowing volcanic trench; the longer you camp, the hotter it gets.", ...zoneEcon(12),
    sky: ["#3d0c02", "#7c2d12"], water: ["#9a3412", "#1c0a00"], hill: "#431407", sun: "#ffd166",
    mechanic: {
      id: "surya", name: "Solar Tide",
      desc: "Landed catches stack Heat (max 8): each stack adds +4% catch value but raises minigame tension by +3%. Losing a big fish or changing zone empties Heat: camping gets richer and more dangerous.",
    },
    fish: [
      fish("ikan-abu-surya", "Solar Ashfin", "Its scales are warm ash that never quite cooled.", "#b08968", "biasa", "standar", 0.9),
      fish("kakap-bara", "Corona Minnow", "A ring of light circles it like a tiny eclipse.", "#ffd166", "biasa", "bercahaya", 0.65),
      fish("pari-lidah-api", "Cinder Snapper", "Its fins glow orange like coals in a draft.", "#fb8500", "langka", "bulat", 1.1),
      fish("arwana-matahari", "Flare Ray", "Its wings lick the water like a giant tongue of flame.", "#ef476f", "epik", "pari", 1.35),
      fish("serafim-palung", "Helios Arowana", "It leaps and briefly eclipses the trench's own sun.", "#ffd166", "legendaris", "layar", 1.2),
      fish("raja-palung-matahari", "Solar Sovereign", "Its horn-crown is a fire that has never gone out.", "#ff6d00", "mitos", "mahkota", 1.6, true),
      fish("kosmik-palung-matahari", "Supernova Snapper", "It flashes like a star deciding, loudly, to retire.", "#ff9e6d", "kosmik", "mahkota", 1.45),
      fish("trench-seraph", "Trench Seraph", "Layered wings of light; the water around it simmers.", "#fff3b0", "ilahi", "sirip-besar", 1.5),
      fish("forgotten-palung-matahari", "Solaris Megalodon", "A golden megalodon, brighter than the trench's fire.", "#f59e0b", "iconic", "hiu", 1.6),
    ],
    story: { title: "Sun Under the Sea", npc: "Vera, glass artisan", body: "Vera followed the old coin from the coral coast all the way to this trench. Its engraving was the Trench Seraph after all, and the coin stayed warm even after a night in cold water." },
    boss: { name: "Grand Solar Sovereign", desc: "Its fire crown makes the line feel warm in your hand.", color: "#ff6d00", shape: "mahkota" },
  },
  {
    id: "samudra-cermin", name: "Mirror Ocean", desc: "Its surface reflects the sky and your fish's mutations.", ...zoneEcon(13),
    sky: ["#0f2027", "#2c5364"], water: ["#203a43", "#050d12"], hill: "#102a33", sun: "#e0fbfc",
    mechanic: {
      id: "cermin", name: "Mutation Reflection",
      desc: "After a mutated catch lands, the next cast has a 30% chance to reflect the exact same mutation. It reflects only once: fish manually and do not let auto-cast spend it.",
    },
    fish: [
      fish("ikan-perak-pantul", "Reflex Silverfin", "It reflects the fish beside it, never itself.", "#dee2e6", "biasa", "standar", 0.85),
      fish("belanak-cermin", "Halo Darter", "A ring of light hovers over it, slightly crooked.", "#a9d6e5", "biasa", "torpedo", 0.7),
      fish("kakap-kembar", "Specular Mullet", "It jumps in pairs with its own reflection.", "#89c2d9", "langka", "torpedo", 0.9),
      fish("pari-cermin-retak", "Twin Snapper", "Always two together; one may only be a reflection.", "#61a5c2", "epik", "bulat", 1.1),
      fish("dewi-pantulan", "Fractured Mirror Ray", "Its wings are faceted like a mirror cracked a thousand ways.", "#c77dff", "legendaris", "pari", 1.35),
      fish("penguasa-dua-wajah", "Janus Sovereign", "One face watches the past, the other watches the future.", "#e0aaff", "mitos", "mahkota", 1.5, true),
      fish("kosmik-samudra-cermin", "Astral Ray", "It glides between the ocean and its starry reflection.", "#b388ff", "kosmik", "pari", 1.45),
      fish("reflection-goddess", "Reflection Goddess", "Her face is the angler's own, but braver.", "#f1fa8c", "ilahi", "ekor-panjang", 1.5),
      fish("forgotten-samudra-cermin", "Prism Leviathan", "Pink, ice-blue and violet, like light split by a prism.", "#a78bfa", "iconic", "ekor-panjang", 1.6),
    ],
    story: { title: "Two Faces of the Ocean", npc: "Captain Arka, old sailor", body: "Arka once saw himself fishing from the same boat, ten years younger. The young man nodded, then cast in the opposite direction." },
    boss: { name: "Grand Janus Sovereign", desc: "Fighting itself is already enough; you are a bonus.", color: "#e0aaff", shape: "mahkota" },
  },
  {
    id: "gerbang-akhir-langit", name: "Sky's End Gate", desc: "The last threshold before the core of the universe; its gates rotate blessings.", ...zoneEcon(14),
    sky: ["#1a0533", "#4a148c"], water: ["#311b92", "#0a0618"], hill: "#1e0a3c", sun: "#ffe9a8",
    mechanic: {
      id: "gerbang", name: "Rotating Gates",
      desc: "A 6-cast cycle: 2 casts of Rising Rarity (Epic-and-above weight x1.4), 2 of Rising Mutation (mutation chance x2), 2 of Rising Value (value x1.35 but minigame tension +15%). The window is visible: plan your manual casts.",
    },
    fish: [
      fish("ikan-anak-tangga-langit", "Stairway Fry", "It swims up and down an invisible staircase.", "#bdb2ff", "biasa", "segitiga", 0.7),
      fish("layur-gerbang", "Zenith Minnow", "It always hovers at the highest point it can find.", "#ffc8dd", "biasa", "torpedo", 0.65),
      fish("pari-penjaga-awan", "Threshold Cutlass", "Long as the key that opens the sky's threshold.", "#ffafcc", "langka", "belut", 1.3),
      fish("koi-ambang-fajar", "Cloudwarden Ray", "It patrols the gate, inspecting everyone who passes.", "#a2d2ff", "epik", "pari", 1.3),
      fish("naga-gerbang-terakhir", "Dawnbreak Koi", "Its scales are the sky five minutes before sunrise.", "#ffafcc", "legendaris", "sirip-besar", 1.1),
      fish("malaikat-komet", "Omega Gate Wyrm", "Its body rings the gate; head guarding, tail locking.", "#cdb4db", "mitos", "bertanduk", 1.6, true),
      fish("comet-seraph", "Comet Seraph", "Its tail leaves a comet trail that never fades.", "#ffe9a8", "kosmik", "ekor-panjang", 1.45),
      fish("horizon-arbiter", "Horizon Arbiter", "It judges every cast that crosses the horizon line.", "#f1fa8c", "ilahi", "mahkota", 1.55),
      fish("forgotten-gerbang-akhir-langit", "Astral Seraph", "Golden wings and a halo over a star-scattered body.", "#facc15", "iconic", "sirip-besar", 1.6),
    ],
    story: { title: "The Last Threshold", npc: "Pilot Bara, sky mail courier", body: "The unsigned reply could finally be read in the gate's light: do not fear the last fish; fear stopping being curious before you see it." },
    boss: { name: "Grand Omega Gate Wyrm", desc: "Guardian of the threshold; it tests patience, not strength.", color: "#cdb4db", shape: "bertanduk" },
  },
  {
    id: "inti-samudra-semesta", name: "Universal Ocean Core", desc: "The heart of all waters. Here your pulse and the ocean's are one.", ...zoneEcon(15),
    sky: ["#000000", "#12002f"], water: ["#1b0640", "#000000"], hill: "#0d0221", sun: "#ffffff",
    mechanic: {
      id: "inti", name: "Pulsing Core",
      desc: "Winning a big-fish minigame stacks Pulse (max 5): each stack adds +8% value to all catches. Losing a big fish empties Pulse and auto-cast does not stack it: the core rewards your own hands.",
    },
    fish: [
      fish("ikan-debu-bintang", "Stardust Fry", "Made of star dust that refused to become a star.", "#e0e1dd", "biasa", "bercahaya", 0.65),
      fish("belut-gravitasi", "Nexus Sprat", "Every current in the core passes through its school.", "#caf0f8", "biasa", "torpedo", 0.65),
      fish("kakap-lubang-hitam", "Gravity Eel", "Water bends around its long body as it passes.", "#9d4edd", "langka", "belut", 1.35),
      fish("pari-galaksi-inti", "Singularity Snapper", "Its mouth pulls in light and bait with equal greed.", "#3a0ca3", "epik", "bulat", 1.25),
      fish("leviathan-semesta", "Core Galaxy Ray", "A spiral galaxy turns slowly across its wings.", "#7209b7", "legendaris", "pari", 1.5),
      fish("jantung-samudra-semesta", "Universal Leviathan", "Every scale is an ocean you have already visited.", "#4361ee", "mitos", "bertanduk", 1.8, true),
      fish("heart-of-the-cosmos", "Heart of the Cosmos", "Its heartbeat is the tide of every water there is.", "#f72585", "kosmik", "bercahaya", 1.6),
      fish("primeval-deity", "Primeval Deity", "Older than the first tide, it remembers the first cast.", "#ffe9a8", "ilahi", "mahkota", 1.7),
      fish("forgotten-inti-samudra-semesta", "Singularity Whale", "A ring of light circles it like an accretion disk.", "#a855f7", "iconic", "bulat", 1.7),
    ],
    story: { title: "Last Page of the Map", npc: "Grandpa's note, last page", body: "On the map's last page, Grandpa wrote: if you are reading this, you have come as far as I only imagined. For the rest, draw your own map." },
    boss: { name: "Grand Heart of the Cosmos", desc: "The final boss of this version; its pulse tests everything you learned.", color: "#4361ee", shape: "bertanduk" },
  },
];

/* Lost fish (Iconic) live in Zone 10-16 inside ZONE_DEFS
   above, keeping their save IDs "forgotten-<zone>". */
export const ZONES: readonly Zone[] = ZONE_DEFS;

export const zoneById = (id: string): Zone =>
  ZONES.find((z) => z.id === id) ?? ZONES[0]!;

export const zoneIndexById = (id: string): number =>
  Math.max(0, ZONES.findIndex((z) => z.id === id));

/* 4 ikan Forgotten (dulu Ikan Rahasia Legenda): tidak tinggal
   di satu zona dan tidak masuk bobot tangkapan biasa.
   Syaratnya berlapis dan jauh lebih sulit dari syarat lama;
   progres per bagiannya terlihat di Koleksi. Semua syarat
   utama terpenuhi berarti lemparan penjamin berikutnya sesuai
   petunjuk (zona/cuaca/fase jam) pasti ikan ini
   (engine/actions.ts). ID tetap demi save lama. */
export const SECRET_FISH: readonly FishSpecies[] = [
  {
    id: "saksi-aurora-terakhir", name: "Aetherial Relic",
    desc: "An ancient relic given fins — black volcanic glass veined with living aurora light, older than the lake that hides it.",
    color: "#ffe9a8", rarityId: "ilahi", shape: "bercahaya", sizeFactor: 1.35,
    secret: { clue: "Forgotten I quest from Vespera Crane in Zone 10 Obsidian Lake (Missions → Forgotten): 500 catches without leaving the zone, surrender Void Eel + Obsidian Leviathan, an Abyssal Quartz mutation, and a 10-cast luck streak. Claim the Relic Attuned Bait, then win the extreme reel — fail and the quest resets.", zoneNumber: 10, zoneName: "Obsidian Lake" },
  },
  {
    id: "penjaga-empat-gerbang", name: "Chrono Leviathan",
    desc: "A leviathan out of step with time itself; its shadow arrives a heartbeat before it does, so witnesses swear they saw it twice.",
    color: "#84a98c", rarityId: "mitos", shape: "berduri", sizeFactor: 1.55,
    secret: { clue: "Forgotten II quest from Elder Manta in Zone 12 Eternal Mist Archipelago (Missions → Forgotten): complete the Zone 12 codex, surrender Aetherial Relic, 250 Thick Fog catches, a Temporal Brass mutation, and 100 straight casts with a final-tier rod. Claim the Chronometer Clockwork Bait, then win the extreme reel — fail and the quest resets.", zoneNumber: 12, zoneName: "Eternal Mist Archipelago" },
  },
  {
    id: "ratu-empat-mutasi", name: "Solaris Sovereign",
    desc: "Crowned in solar gold, its scales once held all four mutations in a single night — Albino, Gold, Crystal and Giant in perfect accord.",
    color: "#ffd700", rarityId: "mitos", shape: "sirip-besar", sizeFactor: 1.3,
    secret: { clue: "Forgotten III quest from Archivist Solis in Zone 14 Mirror Ocean (Missions → Forgotten): surrender Chrono Leviathan + Aetherial Relic, land 1,000 Galaxy/Prismatic Mirror mutated fish here, hold Reflection Goddess + Prism Leviathan, and win 3 perfect reels in a row. Claim the Sol-Refractor Bait, then win the extreme reel — fail and the quest resets.", zoneNumber: 14, zoneName: "Mirror Ocean" },
  },
  {
    id: "anak-pelayaran-kedua", name: "Singularity Remnant",
    desc: "The fragment a singularity could not hold: a slow, luminous remnant drifting home through the heart of every ocean.",
    color: "#c77dff", rarityId: "kosmik", shape: "ekor-panjang", sizeFactor: 1.5,
    secret: { clue: "Forgotten IV quest from Nulla Wyrm in Zone 16 Universal Ocean Core (Missions → Forgotten): surrender Solaris Sovereign + Chrono Leviathan + Aetherial Relic, complete the Zone 1–15 codex and every Lost fish of Zones 10–15, land 2,500 catches here above 500× total luck, an Event Horizon mutation, and fill the Core Pity Meter holding Singularity Whale. Claim the Event Horizon Singularity Bait, then win the most extreme reel — fail and the quest resets.", zoneNumber: 16, zoneName: "Universal Ocean Core" },
  },
];

export const ALL_FISH: readonly FishSpecies[] = [
  ...ZONES.flatMap((z) => z.fish),
  ...SECRET_FISH,
];
export const FISH_IDS: ReadonlySet<string> = new Set(ALL_FISH.map((f) => f.id));
export const fishById = (id: string): FishSpecies | undefined =>
  ALL_FISH.find((f) => f.id === id);

/* 4 ikan Forgotten: rarity tampilannya Forgotten saja di
   semua permukaan (backpack/detail/popup/index/minigame),
   bukan rarity dasar internalnya (Divine/Mythic/Secret —
   rarityId lama itu hanya buat hitungan ekonomi/save dan
   tidak pernah ditampilkan buat ikan ini). Gambarnya PNG
   asli di data/forgottenArt, bukan sprite generik.
   Urutan rarity tampil: Forgotten di atas Lost. */
export const isForgottenFishId = (fishId: string): boolean =>
  SECRET_FISH.some((f) => f.id === fishId);
export const FORGOTTEN_RARITY_LABEL = "◆ Forgotten";
export const fishRarityLabel = (fishId: string, rarityId: RarityId): string =>
  isForgottenFishId(fishId)
    ? FORGOTTEN_RARITY_LABEL
    : `${rarityById(rarityId).symbol} ${rarityById(rarityId).name}`;
export const fishRarityName = (fishId: string, rarityId: RarityId): string =>
  isForgottenFishId(fishId) ? "Forgotten" : rarityById(rarityId).name;
/* Indeks urutan rarity buat sortir/filter tampilan:
   Forgotten satu tingkat di atas Lost. */
export const fishRarityOrder = (fishId: string, rarityId: RarityId): number =>
  isForgottenFishId(fishId) ? RARITIES.length : rarityIndex(rarityId);

/* Pemetaan save lama: kunci koleksi "indeksZona-indeksRarity" dan
   field zone/unlocked berbasis indeks dipetakan ke ID tetap di sini.
   Format lama hanya mengenal 8 zona dan 5 rarity pertama, jadi
   indeks di luar itu bukan save lama yang sah. */
export const LEGACY_ZONE_COUNT = 8;
export const LEGACY_RARITY_COUNT = 5;
export function legacyFishId(zoneIndex: number, rarityIdx: number): string | null {
  if (zoneIndex < 0 || zoneIndex >= LEGACY_ZONE_COUNT) return null;
  if (rarityIdx < 0 || rarityIdx >= LEGACY_RARITY_COUNT) return null;
  /* Old slot IDs were reused in order by the English fish
     list, so legacy slot r is still fish[r] of the zone. */
  return ZONES[zoneIndex]?.fish[rarityIdx]?.id ?? null;
}

export type GeneratorDef = {
  id: string;
  name: string;
  desc: string;
  cost: number;
  cps: number;
  icon: string;
  /* Zona (1-based) yang harus terbuka sebelum bisa dibeli. */
  unlockZone: number;
};

const GENERATOR_PRESENTATION: Record<string, { name: string; desc: string; icon: string }> = {
  kucing: { name: "Fishing Cat", desc: "Waits faithfully on the dock. Paid in fish.", icon: "cat" },
  teman: { name: "Fishing Buddy", desc: "Brings coffee and the same story every day.", icon: "users" },
  perahu: { name: "Small Boat", desc: "One boat, one rod, zero drama.", icon: "sailboat" },
  jaring: { name: "Smart Net", desc: "A net that knows which fish are worth money.", icon: "layout-grid" },
  drone: { name: "Bait Drone", desc: "Delivers bait straight to the fish's mouth.", icon: "drone" },
  kapal: { name: "Fishing Ship", desc: "Full crew, kitchen running, fish keep coming up.", icon: "ship" },
  armada: { name: "Sea Fleet", desc: "Ten ships, one command: harvest.", icon: "fleet" },
  stasiun: { name: "Trench Station", desc: "An undersea base with robot rods.", icon: "station" },
  gerbang: { name: "Star Gate", desc: "Fishing straight from the next dimension over.", icon: "rocket" },
  "pelabuhan-terapung": { name: "Floating Harbor", desc: "A giant dock that follows the underground river current.", icon: "dock" },
  "menara-arus": { name: "Current Tower", desc: "An obsidian glass tower that reflects bait in every direction.", icon: "radio-tower" },
  "kota-dermaga": { name: "Dock City", desc: "A small city above the clouds, full of anglers.", icon: "building" },
  "armada-awan": { name: "Cloud Fleet", desc: "Mist ships that sail without ever being seen.", icon: "cloud" },
  "stasiun-matahari": { name: "Sun Station", desc: "A floating station powered by a volcanic trench; its rods never cool down.", icon: "sun" },
  "cermin-samudra": { name: "Ocean Mirror", desc: "A giant mirror that reflects bait into two waters at once.", icon: "mirror" },
  "jantung-semesta": { name: "Heart of the Universe", desc: "A pulsing machine that fishes with the tides of the universe.", icon: "heart-pulse" },
};

/* Pembantu tier 1-9 (LIVE, terbuka sejak awal) + tier 10-16
   (V1.generators10to16, terbuka di zona 9-15 — Giliran 6-7). */
export const GENERATORS: readonly GeneratorDef[] = [
  ...LIVE.generators.map((g) => ({
    id: g.id,
    name: GENERATOR_PRESENTATION[g.id]?.name ?? g.id,
    desc: GENERATOR_PRESENTATION[g.id]?.desc ?? "",
    cost: g.cost,
    cps: g.cps,
    icon: GENERATOR_PRESENTATION[g.id]?.icon ?? "fish",
    unlockZone: 1,
  })),
  ...V1.generators10to16.map((g) => ({
    id: g.id,
    name: GENERATOR_PRESENTATION[g.id]?.name ?? g.id,
    desc: GENERATOR_PRESENTATION[g.id]?.desc ?? "",
    cost: g.cost,
    cps: g.cps,
    icon: GENERATOR_PRESENTATION[g.id]?.icon ?? "fish",
    unlockZone: g.unlockZone,
  })),
];

export type UpgradeDef = {
  id: string;
  name: string;
  desc: string;
  cost: number;
  growth: number;
  icon: string;
};

const UPGRADE_PRESENTATION: Record<string, { name: string; desc: string; icon: string }> = {
  joran: { name: "Magic Rod", desc: "Manual catch yield jumps early, then slows down. Max level 500.", icon: "rod" },
  umpan: { name: "Scented Bait", desc: "Rare-and-above weight rises per level, including Secret and Divine once their zones open.", icon: "bug" },
  reel: { name: "Flash Reel", desc: "Your next cast gets faster per level (fastest 0.65 seconds).", icon: "reel" },
  tas: { name: "Cooler Bag", desc: "Each level adds +45% base idle income (not compounding, max level 500).", icon: "backpack" },
  magnet: { name: "Coin Magnet", desc: "CRITICAL catch chance +0.6% per level (max 35%), and its value rises too.", icon: "magnet" },
  lampu: { name: "Dock Lamp", desc: "Offline income +0.5% per level (base 4%, max 12% before skills).", icon: "lightbulb" },
};

export const UPGRADES: readonly UpgradeDef[] = LIVE.upgrades.map((u) => ({
  id: u.id,
  name: UPGRADE_PRESENTATION[u.id]?.name ?? u.id,
  desc: UPGRADE_PRESENTATION[u.id]?.desc ?? "",
  cost: u.cost,
  growth: u.growth,
  icon: UPGRADE_PRESENTATION[u.id]?.icon ?? "arrow-up",
}));
