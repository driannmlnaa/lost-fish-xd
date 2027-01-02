import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PopupCard } from "./PopupCard";

/* Komponen UI bersama Giliran 10: popup detail item (76),
   konfirmasi aksi tak bisa dibatalkan (93), chip
   filter/sortir daftar panjang (91), dan state kosong yang
   menjelaskan langkah berikutnya (85). Semua tombol target
   sentuh >= 44px dan berlabel. */

/* Detail "i": popup card di tengah layar, bukan lembar
   timbul dari bawah. Nama BottomSheet dipertahankan supaya
   pemanggil lama tidak berubah. */
export function BottomSheet({ title, onClose, children, blueGlass = false }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /* true: biru kayak menu, sama dengan popup index Koleksi
     (detail ikan dari index). */
  blueGlass?: boolean;
}) {
  return (
    <PopupCard title={title} onClose={onClose} scroll zClass="z-[60]"
      blueGlass={blueGlass}>
      {children}
    </PopupCard>
  );
}

/* Konfirmasi aksi yang tidak bisa dibatalkan: selalu menulis
   akibat + yang hilang/bertahan sebelum pemain menyetujui. */
export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel, danger = true, cancelLabel = "Cancel" }: {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
  cancelLabel?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  /* Portal ke body: konfirmasi dibuka dari dalam panel/
     popup, harus selalu di atas menu bawah + pasir.
     Aturan popup Android: card maks setinggi viewport
     dikurangi padding luar, judul terkunci di atas,
     tombol terkunci di bawah, body panjang (mis. pilih
     style Season Shift) digulir di tengah — tombol
     tidak pernah terdorong keluar layar HP. */
  return createPortal(
    <div className="anim-fade-in fixed inset-0 z-[70] grid grid-cols-[minmax(0,1fr)] place-items-center bg-black/65 px-3 py-4"
      role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="anim-pop-in ph-sheet flex max-h-[calc(100dvh-2rem)] w-full min-w-0 max-w-sm flex-col overflow-hidden rounded-3xl p-5">
        <h3 className="ph-text-sm font-game min-w-0 shrink-0 break-words text-xl font-bold leading-tight">{title}</h3>
        <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain break-words pt-2 text-sm leading-relaxed text-[var(--dim)]">{body}</div>
        <div className="flex shrink-0 flex-wrap gap-2 pt-4">
          <button type="button" onClick={onConfirm} aria-label={confirmLabel}
            className={`font-game min-h-11 min-w-0 flex-1 whitespace-normal break-words rounded-full px-4 py-2.5 font-bold leading-tight text-white ${
              danger
                ? "ph-btn border-[3px] border-[#7f1d1d] bg-gradient-to-b from-[#f87171] to-[#dc2626] shadow-[0_5px_0_#7f1d1d]"
                : "btn-sambal"}`}>
            {confirmLabel}
          </button>
          <button type="button" onClick={onCancel} aria-label={cancelLabel}
            className="ph-panel-soft ph-btn font-game min-h-11 min-w-0 flex-1 whitespace-normal break-words rounded-full px-4 py-2.5 font-bold leading-tight">
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function FilterChips<T extends string>({ label, options, value, onPick }: {
  label: string;
  options: readonly { value: T; text: string }[];
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="text-xs font-bold text-[var(--dim)]">{label}</span>
      {options.map((opt) => (
        <button key={opt.value} type="button" aria-pressed={value === opt.value}
          aria-label={`${label}: ${opt.text}`}
          onClick={() => onPick(opt.value)}
          className={`ph-btn font-game min-h-11 rounded-full px-3.5 py-2 text-sm font-bold ${
            value === opt.value ? "ph-nav-active" : "ph-panel-soft"}`}>
          {opt.text}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, body, actionLabel, onAction }: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  /* Ramping + rata inset, bukan kartu panel di dalam kartu
     panel: state kosong sering tampil di dalam panel lain
     (keranjang Dermaga), kartu besar berbingkai ganda cuma
     menyisakan ruang kosong mengelilingi satu tombol. */
  return (
    <div className="rounded-3xl bg-white/55 px-4 py-3 text-center ring-1 ring-[var(--border)]">
      <p className="ph-text-sm font-game text-base font-bold">{title}</p>
      <p className="mx-auto max-w-sm pt-0.5 text-sm font-medium text-[var(--tinta-redup)]">{body}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} aria-label={actionLabel}
          className="btn-sambal font-game mt-2 min-h-11 rounded-full px-5 py-2.5 font-bold">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/* Perbandingan sebelum -> sesudah (78): dua nilai + panah,
   selalu terbaca tanpa warna saja. */
export function BeforeAfter({ label, before, after }: {
  label: string;
  before: string;
  after: string;
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-[11px] font-semibold leading-tight">
      <span className="text-[var(--dim)]">{label}:</span>
      <span>{before}</span>
      <span aria-hidden="true" className="text-[#ffc93c]">→</span>
      <span className="text-[#7ef0c1]">{after}</span>
    </p>
  );
}
