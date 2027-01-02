/* Rasa satu lemparan (Giliran E): jadwal tahap presentasi
   murni, tanpa angka ekonomi. Durasi kunci dasar tetap
   castMs dari balance.ts (lewat engine/economy.ts); modul ini
   hanya membagi jendela itu menjadi tahap yang terbaca dan,
   untuk ikan besar (Epik ke atas), menambah jeda drama
   menyambar->menarik sebelum minigame yang bisa dilewati
   ketukan. Ikan Biasa/Langka: total kunci = castMs persis
   (tambahan 0 ms), jadi laju lemparan dan simulator ekonomi
   tidak berubah. Jeda drama terbesar 1.300 ms (< batas
   1.500 ms) dan tidak pernah mengunci sesudah minigame siap
   bila pemain mengetuk lewati.

   Isyarat rarity sebelum hasil tampil (bisa ditebak dari
   gerak+suara+getar, pelajaran Animal Crossing/Stardew):
   bayangan ikan makin besar, nada sambaran makin tinggi,
   pola getar makin panjang, jeda drama makin lama. */

import type {
  FishShapeId, MutationId, RarityId,
} from "../data/gameData";

/* Keadaan presentasi satu lemparan dari controller (tipe
   dipindah dari adegan lama Scene.tsx yang dihapus di
   Pixel Harbor V6 karena ke-16 zona sudah voxel): tahap
   aktif + isyarat rarity. Murni tampilan; hasil sudah
   ter-roll di controller dan tidak bisa diubah dari adegan. */
export type CastFx = {
  seq: number;
  stage: CastStageId;
  rarityIdx: number;
  color: string;
  shape: FishShapeId;
  mutationId: MutationId | null;
  shadowScale: number;
  approachTravel: boolean;
  approachMs: number;
};

export type CatchInfo = {
  key: number; fishId: string; name: string; color: string; shape: FishShapeId;
  rarityId: RarityId; value: number; crit: boolean; isNew: boolean;
  outcomeLabel?: string; mutationId: MutationId | null;
  weightKg: number; lengthCm: number; isRecord: boolean;
  mechanicLabel: string | null;
  stored?: boolean;
};
export type Floater = { id: number; text: string; x: number; color: string };
export type RevealInfo = {
  key: number; fishId: string; name: string; color: string;
  shape: FishShapeId; rarityId: RarityId; mutationId: MutationId | null;
  value: number; weightKg: number; lengthCm: number;
  /* Menang minigame Misi Forgotten: popup-nya menampilkan
     ikan Forgotten itu sendiri (PNG aslinya, tile hitam-abu),
     bukan popup rarity biasa. */
  forgottenQuestId?: string | null;
};

export type CastStageId =
  | "ayun" | "lempar" | "mendarat" | "menunggu" | "mendekat"
  | "menyambar" | "menarik" | "naik" | "pamer";

export const CAST_STAGE_LABEL: Record<CastStageId, string> = {
  ayun: "Swinging the rod…",
  lempar: "Casting the bait…",
  mendarat: "Bait landed…",
  menunggu: "Waiting for a fish to bite…",
  mendekat: "Something is approaching the bait…",
  menyambar: "It strikes!",
  menarik: "Reeling in the fish…",
  naik: "Fish on!",
  pamer: "Your catch!",
};

export type CastStage = { id: CastStageId; atMs: number };

export type CastPlan = {
  /* Total tombol terkunci sejak ketukan sampai hasil/minigame. */
  totalLockMs: number;
  /* Tambahan di atas castMs (0 untuk Biasa/Langka). */
  addedMs: number;
  biteAtMs: number;
  landAtMs: number;
  approachAtMs: number;
  /* Ketukan lewati drama hanya sah mulai tahap ini (ikan besar). */
  skipFromMs: number | null;
  stages: CastStage[];
  shadowScale: number;
  nibbleCount: number;
  bitePitchHz: number;
  biteVibrate: number[];
  approachTravel: boolean;
  splashParticles: boolean;
};

/* Indeks rarity 0..6 = Biasa, Langka, Epik, Legendaris,
   Mitos, Ilahi, Kosmik (data/gameData.ts RARITIES). */
const DRAMA_HOLD_MS = [0, 0, 420, 600, 800, 1050, 1300] as const;
const SHADOW_SCALE = [0.7, 0.95, 1.25, 1.55, 1.85, 2.15, 2.45] as const;
const NIBBLE_COUNT = [1, 2, 1, 1, 0, 0, 0] as const;
const BITE_PITCH_HZ = [392, 494, 587, 698, 831, 988, 1175] as const;
const BITE_VIBRATE: readonly (readonly number[])[] = [
  [18],
  [24, 40, 24],
  [40, 40, 40],
  [55, 50, 55],
  [70, 50, 70, 50, 70],
  [80, 45, 80, 45, 110],
  [90, 40, 90, 40, 90, 40, 140],
];

const clampIdx = (rarityIdx: number): number =>
  Math.max(0, Math.min(6, Math.floor(rarityIdx) || 0));

export function castPlan(
  castMs: number,
  rarityIdx: number,
  opts: { reducedMotion?: boolean; quality?: string } = {},
): CastPlan {
  const idx = clampIdx(rarityIdx);
  const base = Math.max(420, Math.round(castMs) || 420);
  const big = idx >= 2;
  /* Gerak dikurangi: drama dipangkas, isyarat ukuran/nada/
     getar tetap membedakan rarity. */
  const hold = opts.reducedMotion
    ? Math.min(DRAMA_HOLD_MS[idx] ?? 0, 220)
    : (DRAMA_HOLD_MS[idx] ?? 0);
  const totalLockMs = base + hold;

  /* Ayun -> lempar -> mendarat di awal jendela; mendarat
     tidak pernah lebih lambat dari 430 ms (perilaku lama)
     dan tidak menelan jendela castMs tercepat (420 ms). */
  const swingMs = Math.round(Math.min(240, Math.max(110, base * 0.22)));
  const landAtMs = Math.round(Math.min(430, Math.max(190, base * 0.42)));

  /* Ikan kecil: sambaran sebelum akhir jendela supaya tahap
     menarik+naik masih sempat terbaca sebelum kartu pamer
     tepat di castMs. Ikan besar: sambaran tepat di castMs,
     lalu menarik selama jeda drama, minigame sesudahnya. */
  const reelTailMs = idx === 0 ? 190 : 250;
  const biteAtMs = big ? base : Math.max(landAtMs + 90, base - reelTailMs);
  const approachDurMs = idx === 0 ? 300 : idx === 1 ? 380 : 520;
  const approachAtMs = Math.max(
    landAtMs + 30,
    Math.min(biteAtMs - 70, biteAtMs - approachDurMs),
  );

  const stages: CastStage[] = [
    { id: "ayun", atMs: 0 },
    { id: "lempar", atMs: swingMs },
    { id: "mendarat", atMs: landAtMs },
    { id: "menunggu", atMs: Math.min(landAtMs + 90, approachAtMs) },
    { id: "mendekat", atMs: approachAtMs },
    { id: "menyambar", atMs: biteAtMs },
  ];
  if (big) {
    stages.push({ id: "menarik", atMs: biteAtMs + Math.round(hold * 0.45) });
    /* naik+pamer ikan besar terjadi sesudah minigame
       (kartu hasil/pengungkapan yang sudah ada). */
  } else {
    const pullAt = biteAtMs + Math.round((base - biteAtMs) * 0.45);
    const riseAt = biteAtMs + Math.round((base - biteAtMs) * 0.78);
    stages.push(
      { id: "menarik", atMs: pullAt },
      { id: "naik", atMs: riseAt },
      { id: "pamer", atMs: base },
    );
  }
  /* Jaga urutan naik tegas walau castMs sangat pendek. */
  for (let i = 1; i < stages.length; i++) {
    const prev = stages[i - 1]!;
    const cur = stages[i]!;
    if (cur.atMs <= prev.atMs) cur.atMs = prev.atMs + 1;
  }

  return {
    totalLockMs,
    addedMs: hold,
    biteAtMs,
    landAtMs,
    approachAtMs,
    skipFromMs: big ? approachAtMs : null,
    stages,
    shadowScale: SHADOW_SCALE[idx] ?? 0.7,
    nibbleCount: NIBBLE_COUNT[idx] ?? 1,
    bitePitchHz: BITE_PITCH_HZ[idx] ?? 392,
    biteVibrate: [...(BITE_VIBRATE[idx] ?? [18])],
    approachTravel: !opts.reducedMotion,
    splashParticles: !opts.reducedMotion && opts.quality !== "rendah",
  };
}

/* Tahap aktif pada elapsed tertentu (untuk tes + label). */
export function castStageAt(plan: CastPlan, elapsedMs: number): CastStageId {
  let current: CastStageId = "ayun";
  for (const stage of plan.stages) {
    if (elapsedMs >= stage.atMs) current = stage.id;
  }
  return current;
}
