# Lost Fish

Game incremental memancing: 16 zona, 100 ikan, dari Kolam Desa sampai
Inti Samudra Semesta. Lempar joran, bidik bayangan ikan, tarik dengan
minigame, kumpulkan pembantu otomatis, peralatan pilihan, pet,
akuarium, masakan, pasar, misi, musim, dan Pelayaran.

Versi ini adalah versi publik mandiri: **tanpa server, tanpa akun**.
Semua progres tersimpan lokal di perangkat pemain dan mulai dari
**0%** saat pertama dibuka.

## Main di web

Buka: <https://driannmlnaa.github.io/lost-fish-xd/>

Di Chrome Android, ketuk menu ⋮ → **Tambahkan ke layar utama** /
**Instal aplikasi** supaya Lost Fish jadi seperti aplikasi.
Sesudah muat pertama, game bisa dimainkan **offline** (PWA).

## Download APK Android

1. Buka tab **Releases** di repo ini, atau tab **Actions** →
   workflow **Build APK Android** → artifact `galatamax-abyss-apk`.
2. Download file `.apk`-nya ke HP Android.
3. Ketuk file APK untuk install. Android mungkin meminta izin
   "Install aplikasi tidak dikenal" untuk browser/file manager kamu;
   izinkan hanya untuk sumber yang kamu percaya (repo ini).
4. Buka **Lost Fish** dari layar utama. Progres mulai 0% dan
   tersimpan di HP itu.

Catatan tanda tangan APK:

- Bila repo belum punya GitHub Secrets penandatangan, APK yang
  dibangun adalah **APK debug** (`galatamax-abyss-debug.apk`),
  ditandatangani kunci debug bawaan Android. Bisa diinstall dan
  dimainkan, tetapi bukan tanda tangan rilis resmi pemilik.
- Bila Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, dan `ANDROID_KEY_PASSWORD` sudah diisi pemilik
  repo, workflow membangun **APK release**
  (`galatamax-abyss-release.apk`) bertanda tangan kunci pemilik.
  Kunci tidak pernah disimpan di repo.
- Pindah dari APK debug ke APK release (atau sebaliknya) biasanya
  harus uninstall dulu karena tanda tangannya beda. **Ekspor save
  dulu** sebelum uninstall supaya progres tidak hilang.

Cek update: versi 1.1.0 ke atas mengecek Release GitHub terbaru
sekali saat game dibuka dan lewat tombol **Cek Update** di
Pengaturan. Bila ada versi lebih baru, popup menawarkan download
APK-nya; install menimpa versi lama, save lokal tetap tersimpan.
APK 1.0.0 belum punya fitur ini, jadi naik ke 1.1.0 perlu install
manual sekali dari Release.

## Lost Fish 1.1.1 — Lebih Cepat, Lebih Seru

1. 16 joran baru yang bisa dipilih dan digunakan
2. Joran karakter mengikuti joran yang dipakai
3. Harga joran dan peralatan lebih seimbang
4. Peta zona dapat digeser ke kanan dan kiri
5. Skill Musim dan Skill Pelayaran lebih mudah diakses
6. Kolom kode hadiah ditambahkan
7. Musik latar lebih halus
8. Optimasi tampilan

## Save lokal (penting dibaca)

- Save utama dan semua cadangan tersimpan di **penyimpanan lokal
  browser/WebView perangkat itu** (localStorage), bukan di server.
- Menghapus data situs (web) atau menghapus data aplikasi/uninstall
  (APK) akan menghapus save dan cadangan lokalnya.
- Di Pengaturan ada satu **Slot Cadangan** manual: Tambah Cadangan
  saat kosong, lalu Simpan/Muat/Hapus. Reset/impor ikut menulis save
  lama ke slot ini. Cadangan pengaman internal lain (bergilir,
  terlindungi sebelum reset/impor, karantina save rusak) tetap ada
  dan kelasnya terpisah seperti versi
  aslinya, tetapi semuanya tinggal di perangkat yang sama. Bedanya
  dengan versi server: cadangan server selamat walau perangkat
  hilang; cadangan lokal tidak. Karena itu **ekspor save berkala**
  adalah cadangan yang benar-benar terpisah.
- Dua tab/sesi yang membuka game bersamaan dilindungi nomor revisi:
  tab yang basi berhenti menyimpan dan diminta memuat ulang, supaya
  progres yang lebih baru tidak tertimpa.
- Jam game mengikuti jam perangkat (tidak ada server waktu).

## Ekspor / impor save

Di dalam game: ikon gerigi → popup **Pengaturan** → bagian **Save**.

- **Ekspor Save** membuat kode teks; **Unduh File Save** mengunduh
  file `.json`. Simpan di tempat aman (Drive, chat pribadi, dll.).
- **Impor** menerima kode tempel atau file `.json`. Formatnya sama
  dengan ekspor versi Muse, jadi progres dari versi Muse bisa
  dipindah ke sini: ekspor di sana, impor di sini. Save yang sedang
  berjalan otomatis dicadangkan dulu ke cadangan terlindungi sebelum
  impor, jadi impor bisa dibatalkan lewat pemulihan cadangan.

## Cara main singkat

1. Ketuk **Lempar!** (atau tahan-lepas untuk membidik bayangan ikan).
2. Ikan langka memicu minigame tarik: jaga tegangan senar di zona
   aman sampai ikan tertangkap.
3. Menu bawah: **Joran**, **Item**, **Kru**, **Talenta**, dan
   **Dermaga**. Panel membuka di bawah sambil pemancing tetap
   terlihat dan tetap memancing; ketuk menu aktif lagi untuk
   menutup panel. Koleksi, Misi & Musim, Peta, dan Pengaturan
   membuka sebagai popup di tengah layar.
4. Buka zona berikutnya dari tombol **Peta** (geser kartu zona
   ke kanan-kiri).
5. Ikon gerigi membuka popup Pengaturan (suara, kode hadiah,
   cek update, ekspor/impor save, dan kredit).

## Build lokal

Butuh [Bun](https://bun.sh) 1.3+ (atau Node 20+ dengan npm, sesuaikan
perintahnya; lockfile resmi repo ini `bun.lock`).

```bash
bun install --frozen-lockfile
bun run dev            # dev server web
bun run typecheck      # cek tipe TypeScript
bun run test           # semua tes game + save lokal (sim/)
bun run build:pages    # build statis GitHub Pages -> dist/
bun run preview        # pratinjau hasil build
```

Base path build web bawaan `/lost-fish-xd/` (GitHub Pages proyek).
Untuk domain root: `VITE_BASE=/ bun run build`. Untuk APK, base
relatif dipakai otomatis oleh `bun run cap:sync`.

Repo hanya berisi file teks. Aset binary dibuat saat build oleh
`scripts/generate-assets.mjs` (otomatis lewat `bun run dev`,
`bun run test`, dan semua script build): logo + 16 gambar joran
WebP didekode dari base64 teks di `scripts/webp-sources/`
(SHA-256-nya diverifikasi terhadap `manifest.json` di folder itu),
sedangkan ikon dan splash PNG digambar dari SVG. Hasil generate
masuk `.gitignore`, jadi clone bersih langsung bisa
`bun install --frozen-lockfile && bun run build:pages`.

### Build APK lokal

Butuh JDK 17 dan Android SDK (atau Android Studio).

```bash
bun install --frozen-lockfile
bun run android:debug     # APK debug -> android/app/build/outputs/apk/debug/
bun run android:release   # APK release (perlu env penandatangan di bawah)
```

Penandatangan release lokal memakai variabel environment yang sama
dengan GitHub Secrets, tanpa file kunci di repo:

```bash
export ANDROID_KEYSTORE_PATH=/path/ke/kunci.keystore
export ANDROID_KEYSTORE_PASSWORD=...
export ANDROID_KEY_ALIAS=...
export ANDROID_KEY_PASSWORD=...
bun run android:release
```

### GitHub Actions

- `.github/workflows/pages.yml` — tes + build + deploy GitHub Pages
  setiap push ke `main`. Aktifkan sekali di Settings → Pages →
  Source: **GitHub Actions**.
- `.github/workflows/android.yml` — tes + build APK sebagai artifact
  setiap push ke `main`; pada tag `v*` APK juga dilampirkan ke
  Release. Tanpa Secrets hasilnya APK debug, dengan Secrets APK
  release (lihat catatan tanda tangan di atas).

## Struktur proyek

```
src/
  App.tsx               kerangka: adegan persisten + panel bawah + popup Pengaturan
  api.ts                titik akses save (lokal, tanpa server)
  platform/localSave.ts lapisan save lokal: revisi, kelas cadangan, konflik antar-tab
  data/                 data game: zona, ikan, balancing, peralatan, skill, dunia
  engine/               logika murni: aksi, ekonomi, save/migrasi, minigame, ekspedisi
  hooks/                controller game, store, suara
  components/           adegan voxel, HUD, menu bawah, minigame, ikon
  screens/              Joran/Item/Kru/Talenta, Peta, Koleksi, Dermaga, Misi, Pengaturan
public/                 manifest PWA, service worker, ikon
android/                proyek Android Capacitor
sim/                    tes game + simulator balancing (bun run test)
.github/workflows/      Pages + APK
```

## Kredit

- Font **Fredoka** oleh Milena Brandão dkk., SIL Open Font License
  1.1, di-self-host dari Google Fonts.
- Ikon menu Pixel Harbor dan ikon ikan adalah aset pemilik repo.

## Lisensi

Lisensi belum dipilih oleh pemilik repo. Sampai ada file `LICENSE`
di repo ini, kode tidak otomatis bebas dipakai ulang; tanya pemilik
repo dulu untuk penggunaan di luar memainkan game-nya.
