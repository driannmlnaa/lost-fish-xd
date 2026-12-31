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
  { zoneId: "kolam-desa", silhouette: "gubuk beratap rumbia, pohon rindang, pagar bambu, teratai",
    life: { id: "burung-teratai", label: "burung kecil hinggap lalu terbang dari teratai" },
    reflection: "pantulan matahari pagi + bayangan dermaga bambu" },
  { zoneId: "sungai-jernih", silhouette: "jembatan bambu melengkung, kincir air, rumpun bambu, batu bulat bawah air",
    life: { id: "daun-arus", label: "capung melayang dan daun hanyut mengikuti arus bening" },
    reflection: "pantulan matahari pagi terpecah arus di permukaan" },
  { zoneId: "danau-kabut", silhouette: "pohon mati, perahu dayung berlentera, bulan pucat, pinus berlapis",
    life: { id: "perahu-kabut", label: "kabut berlapis bergeser pelan di horizon, perahu dayung bergoyang" },
    reflection: "pantulan bulan pucat patah oleh riak pelan" },
  { zoneId: "rawa-bakau", silhouette: "pondok panggung, akar bakau raksasa mencengkeram air, kanopi rapat",
    life: { id: "kunang-akar", label: "kunang-kunang melayang di antara akar bakau" },
    reflection: "titik kunang dan matahari sore terpantul di air payau" },
  { zoneId: "pantai-karang", silhouette: "kelapa miring, gazebo di karang, kapal layar, terumbu warna-warni",
    life: { id: "kepiting-karang", label: "ombak busa bergeser dan camar melintas di atas terumbu" },
    reflection: "kilau matahari siang di air toska jernih" },
  { zoneId: "laut-dalam", silhouette: "pelampung suar berkedip, rig tua, tebing palung, ubur bercahaya",
    life: { id: "ubur-berdenyut", label: "ubur-ubur berdenyut dan plankton berkelip di palung" },
    reflection: "cahaya suar dan bulan terpantul di permukaan malam" },
  { zoneId: "palung-kristal", silhouette: "menara kristal magenta-ungu, gugus kristal, dasar permata berfaset",
    life: { id: "kilau-kristal", label: "kilau bintang menyapu faset kristal bergantian" },
    reflection: "faset kristal terpantul simetris di air" },
  { zoneId: "samudra-bintang", silhouette: "observatorium apung, planet bercincin, nebula, rasi bintang bawah air",
    life: { id: "bintang-jatuh", label: "bintang jatuh melintas sesekali" },
    reflection: "bintang terpantul sebagai titik riak" },
  { zoneId: "sungai-bawah-tanah", silhouette: "gua cahaya obor, stalaktit, rel tambang, jamur menyala",
    life: { id: "tetes-gua", label: "tetes air gua jatuh membuat cincin riak" },
    reflection: "cahaya kristal hijau di sungai gelap" },
  { zoneId: "danau-obsidian", silhouette: "pilar kaca vulkanik hitam-ungu, retakan menyala, pantulan cermin tajam",
    life: { id: "bara-obsidian", label: "bara oranye naik perlahan dari retakan" },
    reflection: "retakan membara terpantul di air hitam kaca" },
  { zoneId: "laut-awan", silhouette: "pulau melayang berpohon, balon udara, awan sebagai air, burung besar",
    life: { id: "awan-berlayar", label: "awan kecil berlayar melintasi pulau" },
    reflection: "awan terpantul di permukaan langit-air" },
  { zoneId: "kepulauan-kabut-abadi", silhouette: "pulau berbatu hijau-abu, mercusuar mati miring, bangkai kapal bawah air",
    life: { id: "sapu-mercusuar", label: "kabut berlapis bergeser, lampu mercusuar mati berkedip redup" },
    reflection: "lampu redup mercusuar memantul tipis di air hijau-abu" },
  { zoneId: "palung-matahari", silhouette: "gunung berapi menyala, stasiun logam, retakan lava bawah air",
    life: { id: "gelombang-panas", label: "bara naik dan gelombang panas bergetar di atas air vulkanik" },
    reflection: "jalur matahari oranye membelah air merah" },
  { zoneId: "samudra-cermin", silhouette: "gerbang cermin perak simetris, pantulan terbalik bawah air",
    life: { id: "kilau-cermin", label: "kilau pantulan bergeser di gerbang cermin" },
    reflection: "gerbang cermin terpantul terbalik hampir sempurna" },
  { zoneId: "gerbang-akhir-langit", silhouette: "gerbang raksasa ungu-emas, tangga langit, reruntuhan pilar bawah air",
    life: { id: "cahaya-gerbang", label: "cincin cahaya berputar pelan di tengah gerbang" },
    reflection: "cahaya gerbang emas terpantul di anak tangga air" },
  { zoneId: "inti-samudra-semesta", silhouette: "jantung samudra raksasa menyala, pusaran galaksi bawah air",
    life: { id: "orbit-galaksi", label: "denyut cahaya jantung berirama, pusaran galaksi berputar sangat perlahan" },
    reflection: "denyut jantung terpantul sebagai riak melingkar" },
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
  { id: "cerah", label: "Cerah", maxOverlayOpacity: 0, coversForeground: false,
    treatment: "sinar matahari lembut, pantulan air paling jelas" },
  { id: "hujan", label: "Hujan", maxOverlayOpacity: 0.35, coversForeground: false,
    treatment: "garis hujan miring + cincin riak di permukaan, langit menggelap di atas saja" },
  { id: "badai", label: "Badai", maxOverlayOpacity: 0.45, coversForeground: false,
    treatment: "hujan lebih rapat miring angin, kilat sesekali (mati saat reduced motion)" },
  { id: "kabut", label: "Kabut Tebal", maxOverlayOpacity: 0.4, coversForeground: false,
    treatment: "pita kabut hanya di horizon dan siluet jauh; dermaga/pemancing tetap jernih" },
  { id: "aurora", label: "Aurora", maxOverlayOpacity: 0.5, coversForeground: false,
    treatment: "pita aurora bergelombang di langit, pantulan hijau tipis di air" },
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
  { label: "tinta di anyaman", text: BAMBU.tinta, bg: BAMBU.anyaman },
  { label: "tinta redup di anyaman", text: BAMBU.tintaRedup, bg: BAMBU.anyaman },
  { label: "putih di tombol sambal", text: "#ffffff", bg: BAMBU.sambal },
  { label: "emas gelap di anyaman", text: BAMBU.emasGelap, bg: BAMBU.anyaman },
  { label: "toska gelap di anyaman", text: BAMBU.toskaGelap, bg: BAMBU.anyaman },
  { label: "merah gelap di anyaman", text: BAMBU.merahGelap, bg: BAMBU.anyaman },
  { label: "hijau gelap di anyaman", text: BAMBU.hijauGelap, bg: BAMBU.anyaman },
  { label: "teks terang di permukaan dalam", text: "#f2fbfa", bg: "#0d4a42" },
  { label: "teks redup di permukaan dalam", text: "#b7d8c8", bg: "#0d4a42" },
  { label: "teks redup di latar dalam", text: "#b7d8c8", bg: "#083a33" },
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
