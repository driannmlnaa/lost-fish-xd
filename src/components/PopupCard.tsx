import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/* Popup card di tengah layar (seperti Pengaturan): dipakai
   menu di luar menu bawah — Misi, Bos/Hadiah/Event/Cuaca/
   Pasar, umpan, dan detail "i". Empat menu bawah (Item/
   Upgrade/Koleksi/Dermaga) tetap panel keluar dari bawah.
   Adegan tetap terlihat redup di belakang, menu bawah tetap
   terlihat di bawah card (padding bawah menyisakan ruangnya,
   jadi menu aktif kuning tetap terbaca). X selalu terlihat
   di pojok kanan atas, ketuk luar card atau Escape menutup,
   isi digulir di dalam card. */

export function PopupCard({ title, onClose, children, headerExtra,
  scroll = false, zClass = "z-[55]" }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerExtra?: ReactNode;
  /* true: isi digulir oleh card; false: anak membawa gulirnya
     sendiri (layar h-full overflow-y-auto seperti Dermaga/Misi). */
  scroll?: boolean;
  zClass?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={`anim-fade-in fixed inset-0 ${zClass} grid place-items-center px-3 pb-[84px] pt-4`}
      role="dialog" aria-modal="true" aria-label={title}>
      {/* Ketuk luar card menutup popup. */}
      <button type="button" aria-label={`Ketuk luar untuk menutup ${title}`}
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-black/65" />
      <div className="ph-settings-card anim-pop-in relative flex max-h-[calc(100dvh-6.25rem)] w-full max-w-[460px] flex-col">
        <button type="button" onClick={onClose}
          aria-label={`Tutup ${title}`}
          className="ph-settings-close absolute -right-2 -top-3 z-10 grid h-12 w-12 place-items-center rounded-full">
          <X size={26} strokeWidth={3.5} />
        </button>
        <h2 className="font-game shrink-0 px-12 pb-1 pt-4 text-center text-[22px] font-bold leading-tight">
          {title}
        </h2>
        {headerExtra && (
          <div className="shrink-0 px-3">{headerExtra}</div>
        )}
        {scroll ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1">
            {children}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col [&>*]:min-h-0 [&>*]:flex-1">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
