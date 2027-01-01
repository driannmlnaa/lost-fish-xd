/* Ekspedisi Akhir Langit (Giliran H): endgame sesudah zona 16.
   Bukan zona angka lebih besar — cara mainnya beda: bekal
   terbatas, rute bercabang 6 langkah, keputusan sebelum
   berangkat (rute + umpan + 2 perlengkapan) dan di tiap simpul
   (aman lawan berisiko). Semua angka ada di balance.ts (GH);
   file ini hanya nama, cerita, dan susunan simpul. */

import type {
  ExpeditionRouteId, ExpeditionSupplyId,
} from "./balance";
import type { FishShapeId } from "./gameData";
import { slotHash } from "./world";

export type { ExpeditionRouteId, ExpeditionSupplyId };

export type ExpeditionRoute = {
  id: ExpeditionRouteId;
  name: string;
  desc: string;
  /* Dua ikan khas rute ini di Jurnal Ekspedisi. */
  fishIds: readonly [string, string];
};

export const EXPEDITION_ROUTES: readonly ExpeditionRoute[] = [
  {
    id: "tenang", name: "Calm Current",
    desc: "−20% yield • −40% risk • −20% signature fish",
    fishIds: ["pari-embun-bintang", "kuda-laut-lentera"],
  },
  {
    id: "karang", name: "Starry Reef",
    desc: "+15% signature fish",
    fishIds: ["kakap-karang-galaksi", "belut-sutra-aurora"],
  },
  {
    id: "palung", name: "Dark Trench",
    desc: "+35% yield • +50% risk • +30% signature fish",
    fishIds: ["hiu-gerhana", "naga-inti-semesta"],
  },
];

export const expeditionRouteById = (
  id: string,
): ExpeditionRoute | undefined =>
  EXPEDITION_ROUTES.find((r) => r.id === id);

export type ExpeditionSupply = {
  id: ExpeditionSupplyId;
  name: string;
  desc: string;
};

export const EXPEDITION_SUPPLIES: readonly ExpeditionSupply[] = [
  {
    id: "umpan-wangi", name: "Expedition Scented Bait",
    desc: "+60% signature fish",
  },
  {
    id: "lampu-palung", name: "Trench Lamp",
    desc: "+20% yield",
  },
  {
    id: "kotak-bekal", name: "Extra Supply Box",
    desc: "+2 supplies • −10% yield",
  },
  {
    id: "senar-baja", name: "Steel Line",
    desc: "−50% supply risk",
  },
];

export const expeditionSupplyById = (
  id: string,
): ExpeditionSupply | undefined =>
  EXPEDITION_SUPPLIES.find((s) => s.id === id);

/* Ikan khusus ekspedisi: tercatat di Jurnal Ekspedisi terpisah
   dari koleksi ikan zona, supaya koleksi zona yang sudah
   lengkap tidak tiba-tiba bolong lagi oleh konten endgame.
   Rekor berat dan jumlah tangkapan tetap dicatat per ikan. */
export type ExpeditionFish = {
  id: string;
  name: string;
  routeId: ExpeditionRouteId;
  color: string;
  shape: FishShapeId;
  desc: string;
  /* Basis berat rekor (kg); berat tangkapan bervariasi di
     sekitarnya. Bukan angka ekonomi — ikan ini tidak dijual. */
  baseWeightKg: number;
};

export const EXPEDITION_FISH: readonly ExpeditionFish[] = [
  {
    id: "pari-embun-bintang", name: "Star Dew Ray",
    routeId: "tenang", color: "#7dd3fc", shape: "pari",
    desc: "Its wings hold dew that never falls; Calm Current fishers say it brings lost boats home.",
    baseWeightKg: 42,
  },
  {
    id: "kuda-laut-lentera", name: "Lantern Seahorse",
    routeId: "tenang", color: "#fbbf24", shape: "kuda-laut",
    desc: "Its tail wraps around a small self-lit lantern. The light never goes out, even inside a bucket.",
    baseWeightKg: 3,
  },
  {
    id: "kakap-karang-galaksi", name: "Galaxy Reef Snapper",
    routeId: "karang", color: "#c084fc", shape: "standar",
    desc: "Its scales are a star map of the reef where it was born; the pattern changes with the galactic seasons.",
    baseWeightKg: 28,
  },
  {
    id: "belut-sutra-aurora", name: "Aurora Silk Eel",
    routeId: "karang", color: "#34d399", shape: "belut",
    desc: "Its body is as soft as silk and colored like an aurora. It only appears when the reef blooms with light.",
    baseWeightKg: 12,
  },
  {
    id: "hiu-gerhana", name: "Eclipse Shark",
    routeId: "palung", color: "#64748b", shape: "hiu",
    desc: "The ring of light on its back looks like a total eclipse. It swims around the trench once in its lifetime.",
    baseWeightKg: 180,
  },
  {
    id: "naga-inti-semesta", name: "Universe Core Dragon",
    routeId: "palung", color: "#f472b6", shape: "ekor-panjang",
    desc: "The last fish in the Sky's End Gate keeper's tales: its heartbeat matches the pulse of the ocean core.",
    baseWeightKg: 320,
  },
];

export const expeditionFishById = (
  id: string,
): ExpeditionFish | undefined =>
  EXPEDITION_FISH.find((f) => f.id === id);

/* Simpul perjalanan. Tiap langkah pemain memilih satu dari dua
   simpul (cabang), lalu satu dari dua keputusan di simpul itu. */
export type ExpeditionNodeId =
  | "mancing" | "arus" | "karang" | "istirahat" | "pusaran";

export type ExpeditionNodeChoice = {
  id: string;
  label: string;
  desc: string;
};

export type ExpeditionNode = {
  id: ExpeditionNodeId;
  name: string;
  desc: string;
  choices: readonly [ExpeditionNodeChoice, ExpeditionNodeChoice];
};

export const EXPEDITION_NODES: Record<ExpeditionNodeId, ExpeditionNode> = {
  mancing: {
    id: "mancing", name: "Fishing Spot",
    desc: "",
    choices: [
      { id: "hati-hati", label: "Cast carefully", desc: "medium yield • safe" },
      { id: "jauh", label: "Cast far", desc: "big yield • risk −1 supply" },
    ],
  },
  arus: {
    id: "arus", name: "Rushing Current",
    desc: "",
    choices: [
      { id: "terjang", label: "Charge through the current", desc: "big yield • high risk of −1 supply" },
      { id: "putar", label: "Go around the edge", desc: "small yield • safe" },
    ],
  },
  karang: {
    id: "karang", name: "Glowing Reef",
    desc: "",
    choices: [
      { id: "selam", label: "Dive for signature fish", desc: "big signature fish • medium yield" },
      { id: "permukaan", label: "Fish at the surface", desc: "medium yield • no signature fish" },
    ],
  },
  istirahat: {
    id: "istirahat", name: "Small Island",
    desc: "",
    choices: [
      { id: "istirahat", label: "Rest & restock supplies", desc: "+2 supplies" },
      { id: "mancing-tepi", label: "Fish from the shore", desc: "small yield" },
    ],
  },
  pusaran: {
    id: "pusaran", name: "Star Whirlpool",
    desc: "",
    choices: [
      { id: "masuk", label: "Enter the whirlpool", desc: "huge yield • signature fish • risk −2 supplies" },
      { id: "pinggir", label: "Fish at the edge", desc: "medium yield • small signature fish • safe" },
    ],
  },
};

const NODE_POOL: readonly ExpeditionNodeId[] = [
  "mancing", "arus", "karang", "istirahat", "pusaran", "mancing", "karang",
];

/* Dua simpul cabang untuk satu langkah, deterministik dari
   seed perjalanan: reload tidak mengocok ulang pilihan, dan
   perjalanan berikutnya (seed beda) memberi susunan beda.
   Langkah terakhir selalu ada titik mancing sebagai penutup
   yang bisa dimainkan santai. */
export function expeditionNodeOptions(
  seed: number, step: number, totalSteps: number,
): [ExpeditionNode, ExpeditionNode] {
  const pick = (salt: number): ExpeditionNodeId => {
    const idx = Math.floor(slotHash(seed + step * 131, salt) * NODE_POOL.length);
    return NODE_POOL[idx % NODE_POOL.length] ?? "mancing";
  };
  let first = pick(71);
  let second = pick(73);
  if (second === first) {
    second = NODE_POOL[(NODE_POOL.indexOf(first) + 2) % NODE_POOL.length] ?? "arus";
  }
  if (step >= totalSteps - 1) first = "mancing";
  return [EXPEDITION_NODES[first], EXPEDITION_NODES[second]];
}

/* Kondisi mingguan bergilir dari kunci minggu (Senin): satu
   rute diuntungkan minggu ini. Deterministik, sama untuk semua
   yang membuka game minggu itu, berganti tiap minggu. */
export type ExpeditionWeeklyCondition = {
  routeId: ExpeditionRouteId;
  name: string;
  desc: string;
};

const WEEKLY_CONDITIONS: readonly ExpeditionWeeklyCondition[] = [
  {
    routeId: "tenang", name: "Star Dew",
    desc: "+25% Calm Current yield",
  },
  {
    routeId: "karang", name: "Blooming Reef",
    desc: "+25% Starry Reef yield",
  },
  {
    routeId: "palung", name: "Trench Eclipse",
    desc: "+25% Dark Trench yield",
  },
  {
    routeId: "karang", name: "Reef Aurora",
    desc: "+25% Starry Reef yield",
  },
];

export function expeditionWeeklyCondition(
  weeklyKey: string,
): ExpeditionWeeklyCondition {
  const seed = [...weeklyKey].reduce(
    (acc, ch) => acc * 31 + ch.charCodeAt(0), 19);
  const idx = Math.floor(slotHash(seed, 97) * WEEKLY_CONDITIONS.length);
  return WEEKLY_CONDITIONS[idx % WEEKLY_CONDITIONS.length] ??
    WEEKLY_CONDITIONS[0]!;
}
