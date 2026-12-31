/* Versi game: satu sumber kebenaran buat tampilan
   Pengaturan dan cek update. Paket publik ini versi
   1.1.1 (selaras package.json dan Android versionName);
   nomor versi hanya naik saat pemilik menyuruh
   update/release berikutnya. */
export const GAME_VERSION = "1.1.1";

/* Catatan pembaruan yang diumumkan banner di awal game:
   banner kecil tampil sekali per versi catatan ini, tombol
   Selengkapnya membuka daftar lengkapnya. Untuk pengumuman
   sesudahnya naikkan versi catatan + ganti daftarnya supaya
   banner tampil lagi. */
export const WHATS_NEW = {
  version: "1.1.1",
  title: "Lebih Cepat, Lebih Seru",
  items: [
    "16 joran baru yang bisa dipilih dan digunakan",
    "Joran karakter mengikuti joran yang dipakai",
    "Harga joran dan peralatan lebih seimbang",
    "Peta zona dapat digeser ke kanan dan kiri",
    "Skill Musim dan Skill Pelayaran lebih mudah diakses",
    "Kolom kode hadiah ditambahkan",
    "Musik latar lebih halus",
    "Optimasi tampilan",
  ],
} as const;

/* Release publik tempat APK dibagikan. Cek update membaca
   Release terbaru lewat API publik GitHub, tanpa token. */
export const GITHUB_REPO = "driannmlnaa/lost-fish-xd";

export type UpdateInfo = {
  version: string;
  notes: string;
  downloadUrl: string;
  releaseUrl: string;
};

/* Bandingkan versi "1.2.3" (awalan v dibuang): positif bila
   a lebih baru dari b, negatif bila lebih lama, 0 bila sama
   atau tidak terbaca. */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string): number[] | null => {
    const parts = v.trim().replace(/^v/i, "").split(".");
    if (parts.length === 0 || parts.some((p) => !/^\d+$/.test(p))) return null;
    return parts.map(Number);
  };
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return 0;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/* Catatan rilis dipendekkan buat popup: buang judul markdown
   dan baris kosong, ambil secukupnya satu-dua kalimat. */
function shortNotes(body: string): string {
  const text = body
    .split("\n")
    .map((line) => line.replace(/^#{1,6}\s*/, "").replace(/^[-*]\s*/, "").trim())
    .filter(Boolean)
    .join(" ");
  return text.length > 220 ? `${text.slice(0, 217).trimEnd()}…` : text;
}

/* Ambil Release terbaru. Mengembalikan info update hanya
   bila versinya lebih baru dari GAME_VERSION; null bila
   sudah terbaru, belum ada Release, offline, atau gagal —
   pemanggil otomatis tidak mengganggu pemain. Melempar
   hanya untuk membedakan gagal pada cek manual. */
export async function fetchUpdate(): Promise<UpdateInfo | null> {
  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = (await res.json()) as {
    tag_name?: string;
    body?: string;
    html_url?: string;
    assets?: { name?: string; browser_download_url?: string }[];
  };
  const version = (data.tag_name ?? "").replace(/^v/i, "");
  if (!version || compareVersions(version, GAME_VERSION) <= 0) return null;
  const apk = data.assets?.find((a) =>
    a.name?.toLowerCase().endsWith(".apk") && a.browser_download_url);
  const downloadUrl = apk?.browser_download_url ?? data.html_url ?? "";
  if (!downloadUrl) return null;
  return {
    version,
    notes: shortNotes(data.body ?? ""),
    downloadUrl,
    releaseUrl: data.html_url ?? downloadUrl,
  };
}
