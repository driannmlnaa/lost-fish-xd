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
   Semua code hanya bisa diklaim sekali per save (jejaknya
   di GameState.redeemedCodes, bertahan melewati prestige),
   termasuk code tester index dan code Forgotten selesai.
   Satu-satunya pengecualian code endgame pemilik yang
   berulang: mengubah save jadi
   save tamat (semua zona/index/Forgotten/crew/talent
   mentok + mata uang besar, merge-max tidak menurunkan
   progres yang sudah lebih tinggi) dan mengisi penuh
   semua syarat klaim umpan khusus Forgotten (counter +
   ikan serahan/pegangan di backpack), jadi pemain
   tinggal klaim ke NPC dan bisa memakai code ini lagi
   sesudah prestige, sesudah ikan serahan terkonsumsi,
   atau sesudah gagal minigame me-reset satu misi.
   Code Forgotten selesai membuat keempat misi Forgotten
   langsung selesai penuh (semua syaratnya penuh dan ikan
   Forgotten-nya dimiliki) tanpa mengubah progres lain.
   Code baru: tambah entri hash SHA-256 code ternormalisasi. */

export type RedeemEffect =
  | "coins" | "index-empty" | "index-full" | "endgame"
  | "forgotten-full";

export type RedeemCodeDef = {
  /* Hash SHA-256 code ternormalisasi (bukan teks code). */
  hash: string;
  effect: RedeemEffect;
  /* Hadiah koin = maks(minCoins, cpsMinutes menit cps).
     Code tester index tidak memberi koin/permata. */
  cpsMinutes: number;
  minCoins: number;
  gems: number;
  /* true hanya untuk code endgame pemilik; semua code
     lain sekali klaim per save. */
  repeatable: boolean;
};

export const REDEEM_CODES: readonly RedeemCodeDef[] = [
  /* Pemilik: koin + berlian "unlimited" — nilai sangat
     besar tapi aman overflow (1e45 koin = 1,00Qad format
     normal, 1e12 permata = 1,00T; pengali permata log/
     linear tetap jauh dari Infinity), sekali per save. */
  { hash: "1127bd760c7545b2a878659b376469a7297ae5de3c3b13148d2bb48b9b298b27",
    effect: "coins", cpsMinutes: 0, minCoins: 1e45, gems: 1e12,
    repeatable: false },
  /* Tester index kosong, sekali per save: semua kartu
     index kembali siluet + ??? (0 spesies). Jumlah
     tangkapan lama disimpan di GameState.indexTesterBackup
     supaya code full bisa memulihkannya; rekor/mutasi
     tidak dihapus. */
  { hash: "553f008ad3c6d27bb92f8cce48be1bd040052ef54997eff347595c1d293f0ffb",
    effect: "index-empty", cpsMinutes: 0, minCoins: 0, gems: 0,
    repeatable: false },
  /* Tester index full, sekali per save: semua spesies
     (termasuk rahasia dan Lost) terbuka gambar + namanya
     buat memeriksa preview. Jumlah lama yang lebih besar
     dipertahankan; spesies yang belum pernah tertangkap
     dibuka dengan jumlah 1 tanpa mengarang rekor
     berat/panjang/mutasi. */
  { hash: "4b9284748ebefb6a6077405f89e12a55d7e62623007243e1d60db2218788e98b",
    effect: "index-full", cpsMinutes: 0, minCoins: 0, gems: 0,
    repeatable: false },
  /* Pemilik: save tamat/endgame (2 Jan 2027). minCoins/gems
     di sini lantai saldo endgame (bukan tambahan): koin
     1e54, permata 1e12, plus mutiara + semua zona, index
     130/130, Forgotten selesai dengan semua syarat klaim
     umpannya terisi penuh (tinggal klaim ke NPC),
     crew/talent mentok 500, joran tingkat akhir
     terpasang — rinciannya di engine/actions.ts
     (endgameState). Satu-satunya code berulang dan tidak
     dicatat, supaya bisa dipakai lagi sesudah
     prestige/klaim umpan/gagal minigame buat mengisi
     ulang kebutuhan Forgotten. */
  { hash: "e6905e0991b6b5f5635abc55a8fc60821cd181c55f4d797393944288c4386bf7",
    effect: "endgame", cpsMinutes: 0, minCoins: 1e54, gems: 1e12,
    repeatable: true },
  /* Pemilik: 4 misi Forgotten langsung selesai penuh
     (2 Jan 2027), sekali per save. Keempat misi berstatus
     selesai, semua baris syaratnya penuh (counter di
     target, codex syaratnya terbuka, ikan serahan +
     pegangan ada di backpack), dan keempat ikan Forgotten
     masuk index + backpack — tanpa mengubah zona, mata
     uang, crew/talent, atau progres lain di luar syarat
     misi itu. Rinciannya di engine/actions.ts
     (forgottenFullState). */
  { hash: "00367aaeda78766b53855a9db174153fcda0cc752a76c97fd8cbd5e7cf13224c",
    effect: "forgotten-full", cpsMinutes: 0, minCoins: 0, gems: 0,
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
