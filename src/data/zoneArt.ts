/* Giliran D — penerapan visual Dermaga Bambu Pagi.
   Data presentasi murni: siluet latar + satu kejadian hidup
   per zona, spesifikasi cuaca, dan token anyaman/bambu.
   Tidak membaca save, ekonomi, peluang, atau minigame;
   angka ekonomi tetap hanya di balance.ts.
   Aturan dunia: bingkai anyaman menyatukan UI di semua zona;
   langit/air/siluet/kejadian hidup yang membedakan zona;
   warna ikan + mutasi tetap trofi (tidak ditahan). */

export type ZoneLifeId =
  | "burung-teratai" | "daun-arus" | "perahu-kabut" | "kunang-akar"
  | "kepiting-karang" | "ubur-berdenyut" | "kilau-kristal" | "bintang-jatuh"
  | "tetes-gua" | "bara-obsidian" | "awan-berlayar" | "sapu-mercusuar"
  | "gelombang-panas" | "kilau-cermin" | "cahaya-gerbang" | "orbit-galaksi";

export interface ZoneArt {
  zoneId: string;
  /* Siluet latar yang dikenali tanpa membaca nama zona. */
  silhouette: string;
  /* Satu kejadian hidup hemat performa per zona. */
  life: { id: ZoneLifeId; label: string };
  /* Pantulan khas di permukaan air zona ini. */
  reflection: string;
}

export const ZONE_ART: readonly ZoneArt[] = [
  { zoneId: "kolam-desa", silhouette: "thatched hut, shady tree, bamboo fence, lotus",
    life: { id: "burung-teratai", label: "a small bird lands then flies off the lotus" },
    reflection: "morning sun reflection + bamboo dock shadow" },
  { zoneId: "sungai-jernih", silhouette: "arched bamboo bridge, waterwheel, bamboo grove, round underwater stones",
    life: { id: "daun-arus", label: "dragonflies hover and leaves drift with the clear current" },
    reflection: "morning sun reflection broken by the current" },
  { zoneId: "danau-kabut", silhouette: "dead tree, lantern rowboat, pale moon, layered pines",
    life: { id: "perahu-kabut", label: "layered fog drifts slowly on the horizon, rowboat sways" },
    reflection: "pale moon reflection broken by slow ripples" },
  { zoneId: "rawa-bakau", silhouette: "stilt hut, giant mangrove roots gripping the water, dense canopy",
    life: { id: "kunang-akar", label: "fireflies hover between mangrove roots" },
    reflection: "firefly dots and afternoon sun reflected in brackish water" },
  { zoneId: "pantai-karang", silhouette: "leaning coconut, coral gazebo, sailboat, colorful reef",
    life: { id: "kepiting-karang", label: "foam waves shift and gulls pass over the reef" },
    reflection: "midday sun sparkle on clear teal water" },
  { zoneId: "laut-dalam", silhouette: "blinking beacon buoy, old rig, trench cliff, glowing jellyfish",
    life: { id: "ubur-berdenyut", label: "jellyfish pulse and plankton twinkles in the trench" },
    reflection: "beacon and moon light reflected on the night surface" },
  { zoneId: "palung-kristal", silhouette: "magenta-purple crystal towers, crystal clusters, faceted gem floor",
    life: { id: "kilau-kristal", label: "star sparkle sweeps across crystal facets in turn" },
    reflection: "crystal facets reflected symmetrically in the water" },
  { zoneId: "samudra-bintang", silhouette: "floating observatory, ringed planet, nebula, underwater constellations",
    life: { id: "bintang-jatuh", label: "a shooting star passes now and then" },
    reflection: "stars reflected as ripple dots" },
  { zoneId: "sungai-bawah-tanah", silhouette: "torch-lit cave, stalactites, tunnel mouth, glowing mushrooms",
    life: { id: "tetes-gua", label: "cave water drops fall making ripple rings" },
    reflection: "green crystal light in the dark river" },
  { zoneId: "danau-obsidian", silhouette: "black-purple volcanic glass pillars, glowing cracks, sharp mirror reflections",
    life: { id: "bara-obsidian", label: "orange embers rise slowly from the cracks" },
    reflection: "glowing cracks reflected in glassy black water" },
  { zoneId: "laut-awan", silhouette: "floating tree island, hot-air balloon, clouds as water, big bird",
    life: { id: "awan-berlayar", label: "small clouds sail across the island" },
    reflection: "clouds reflected on the sky-water surface" },
  { zoneId: "kepulauan-kabut-abadi", silhouette: "green-gray rocky island, leaning dead lighthouse, underwater shipwreck",
    life: { id: "sapu-mercusuar", label: "layered fog drifts, dead lighthouse lamp blinks dimly" },
    reflection: "dim lighthouse light reflects faintly on green-gray water" },
  { zoneId: "palung-matahari", silhouette: "burning volcano, metal station, underwater lava cracks",
    life: { id: "gelombang-panas", label: "embers rise and heat waves shimmer over volcanic water" },
    reflection: "an orange sun path splits the red water" },
  { zoneId: "samudra-cermin", silhouette: "symmetrical silver mirror gate, inverted underwater reflection",
    life: { id: "kilau-cermin", label: "reflection sparkle shifts on the mirror gate" },
    reflection: "mirror gate reflected inverted almost perfectly" },
  { zoneId: "gerbang-akhir-langit", silhouette: "giant purple-gold gate, sky stairs, underwater pillar ruins",
    life: { id: "cahaya-gerbang", label: "a ring of light turns slowly in the gate's center" },
    reflection: "golden gate light reflected on the water steps" },
  { zoneId: "inti-samudra-semesta", silhouette: "giant glowing ocean heart, underwater galaxy whirlpool",
    life: { id: "orbit-galaksi", label: "rhythmic heart light pulse, galaxy whirlpool turns very slowly" },
    reflection: "heartbeat reflected as circular ripples" },
];

export const zoneArtOf = (zoneId: string): ZoneArt =>
  ZONE_ART.find((z) => z.zoneId === zoneId) ?? ZONE_ART[0]!;

/* Cuaca mengubah suasana tanpa memudarkan adegan: lapisan
   cuaca dibatasi opasitasnya, kabut hanya pita horizon (bukan
   selimut putih penuh), dan pemancing/ikan/tombol selalu di
   atas lapisan cuaca atau bergaris tepi cokelat. */
export interface WeatherArt {
  id: string;
  label: string;
  /* Opasitas maksimum lapisan cuaca di atas langit/air. */
  maxOverlayOpacity: number;
  /* Kabut menutupi seluruh adegan? Harus false. */
  coversForeground: boolean;
  treatment: string;
}

export const WEATHER_ART: readonly WeatherArt[] = [
  { id: "cerah", label: "Clear", maxOverlayOpacity: 0, coversForeground: false,
    treatment: "soft sunlight, clearest water reflections" },
  { id: "hujan", label: "Rain", maxOverlayOpacity: 0.35, coversForeground: false,
    treatment: "slanted rain lines + ripple rings, sky darkens only above" },
  { id: "badai", label: "Storm", maxOverlayOpacity: 0.45, coversForeground: false,
    treatment: "denser wind-slanted rain, occasional lightning (off with reduced motion)" },
  { id: "kabut", label: "Thick Fog", maxOverlayOpacity: 0.4, coversForeground: false,
    treatment: "fog band only on the horizon and far silhouettes; dock/angler stay clear" },
  { id: "aurora", label: "Aurora", maxOverlayOpacity: 0.5, coversForeground: false,
    treatment: "wavy aurora bands in the sky, thin green reflection on water" },
];

/* Token keluarga anyaman/bambu (pemenang Giliran C).
   Pasangan teks/latar di sini yang benar-benar dipakai CSS;
   kontrasnya dites >= 4,5 di sim/zone-art-test.ts. */
export const BAMBU = {
  anyaman: "#fff3d6",
  anyamanGelap: "#f3dfae",
  tinta: "#3d2a14",
  tintaRedup: "#6b543a",
  bambu: "#b08968",
  kayu: "#7c4a21",
  sambal: "#b63a12",
  sambalBayangan: "#7c2a0e",
  daun: "#2f7d4f",
  emasGelap: "#8a5a00",
  toskaGelap: "#0b5e6e",
  merahGelap: "#a11c14",
  hijauGelap: "#1e6b3c",
} as const;

/* Pasangan kontras wajib: teks di anyaman, tombol sambal,
   angka emas/permata di anyaman, teks di permukaan dalam. */
export const CONTRAST_PAIRS: readonly { label: string; text: string; bg: string }[] = [
  { label: "ink on weave", text: BAMBU.tinta, bg: BAMBU.anyaman },
  { label: "dim ink on weave", text: BAMBU.tintaRedup, bg: BAMBU.anyaman },
  { label: "white on sambal button", text: "#ffffff", bg: BAMBU.sambal },
  { label: "dark gold on weave", text: BAMBU.emasGelap, bg: BAMBU.anyaman },
  { label: "dark teal on weave", text: BAMBU.toskaGelap, bg: BAMBU.anyaman },
  { label: "dark red on weave", text: BAMBU.merahGelap, bg: BAMBU.anyaman },
  { label: "dark green on weave", text: BAMBU.hijauGelap, bg: BAMBU.anyaman },
  { label: "bright text on inner surface", text: "#f2fbfa", bg: "#0d4a42" },
  { label: "dim text on inner surface", text: "#b7d8c8", bg: "#0d4a42" },
  { label: "dim text on inner background", text: "#b7d8c8", bg: "#083a33" },
];

/* Pixel Harbor: zona yang Berandanya sudah memakai adegan
   voxel penuh (V1 zona 1, V3 zona 2-6, V4 zona 7-11,
   V5 zona 12-16). Ke-16 zona selesai. */
export const PIXEL_HARBOR_ZONE_IDS: readonly string[] = [
  "kolam-desa", "sungai-jernih", "danau-kabut",
  "rawa-bakau", "pantai-karang", "laut-dalam",
  "palung-kristal", "samudra-bintang", "sungai-bawah-tanah",
  "danau-obsidian", "laut-awan", "kepulauan-kabut-abadi",
  "palung-matahari", "samudra-cermin", "gerbang-akhir-langit",
  "inti-samudra-semesta",
];

export const isPixelHarborZone = (zoneId: string): boolean =>
  PIXEL_HARBOR_ZONE_IDS.includes(zoneId);
