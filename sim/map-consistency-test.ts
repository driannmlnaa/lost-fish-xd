/* Konsistensi + desain popup Peta (31 Des 2026, desain ulang
   sesudah screenshot HP Andrian dinilai jelek): satu card
   utuh per zona tema krem Pengaturan — gambar besar, isi
   terang, nama/status/harga jelas, detail singkat, tombol
   sama tinggi. Semua 16 zona ukuran dan slotnya sama
   persis; tidak ada panel detail gelap, teks pucat di atas
   gelap, atau ruang kosong besar. Card tetap digeser
   kanan-kiri dan ketuk 2x beli/pindah.
   Jalankan: bun sim/map-consistency-test.ts
   Ini bukti statis + simulasi bungkus teks; tampilan persis
   di HP asli tetap belum dites sampai difoto Andrian. */
import { readFileSync } from "node:fs";
import { ZONES } from "../src/data/gameData";
import { zoneArtOf } from "../src/data/zoneArt";

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else {
    failed++;
    console.log(`GAGAL ${label}${detail ? `: ${detail}` : ""}`);
  }
}
const map = readFileSync("src/screens/MapScreen.tsx", "utf8");
const home = readFileSync("src/components/PixelHarborHome.tsx", "utf8");

/* Card utuh: satu ukuran, gambar besar, slot tetap. */
check("card zona ringkas h-[392px] satu ukuran", map.includes("h-[392px]"));
check("gambar zona h-[148px]", map.includes("h-[148px]"));
check("card krem terang bg-[#fffdf4]", map.includes("bg-[#fffdf4]"));
check("card aktif utuh selebar bingkai, tetangga tidak intip/offside",
  map.includes("w-[min(100%,352px)]") &&
  map.includes("mx-3 flex snap-x snap-mandatory gap-4 overflow-x-auto") &&
  map.includes('paddingInline: "calc((100% - min(100%, 352px)) / 2)"'));
check("tidak ada garis putus-putus/titik di tepi card",
  !map.includes("dashed") && !map.includes("dotted"));
check("sheet peta max-w-[420px] overflow-hidden, card tidak keluar popup",
  home.includes("max-w-[420px] flex-col overflow-hidden"));
check("border card sama lebar semua status (3px)",
  map.includes('"3px solid #2f7ee8"') && map.includes('"3px solid #b9c6ee"'));
check("card terpilih utuh, tetangga menyusut+redup fokus swipe",
  map.includes("scale-100 opacity-100") &&
  map.includes("scale-[0.96] opacity-70") &&
  !map.includes("opacity: status"));
check("tanpa pill status/box dobel di atas gambar (terlalu penuh)",
  !map.includes("STATUS_PILL") &&
  !map.includes("Signature fish") && !map.includes("{zone.desc}"));
for (const slot of [
  "truncate text-[21px] font-bold leading-[26px]", // nama 1 baris
  "+30% idle", // buff zona sebaris nilai ikan
  "flex min-h-0 flex-1 items-center gap-3", // ikan khas + mekanik/deskripsi
  "truncate pb-2.5", // satu baris info polos
  "flex h-12 shrink-0 items-stretch", // tombol sama tinggi di dasar
]) {
  check(`slot card tetap: ${slot}`, map.includes(slot));
}

/* Tidak ada lagi panel gelap / teks pucat / tembok teks. */
check("tidak ada gradien gelap air zona sebagai latar card/detail",
  !map.includes("zone.water[0]") && !map.includes("linear-gradient(150deg"));
check("tidak ada teks pucat khas panel gelap",
  !map.includes("text-[#eaf6ff]") && !map.includes("text-[#cfe8f5]") &&
  !map.includes("text-[#f2faff]") && !map.includes("bg-black/85") &&
  !map.includes("bg-black/45") && !map.includes("bg-black/40"));
check("tidak ada panel detail terpisah (ZoneDetail)",
  !map.includes("function ZoneDetail"));
check("ikan khas + mekanik/deskripsi satu slot ringkas",
  map.includes("MECHANIC_SHORT") &&
  map.includes("(sixth?.desc ?? \"\")"));
check("info bonus/bos/syarat selalu tampil di slot yang sama",
  map.includes("const infoText = unlocked"));

/* Tombol rapi konsisten: utama + Cerita/Bos satu baris. */
check("tombol utama beli/pindah/di sini/terkunci",
  map.includes('"You are here"') && map.includes('"Travel"') &&
  map.includes("Buy •") && map.includes('"Locked"'));
check("tombol utama satu ketukan lewat onAction",
  map.includes("onAction(zone.id)") && map.includes("controller.tapZone(zoneId)"));
check("Cerita/Bos tombol sama tinggi min-h-11 rounded-2xl",
  (map.match(/min-h-11/g) ?? []).length >= 6 &&
  map.includes("rounded-2xl"));
check("cerita lapisan krem di atas card",
  map.includes("anim-pop-in absolute inset-0 z-10 flex flex-col overflow-x-hidden overflow-y-auto overscroll-contain break-words bg-[#fffdf4]"));

/* Geser kanan-kiri + ketuk 2x tetap. */
check("snap geser kanan-kiri",
  map.includes("snap-x") && map.includes("snap-mandatory") &&
  map.includes("snap-center") && map.includes("overflow-x-auto"));
check("ketuk 2x beli/pindah tetap (useDoubleTapZone)",
  map.includes("useDoubleTapZone") && map.includes("Double-tap"));
check("panah zona sebelumnya/berikutnya",
  map.includes('aria-label="Previous zone"') &&
  map.includes('aria-label="Next zone"'));

/* Indikator: titik slot selebar sama + label zona. */
check("indikator lega tanpa deretan titik",
  !map.includes("w-[13px]") && map.includes("{selectedIndex + 1} / {ZONES.length}"));
check("blok indikator tinggi tetap h-[44px]",
  map.includes("h-[44px] shrink-0 items-center"));

/* Header + X rapi di dalam sheet krem. */
check("header popup lega: tanpa tulisan Map, cuma X",
  home.includes('<h2 className="sr-only">{"Map"}</h2>') &&
  !home.includes('{"MAP"}') &&
  !home.includes("Swipe cards") && !home.includes("unlockedCount"));
check("X rapi di pojok kanan atas ph-settings-close h-11 w-11",
  home.includes("ph-settings-close absolute right-2.5 top-2 z-30 grid h-11 w-11"));
check("banner header tanpa tulisan Map/logo peta, nama zona pita biru",
  (home.match(/\{"Map"\}/g) ?? []).length === 1 &&
  !home.includes("IconMenuMap") &&
  home.includes("pita biru") &&
  home.includes("from-[#4cc9f0] via-[#2f7fe0] to-[#1d5fc4]"));
check("header home rapi: Mission/Skill/Boss/Event sama lebar, banner map meregang ke kanan ngisi ruang kosong",
  home.includes("<MissionButton controller={controller} wide />") &&
  home.includes("<TopIcons onOpenPanel={setPanel} wide />") &&
  home.includes("min-w-0 flex-1 self-stretch") &&
  home.includes("min-[412px]:w-[240px]"));

/* Audit teks 16 zona: bungkus kata konservatif pada lebar
   dalam card HP 360px (card 310px, isi ±280px, kotak
   ±260px). Deskripsi 13px ≈ 44 char/baris, teks kotak
   12px ≈ 46 char/baris. Slot harus muat tanpa kepotong. */
function wrapLines(text: string, cpl: number): number {
  let lines = 1;
  let cur = 0;
  for (const w of text.split(/\s+/)) {
    if (cur === 0) cur = w.length;
    else if (cur + 1 + w.length <= cpl) cur += 1 + w.length;
    else { lines++; cur = w.length; }
  }
  return lines;
}
/* Ringkasan mekanik singkat diekstrak dari sumber Peta. */
const mechanicShort: Record<string, string> = {};
const shortBlock = map.split("const MECHANIC_SHORT")[1]?.split("};")[0] ?? "";
for (const m of shortBlock.matchAll(/^\s{2}(?:"([\w-]+)"|(\w+)): "([^"]+)",$/gm)) {
  mechanicShort[m[1] ?? m[2] ?? ""] = m[3] ?? "";
}
check("ringkasan mekanik singkat 8 zona mekanik",
  Object.keys(mechanicShort).length === 8,
  Object.keys(mechanicShort).join(","));
check("tepat 16 zona", ZONES.length === 16);
ZONES.forEach((z, i) => {
  const art = zoneArtOf(z.id);
  const sixth = z.fish.find((f) => f.sixth) ?? z.fish[3];
  const kotak = z.mechanic
    ? (mechanicShort[z.mechanic.id] ?? z.mechanic.desc)
    : `Landmark: ${art.silhouette}. • ${art.life.label}. Signature fish: ${sixth?.name ?? ""}.`;
  check(`zona ${i + 1} ${z.name}: deskripsi ≤2 baris`,
    wrapLines(z.desc, 44) <= 2, z.desc);
  check(`zona ${i + 1} ${z.name}: kotak mekanik/tengara ≤4 baris`,
    wrapLines(kotak, 46) <= 4, kotak);
  check(`zona ${i + 1} ${z.name}: nama muat 1 baris card`,
    z.name.length <= 26, z.name);
  check(`zona ${i + 1} ${z.name}: chip bos tidak kepanjangan`,
    z.boss.name.length <= 30, z.boss.name);
});

console.log(`map-consistency: ${passed} lolos, ${failed} gagal`);
if (failed > 0) process.exit(1);
