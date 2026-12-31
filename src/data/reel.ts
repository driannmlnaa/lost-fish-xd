/* ------------------------------------------------------------------
   KONFIGURASI MINIGAME TARIK IKAN (Giliran 2, dipindah ke data/ di Giliran 3)
   Semua angka yang mengatur rasa minigame ada di file ini saja,
   supaya gampang disetel ulang setelah pemilik game mencobanya.
   Mesinnya (forceAt + stepReel) ada di engine/reel.ts sebagai fungsi
   murni: bisa disimulasikan di sim/reel-test.ts tanpa membuka game.
   Angka rasa tidak diubah di Giliran 3. Pengali hadiah (yang
   memengaruhi ekonomi) diambil dari data/balance.ts sejak
   Giliran 4; parameter rasa tetap di file ini. */

import { LIVE } from "./balance";

/* Cara main: TAHAN untuk menarik ikan mendekat, tapi tegangan senar
   naik — makin keras ikan melawan, makin cepat naiknya. LEPAS untuk
   mengulur: tegangan turun, tapi ikan menjauh pelan-pelan.
   Menang: progress penuh. Kalah: tegangan penuh (senar putus),
   progress habis (ikan kabur), atau kehabisan waktu.
   ------------------------------------------------------------------ */

export const REEL_CONFIG = {
  /* Ikan besar = rarity >= nilai ini (2 = Epik, 3 = Legendaris,
     4 = Mitos). Bobot dasar Epik+ = 7,5+2+0,5 dari 100, jadi
     minigame muncul di ±10% lemparan, bukan tiap lemparan. */
  bigFishMinRarity: LIVE.reelBigFishMinRarity,

  /* Pengali hadiah terhadap nilai ikan yang sudah ter-roll
     (termasuk kritis bila ada):
     - menang tarik : x1,90
     - dilewati     : x0,35 (tetap dapat ikan, jauh lebih kecil)
     - gagal/lepas  : x0,30 (sisik berkilau; tanpa hukuman berat,
                       tidak masuk koleksi, tidak hitung tangkapan)
     Nilai harapan main @80% menang = 0,8*1,90 + 0,2*0,30 = x1,58
     per ikan besar; lewati selalu x0,35. Premium ini disetel
     supaya waktu tarik 5-15 detik tetap layak dibanding spam
     lemparan + lewati (dibuktikan profil tanpa-minigame di
     simulator). */
  rewardWin: LIVE.reelRewardWin,
  rewardSkip: LIVE.reelRewardSkip,
  rewardFail: LIVE.reelRewardFail,

  startProgress: 0.22, // ikan mulai agak dekat, tidak dari nol
  startTension: 0.3,
  maxDurationSec: 18, // lewat ini ikan lepas (hasil = gagal)

  /* Saat TAHAN: progress naik reelRate/detik, dikurangi perlawanan
     ikan (force 0..~1,2). Tegangan naik tensionGainBase +
     tensionGainForce * force^1,6 per detik. */
  reelRate: 0.175,
  reelForcePenalty: 0.38,
  tensionGainBase: 0.075,
  tensionGainForce: 0.215,

  /* Saat LEPAS: tegangan turun tensionRecover/detik; ikan menjauh
     slipBase + slipForce * force per detik (pelan: melepas saat
     ikan berontak adalah keputusan benar, bukan hukuman). */
  tensionRecover: 0.21,
  slipBase: 0.015,
  slipForce: 0.025,

  /* Kesulitan per rarity: ikan lebih langka melawan lebih keras
     dan lebih lambat ditarik. Indeks = rarity (2 Epik, 3
     Legendaris, 4 Mitos, 5 Ilahi, 6 Kosmik — dua terakhir
     Giliran 6, dites sim/reel-test.ts supaya durasi menang
     pemain terampil tetap 5-15 detik). */
  forceScaleByRarity: [1, 1, 1, 1.12, 1.22, 1.26, 1.32] as readonly number[],
  reelScaleByRarity: [1, 1, 1, 0.94, 0.88, 0.86, 0.84] as readonly number[],
} as const;

export type ReelPatternId = "penarik" | "pemberontak" | "pengecoh";

export type ReelPattern = {
  id: ReelPatternId;
  name: string;
  hint: string;
  desc: string;
};

/* Tiga pola perlawanan yang ritmenya benar-benar beda:
   1. Penarik Sabar — tarikan gelombang lambat & bisa ditebak.
      Rasanya: tahan lama, lepas sebentar di lembah gelombang.
   2. Pemberontak — tenang lama, lalu berontak keras sebentar.
      Rasanya: tahan saat tenang, WAJIB lepas saat berontak.
   3. Pengecoh — kekuatan meloncat acak tiap ±0,6 detik, sering
      pura-pura tenang lalu menyentak. Rasanya: reaksi cepat,
      tahan/lepas pendek-pendek, tidak bisa dihafal ritmenya. */
export const REEL_PATTERNS: ReelPattern[] = [
  {
    id: "penarik",
    name: "Penarik Sabar",
    hint: "Tarikannya naik-turun pelan. Tahan lama, lepas sebentar saat tarikan melemah.",
    desc: "Gelombang lambat yang bisa ditebak",
  },
  {
    id: "pemberontak",
    name: "Pemberontak",
    hint: "Tenang lama lalu berontak keras. Tahan saat tenang, lepas total saat berontak!",
    desc: "Tenang… lalu meledak",
  },
  {
    id: "pengecoh",
    name: "Pengecoh",
    hint: "Kekuatannya meloncat-loncat dan suka pura-pura tenang. Reaksi cepat, jangan tahan lama-lama.",
    desc: "Sentakan acak tak terduga",
  },
];

