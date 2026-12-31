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
   Tiap code hanya bisa diklaim sekali per save (jejaknya di
   GameState.redeemedCodes, bertahan melewati prestige).
   Code baru: tambah entri hash SHA-256 code ternormalisasi. */

export type RedeemCodeDef = {
  /* Hash SHA-256 code ternormalisasi (bukan teks code). */
  hash: string;
  /* Hadiah koin = maks(minCoins, cpsMinutes menit cps). */
  cpsMinutes: number;
  minCoins: number;
  gems: number;
};

export const REDEEM_CODES: readonly RedeemCodeDef[] = [
  /* Tester: 1M koin tetap + 100 permata. */
  { hash: "056f21fe03207a8937b97772242b4fe3068d466385471a571184768750ba3c5c",
    cpsMinutes: 0, minCoins: 1_000_000, gems: 100 },
  /* Pemilik: koin + berlian "unlimited" — nilai sangat
     besar tapi aman overflow (1e45 koin = 1,00Qad format
     normal, 1e12 permata = 1,00T; pengali permata log/
     linear tetap jauh dari Infinity), sekali per save. */
  { hash: "1127bd760c7545b2a878659b376469a7297ae5de3c3b13148d2bb48b9b298b27",
    cpsMinutes: 0, minCoins: 1e45, gems: 1e12 },
];

/* Samakan ketikan pemain: huruf besar, tanpa spasi/strip,
   jadi ketikan berstrip dan tanpa strip code yang sama. */
export const normalizeRedeemCode = (input: string): string =>
  input.toUpperCase().replace(/[^A-Z0-9]/g, "");

/* Hash SHA-256 hex dari code ternormalisasi. */
export async function hashRedeemCode(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeRedeemCode(input));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const redeemCodeByHash = (hash: string): RedeemCodeDef | null =>
  REDEEM_CODES.find((c) => c.hash === hash) ?? null;
