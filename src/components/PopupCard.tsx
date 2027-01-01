import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/* Popup card di tengah layar (seperti Pengaturan): dipakai
   menu di luar menu bawah — Koleksi dari ikon adegan di
   bawah Pasar, Misi, Bos/Hadiah/Event/Cuaca/Pasar, umpan,
   dan detail "i". Hanya lima menu bawah (Joran/Item/Kru/
   Talenta/Dermaga) yang panel keluar dari bawah.
   Adegan tetap terlihat redup di belakang, menu bawah tetap
   terlihat di bawah card (padding bawah menyisakan ruangnya,
   jadi menu aktif kuning tetap terbaca). X selalu terlihat
   di pojok kanan atas, ketuk luar card atau Escape menutup,
   isi digulir di dalam card.

   fullscreen: layar penuh khusus isinya (Skill Musim) —
   tidak ada adegan/menu yang mengintip, card memenuhi
   seluruh layar, isi dibatasi lebar wajar di tengah pada
   layar lebar supaya tetap terbaca. Tutup lewat X/Escape.

   blueGlass: popup index Koleksi saja (permintaan Andrian) —
   index jangan gelap, biru kayak menu: card gradasi tile
   menu bawah, judul + X putih bayangan navy, latar luar
   navy tembus pandang. Palet isi/card di dalamnya
   disesuaikan ke biru menu (theme.css .ph-index-*). */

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
    return (
      <div className={`anim-fade-in fixed inset-0 ${zClass}`}
        role="dialog" aria-modal="true" aria-label={title}>
        <div className="ph-settings-card anim-pop-in relative flex h-full w-full flex-col"
          style={{ border: "none", borderRadius: 0, boxShadow: "none" }}>
          <button type="button" onClick={onClose}
            aria-label={`Close ${title}`}
            className="ph-settings-close absolute right-3 z-10 grid h-12 w-12 place-items-center rounded-full"
            style={{ top: "calc(env(safe-area-inset-top, 0px) + 10px)" }}>
            <X size={26} strokeWidth={3.5} />
          </button>
          <h2 className="font-game mx-auto w-full max-w-[760px] shrink-0 px-16 pb-1 text-center text-[22px] font-bold leading-tight"
            style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}>
            {title}
          </h2>
          {headerExtra && (
            <div className="mx-auto w-full max-w-[760px] shrink-0 px-3">
              {headerExtra}
            </div>
          )}
          <div className="pb-safe mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-3 pt-1 [&>*]:min-h-0 [&>*]:flex-1">
            {children}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={`anim-fade-in fixed inset-0 ${zClass} grid grid-cols-[minmax(0,1fr)] place-items-center px-3 pb-[84px] pt-4`}
      role="dialog" aria-modal="true" aria-label={title}>
      {/* Ketuk luar card menutup popup. */}
      <button type="button" aria-label={`Tap outside to close ${title}`}
        onClick={onClose}
        className={`absolute inset-0 h-full w-full ${blueGlass ? "bg-[rgba(8,48,110,0.45)]" : "bg-black/65"}`} />
      <div className={`${blueGlass ? "ph-index-card" : "ph-settings-card"} anim-pop-in relative flex max-h-[calc(100dvh-6.25rem)] w-full min-w-0 max-w-[460px] flex-col`}>
        {/* X di dalam pojok kanan atas card, tidak menjorok
            keluar supaya tidak kepotong tepi layar di HP. */}
        <button type="button" onClick={onClose}
          aria-label={`Close ${title}`}
          className={`${blueGlass ? "ph-index-close" : "ph-settings-close"} absolute right-2 top-2 z-10 grid h-12 w-12 place-items-center rounded-full`}>
          <X size={26} strokeWidth={3.5} />
        </button>
        <h2 className="font-game shrink-0 px-12 pb-1 pt-4 text-center text-[22px] font-bold leading-tight">
          {title}
        </h2>
        {headerExtra && (
          <div className="shrink-0 px-3">{headerExtra}</div>
        )}
        {scroll ? (
          <div className="min-h-0 w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto px-4 pb-4 pt-1">
            {children}
          </div>
        ) : (
          <div className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col [&>*]:min-h-0 [&>*]:min-w-0 [&>*]:flex-1">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
