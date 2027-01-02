/* Code redeem (31 Des 2026, permintaan pemilik): kolom kado
   di Pengaturan di atas credit. Privasi: teks code TIDAK
   ditulis di UI maupun source — yang disimpan hanya hash
   SHA-256 dari code ternormalisasi, dan jejak terklaim di
   save juga hash-nya. Batas jujurnya: ini game client-side,
   jadi orang teknis tetap bisa membongkar bundle dan menebak
   code pendek/umum lewat serangan kamus terhadap hash;
   hash hanya mencegah code terbaca terang-terangan.
   Hadiah koin diskalakan dari penghasilan otomatis pemain
   (menit cps) dengan lantai koin, supaya tetap terasa di
   awal maupun akhir game tanpa membuat pemain overpower.
   Code hadiah hanya bisa diklaim sekali per save (jejaknya
   di GameState.redeemedCodes, bertahan melewati prestige).
   Code tester index bisa dipakai berulang buat mengosongkan
   atau memenuhi index saat memeriksa gambar/preview; code
   tester tidak dicatat sebagai klaim sekali pakai.
   Code baru: tambah entri hash SHA-256 code ternormalisasi. */

export type RedeemEffect = "coins" | "index-empty" | "index-full";

export type RedeemCodeDef = {
  /* Hash SHA-256 code ternormalisasi (bukan teks code). */
  hash: string;
  effect: RedeemEffect;
  /* Hadiah koin = maks(minCoins, cpsMinutes menit cps).
     Code tester index tidak memberi koin/permata. */
  cpsMinutes: number;
  minCoins: number;
  gems: number;
  /* true hanya untuk code tester yang memang harus bisa
     dipakai bolak-balik; code hadiah tetap sekali klaim. */
  repeatable: boolean;
};

export const REDEEM_CODES: readonly RedeemCodeDef[] = [
  /* Tester: 1M koin tetap + 100 permata. */
  { hash: "056f21fe03207a8937b97772242b4fe3068d466385471a571184768750ba3c5c",
    effect: "coins", cpsMinutes: 0, minCoins: 1_000_000, gems: 100,
    repeatable: false },
  /* Pemilik: koin + berlian "unlimited" — nilai sangat
     besar tapi aman overflow (1e45 koin = 1,00Qad format
     normal, 1e12 permata = 1,00T; pengali permata log/
     linear tetap jauh dari Infinity), sekali per save. */
  { hash: "1127bd760c7545b2a878659b376469a7297ae5de3c3b13148d2bb48b9b298b27",
    effect: "coins", cpsMinutes: 0, minCoins: 1e45, gems: 1e12,
    repeatable: false },
  /* Tester index kosong: semua kartu index kembali siluet
     + ??? (0 spesies). Jumlah tangkapan lama disimpan di
     GameState.indexTesterBackup supaya code full bisa
     memulihkannya; rekor/mutasi tidak dihapus. */
  { hash: "553f008ad3c6d27bb92f8cce48be1bd040052ef54997eff347595c1d293f0ffb",
    effect: "index-empty", cpsMinutes: 0, minCoins: 0, gems: 0,
    repeatable: true },
  /* Tester index full: semua spesies (termasuk rahasia dan
     Lost) terbuka gambar + namanya buat memeriksa preview.
     Jumlah lama yang lebih besar dipertahankan; spesies yang
     belum pernah tertangkap dibuka dengan jumlah 1 tanpa
     mengarang rekor berat/panjang/mutasi. */
  { hash: "4b9284748ebefb6a6077405f89e12a55d7e62623007243e1d60db2218788e98b",
    effect: "index-full", cpsMinutes: 0, minCoins: 0, gems: 0,
    repeatable: true },
  /* Hadiah tetap 50 Qa koin + 25 permata, sekali per save. */
  { hash: "fd2e661117ad06d0704bf8aa90169ec3374812de488e5462d2908a145852853f",
    effect: "coins", cpsMinutes: 0, minCoins: 50e15, gems: 25,
    repeatable: false },
];

/* Samakan ketikan pemain: huruf besar, tanpa spasi/strip,
   jadi ketikan berstrip dan tanpa strip code yang sama.
   Tanda $ TIDAK dibuang: ia bagian pembeda code tester
   index full, jadi code tanpa $ tetap code yang berbeda. */
export const normalizeRedeemCode = (input: string): string =>
  input.toUpperCase().replace(/[^A-Z0-9$]/g, "");

/* Hash SHA-256 hex dari code ternormalisasi. */
export async function hashRedeemCode(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeRedeemCode(input));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const redeemCodeByHash = (hash: string): RedeemCodeDef | null =>
  REDEEM_CODES.find((c) => c.hash === hash) ?? null;
