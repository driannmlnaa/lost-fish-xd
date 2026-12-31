/* Data konten game (Giliran 3, angka dipindah ke balance.ts di
   Giliran 4, zona 9-12 + rarity Ilahi/Kosmik + mutasi di
   Giliran 6): semua ikan dan zona punya ID tetap. ID tidak boleh
   diganti walau urutan/nama tampil berubah, karena ID inilah yang
   disimpan di save pemain. Angka ekonomi (base/weight rarity,
   mult/cost zona, cost/cps pembantu, cost/growth upgrade) diambil
   dari data/balance.ts — zona 1-8 dari LIVE, zona 9-12 dan
   pembantu tier 10-13 dari V1, nilai sama persis seperti desain.

   Koleksi saat ini 64 ikan: zona 1-8 masing-masing 5 ikan lama
   (ID dan urutan tidak berubah), zona 9-12 masing-masing 6 ikan
   (slot Biasa/Langka/Epik/Legendaris/Mitos + ikan keenam
   Legendaris khas zona, sesuai distribusi DESIGN.md). Ikan
   keenam zona 1-8, zona 13-16, dan 4 ikan rahasia menyusul;
   rarity Ilahi (gerbang zona 13) dan Kosmik (gerbang zona 15)
   mesinnya sudah aktif di bobot/minigame/statistik, tapi belum
   ada spesiesnya di zona 1-12 sehingga peluangnya 0% di sini. */

import { LIVE, V1 } from "./balance";

export type RarityId =
  | "biasa" | "langka" | "epik" | "legendaris" | "mitos" | "ilahi" | "kosmik";

export type Rarity = {
  id: RarityId;
  name: string;
  symbol: string;
  base: number;
  weight: number;
  color: string;
  /* Zona minimum (1-based) rarity ini bisa muncul. */
  zoneGate: number;
};

const RARITY_PRESENTATION: Record<RarityId, { name: string; symbol: string; color: string }> = {
  biasa: { name: "Biasa", symbol: "●", color: "#a8cfd6" },
  langka: { name: "Langka", symbol: "◆", color: "#4cc9f0" },
  epik: { name: "Epik", symbol: "✦", color: "#b388ff" },
  legendaris: { name: "Legendaris", symbol: "★", color: "#ffc93c" },
  mitos: { name: "Mitos", symbol: "☾", color: "#ff5d8f" },
  ilahi: { name: "Ilahi", symbol: "☀", color: "#ffe9a8" },
  kosmik: { name: "Kosmik", symbol: "✧", color: "#c77dff" },
};

export const RARITIES: readonly Rarity[] = V1.rarities.map((r, i) => ({
  id: r.id,
  name: RARITY_PRESENTATION[r.id].name,
  symbol: RARITY_PRESENTATION[r.id].symbol,
  base: r.base,
  weight: r.weight,
  color: RARITY_PRESENTATION[r.id].color,
  zoneGate: V1.rarityZoneGate[i] ?? 1,
}));

export const rarityById = (id: RarityId): Rarity =>
  RARITIES.find((r) => r.id === id) ?? RARITIES[0]!;

export const rarityIndex = (id: RarityId): number =>
  Math.max(0, RARITIES.findIndex((r) => r.id === id));

/* Mutasi (Giliran 6): angka peluang/pengali dari V1.mutations di
   balance.ts; file ini hanya nama/simbol/warna tampil. Satu mutasi
   per ikan, tidak menumpuk. */
export type MutationId = "albino" | "emas" | "kristal" | "raksasa";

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
  albino: { name: "Albino", symbol: "○", color: "#f8f9fa", desc: "Putih pucat bermata merah muda." },
  emas: { name: "Emas", symbol: "✪", color: "#ffd700", desc: "Sisiknya berkilau seperti emas batangan." },
  kristal: { name: "Kristal", symbol: "◇", color: "#a5f3fc", desc: "Tubuhnya tembus cahaya, berfaset seperti permata." },
  raksasa: { name: "Raksasa", symbol: "⬢", color: "#ff9e6d", desc: "Jauh lebih besar dari spesiesnya. Beratnya tiga kali lipat." },
};

export const MUTATIONS: readonly Mutation[] = V1.mutations.map((m) => ({
  id: m.id,
  name: MUTATION_PRESENTATION[m.id].name,
  symbol: MUTATION_PRESENTATION[m.id].symbol,
  color: MUTATION_PRESENTATION[m.id].color,
  desc: MUTATION_PRESENTATION[m.id].desc,
  chance: m.chance,
  valueMult: m.valueMult,
  weightMult: m.weightMult,
}));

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
  /* Ikan rahasia: tidak masuk bobot biasa; petunjuk syaratnya
     tampil di Koleksi dan lemparan penjaminnya diatur engine. */
  secret?: { clue: string };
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

export const ZONES: readonly Zone[] = [
  {
    id: "kolam-desa", name: "Kolam Desa", desc: "Tempat semua pemancing legendaris memulai.", ...zoneEcon(0),
    sky: ["#7dd3fc", "#e0f7fa"], water: ["#0e7490", "#083344"], hill: "#2f855a", sun: "#fde68a",
    fish: [
      fish("lele-kampung", "Lele Kampung", "Kumisnya panjang, seleranya sederhana: umpan apa pun disambar.", "#8a7f72", "biasa", "berkumis", 0.9),
      fish("nila-ceria", "Nila Ceria", "Selalu berenang berkelompok seperti lagi arisan.", "#f2a65a", "langka", "standar", 0.85),
      fish("gurame-sultan", "Gurame Sultan", "Berenang pelan-pelan, merasa kolam ini miliknya.", "#c97b4a", "epik", "bulat", 1.15),
      fish("koi-emas", "Koi Emas", "Sisiknya memantulkan matahari sore jadi keping emas.", "#ffc93c", "legendaris", "sirip-besar", 1.0),
      fish("naga-kolam", "Naga Kolam", "Konon menjaga kolam sejak zaman kakek buyutmu.", "#7c5cff", "mitos", "bertanduk", 1.3),
      fish("sepat-pelangi-kolam", "Sepat Pelangi Kolam", "Penghuni khas kolam ini; siripnya berubah warna mengikuti jam makan.", "#ff8fab", "langka", "pipih", 0.75, true),
    ],
    story: { title: "Catatan Kakek Pertama", npc: "Pak Darma, penjaga dermaga", body: "Kakek meninggalkan joran bambu dan peta yang digambar di punggung kalender. Katanya kolam desa hanya halaman pertama; ikan paling sabar pun akhirnya penasaran pada halaman berikutnya." },
    boss: { name: "Naga Kolam Tua", desc: "Penjaga kolam sejak zaman kakek buyut; tanduknya sudah berlumut.", color: "#7c5cff", shape: "bertanduk" },
  },
  {
    id: "sungai-jernih", name: "Sungai Jernih", desc: "Arus deras, ikan gesit, koin mengalir.", ...zoneEcon(1),
    sky: ["#38bdf8", "#fef9c3"], water: ["#0891b2", "#164e63"], hill: "#15803d", sun: "#fef08a",
    fish: [
      fish("wader-kilat", "Wader Kilat", "Kecil-kecil cabai rawit, larinya susah diikuti mata.", "#94a3b8", "biasa", "torpedo", 0.6),
      fish("ikan-mas-sungai", "Ikan Mas Sungai", "Berotot karena tiap hari melawan arus.", "#fb923c", "langka", "standar", 1.0),
      fish("baung-perak", "Baung Perak", "Kumis peraknya bergetar kalau ada umpan mendekat.", "#cbd5e1", "epik", "berkumis", 1.1),
      fish("arwana-sungai", "Arwana Sungai", "Melompat keluar air cuma buat pamer sisik merahnya.", "#f43f5e", "legendaris", "layar", 1.2),
      fish("siluman-arus", "Siluman Arus", "Tidak ada yang melihatnya datang, tahu-tahu senar menegang.", "#06b6d4", "mitos", "ekor-panjang", 1.25),
      fish("belanak-arus-jernih", "Belanak Arus Jernih", "Penghuni khas sungai ini; melompat melawan arus cuma buat olahraga.", "#90e0ef", "langka", "torpedo", 0.8, true),
    ],
    story: { title: "Arus yang Mengingat", npc: "Sari, pengantar kopi", body: "Sungai ini mengingat setiap umpan yang pernah lewat. Sari bilang ikan di sini tidak mengejar umpan tercepat, melainkan pemancing yang tidak panik saat arus menarik senarnya." },
    boss: { name: "Siluman Arus Induk", desc: "Arus sungai sendiri yang mengambil bentuk ikan raksasa.", color: "#06b6d4", shape: "ekor-panjang" },
  },
  {
    id: "danau-kabut", name: "Danau Kabut", desc: "Kabut tebal menyembunyikan ikan bulan.", ...zoneEcon(2),
    sky: ["#818cf8", "#e0e7ff"], water: ["#155e75", "#0c2d3e"], hill: "#365314", sun: "#e7e5e4",
    fish: [
      fish("mujair-kabut", "Mujair Kabut", "Warnanya menyatu dengan kabut pagi.", "#a3a380", "biasa", "standar", 0.9),
      fish("patin-bulan", "Patin Bulan", "Perutnya pucat bercahaya seperti bulan kesiangan.", "#e2e8f0", "langka", "berkumis", 1.2),
      fish("belida-kaca", "Belida Kaca", "Badannya tembus pandang, tulangnya kelihatan.", "#67e8f9", "epik", "belut", 1.05),
      fish("koi-kabut-abadi", "Koi Kabut Abadi", "Muncul hanya saat kabut paling tebal.", "#fda4af", "legendaris", "sirip-besar", 1.0),
      fish("hantu-danau", "Hantu Danau", "Siripnya seperti kain kafan melayang di air.", "#a78bfa", "mitos", "ekor-panjang", 1.2),
      fish("sepat-kabut-perak", "Sepat Kabut Perak", "Penghuni khas danau ini; badannya pipih seperti cermin kecil yang berenang.", "#ced4da", "langka", "kapak", 0.8, true),
    ],
    story: { title: "Lonceng di Tengah Danau", npc: "Mbah Wiryo, penjaga perahu", body: "Saat kabut paling tebal, terdengar lonceng kecil dari tengah danau. Tidak ada yang mengaku membunyikannya. Mbah Wiryo hanya berpesan: kalau mendengarnya, jangan buru-buru menarik." },
    boss: { name: "Hantu Danau Bermahkota", desc: "Kabut danau yang memadat jadi penguasa perairan.", color: "#a78bfa", shape: "ekor-panjang" },
  },
  {
    id: "rawa-bakau", name: "Rawa Bakau", desc: "Akar bakau, air payau, predator rawa.", ...zoneEcon(3),
    sky: ["#f59e0b", "#fde68a"], water: ["#166534", "#052e16"], hill: "#14532d", sun: "#fb923c",
    fish: [
      fish("gabus-rawa", "Gabus Rawa", "Bisa bernapas di lumpur, susah mati gaya.", "#78716c", "biasa", "panjang", 1.0),
      fish("belut-listrik", "Belut Listrik", "Jangan pegang ekornya. Serius.", "#facc15", "langka", "belut", 1.15),
      fish("toman-raksasa", "Toman Raksasa", "Predator rawa yang giginya tidak kenal ampun.", "#dc2626", "epik", "hiu", 1.3),
      fish("arwana-bakau", "Arwana Bakau", "Sisik oranyenya menyala di antara akar bakau.", "#f97316", "legendaris", "layar", 1.15),
      fish("ratu-rawa", "Ratu Rawa", "Semua predator rawa minggir kalau dia lewat.", "#22c55e", "mitos", "berduri", 1.3),
      fish("kakap-bakau-kecil", "Kakap Bakau Kecil", "Penghuni khas rawa ini; kecil-kecil sudah berani menatap predator.", "#e76f51", "langka", "standar", 0.9, true),
    ],
    story: { title: "Akar yang Menjaga", npc: "Rani, pemanjat bakau", body: "Akar bakau menyimpan jalan pulang bagi siapa pun yang tersesat di rawa. Rani menandai akar yang aman dengan pita merah, dan predator rawa seolah menghormati tanda itu." },
    boss: { name: "Ratu Rawa Purba", desc: "Predator tertua rawa; semua akar bakau menunduk padanya.", color: "#22c55e", shape: "berduri" },
  },
  {
    id: "pantai-karang", name: "Pantai Karang", desc: "Terumbu warna-warni dan kakap merah.", ...zoneEcon(4),
    sky: ["#fb7185", "#fde68a"], water: ["#0369a1", "#082f49"], hill: "#0f766e", sun: "#fdba74",
    fish: [
      fish("kerapu-karang", "Kerapu Karang", "Diam di celah karang, mulutnya seperti gua kecil.", "#a16207", "biasa", "bulat", 1.0),
      fish("kakap-merah", "Kakap Merah", "Merahnya bukan malu, memang mahal.", "#ef4444", "langka", "standar", 1.1),
      fish("tuna-karang", "Tuna Karang", "Torpedo hidup yang tidak pernah berhenti berenang.", "#38bdf8", "epik", "torpedo", 1.35),
      fish("hiu-karang", "Hiu Karang", "Siripnya membelah permukaan seperti pisau.", "#64748b", "legendaris", "hiu", 1.5),
      fish("putri-karang", "Putri Karang", "Ekornya seperti gaun pesta di pesta terumbu.", "#ec4899", "mitos", "ekor-panjang", 1.1),
      fish("bawal-karang-emas", "Bawal Karang Emas", "Penghuni khas pantai ini; bulat, berkilau, dan selalu dikawal ikan kecil.", "#f4d35e", "epik", "kapak", 1.0, true),
    ],
    story: { title: "Taman di Bawah Ombak", npc: "Bimo, penyelam karang", body: "Karang di pantai ini tumbuh seperti taman yang dirawat tangan tak terlihat. Bimo menemukan koin tua di celahnya, berukir gambar ikan yang belum pernah ia lihat." },
    boss: { name: "Putri Karang Agung", desc: "Gaun ekornya adalah terumbu yang hidup dan bergerak.", color: "#ec4899", shape: "ekor-panjang" },
  },
  {
    id: "laut-dalam", name: "Laut Dalam", desc: "Gelap, dingin, dan penuh cahaya aneh.", ...zoneEcon(5),
    sky: ["#1e1b4b", "#312e81"], water: ["#0c4a6e", "#020617"], hill: "#111827", sun: "#e0e7ff",
    fish: [
      fish("ikan-lentera", "Ikan Lentera", "Membawa lampu sendiri ke mana-mana.", "#fde047", "biasa", "bercahaya", 0.7),
      fish("anglerfish", "Anglerfish", "Umpan bercahayanya meniru pemancing. Ironis.", "#475569", "langka", "berduri", 0.95),
      fish("cumi-raksasa", "Cumi Raksasa", "Tentakelnya lebih panjang dari perahumu.", "#e879f9", "epik", "tentakel", 1.6),
      fish("naga-palung", "Naga Palung", "Sisiknya berpendar hijau di kegelapan abadi.", "#2dd4bf", "legendaris", "bertanduk", 1.4),
      fish("leviathan-mini", "Leviathan Mini", "Versi mini dari legenda. Tetap saja besar.", "#818cf8", "mitos", "bulat", 1.6),
      fish("ikan-kapak-perak", "Ikan Kapak Perak", "Penghuni khas laut dalam ini; badannya seperti mata kapak yang berenang tegak.", "#e0fbfc", "epik", "kapak", 0.85, true),
    ],
    story: { title: "Lampu yang Tidak Padam", npc: "Dr. Laksmi, peneliti palung", body: "Di kedalaman ini cahaya adalah bahasa. Ikan lentera berkedip dengan pola yang sama tiap tengah malam, seolah menjawab sesuatu yang jauh lebih besar di bawah." },
    boss: { name: "Leviathan Sejati", desc: "Versi yang tidak mini. Sama sekali tidak mini.", color: "#818cf8", shape: "bulat" },
  },
  {
    id: "palung-kristal", name: "Palung Kristal", desc: "Ikan-ikan permata berenang di kegelapan.", ...zoneEcon(6),
    sky: ["#4a044e", "#701a75"], water: ["#581c87", "#17082e"], hill: "#2e1065", sun: "#f0abfc",
    fish: [
      fish("ikan-kristal", "Ikan Kristal", "Berkilau tiap kena cahaya senter dermaga.", "#a5f3fc", "biasa", "segitiga", 0.8),
      fish("ubur-permata", "Ubur Permata", "Berdenyut pelan seperti lampu hias.", "#f0abfc", "langka", "tentakel", 0.9),
      fish("kuda-laut-berlian", "Kuda Laut Berlian", "Berdiri tegak, berkilau, tidak mau kalah gaya.", "#e0f2fe", "epik", "kuda-laut", 0.75),
      fish("phoenix-laut", "Phoenix Laut", "Siripnya seperti api yang tidak padam di air.", "#fb7185", "legendaris", "sirip-besar", 1.2),
      fish("inti-bumi", "Inti Bumi", "Perutnya menyala seperti magma yang terperangkap.", "#f97316", "mitos", "bercahaya", 1.4),
      fish("belut-permata-palung", "Belut Permata Palung", "Penghuni khas palung ini; ruas tubuhnya berkilau seperti untaian permata.", "#c77dff", "epik", "belut", 1.2, true),
    ],
    story: { title: "Ruang Kaca Bumi", npc: "Dr. Laksmi, peneliti palung", body: "Kristal di dinding palung membiaskan cahaya senter jadi ribuan titik. Salah satu titik selalu bergerak melawan arus, dan tidak pernah bisa difoto." },
    boss: { name: "Inti Bumi Terbangun", desc: "Magma yang belajar berenang dan tidak mau tidur lagi.", color: "#f97316", shape: "bercahaya" },
  },
  {
    id: "samudra-bintang", name: "Samudra Bintang", desc: "Ujung peta lama. Di sini ikan berenang di galaksi.", ...zoneEcon(7),
    sky: ["#020617", "#1e3a8a"], water: ["#1d4ed8", "#020617"], hill: "#0f172a", sun: "#fef9c3",
    fish: [
      fish("ikan-nebula", "Ikan Nebula", "Pola di sisiknya seperti awan gas antarbintang.", "#c084fc", "biasa", "bercahaya", 0.85),
      fish("paus-bintang", "Paus Bintang", "Nyanyiannya terdengar seperti radio luar angkasa.", "#60a5fa", "langka", "bulat", 1.7),
      fish("koi-galaksi", "Koi Galaksi", "Bintik-bintiknya membentuk rasi yang tidak dikenal.", "#f472b6", "epik", "sirip-besar", 1.0),
      fish("naga-kosmik", "Naga Kosmik", "Ekornya meninggalkan jejak cahaya seperti komet.", "#34d399", "legendaris", "ekor-panjang", 1.45),
      fish("dewa-samudra", "Dewa Samudra", "Matanya seperti dua matahari kecil.", "#fbbf24", "mitos", "bertanduk", 1.5),
      fish("pari-nebula-bintang", "Pari Nebula Bintang", "Penghuni khas samudra ini; sayapnya bertabur bintang yang tidak ada di peta langit.", "#b388ff", "epik", "pari", 1.3, true),
    ],
    story: { title: "Ujung Peta Lama", npc: "Kapten Arka, pelaut tua", body: "Peta kakek berhenti di samudra ini, dengan tulisan kecil: di sini langit mulai berenang. Kapten Arka mengaku pernah melihat ikan melintasi bulan tanpa menyentuh air." },
    boss: { name: "Dewa Samudra Pertama", desc: "Matanya dua matahari kecil, ekornya menyapu rasi bintang.", color: "#fbbf24", shape: "bertanduk" },
  },
  {
    id: "sungai-bawah-tanah", name: "Sungai Bawah Tanah", desc: "Sungai gelap di bawah gunung; gema tangkapanmu membesar.", ...zoneEcon(8),
    sky: ["#0b2530", "#123a3a"], water: ["#0e4d4e", "#041e24"], hill: "#12332b", sun: "#7ef0c1",
    mechanic: {
      id: "gema", name: "Gema Gua",
      desc: "Tangkapan beruntun di zona ini menumpuk Gema (maks 10), tiap tumpukan +3% nilai tangkapan berikutnya. Pindah zona atau ikan besar lepas mengosongkan Gema — berkemah di sini lebih untung daripada bolak-balik.",
    },
    fish: [
      fish("lele-gua-buta", "Lele Gua Buta", "Matanya hilang dimakan gelap, kumisnya yang jadi mata.", "#9aa5a1", "biasa", "berkumis", 0.9),
      fish("sidat-gema", "Sidat Gema", "Bergerak mengikuti pantulan suara di dinding gua.", "#57cc99", "langka", "belut", 1.2),
      fish("pari-batu-sungai", "Pari Batu Sungai", "Pipih seperti batu sungai, diam menunggu mangsa lewat.", "#6c757d", "epik", "pari", 1.25),
      fish("arwana-kristal-gua", "Arwana Kristal Gua", "Sisiknya memantulkan cahaya kristal gua jadi pelangi kecil.", "#b8f1cc", "legendaris", "layar", 1.15),
      fish("naga-bawah-tanah", "Naga Bawah Tanah", "Tanduknya menggaruk langit-langit gua tiap berenang ke hulu.", "#2ec4b6", "mitos", "bertanduk", 1.5),
      fish("ratu-sungai-gelap", "Ratu Sungai Gelap", "Penghuni khas sungai ini; ekornya seperti gaun malam tanpa bintang.", "#e0aaff", "legendaris", "ekor-panjang", 1.2, true),
    ],
    story: { title: "Sungai di Bawah Gunung", npc: "Nara, pemandu gua", body: "Gema di sungai bawah tanah mengembalikan suara lebih besar dari aslinya. Nara bilang itu cara gua mengajari pemancing: kesabaran yang diulang akan terdengar sampai jauh." },
    boss: { name: "Naga Bawah Tanah Agung", desc: "Tanduknya menggaruk langit-langit gua; gemanya jadi badai.", color: "#2ec4b6", shape: "bertanduk" },
  },
  {
    id: "danau-obsidian", name: "Danau Obsidian", desc: "Airnya sehitam kaca vulkanik dan memantulkan segalanya.", ...zoneEcon(9),
    sky: ["#1a1025", "#3b1d4d"], water: ["#241332", "#07030d"], hill: "#170b24", sun: "#e0aaff",
    mechanic: {
      id: "pantulan", name: "Pantulan Obsidian",
      desc: "Tiap lemparan ke-5 di zona ini nilainya ×2,2. Penghitungnya terlihat di layar mancing — matikan auto-cast menjelang lemparan ke-5 supaya pantulannya tidak terbuang, dan jangan sampai ikan besarnya lepas.",
    },
    fish: [
      fish("ikan-kaca-hitam", "Ikan Kaca Hitam", "Badannya seperti serpihan kaca vulkanik yang berenang.", "#343a40", "biasa", "segitiga", 0.8),
      fish("belut-obsidian", "Belut Obsidian", "Licin, hitam, dan tepinya setajam pisau batu.", "#5a189a", "langka", "belut", 1.15),
      fish("kakap-cermin-danau", "Kakap Cermin Danau", "Sisiknya memantulkan wajahmu sebelum menyambar umpan.", "#adb5bd", "epik", "kapak", 1.1),
      fish("pari-obsidian", "Pari Obsidian", "Sayapnya membelah air hitam tanpa suara.", "#7209b7", "legendaris", "pari", 1.35),
      fish("leviathan-kaca", "Leviathan Kaca", "Raksasa tembus pandang dengan jantung ungu menyala.", "#4361ee", "mitos", "bertanduk", 1.65),
      fish("mahkota-obsidian", "Mahkota Obsidian", "Penghuni khas danau ini; duri kepalanya seperti mahkota raja vulkanik.", "#f72585", "legendaris", "mahkota", 1.1, true),
    ],
    story: { title: "Cermin Hitam Pertama", npc: "Vera, pengrajin kaca", body: "Danau obsidian memantulkan wajah lebih tua dari pemiliknya. Vera tidak takut; katanya pantulan itu hanya menunjukkan pemancing yang akan datang kalau ia tidak menyerah." },
    boss: { name: "Leviathan Kaca Retak", desc: "Jantung ungunya berdenyut di balik badan tembus pandang.", color: "#4361ee", shape: "bertanduk" },
  },
  {
    id: "laut-awan", name: "Laut Awan", desc: "Berlayar di atas awan; ikannya berenang di langit.", ...zoneEcon(10),
    sky: ["#7cc7ff", "#e8f7ff"], water: ["#5aa9e6", "#1d4e89"], hill: "#bfe3ff", sun: "#fff3b0",
    mechanic: {
      id: "angin-awan", name: "Angin Awan",
      desc: "Siklus 8 lemparan: 3 lemparan pertama Angin Naik menaikkan peluang Epik ke atas (bobot ×1,35). Jendelanya terlihat di layar mancing — mancing manual saat Angin Naik, jangan biarkan auto-cast menghabiskannya.",
    },
    fish: [
      fish("ikan-awan-kecil", "Ikan Awan Kecil", "Selembut kapas, secepat angin pagi.", "#e0fbfc", "biasa", "bulat", 0.7),
      fish("layur-angin", "Layur Angin", "Panjang dan tipis seperti pita yang diterbangkan angin.", "#90e0ef", "langka", "belut", 1.25),
      fish("pari-awan", "Pari Awan", "Melayang di atas lautan awan seperti layang-layang hidup.", "#caf0f8", "epik", "pari", 1.3),
      fish("koi-langit", "Koi Langit", "Siripnya seperti sayap burung camar.", "#ffb4a2", "legendaris", "sirip-besar", 1.05),
      fish("naga-awan", "Naga Awan", "Badannya bergulung seperti awan badai yang jinak.", "#ffd6ff", "mitos", "ekor-panjang", 1.55),
      fish("ikan-sayap-senja", "Ikan Sayap Senja", "Penghuni khas laut awan; sayapnya berwarna langit jam enam sore.", "#ff9e6d", "legendaris", "sirip-besar", 1.0, true),
    ],
    story: { title: "Dermaga di Atas Awan", npc: "Pilot Bara, pengantar pos langit", body: "Pos langit mengantar surat ke dermaga yang tidak ada di tanah. Bara pernah menerima balasan tanpa nama pengirim, isinya hanya gambar ikan bersayap senja." },
    boss: { name: "Naga Awan Badai", desc: "Awan badai yang jinak sampai ada yang menantangnya.", color: "#ffd6ff", shape: "ekor-panjang" },
  },
  {
    id: "kepulauan-kabut-abadi", name: "Kepulauan Kabut Abadi", desc: "Pulau-pulau yang tidak pernah lepas dari kabut.", ...zoneEcon(11),
    sky: ["#5b7a8c", "#c7d8dc"], water: ["#2c5f6e", "#0b2b33"], hill: "#33565a", sun: "#e8f6f3",
    mechanic: {
      id: "jejak-kabut", name: "Jejak Kabut",
      desc: "Tangkapan tanpa mutasi menumpuk Jejak (maks 20), tiap jejak +10% peluang mutasi berikutnya. Dapat mutasi mengosongkan Jejak — zona ini tempat berburu Albino, Emas, Kristal, dan Raksasa.",
    },
    fish: [
      fish("mujair-kabut-abadi", "Mujair Kabut Abadi", "Tidak pernah melihat matahari, tidak peduli juga.", "#a3b18a", "biasa", "standar", 0.95),
      fish("belida-kabut", "Belida Kabut", "Muncul dari kabut, hilang lagi sebelum sempat difoto.", "#ced4da", "langka", "belut", 1.1),
      fish("kerapu-pulau-hantu", "Kerapu Pulau Hantu", "Menjaga bangkai kapal yang tidak ada di peta mana pun.", "#588157", "epik", "bulat", 1.2),
      fish("arwana-kabut-perak", "Arwana Kabut Perak", "Sisik peraknya berkilau samar di balik kabut.", "#dee2e6", "legendaris", "layar", 1.15),
      fish("penguasa-kabut", "Penguasa Kabut", "Tanduknya adalah mercusuar terakhir di kepulauan ini.", "#84a98c", "mitos", "bertanduk", 1.5),
      fish("putri-kepulauan-kabut", "Putri Kepulauan Kabut", "Penghuni khas kepulauan ini; ekornya meninggalkan jejak kabut merah muda.", "#ffc8dd", "legendaris", "ekor-panjang", 1.15, true),
    ],
    story: { title: "Pulau yang Berpindah", npc: "Nenek Sinta, penjaga mercusuar", body: "Pulau-pulau di kepulauan ini tidak pernah berada di tempat yang sama dua pagi berturut-turut. Mercusuar Nenek Sinta adalah satu-satunya yang tidak ikut berpindah." },
    boss: { name: "Penguasa Kabut Abadi", desc: "Tanduknya mercusuar terakhir; kabut adalah jubahnya.", color: "#84a98c", shape: "bertanduk" },
  },
  {
    id: "palung-matahari", name: "Palung Matahari", desc: "Palung vulkanik yang menyala; makin lama berkemah, makin panas.", ...zoneEcon(12),
    sky: ["#3d0c02", "#7c2d12"], water: ["#9a3412", "#1c0a00"], hill: "#431407", sun: "#ffd166",
    mechanic: {
      id: "surya", name: "Pasang Matahari",
      desc: "Tangkapan mendarat menumpuk Panas (maks 8): tiap tumpukan +4% nilai tangkapan, tetapi tegangan minigame naik +3% per tumpukan. Ikan besar lepas atau pindah zona mengosongkan Panas — berkemah makin untung dan makin berbahaya.",
    },
    fish: [
      fish("ikan-abu-surya", "Ikan Abu Surya", "Sisiknya seperti abu hangat yang belum padam.", "#b08968", "biasa", "standar", 0.9),
      fish("kakap-bara", "Kakap Bara", "Siripnya menyala oranye seperti bara ditiup angin.", "#fb8500", "langka", "bulat", 1.1),
      fish("pari-lidah-api", "Pari Lidah Api", "Sayapnya menjilat air seperti lidah api raksasa.", "#ef476f", "epik", "pari", 1.35),
      fish("arwana-matahari", "Arwana Matahari", "Melompat dan sesaat menutupi matahari palung.", "#ffd166", "legendaris", "layar", 1.2),
      fish("serafim-palung", "Serafim Palung", "Sayap siripnya berlapis cahaya; air di sekitarnya mendidih pelan.", "#fff3b0", "ilahi", "sirip-besar", 1.3),
      fish("raja-palung-matahari", "Raja Palung Matahari", "Penghuni khas palung ini; tanduknya adalah mahkota api yang tidak pernah padam.", "#ff6d00", "mitos", "mahkota", 1.6, true),
    ],
    story: { title: "Matahari di Bawah Laut", npc: "Vera, pengrajin kaca", body: "Vera mengikuti koin tua dari pantai karang sampai ke palung ini. Ukiran ikannya ternyata Serafim Palung, dan koin itu hangat bahkan setelah semalaman di air dingin." },
    boss: { name: "Raja Palung Matahari Agung", desc: "Mahkota apinya membuat senar terasa panas di tangan.", color: "#ff6d00", shape: "bertanduk" },
  },
  {
    id: "samudra-cermin", name: "Samudra Cermin", desc: "Permukaannya memantulkan langit dan mutasi ikanmu.", ...zoneEcon(13),
    sky: ["#0f2027", "#2c5364"], water: ["#203a43", "#050d12"], hill: "#102a33", sun: "#e0fbfc",
    mechanic: {
      id: "cermin", name: "Pantulan Mutasi",
      desc: "Sesudah tangkapan bermutasi mendarat, lemparan berikutnya berpeluang 30% memantulkan mutasi yang sama persis. Pantulan hanya sekali — mancing manual dan jangan biarkan auto-cast menghabiskannya.",
    },
    fish: [
      fish("ikan-perak-pantul", "Ikan Perak Pantul", "Badannya memantulkan ikan di sebelahnya, bukan dirinya.", "#dee2e6", "biasa", "standar", 0.85),
      fish("belanak-cermin", "Belanak Cermin", "Melompat berpasangan dengan bayangannya sendiri.", "#a9d6e5", "langka", "torpedo", 0.9),
      fish("kakap-kembar", "Kakap Kembar", "Selalu berenang berdua; yang satu mungkin cuma pantulan.", "#89c2d9", "epik", "bulat", 1.1),
      fish("pari-cermin-retak", "Pari Cermin Retak", "Sayapnya berfaset seperti cermin yang retak seribu.", "#c77dff", "legendaris", "pari", 1.35),
      fish("dewi-pantulan", "Dewi Pantulan", "Wajahnya adalah wajah pemancing yang menatapnya, versi lebih berani.", "#f1fa8c", "ilahi", "ekor-panjang", 1.25),
      fish("penguasa-dua-wajah", "Penguasa Dua Wajah", "Penghuni khas samudra ini; satu wajah menghadap masa lalu, satu lagi masa depan.", "#e0aaff", "mitos", "mahkota", 1.5, true),
    ],
    story: { title: "Dua Wajah Samudra", npc: "Kapten Arka, pelaut tua", body: "Arka pernah melihat dirinya sendiri memancing dari perahu yang sama, sepuluh tahun lebih muda. Pemuda itu mengangguk, lalu melempar umpan ke arah yang berlawanan." },
    boss: { name: "Penguasa Dua Wajah Agung", desc: "Melawan dirinya sendiri saja sudah cukup; kamu bonus.", color: "#e0aaff", shape: "berduri" },
  },
  {
    id: "gerbang-akhir-langit", name: "Gerbang Akhir Langit", desc: "Ambang terakhir sebelum inti semesta; gerbangnya bergilir membuka berkah.", ...zoneEcon(14),
    sky: ["#1a0533", "#4a148c"], water: ["#311b92", "#0a0618"], hill: "#1e0a3c", sun: "#ffe9a8",
    mechanic: {
      id: "gerbang", name: "Gerbang Bergilir",
      desc: "Siklus 6 lemparan: 2 lemparan Rarity Naik (bobot Epik ke atas ×1,4), 2 Mutasi Naik (peluang mutasi ×2), 2 Nilai Naik (nilai ×1,35 tetapi tegangan minigame +15%). Jendelanya terlihat — rencanakan lemparan manualmu.",
    },
    fish: [
      fish("ikan-anak-tangga-langit", "Ikan Anak Tangga Langit", "Berenang naik-turun seperti menaiki tangga tak terlihat.", "#bdb2ff", "biasa", "segitiga", 0.8),
      fish("layur-gerbang", "Layur Gerbang", "Panjangnya seperti kunci yang membuka ambang langit.", "#ffc8dd", "langka", "belut", 1.3),
      fish("pari-penjaga-awan", "Pari Penjaga Awan", "Berpatroli di ambang gerbang, memeriksa siapa yang lewat.", "#a2d2ff", "epik", "pari", 1.3),
      fish("koi-ambang-fajar", "Koi Ambang Fajar", "Sisiknya berwarna langit lima menit sebelum matahari terbit.", "#ffafcc", "legendaris", "sirip-besar", 1.1),
      fish("naga-gerbang-terakhir", "Naga Gerbang Terakhir", "Badannya melingkari gerbang; kepalanya menjaga, ekornya mengunci.", "#cdb4db", "mitos", "bertanduk", 1.6),
      fish("malaikat-komet", "Malaikat Komet", "Penghuni khas gerbang ini; ekornya meninggalkan jejak komet yang tidak pernah padam.", "#ffe9a8", "kosmik", "ekor-panjang", 1.4, true),
    ],
    story: { title: "Ambang Terakhir", npc: "Pilot Bara, pengantar pos langit", body: "Surat balasan tanpa pengirim itu akhirnya terbaca di cahaya gerbang: jangan takut pada ikan terakhir, takutlah berhenti penasaran sebelum melihatnya." },
    boss: { name: "Naga Gerbang Terakhir Agung", desc: "Penjaga ambang; ia menguji kesabaran, bukan kekuatan.", color: "#cdb4db", shape: "bertanduk" },
  },
  {
    id: "inti-samudra-semesta", name: "Inti Samudra Semesta", desc: "Jantung semua perairan. Di sini denyutmu dan denyut samudra sama.", ...zoneEcon(15),
    sky: ["#000000", "#12002f"], water: ["#1b0640", "#000000"], hill: "#0d0221", sun: "#ffffff",
    mechanic: {
      id: "inti", name: "Inti Berdenyut",
      desc: "Menang minigame ikan besar menumpuk Denyut (maks 5): tiap tumpukan +8% nilai semua tangkapan. Ikan besar lepas mengosongkan Denyut dan auto-cast tidak menumpuknya — inti menghargai tanganmu sendiri.",
    },
    fish: [
      fish("ikan-debu-bintang", "Ikan Debu Bintang", "Terbuat dari debu bintang yang menolak jadi bintang.", "#e0e1dd", "biasa", "bercahaya", 0.75),
      fish("belut-gravitasi", "Belut Gravitasi", "Air melengkung mengikuti badannya yang panjang.", "#9d4edd", "langka", "belut", 1.35),
      fish("kakap-lubang-hitam", "Kakap Lubang Hitam", "Mulutnya menarik cahaya dan umpan sama rakusnya.", "#3a0ca3", "epik", "bulat", 1.25),
      fish("pari-galaksi-inti", "Pari Galaksi Inti", "Sayapnya memuat galaksi spiral yang berputar pelan.", "#7209b7", "legendaris", "pari", 1.5),
      fish("leviathan-semesta", "Leviathan Semesta", "Setiap sisiknya adalah samudra yang pernah kamu kunjungi.", "#4361ee", "mitos", "bertanduk", 1.8),
      fish("jantung-samudra-semesta", "Jantung Samudra Semesta", "Penghuni khas inti ini; denyutnya adalah pasang surut semua perairan.", "#f72585", "kosmik", "bercahaya", 1.6, true),
    ],
    story: { title: "Halaman Terakhir Peta", npc: "Catatan Kakek, halaman terakhir", body: "Di halaman terakhir peta, kakek menulis: kalau kamu membaca ini, berarti kamu sudah sejauh yang dulu cuma kubayangkan. Sisanya, gambar sendiri petamu." },
    boss: { name: "Jantung Samudra Semesta Agung", desc: "Bos terakhir versi ini; denyutnya menguji semua yang kamu pelajari.", color: "#f72585", shape: "bercahaya" },
  },

];

export const zoneById = (id: string): Zone =>
  ZONES.find((z) => z.id === id) ?? ZONES[0]!;

export const zoneIndexById = (id: string): number =>
  Math.max(0, ZONES.findIndex((z) => z.id === id));

/* 4 ikan rahasia: tidak tinggal di satu zona dan tidak masuk
   bobot tangkapan biasa. Syaratnya progres yang terlihat di
   Koleksi; terpenuhi berarti lemparan penjamin berikutnya di
   zona syarat pasti ikan ini (engine/actions.ts). */
export const SECRET_FISH: readonly FishSpecies[] = [
  {
    id: "saksi-aurora-terakhir", name: "Saksi Aurora Terakhir",
    desc: "Menyaksikan aurora pertama dan berjanji menyaksikan yang terakhir.",
    color: "#ffe9a8", rarityId: "ilahi", shape: "bercahaya", sizeFactor: 1.35,
    secret: { clue: "Tangkap 3 ikan Epik ke atas saat cuaca Aurora di zona 13 ke atas. Lemparan berikutnya di zona 13 ke atas pasti dia." },
  },
  {
    id: "penjaga-empat-gerbang", name: "Penjaga Empat Gerbang",
    desc: "Empat gerbang perairan pernah ia jaga; sekarang ia menunggu penantang yang cukup berani.",
    color: "#84a98c", rarityId: "mitos", shape: "berduri", sizeFactor: 1.55,
    secret: { clue: "Kalahkan bos di 4 zona berbeda. Lemparan berikutnya di zona 8 ke atas pasti dia." },
  },
  {
    id: "ratu-empat-mutasi", name: "Ratu Empat Mutasi",
    desc: "Albino, Emas, Kristal, dan Raksasa pernah singgah di sisiknya dalam satu malam.",
    color: "#ffd700", rarityId: "mitos", shape: "sirip-besar", sizeFactor: 1.3,
    secret: { clue: "Kumpulkan keempat jenis mutasi (Albino, Emas, Kristal, Raksasa), lalu mancing malam hari di zona 12 ke atas — lemparan itu pasti dia." },
  },
  {
    id: "anak-pelayaran-kedua", name: "Anak Pelayaran Kedua",
    desc: "Lahir dari musim yang sudah lewat dua kali; mutiara adalah mainannya.",
    color: "#c77dff", rarityId: "kosmik", shape: "ekor-panjang", sizeFactor: 1.5,
    secret: { clue: "Selesaikan Pelayaran kedua, lalu kalahkan bos zona 16 atau tangkap ikan Kosmik malam hari di zona 16. Lemparan berikutnya di zona 16 pasti dia." },
  },
];

export const ALL_FISH: readonly FishSpecies[] = [
  ...ZONES.flatMap((z) => z.fish),
  ...SECRET_FISH,
];
export const FISH_IDS: ReadonlySet<string> = new Set(ALL_FISH.map((f) => f.id));
export const fishById = (id: string): FishSpecies | undefined =>
  ALL_FISH.find((f) => f.id === id);

/* Pemetaan save lama: kunci koleksi "indeksZona-indeksRarity" dan
   field zone/unlocked berbasis indeks dipetakan ke ID tetap di sini.
   Format lama hanya mengenal 8 zona dan 5 rarity pertama, jadi
   indeks di luar itu bukan save lama yang sah. */
export const LEGACY_ZONE_COUNT = 8;
export const LEGACY_RARITY_COUNT = 5;
export function legacyFishId(zoneIndex: number, rarityIdx: number): string | null {
  if (zoneIndex < 0 || zoneIndex >= LEGACY_ZONE_COUNT) return null;
  if (rarityIdx < 0 || rarityIdx >= LEGACY_RARITY_COUNT) return null;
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
  kucing: { name: "Kucing Pemancing", desc: "Setia menunggu di dermaga. Dibayar ikan.", icon: "cat" },
  teman: { name: "Teman Mancing", desc: "Bawa kopi dan cerita yang sama tiap hari.", icon: "users" },
  perahu: { name: "Perahu Kecil", desc: "Satu perahu, satu joran, nol drama.", icon: "sailboat" },
  jaring: { name: "Jaring Pintar", desc: "Jaring yang tahu ikan mana yang mahal.", icon: "layout-grid" },
  drone: { name: "Drone Umpan", desc: "Mengantar umpan tepat ke mulut ikan.", icon: "send" },
  kapal: { name: "Kapal Nelayan", desc: "Kru lengkap, dapur jalan, ikan naik terus.", icon: "ship" },
  armada: { name: "Armada Laut", desc: "Sepuluh kapal, satu komando: panen.", icon: "anchor" },
  stasiun: { name: "Stasiun Palung", desc: "Basis bawah laut dengan joran robot.", icon: "satellite" },
  gerbang: { name: "Gerbang Bintang", desc: "Memancing langsung dari dimensi sebelah.", icon: "rocket" },
  "pelabuhan-terapung": { name: "Pelabuhan Terapung", desc: "Dermaga raksasa yang mengikuti arus sungai bawah tanah.", icon: "waves" },
  "menara-arus": { name: "Menara Arus", desc: "Menara kaca obsidian yang memantulkan umpan ke segala arah.", icon: "radio-tower" },
  "kota-dermaga": { name: "Kota Dermaga", desc: "Kota kecil di atas awan, isinya pemancing semua.", icon: "building" },
  "armada-awan": { name: "Armada Awan", desc: "Kapal-kapal kabut yang berlayar tanpa pernah terlihat.", icon: "cloud" },
  "stasiun-matahari": { name: "Stasiun Matahari", desc: "Stasiun apung bertenaga palung vulkanik; jorannya tidak pernah dingin.", icon: "sun" },
  "cermin-samudra": { name: "Cermin Samudra", desc: "Cermin raksasa yang memantulkan umpan ke dua perairan sekaligus.", icon: "layers" },
  "jantung-semesta": { name: "Jantung Semesta", desc: "Mesin berdenyut yang memancing mengikuti pasang surut semesta.", icon: "heart-pulse" },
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
  joran: { name: "Joran Sakti", desc: "Hasil tangkapan manual naik besar di awal, lalu melambat. Tanpa batas level.", icon: "zap" },
  umpan: { name: "Umpan Wangi", desc: "Peluang ikan langka ke atas naik per level, termasuk Ilahi dan Kosmik saat zonanya terbuka.", icon: "bug" },
  reel: { name: "Reel Kilat", desc: "Lemparan berikutnya lebih cepat per level (paling cepat 0,65 detik).", icon: "timer" },
  tas: { name: "Tas Pendingin", desc: "Tiap level menambah +45% penghasilan otomatis dasar (tidak majemuk, tanpa batas).", icon: "backpack" },
  magnet: { name: "Magnet Koin", desc: "Peluang tangkapan KRITIS +0,6% per level (maks 35%) dan nilainya naik.", icon: "magnet" },
  lampu: { name: "Lampu Dermaga", desc: "Penghasilan saat offline +0,5% per level (dasar 4%, maks 12% sebelum skill).", icon: "lightbulb" },
};

export const UPGRADES: readonly UpgradeDef[] = LIVE.upgrades.map((u) => ({
  id: u.id,
  name: UPGRADE_PRESENTATION[u.id]?.name ?? u.id,
  desc: UPGRADE_PRESENTATION[u.id]?.desc ?? "",
  cost: u.cost,
  growth: u.growth,
  icon: UPGRADE_PRESENTATION[u.id]?.icon ?? "arrow-up",
}));
