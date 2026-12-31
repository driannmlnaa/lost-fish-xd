/* Peta dunia 16 zona (Giliran G): tata letak presentasi murni.
   Empat wilayah berurutan kiri ke kanan, jalur perjalanan
   berkelok naik-turun di dalam tiap wilayah lalu menyeberang
   ke wilayah berikutnya. Koordinat dalam satuan dunia
   1040x680; viewport di MapScreen menggeser (pan) dan
   memperbesar (zoom) dunia ini. Tidak membaca save/ekonomi. */

export const WORLD_MAP = { width: 1040, height: 680 } as const;

export type WorldRegion = {
  id: string;
  name: string;
  zoneRange: string;
  x: number;
};

export const WORLD_REGIONS: readonly WorldRegion[] = [
  { id: "desa", name: "Perairan Desa", zoneRange: "Zona 1–4", x: 130 },
  { id: "liar", name: "Laut Liar", zoneRange: "Zona 5–8", x: 390 },
  { id: "dalam", name: "Perairan Dalam", zoneRange: "Zona 9–12", x: 650 },
  { id: "akhir", name: "Akhir Langit", zoneRange: "Zona 13–16", x: 910 },
];

/* Posisi simpul per ID zona (pusat simpul). Urutan array =
   urutan perjalanan 1..16, jadi jalur digambar mengikuti
   urutan ini. */
export const WORLD_NODES: readonly { zoneId: string; x: number; y: number }[] = [
  { zoneId: "kolam-desa", x: 130, y: 550 },
  { zoneId: "sungai-jernih", x: 130, y: 410 },
  { zoneId: "danau-kabut", x: 130, y: 270 },
  { zoneId: "rawa-bakau", x: 130, y: 130 },
  { zoneId: "pantai-karang", x: 390, y: 130 },
  { zoneId: "laut-dalam", x: 390, y: 270 },
  { zoneId: "palung-kristal", x: 390, y: 410 },
  { zoneId: "samudra-bintang", x: 390, y: 550 },
  { zoneId: "sungai-bawah-tanah", x: 650, y: 550 },
  { zoneId: "danau-obsidian", x: 650, y: 410 },
  { zoneId: "laut-awan", x: 650, y: 270 },
  { zoneId: "kepulauan-kabut-abadi", x: 650, y: 130 },
  { zoneId: "palung-matahari", x: 910, y: 130 },
  { zoneId: "samudra-cermin", x: 910, y: 270 },
  { zoneId: "gerbang-akhir-langit", x: 910, y: 410 },
  { zoneId: "inti-samudra-semesta", x: 910, y: 550 },
];

export const worldNodeOf = (zoneId: string): { x: number; y: number } =>
  WORLD_NODES.find((n) => n.zoneId === zoneId) ?? { x: 130, y: 550 };

export type WorldView = { tx: number; ty: number; scale: number };

export const WORLD_SCALE_MIN = 0.32;
export const WORLD_SCALE_MAX = 1.6;

export const clampWorldScale = (scale: number): number =>
  Math.min(WORLD_SCALE_MAX, Math.max(WORLD_SCALE_MIN, scale));

/* Geser dibatasi supaya dunia tidak bisa hilang dari layar:
   tepi dunia boleh masuk paling jauh 80px dari tepi viewport. */
export function clampWorldPan(
  tx: number, ty: number, scale: number,
  viewWidth: number, viewHeight: number,
): { tx: number; ty: number } {
  const margin = 80;
  const worldW = WORLD_MAP.width * scale;
  const worldH = WORLD_MAP.height * scale;
  const minTx = viewWidth - worldW - margin;
  const maxTx = margin;
  const minTy = viewHeight - worldH - margin;
  const maxTy = margin;
  return {
    tx: Math.min(maxTx, Math.max(minTx, tx)),
    ty: Math.min(maxTy, Math.max(minTy, ty)),
  };
}

/* Tampilan yang menengahkan satu zona pada skala tertentu. */
export function centerWorldOn(
  zoneId: string, scale: number,
  viewWidth: number, viewHeight: number,
): WorldView {
  const node = worldNodeOf(zoneId);
  const clampedScale = clampWorldScale(scale);
  const tx = viewWidth / 2 - node.x * clampedScale;
  const ty = viewHeight / 2 - node.y * clampedScale;
  return {
    ...clampWorldPan(tx, ty, clampedScale, viewWidth, viewHeight),
    scale: clampedScale,
  };
}

/* Skala muat-semua untuk lebar viewport tertentu. */
export const worldFitScale = (viewWidth: number): number =>
  clampWorldScale(viewWidth / WORLD_MAP.width);
