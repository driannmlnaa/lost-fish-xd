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
  | "mythicCount" | "species" | "ilahi" | "kosmik"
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
  { id: "catch10", name: "Pemancing Pemula", desc: "Tangkap 10 ikan", gems: 0, metric: "catches", target: 10 },
  { id: "catch100", name: "Tangan Terbiasa", desc: "Tangkap 100 ikan", gems: 0, metric: "catches", target: 100 },
  { id: "catch1000", name: "Raja Dermaga", desc: "Tangkap 1.000 ikan", gems: 0, metric: "catches", target: 1000 },
  { id: "catch10000", name: "Legenda Hidup", desc: "Tangkap 10.000 ikan", gems: 0, metric: "catches", target: 10000 },
  { id: "earn10k", name: "Dompet Menggembung", desc: "Hasilkan total 10.000 koin", gems: 0, metric: "lifetimeEarned", target: 10000 },
  { id: "earn1m", name: "Jutawan Kolam", desc: "Hasilkan total 1.000.000 koin", gems: 0, metric: "lifetimeEarned", target: 1000000 },
  { id: "earn100m", name: "Sultan Samudra", desc: "Hasilkan total 100.000.000 koin", gems: 0, metric: "lifetimeEarned", target: 100000000 },
  { id: "earn10b", name: "Penguasa Ekonomi Ikan", desc: "Hasilkan total 10.000.000.000 koin", gems: 0, metric: "lifetimeEarned", target: 10000000000 },
  { id: "gen10", name: "Punya Tim", desc: "Miliki 10 pembantu otomatis", gems: 0, metric: "generatorTotal", target: 10 },
  { id: "gen50", name: "Perusahaan Perikanan", desc: "Miliki 50 pembantu otomatis", gems: 0, metric: "generatorTotal", target: 50 },
  { id: "gen150", name: "Imperium Laut", desc: "Miliki 150 pembantu otomatis", gems: 0, metric: "generatorTotal", target: 150 },
  { id: "zone3", name: "Penjelajah", desc: "Buka zona ke-3 (Danau Kabut)", gems: 0, metric: "unlockedZones", target: 3 },
  { id: "zone6", name: "Penyelam Palung", desc: "Buka zona ke-6 (Laut Dalam)", gems: 0, metric: "unlockedZones", target: 6 },
  { id: "zone8", name: "Sampai Samudra Bintang", desc: "Buka zona ke-8 (Samudra Bintang)", gems: 0, metric: "unlockedZones", target: 8 },
  { id: "mythic1", name: "Sentuhan Mitos", desc: "Tangkap 1 ikan Mitos", gems: 0, metric: "mythicCount", target: 1 },
  { id: "mythic10", name: "Pemburu Mitos", desc: "Tangkap 10 ikan Mitos", gems: 0, metric: "mythicCount", target: 10 },
  { id: "golden1", name: "Refleks Emas", desc: "Tangkap 1 Ikan Emas yang lewat", gems: 0, metric: "goldenCaught", target: 1 },
  { id: "prestige1", name: "Musim Baru", desc: "Lakukan Pindah Musim pertama", gems: 0, metric: "prestigeCount", target: 1 },
  { id: "prestige3", name: "Abadi", desc: "Pindah Musim 3 kali", gems: 0, metric: "prestigeCount", target: 3 },
];


/* 41 achievement Giliran 7 (total 60 bersama 19 lama). Kategori
   bervariasi perilaku: bukan sekadar tangga angka yang sama —
   koleksi, mutasi per jenis, rekor, minigame sempurna, bos per
   zona, peralatan, event, misi harian, cerita, dan prestige. */
const NEW_ACHIEVEMENT_DEFS: readonly Achievement[] = [
  { id: "catch50000", name: "Armada Satu Orang", desc: "Tangkap 50.000 ikan", gems: 0, metric: "catches", target: 50000, category: "Tangkapan" },
  { id: "casts20000", name: "Lengan Baja", desc: "Lempar umpan 20.000 kali", gems: 0, metric: "casts", target: 20000, category: "Tangkapan" },
  { id: "crit1000", name: "Seribu Ledakan", desc: "Dapatkan 1.000 tangkapan kritis", gems: 0, metric: "crits", target: 1000, category: "Tangkapan" },
  { id: "species25", name: "Album Mulai Penuh", desc: "Miliki 25 spesies di koleksi", gems: 0, metric: "species", target: 25, category: "Koleksi" },
  { id: "species50", name: "Setengah Samudra", desc: "Miliki 50 spesies di koleksi", gems: 0, metric: "species", target: 50, category: "Koleksi" },
  { id: "species80", name: "Hampir Lengkap", desc: "Miliki 80 spesies di koleksi", gems: 0, metric: "species", target: 80, category: "Koleksi" },
  { id: "species100", name: "Seratus Ikan Sempurna", desc: "Lengkapi 100 spesies, termasuk 4 ikan rahasia", gems: 0, metric: "species", target: 100, category: "Koleksi" },
  { id: "ilahi1", name: "Sentuhan Ilahi", desc: "Tangkap ikan Ilahi pertama (mulai zona 13)", gems: 0, metric: "ilahi", target: 1, category: "Koleksi" },
  { id: "kosmik1", name: "Sentuhan Kosmik", desc: "Tangkap ikan Kosmik pertama (mulai zona 15)", gems: 0, metric: "kosmik", target: 1, category: "Koleksi" },
  { id: "mutasi10", name: "Pemburu Aneh", desc: "Tangkap 10 ikan bermutasi", gems: 0, metric: "mutations", target: 10, category: "Mutasi & Rekor" },
  { id: "mutasi100", name: "Kolektor Mutasi", desc: "Tangkap 100 ikan bermutasi", gems: 0, metric: "mutations", target: 100, category: "Mutasi & Rekor" },
  { id: "albino1", name: "Putih Pucat", desc: "Tangkap mutasi Albino pertama", gems: 0, metric: "mutationAlbino", target: 1, category: "Mutasi & Rekor" },
  { id: "emasMutasi1", name: "Sisik Emas", desc: "Tangkap mutasi Emas pertama", gems: 0, metric: "mutationEmas", target: 1, category: "Mutasi & Rekor" },
  { id: "kristal1", name: "Tembus Cahaya", desc: "Tangkap mutasi Kristal pertama", gems: 0, metric: "mutationKristal", target: 1, category: "Mutasi & Rekor" },
  { id: "raksasa1", name: "Raksasa Bangun", desc: "Tangkap mutasi Raksasa pertama", gems: 0, metric: "mutationRaksasa", target: 1, category: "Mutasi & Rekor" },
  { id: "rekor100", name: "Seratus Kilo", desc: "Pegang rekor spesies seberat 100 kg", gems: 0, metric: "biggestWeight", target: 100, category: "Mutasi & Rekor" },
  { id: "rekor1000", name: "Satu Ton", desc: "Pegang rekor spesies seberat 1.000 kg", gems: 0, metric: "biggestWeight", target: 1000, category: "Mutasi & Rekor" },
  { id: "zone12", name: "Kepulauan Terakhir Kabut", desc: "Buka zona ke-12 (Kepulauan Kabut Abadi)", gems: 0, metric: "unlockedZones", target: 12, category: "Zona & Pembantu" },
  { id: "zone16", name: "Sampai Inti Semesta", desc: "Buka zona ke-16 (Inti Samudra Semesta)", gems: 0, metric: "unlockedZones", target: 16, category: "Zona & Pembantu" },
  { id: "gen500", name: "Kota Pemancing", desc: "Miliki 500 pembantu otomatis sekaligus", gems: 0, metric: "generatorTotal", target: 500, category: "Zona & Pembantu" },
  { id: "milestone200", name: "Dua Ratus Sejenis", desc: "Miliki 200 unit satu jenis pembantu", gems: 0, metric: "milestoneMax", target: 200, category: "Zona & Pembantu" },
  { id: "sinergi3", name: "Tiga Sinergi Menyala", desc: "Aktifkan 3 sinergi pembantu sekaligus", gems: 0, metric: "synergyActive", target: 3, category: "Zona & Pembantu" },
  { id: "reel100", name: "Penakluk Ikan Besar", desc: "Menangkan 100 minigame tarik ikan", gems: 0, metric: "reelWins", target: 100, category: "Minigame & Bos" },
  { id: "perfect25", name: "Tanpa Zona Merah", desc: "Raih 25 tangkapan sempurna", gems: 0, metric: "perfect", target: 25, category: "Minigame & Bos" },
  { id: "bos1", name: "Bos Pertama Tumbang", desc: "Kalahkan bos zona pertamamu", gems: 0, metric: "bossWins", target: 1, category: "Minigame & Bos" },
  { id: "bos8", name: "Delapan Gerbang", desc: "Kalahkan bos di 8 zona berbeda", gems: 0, metric: "bossDistinct", target: 8, category: "Minigame & Bos" },
  { id: "bos16", name: "Semua Bos Tumbang", desc: "Kalahkan bos di 16 zona berbeda", gems: 0, metric: "bossDistinct", target: 16, category: "Minigame & Bos" },
  { id: "gear3", name: "Mulai Berdandan", desc: "Miliki 3 pilihan peralatan alternatif", gems: 0, metric: "gearAltOwned", target: 3, category: "Sistem" },
  { id: "gear12", name: "Lemari Peralatan Penuh", desc: "Miliki semua 12 pilihan peralatan alternatif", gems: 0, metric: "gearAltOwned", target: 12, category: "Sistem" },
  { id: "event5", name: "Pengambil Keputusan", desc: "Pilih jawaban pada 5 event acak", gems: 0, metric: "eventChoices", target: 5, category: "Sistem" },
  { id: "harian20", name: "Rutin Dermaga", desc: "Selesaikan 20 misi harian", gems: 0, metric: "dailyMissions", target: 20, category: "Sistem" },
  { id: "cerita8", name: "Pembaca Peta", desc: "Baca cerita 8 zona", gems: 0, metric: "storyRead", target: 8, category: "Sistem" },
  { id: "cerita16", name: "Semua Halaman Peta", desc: "Baca cerita 16 zona", gems: 0, metric: "storyRead", target: 16, category: "Sistem" },
  { id: "prestige10", name: "Sepuluh Musim", desc: "Pindah Musim 10 kali", gems: 0, metric: "prestigeCount", target: 10, category: "Prestige" },
  { id: "pelayaran1", name: "Mutiara Pertama", desc: "Selesaikan Pelayaran pertama", gems: 0, metric: "pelayaranCount", target: 1, category: "Prestige" },
  { id: "pelayaran2", name: "Dua Kali Berlayar", desc: "Selesaikan Pelayaran kedua", gems: 0, metric: "pelayaranCount", target: 2, category: "Prestige" },
  { id: "golden50", name: "Refleks Emas Abadi", desc: "Tangkap 50 Ikan Emas", gems: 0, metric: "goldenCaught", target: 50, category: "Tangkapan" },
  { id: "mythic100", name: "Seratus Mitos", desc: "Tangkap 100 ikan Mitos", gems: 0, metric: "mythicCount", target: 100, category: "Koleksi" },
  { id: "earnSp", name: "Septiliun Pertama", desc: "Hasilkan total 1.000.000.000.000.000.000.000.000 koin (1 Sp)", gems: 0, metric: "lifetimeEarned", target: 1e24, category: "Tangkapan" },
  { id: "earnNo", name: "Noniliun Pertama", desc: "Hasilkan total 1 No koin seumur hidup", gems: 0, metric: "lifetimeEarned", target: 1e30, category: "Tangkapan" },
  { id: "earnDc", name: "Desiliun Pertama", desc: "Hasilkan total 1 Dc koin seumur hidup", gems: 0, metric: "lifetimeEarned", target: 1e33, category: "Tangkapan" },
];

const OLD_CATEGORY: Record<string, string> = {
  catches: "Tangkapan", lifetimeEarned: "Tangkapan",
  generatorTotal: "Zona & Pembantu", unlockedZones: "Zona & Pembantu",
  mythicCount: "Koleksi", goldenCaught: "Tangkapan",
  prestigeCount: "Prestige",
};

/* Permata diambil dari balance.ts supaya satu sumber angka:
   19 lama dari LIVE, 41 baru dari G7 (total 60 achievement). */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...ACHIEVEMENT_DEFS.map((a) => ({
    ...a,
    category: OLD_CATEGORY[a.metric] ?? "Tangkapan",
    gems: LIVE.achievementGems[a.id as keyof typeof LIVE.achievementGems] ?? a.gems,
  })),
  ...NEW_ACHIEVEMENT_DEFS.map((a) => ({
    ...a,
    gems: G7.achievementGems[a.id as keyof typeof G7.achievementGems] ?? a.gems,
  })),
];
