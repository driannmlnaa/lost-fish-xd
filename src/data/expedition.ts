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
    id: "tenang", name: "Arus Tenang",
    desc: "Perairan dangkal berbintang. Hasil lebih kecil, bekal jauh lebih aman — cocok perjalanan santai.",
    fishIds: ["pari-embun-bintang", "kuda-laut-lentera"],
  },
  {
    id: "karang", name: "Karang Berbintang",
    desc: "Karang bercahaya di tepi galaksi. Seimbang: hasil, risiko, dan peluang ikan khas semuanya sedang.",
    fishIds: ["kakap-karang-galaksi", "belut-sutra-aurora"],
  },
  {
    id: "palung", name: "Palung Gelap",
    desc: "Turun ke gelap paling dalam. Hasil dan ikan khas terbaik, tetapi bekal cepat terkuras arus.",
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
    id: "umpan-wangi", name: "Umpan Wangi Ekspedisi",
    desc: "Peluang ikan khas ekspedisi naik besar di simpul karang dan pusaran.",
  },
  {
    id: "lampu-palung", name: "Lampu Palung",
    desc: "Hasil koin semua simpul +20%, tetapi tidak membantu bekal maupun ikan khas.",
  },
  {
    id: "kotak-bekal", name: "Kotak Bekal Ekstra",
    desc: "+2 bekal di awal perjalanan, hasil koin −10% karena perahu lebih berat.",
  },
  {
    id: "senar-baja", name: "Senar Baja",
    desc: "Risiko kehilangan bekal di simpul berbahaya separuh dari biasa.",
  },
];

export const expeditionSupplyById = (
  id: string,
): ExpeditionSupply | undefined =>
  EXPEDITION_SUPPLIES.find((s) => s.id === id);

/* Ikan khusus ekspedisi: tercatat di Jurnal Ekspedisi terpisah
   dari koleksi 100 ikan zona, supaya koleksi zona yang sudah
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
    id: "pari-embun-bintang", name: "Pari Embun Bintang",
    routeId: "tenang", color: "#7dd3fc", shape: "pari",
    desc: "Sayapnya menampung embun yang tidak pernah jatuh; nelayan Arus Tenang bilang ia membawa pulang perahu yang tersesat.",
    baseWeightKg: 42,
  },
  {
    id: "kuda-laut-lentera", name: "Kuda Laut Lentera",
    routeId: "tenang", color: "#fbbf24", shape: "kuda-laut",
    desc: "Ekornya melilit lentera kecil yang menyala sendiri. Cahayanya tidak pernah padam, bahkan di dalam ember.",
    baseWeightKg: 3,
  },
  {
    id: "kakap-karang-galaksi", name: "Kakap Karang Galaksi",
    routeId: "karang", color: "#c084fc", shape: "standar",
    desc: "Sisiknya peta bintang karang tempat ia lahir; polanya berubah mengikuti musim galaksi.",
    baseWeightKg: 28,
  },
  {
    id: "belut-sutra-aurora", name: "Belut Sutra Aurora",
    routeId: "karang", color: "#34d399", shape: "belut",
    desc: "Tubuhnya selembut sutra dan sewarna aurora. Ia hanya muncul saat karang sedang berbunga cahaya.",
    baseWeightKg: 12,
  },
  {
    id: "hiu-gerhana", name: "Hiu Gerhana",
    routeId: "palung", color: "#64748b", shape: "hiu",
    desc: "Lingkaran cahaya di punggungnya mirip gerhana total. Ia berenang mengelilingi palung sekali seumur hidupnya.",
    baseWeightKg: 180,
  },
  {
    id: "naga-inti-semesta", name: "Naga Inti Semesta",
    routeId: "palung", color: "#f472b6", shape: "ekor-panjang",
    desc: "Ikan terakhir yang diceritakan penjaga Gerbang Akhir Langit: denyut jantungnya sama dengan denyut inti samudra.",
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
    id: "mancing", name: "Titik Mancing",
    desc: "Air tenang penuh bayangan ikan. Lempar dekat aman, lempar jauh hasil besar tetapi arus bisa menguras bekal.",
    choices: [
      { id: "hati-hati", label: "Lempar hati-hati", desc: "Hasil sedang, tanpa risiko bekal." },
      { id: "jauh", label: "Lempar jauh", desc: "Hasil besar, ada peluang kehilangan 1 bekal terseret arus." },
    ],
  },
  arus: {
    id: "arus", name: "Arus Deras",
    desc: "Arus memotong jalur. Terjang untuk hasil besar, atau putar jauh dengan hasil kecil yang pasti.",
    choices: [
      { id: "terjang", label: "Terjang arus", desc: "Hasil besar, peluang kehilangan 1 bekal cukup tinggi." },
      { id: "putar", label: "Putar lewat tepi", desc: "Hasil kecil, bekal aman." },
    ],
  },
  karang: {
    id: "karang", name: "Karang Bercahaya",
    desc: "Karang tempat ikan khas ekspedisi bersembunyi. Menyelam mencarinya, atau mancing di permukaan saja.",
    choices: [
      { id: "selam", label: "Selam cari ikan khas", desc: "Peluang besar ikan khas rute ini + hasil sedang." },
      { id: "permukaan", label: "Mancing di permukaan", desc: "Hasil sedang tanpa peluang ikan khas." },
    ],
  },
  istirahat: {
    id: "istirahat", name: "Pulau Kecil",
    desc: "Pulau mungil untuk berhenti. Istirahat memulihkan bekal, atau tetap mancing dari tepiannya.",
    choices: [
      { id: "istirahat", label: "Istirahat & isi bekal", desc: "+2 bekal, tanpa hasil koin." },
      { id: "mancing-tepi", label: "Mancing dari tepi", desc: "Hasil kecil, bekal tidak bertambah." },
    ],
  },
  pusaran: {
    id: "pusaran", name: "Pusaran Bintang",
    desc: "Pusaran bercahaya menelan apa pun yang dekat. Masuk bisa panen besar, bisa juga kehilangan bekal dan sebagian hasil.",
    choices: [
      { id: "masuk", label: "Masuk pusaran", desc: "Hasil sangat besar + peluang ikan khas, tetapi bisa kehilangan 2 bekal dan sebagian hasil." },
      { id: "pinggir", label: "Mancing di pinggir", desc: "Hasil sedang + peluang kecil ikan khas, tanpa risiko." },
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
    routeId: "tenang", name: "Embun Bintang",
    desc: "Minggu ini Arus Tenang berkilau: hasil rute itu +25%.",
  },
  {
    routeId: "karang", name: "Karang Berbunga",
    desc: "Minggu ini Karang Berbintang berbunga cahaya: hasil rute itu +25%.",
  },
  {
    routeId: "palung", name: "Gerhana Palung",
    desc: "Minggu ini Palung Gelap sedang gerhana: hasil rute itu +25%.",
  },
  {
    routeId: "karang", name: "Aurora Karang",
    desc: "Minggu ini aurora turun ke karang: hasil Karang Berbintang +25%.",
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
