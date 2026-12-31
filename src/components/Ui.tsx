import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/* Komponen UI bersama Giliran 10: bottom sheet detail item
   (76), konfirmasi aksi tak bisa dibatalkan (93), chip
   filter/sortir daftar panjang (91), dan state kosong yang
   menjelaskan langkah berikutnya (85). Semua tombol target
   sentuh >= 44px dan berlabel. */

export function BottomSheet({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="anim-fade-in fixed inset-0 z-[60] bg-black/60"
      role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Tutup detail"
        onClick={onClose} className="absolute inset-0 h-full w-full" />
      <div className="anim-sheet-up ph-sheet pb-safe absolute inset-x-0 bottom-0 mx-auto max-h-[86dvh] w-full max-w-3xl overflow-y-auto rounded-b-none rounded-t-3xl px-4 pt-2">
        <div className="pegangan-bambu mx-auto h-2.5 w-16 rounded-full" aria-hidden="true" />
        <div className="flex items-start gap-2 pt-2">
          <h3 className="ph-text-sm font-game min-w-0 flex-1 text-xl font-bold leading-tight">{title}</h3>
          <button type="button" aria-label="Tutup detail" onClick={onClose}
            className="ph-panel-soft ph-btn grid h-11 w-11 shrink-0 place-items-center rounded-full">
            <X size={20} />
          </button>
        </div>
        <div className="pb-4 pt-1">{children}</div>
      </div>
    </div>
  );
}

/* Konfirmasi aksi yang tidak bisa dibatalkan: selalu menulis
   akibat + yang hilang/bertahan sebelum pemain menyetujui. */
export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel, danger = true, cancelLabel = "Batal" }: {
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
  return (
    <div className="anim-fade-in fixed inset-0 z-[70] grid place-items-center bg-black/65 px-4"
      role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="anim-pop-in ph-sheet w-full max-w-sm rounded-3xl p-5">
        <h3 className="ph-text-sm font-game text-xl font-bold leading-tight">{title}</h3>
        <div className="pt-2 text-sm leading-relaxed text-[var(--dim)]">{body}</div>
        <div className="flex flex-wrap gap-2 pt-4">
          <button type="button" onClick={onConfirm} aria-label={confirmLabel}
            className={`font-game min-h-11 flex-1 rounded-full px-4 py-2.5 font-bold text-white ${
              danger
                ? "ph-btn border-[3px] border-[#7f1d1d] bg-gradient-to-b from-[#f87171] to-[#dc2626] shadow-[0_5px_0_#7f1d1d]"
                : "btn-sambal"}`}>
            {confirmLabel}
          </button>
          <button type="button" onClick={onCancel} aria-label={cancelLabel}
            className="ph-panel-soft ph-btn font-game min-h-11 flex-1 rounded-full px-4 py-2.5 font-bold">
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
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
  return (
    <div className="ph-panel rounded-3xl p-4 text-center">
      <p className="ph-text-sm font-game text-lg font-bold">{title}</p>
      <p className="mx-auto max-w-sm pt-1 text-sm font-medium text-[var(--tinta-redup)]">{body}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} aria-label={actionLabel}
          className="btn-sambal font-game mt-3 min-h-11 rounded-full px-5 py-2.5 font-bold">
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
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-xs font-semibold">
      <span className="text-[var(--dim)]">{label}:</span>
      <span>{before}</span>
      <span aria-hidden="true" className="text-[#ffc93c]">→</span>
      <span className="text-[#7ef0c1]">{after}</span>
    </p>
  );
}
