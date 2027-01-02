import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/* Popup card di tengah layar (seperti Pengaturan): dipakai
   menu di luar menu bawah — Koleksi dari ikon adegan di
   bawah Pasar, Misi, Bos/Hadiah/Event/Cuaca/Pasar, umpan,
   dan detail "i". Hanya lima menu bawah (Joran/Item/Kru/
   Talenta/Dermaga) yang panel keluar dari bawah.
   Adegan tetap terlihat redup di belakang. Popup selalu
   di atas menu bawah + strip pasirnya (portal ke body,
   lihat di bawah): menu tidak pernah menimpa/memotong isi
   popup, termasuk popup detail yang dibuka dari dalam
   panel bawah saat menu naik di tengah layar. X selalu terlihat
   di pojok kanan atas, ketuk luar card atau Escape menutup,
   isi digulir di dalam card.

   fullscreen: layar penuh khusus isinya (Skill Musim) —
   tidak ada adegan/menu yang mengintip, card memenuhi
   seluruh layar, isi dibatasi lebar wajar di tengah pada
   layar lebar supaya tetap terbaca. Tutup lewat X/Escape.
   Dirender lewat portal ke body: popup ini dibuka dari
   dalam card Skill lain yang beranimasi transform
   (anim-pop-in), dan fixed di dalam ancestor bertransform
   terkurung sebesar card induknya — itu yang membuat
   Season Skills kepotong sebesar card kecil. Portal
   membuatnya benar-benar memenuhi layar.

   blueGlass: popup index Koleksi saja (permintaan Andrian) —
   index jangan gelap, biru kayak menu: card gradasi tile
   menu bawah, judul + X putih bayangan navy, latar luar
   navy tembus pandang. Palet isi/card di dalamnya
   disesuaikan ke biru menu (theme.css .ph-index-*).

   Aturan Android/HP semua popup (2 Jan 2027, audit semua
   popup + margin aman screenshot Settings/Missions):
   card tidak pernah nempel tepi atas/bawah — shell
   .ph-popup-shell memberi margin 44px+safe-area di atas
   dan di bawah, card .ph-popup-max-h maks setinggi
   viewport dikurangi kedua margin itu, lebar dibatasi
   padding samping 12px, header judul + X terkunci di
   atas di luar area gulir (X z-30), hanya isi di bawah
   header yang digulir di dalam card (min-h-0 flex-1,
   overflow-x-hidden, overscroll-contain supaya guliran
   tidak bocor ke adegan), dan ada padding bawah cukup
   di akhir isi. Semua popup mewarisi ini dari sini —
   jangan bikin shell popup sendiri di luar komponen ini
   (pengecualian lama: Pengaturan, Map, Guides runner,
   minigame, modal save; semuanya mengikuti aturan sama). */

export function PopupCard({ title, onClose, children, headerExtra,
  scroll = false, zClass = "z-[55]", fullscreen = false,
  blueGlass = false }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerExtra?: ReactNode;
  /* true: isi digulir oleh card; false: anak membawa gulirnya
     sendiri (layar h-full overflow-y-auto seperti Dermaga/Misi). */
  scroll?: boolean;
  zClass?: string;
  /* true: layar penuh khusus isi popup ini. */
  fullscreen?: boolean;
  /* true: card biru kayak menu (popup index Koleksi). */
  blueGlass?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (fullscreen) {
    return createPortal(
      <div className={`anim-fade-in ph-popup-shell fixed inset-0 ${zClass} bg-black/65`}
        role="dialog" aria-modal="true" aria-label={title}>
        <div className="ph-settings-card relative flex h-full w-full min-w-0 flex-col overflow-hidden">
          {/* Header satu baris sejajar (rapi 2 Jan 2027,
              screenshot Season Skills): spacer kiri selebar X,
              judul tepat tengah, X di aliran baris yang sama
              (bukan absolut melayang) — ketiganya satu garis
              tengah vertikal, tidak ada yang menabrak isi di
              bawahnya. */}
          <div className="mx-auto flex w-full min-w-0 max-w-[760px] shrink-0 items-center gap-2 px-3 pb-1 pt-3">
            <span className="h-12 w-12 shrink-0" aria-hidden="true" />
            <h2 className="font-game min-w-0 flex-1 break-words text-center text-[22px] font-bold leading-tight">
              {title}
            </h2>
            <button type="button" onClick={onClose}
              aria-label={`Close ${title}`}
              className="ph-settings-close z-30 grid h-12 w-12 shrink-0 place-items-center rounded-full">
              <X size={26} strokeWidth={3.5} />
            </button>
          </div>
          {headerExtra && (
            <div className="mx-auto w-full min-w-0 max-w-[760px] shrink-0 overflow-x-hidden px-3">
              {headerExtra}
            </div>
          )}
          {/* Isi mengisi sisa tinggi di bawah header terkunci;
              margin bawah shell popup menjaga card+isi tidak
              nempel nav bar Android. */}
          <div className="mx-auto mb-3 flex min-h-0 w-full min-w-0 max-w-[760px] flex-1 flex-col overflow-hidden px-3 pt-1 [&>*]:min-h-0 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:flex-1">
            {children}
          </div>
        </div>
      </div>,
      document.body,
    );
  }
  /* Portal ke body untuk SEMUA popup, bukan hanya
     fullscreen: popup detail dibuka dari dalam panel bawah
     (section z-10 + animasi transform), jadi fixed di
     dalamnya terkurung stacking context panel dan kalah
     dari menu bawah z-40 — menu + pasir menimpa tengah
     popup (bug Fishing Cat 2 Jan 2027). Di body, zClass
     popup (55/60) selalu di atas menu. */
  return createPortal(
    <div className={`anim-fade-in fixed inset-0 ${zClass} grid grid-cols-[minmax(0,1fr)] place-items-center ph-popup-shell`}
      role="dialog" aria-modal="true" aria-label={title}>
      {/* Ketuk luar card menutup popup. */}
      <button type="button" aria-label={`Tap outside to close ${title}`}
        onClick={onClose}
        className={`absolute inset-0 h-full w-full ${blueGlass ? "bg-[rgba(8,48,110,0.45)]" : "bg-black/65"}`} />
      {/* overflow-hidden: isi yang digulir terpotong rapi
          mengikuti sudut card, tidak ada sudut kotak isi
          yang menjorok keluar card di HP. */}
      <div className={`${blueGlass ? "ph-index-card" : "ph-settings-card"} anim-pop-in relative flex ph-popup-max-h w-full min-w-0 max-w-[460px] flex-col overflow-hidden`}>
        {/* X di dalam pojok kanan atas card, tidak menjorok
            keluar supaya tidak kepotong tepi layar di HP.
            z-30: selalu di atas menu/isi yang digulir, jadi
            menu sticky atau kartu isi tidak pernah bisa
            menyembunyikan X saat digulir (2 Jan 2027). */}
        <button type="button" onClick={onClose}
          aria-label={`Close ${title}`}
          className={`${blueGlass ? "ph-index-close" : "ph-settings-close"} absolute right-2 top-2 z-30 grid h-12 w-12 place-items-center rounded-full`}>
          <X size={26} strokeWidth={3.5} />
        </button>
        {/* Header terkunci: judul di luar area gulir, jadi
            judul + X tidak pernah bergerak/tertutup saat
            isi digulir. Judul panjang membungkus, tidak
            overflow keluar card. */}
        <h2 className="font-game min-w-0 shrink-0 break-words px-14 pb-1 pt-4 text-center text-[22px] font-bold leading-tight">
          {title}
        </h2>
        {headerExtra && (
          <div className="min-w-0 shrink-0 overflow-x-hidden px-3">{headerExtra}</div>
        )}
        {scroll ? (
          <div className="min-h-0 w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain break-words px-4 pb-6 pt-1">
            {children}
          </div>
        ) : (
          /* Anak membawa gulirnya sendiri; pb-3 di sini +
             padding bawah anak = ruang napas di akhir isi,
             isi tidak nempel tepi bawah card. */
          <div className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden pb-3 [&>*]:min-h-0 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:flex-1">
            {children}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
