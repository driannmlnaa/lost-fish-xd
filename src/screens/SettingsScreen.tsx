import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Copy, Copyright, Download, Gift, Minus, Plus, ShieldCheck, Upload, X,
} from "lucide-react";
import { ImportSaveBox } from "../components/ImportSaveBox";
import { PopupCard } from "../components/PopupCard";
import { ConfirmDialog } from "../components/Ui";
import { ALL_FISH, ZONES } from "../data/gameData";
import { fmt, fmtFull } from "../engine/format";
import type { BackupSlotInfo, GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Popup Pengaturan & Save: card buku catatan terang kaku di
   tengah layar di atas adegan yang digelapkan (bukan panel
   bawah, bukan page penuh). Judul besar, X merah besar di
   pojok kanan atas, pita label Suara/Lainnya/Save, isi card
   digulir di dalam, X selalu terlihat. Ketuk luar card, X,
   atau Escape menutup dan kembali ke adegan/panel sebelumnya
   tanpa kehilangan progres. Mekanisme save, revisi, dan
   kelas cadangan tidak berubah. */

import { GAME_VERSION, WHATS_NEW } from "../data/version";

function Ribbon({ children }: { children: ReactNode }) {
  return (
    <h3 className="ph-settings-ribbon font-game mt-4 px-4 py-1.5 text-center text-lg font-bold leading-tight first:mt-0">
      {children}
    </h3>
  );
}

/* Baris volume: label kiri saja tanpa deskripsi (permintaan
   Andrian: bagian Suara bersih), tombol kurang merah bulat,
   angka tingkat 0-10, tombol tambah hijau bulat. Tingkat
   langsung mengubah volume tersimpan (0,0-1,0 per 0,1);
   tingkat 0 = mati. */
function VolumeRow({ label, volume, onChange }: {
  label: string;
  volume: number;
  onChange: (next: number) => void;
}) {
  const level = Math.max(0, Math.min(10, Math.round(volume * 10)));
  return (
    <div className="flex items-center gap-2 pt-3">
      <span className="min-w-0 flex-1">
        <span className="font-game block text-base font-bold leading-tight">{label}</span>
      </span>
      <button type="button" disabled={level <= 0}
        aria-label={`Decrease ${label.toLowerCase()}, currently level ${level}`}
        onClick={() => onChange((level - 1) / 10)}
        className="ph-stepper-minus grid h-11 w-11 shrink-0 place-items-center">
        <Minus size={22} strokeWidth={3.5} />
      </button>
      <span className="font-game w-9 shrink-0 text-center text-2xl font-bold"
        role="status" aria-label={`${label} level ${level} of 10`}>
        {level}
      </span>
      <button type="button" disabled={level >= 10}
        aria-label={`Increase ${label.toLowerCase()}, currently level ${level}`}
        onClick={() => onChange((level + 1) / 10)}
        className="ph-stepper-plus grid h-11 w-11 shrink-0 place-items-center">
        <Plus size={22} strokeWidth={3.5} />
      </button>
    </div>
  );
}

/* Baris pilihan Menyala/Mati: label kiri, tombol hijau saat
   menyala dan abu-biru saat mati, target >= 44px. */
function ToggleRow({ label, sublabel, on, onToggle, ariaLabel }: {
  label: string;
  sublabel?: string;
  on: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <div className="flex items-center gap-2 pt-3">
      <span className="min-w-0 flex-1">
        <span className="font-game block text-base font-bold leading-tight">{label}</span>
        {sublabel && (
          <span className="block text-xs text-[var(--dim)]">{sublabel}</span>
        )}
      </span>
      <button type="button" aria-pressed={on} aria-label={ariaLabel}
        onClick={onToggle}
        className={`font-game min-h-11 min-w-[118px] shrink-0 px-4 py-2 text-base font-bold ${on ? "ph-toggle-on" : "ph-toggle-off"}`}>
        {on ? "On" : "Off"}
      </button>
    </div>
  );
}

/* Satu Slot Cadangan saja (permintaan Andrian: jangan
   kebanyakan slot). Kosong: tombol Tambah Cadangan.
   Terisi: ringkasan isi + Simpan (timpa dengan progres
   sekarang, dikonfirmasi), Muat (ganti progres berjalan
   dengan isi slot, dikonfirmasi), Hapus (permanen,
   dikonfirmasi). Slot manual ini tidak pernah ditimpa
   cadangan otomatis. */
function BackupSlotCard({ info, loading, controller }: {
  info: BackupSlotInfo | undefined;
  loading: boolean;
  controller: GameController;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const summary = info?.summary ?? null;
  const filled = !!info?.updatedAt;
  const [confirm, setConfirm] = useState<"simpan" | "muat" | "hapus" | null>(null);
  const [busy, setBusy] = useState(false);
  const whenText = info?.updatedAt
    ? new Date(info.updatedAt).toLocaleString("en-US")
    : "";
  const summaryText = summary
    ? `${fmt(summary.coins, notation)} coins \u2022 ${fmtFull(summary.gems)} gems \u2022 ${fmtFull(summary.catches)} fish \u2022 ${summary.unlockedZoneIds.length}/${ZONES.length} zones`
    : "";
  const doSave = () => {
    setConfirm(null);
    setBusy(true);
    void controller.saveManualBackup().finally(() => setBusy(false));
  };
  const doDelete = () => {
    if (!info) return;
    setConfirm(null);
    setBusy(true);
    void controller.deleteBackup(info).finally(() => setBusy(false));
  };
  const doLoad = () => {
    if (!summary) return;
    setConfirm(null);
    setBusy(true);
    void controller.applyImported(summary, "Backup Slot")
      .finally(() => setBusy(false));
  };
  return (
    <div className="rounded-2xl bg-black/20 px-3 py-3 ring-1 ring-[var(--border)]">
      <span className="font-game block text-base font-bold leading-tight">
        {"Backup Slot"}
      </span>
      <span className="block pt-0.5 text-xs text-[var(--dim)]" role="status">
        {loading
          ? "Loading backup slot\u2026"
          : !filled
            ? "Empty"
            : summary
              ? `${whenText} \u2022 ${summaryText}`
              : `${whenText} \u2022 ${"contents unreadable"}`}
      </span>
      <div className="flex flex-wrap gap-2 pt-3">
        {!filled ? (
          <button type="button" disabled={busy || loading} onClick={doSave}
            aria-label={"Add backup, save current progress to the Backup Slot"}
            className="ph-toggle-on font-game min-h-11 shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold">
            {busy ? "Saving\u2026" : "Add Backup"}
          </button>
        ) : (
          <>
            <button type="button" disabled={busy}
              onClick={() => setConfirm("simpan")}
              aria-label={"Save current progress to the Backup Slot, overwriting it"}
              className="ph-toggle-on font-game min-h-11 shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold">
              {"Save"}
            </button>
            <button type="button" disabled={busy || !summary}
              onClick={() => setConfirm("muat")}
              aria-label={"Load Backup Slot, replace current progress with the slot"}
              className="font-game min-h-11 shrink-0 whitespace-nowrap ph-panel-soft ph-btn rounded-full px-4 py-2 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-50">
              {"Load"}
            </button>
            <button type="button" disabled={busy}
              onClick={() => setConfirm("hapus")}
              aria-label={"Delete Backup Slot contents"}
              className="font-game min-h-11 shrink-0 whitespace-nowrap rounded-full bg-red-100 px-4 py-2 text-sm font-bold text-red-700 ring-1 ring-red-400 disabled:opacity-50">
              {"Delete"}
            </button>
          </>
        )}
      </div>
      {confirm === "simpan" && (
        <ConfirmDialog
          title={"Overwrite Backup Slot?"}
          body={(
            <>
              <p>{`The old contents (${whenText}${summaryText ? ` \u2022 ${summaryText}` : ""}) will be replaced by your current progress and can no longer be loaded.`}</p>
            </>
          )}
          confirmLabel={"Yes, save to slot"}
          cancelLabel={"Cancel"}
          onCancel={() => setConfirm(null)}
          onConfirm={doSave}
        />
      )}
      {confirm === "muat" && summary && (
        <ConfirmDialog
          title={"Load Backup Slot?"}
          body={(
            <>
              <p>{"Slot contents"}: {whenText} \u2022 {summaryText}.</p>
              <p className="pt-2">{"Your current progress will be replaced by the slot (backed up first)."}</p>
            </>
          )}
          confirmLabel={"Yes, load this slot"}
          cancelLabel={"Cancel"}
          onCancel={() => setConfirm(null)}
          onConfirm={doLoad}
        />
      )}
      {confirm === "hapus" && (
        <ConfirmDialog
          title={"Delete Backup Slot?"}
          body={(
            <>
              <p>{`The slot contents (${whenText}${summaryText ? ` \u2022 ${summaryText}` : ""}) will be permanently deleted. Your main save will not change.`}</p>
            </>
          )}
          confirmLabel={"Yes, delete backup"}
          cancelLabel={"Cancel, keep backup"}
          onCancel={() => setConfirm(null)}
          onConfirm={doDelete}
        />
      )}
    </div>
  );
}

/* Kolom code redeem: gambar kado + kolom "Masukkan Code" +
   tombol Klaim, di atas credit. Code tidak ditampilkan di
   mana pun; hasil klaim (sukses/salah/sudah diklaim) tampil
   rapi di bawah kolom. Enter di kolom = Klaim. */
function RedeemRow({ controller }: { controller: GameController }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const claim = () => {
    if (busy) return;
    setBusy(true);
    void controller.redeemCode(code)
      .then((result) => {
        setFeedback(result);
        if (result.ok) setCode("");
      })
      .finally(() => setBusy(false));
  };
  return (
    <div className="mt-4 border-t border-[var(--border)] pt-4">
      <div className="flex items-center gap-3">
        <span aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#ff8fab] to-[#e83a6e] text-white shadow-[0_3px_0_rgba(27,34,80,0.35)] ring-2 ring-[#b81f52]">
          <Gift size={32} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-game block text-base font-bold leading-tight">{"Redeem Code"}</span>
          <span className="block text-xs text-[var(--dim)]">
            {"Rewards apply instantly"}
          </span>
        </span>
      </div>
      <form className="flex gap-2 pt-3"
        onSubmit={(e) => { e.preventDefault(); claim(); }}>
        <label htmlFor="redeem-code" className="sr-only">{"Enter Code"}</label>
        <input id="redeem-code" type="text" value={code}
          onChange={(e) => { setCode(e.target.value); setFeedback(null); }}
          placeholder={"Enter Code"}
          autoComplete="off" autoCorrect="off" autoCapitalize="characters"
          spellCheck={false} maxLength={32}
          className="font-game min-h-11 min-w-0 flex-1 rounded-full bg-white/80 px-4 py-2 text-base font-bold uppercase tracking-wide text-[#1b2250] ring-1 ring-[var(--border)] placeholder:font-semibold placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8a94b8]" />
        <button type="submit" disabled={busy}
          aria-label={"Claim redeem code"}
          className="ph-toggle-on font-game min-h-11 min-w-[96px] shrink-0 whitespace-nowrap px-4 py-2 text-base font-bold">
          {busy ? "Checking…" : "Claim"}
        </button>
      </form>
      {feedback && (
        <p role="status"
          className={`pt-2 text-sm font-semibold ${feedback.ok ? "text-[#1d7a16]" : "text-red-700"}`}>
          {feedback.message}
        </p>
      )}
    </div>
  );
}

function ResetRow({ controller }: { controller: GameController }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="pt-4">
      <button type="button" onClick={() => setConfirm(true)}
        aria-label={"Delete save and start over"}
        className="min-h-11 text-sm font-semibold text-red-700 underline underline-offset-4">
        {"Delete save and start over"}
      </button>
      {confirm && (
        <ConfirmDialog
          title={"Delete save and start over?"}
          body={(
            <>
              <p>{"All progress will be replaced with a new game."}</p>
              <p className="pt-2">{"Your old save goes to the Backup Slot first, so it can be loaded again."}</p>
            </>
          )}
          confirmLabel={"Yes, delete everything"}
          cancelLabel={"Cancel"}
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); void controller.reset(); }}
        />
      )}
    </div>
  );
}

export function SettingsScreen({ controller, onClose,
  onOpenGuides, onOpenWhatsNew,
  onCheckUpdate, updateChecking = false, updateMessage = null }: {
  controller: GameController;
  onClose?: () => void;
  onOpenGuides?: () => void;
  onOpenWhatsNew?: () => void;
  onCheckUpdate?: () => void;
  updateChecking?: boolean;
  updateMessage?: string | null;
}) {
  const fxQuality = useGameSelector((s) => s.fxQuality, "sedang");
  const fxReduced = useGameSelector((s) => s.fxReducedMotion, false);
  const sfxVolume = useGameSelector((s) => s.sfxVolume, 0.8);
  const musicVolume = useGameSelector((s) => s.musicVolume, 0.35);
  const vibrateOn = useGameSelector((s) => s.fxVibrate, true);
  const [copyrightOpen, setCopyrightOpen] = useState(false);
  const exportRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const backups = controller.backups;
  const close = onClose ?? controller.goBack;

  /* Box text (impor/ekspor save) tidak boleh merebut fokus
     sendiri saat popup dibuka: di WebView HP fokus itu
     membuat tampilan lompat ke box text di bawah dan
     keyboard muncul sendiri. Fokus ke textarea/input hanya
     diterima bila memang diketuk langsung (atau labelnya),
     dicapai tombol Tab, atau diminta kode sendiri lewat
     allowFocusRef (salin manual kode ekspor). */
  const tapRef = useRef<{ target: EventTarget | null; at: number }>({
    target: null, at: 0,
  });
  const tabKeyAtRef = useRef(0);
  const allowFocusRef = useRef(false);
  const interactedRef = useRef(false);

  const resetToTop = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const active = document.activeElement;
    if (active instanceof HTMLElement &&
      (active.tagName === "TEXTAREA" || active.tagName === "INPUT") &&
      cardRef.current?.contains(active)) {
      active.blur();
    }
  };

  /* Popup selalu dibuka dari atas (bagian Suara), bukan
     posisi gulir terakhir dan bukan lompat ke box text.
     Ditegaskan lagi sesudah daftar cadangan selesai dimuat
     dan sesaat sesudah popup tampil, selama pemain belum
     menyentuh isi popup. */
  useEffect(() => {
    resetToTop();
    const raf = requestAnimationFrame(() => {
      if (!interactedRef.current) resetToTop();
    });
    const timer = window.setTimeout(() => {
      if (!interactedRef.current) resetToTop();
    }, 400);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backups === undefined]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      /* Popup copyright di atas Pengaturan: Escape menutup
         popup itu dulu, Pengaturan tetap terbuka. */
      if (copyrightOpen) setCopyrightOpen(false);
      else close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, copyrightOpen]);

  return (
    <div className="anim-fade-in fixed inset-0 z-[55] grid place-items-center ph-popup-shell"
      role="dialog" aria-modal="true" aria-label={"Settings & Save"}>
      {/* Ketuk luar card menutup popup. Nama beda dari
          tombol X supaya X-nya sendiri yang terjangkau
          (popup hilang kalau di X). */}
      <button type="button" aria-label={"Tap outside to close Settings"}
        onClick={close}
        className="absolute inset-0 h-full w-full bg-black/65" />
      <div ref={cardRef}
        onPointerDownCapture={(e) => {
          tapRef.current = { target: e.target, at: Date.now() };
          interactedRef.current = true;
        }}
        onKeyDownCapture={(e) => {
          if (e.key === "Tab") tabKeyAtRef.current = Date.now();
        }}
        onFocusCapture={(e) => {
          const el = e.target;
          if (!(el instanceof HTMLElement) ||
            (el.tagName !== "TEXTAREA" && el.tagName !== "INPUT")) return;
          const now = Date.now();
          const tapped = tapRef.current;
          const tapIsForEl = now - tapped.at < 1000 &&
            (tapped.target === el ||
              (tapped.target instanceof HTMLLabelElement &&
                tapped.target.htmlFor === el.id));
          if (allowFocusRef.current || tapIsForEl ||
            now - tabKeyAtRef.current < 1000) {
            allowFocusRef.current = false;
            return;
          }
          /* Fokus bukan dari ketukan pemain: lepas lagi dan
             kembali ke atas, keyboard tidak muncul sendiri. */
          el.blur();
          resetToTop();
          requestAnimationFrame(resetToTop);
        }}
        className="ph-settings-card anim-pop-in relative flex ph-popup-max-h w-full min-w-0 max-w-[430px] flex-col">
        {/* Cincin spiral buku catatan di tepi atas card. */}
        <div className="pointer-events-none absolute inset-x-0 -top-3 flex justify-between px-9"
          aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="ph-spiral-ring" />
          ))}
        </div>
        {/* X merah besar di dalam pojok kanan atas card:
            tidak menjorok keluar, jadi tidak kepotong tepi
            layar/status bar di HP mana pun. */}
        <button type="button" onClick={close}
          aria-label={"Close Settings"}
          className="ph-settings-close absolute right-2 top-2 z-30 grid h-14 w-14 place-items-center rounded-full">
          <X size={30} strokeWidth={3.5} />
        </button>
        <h2 className="font-game shrink-0 px-12 pb-1 pt-6 text-center text-[32px] font-bold leading-none tracking-wide">
          {"SETTINGS"}
        </h2>
        {/* Header SETTINGS + X terkunci di atas; hanya isi
            ini yang digulir, padding bawah lega. */}
        <div ref={scrollRef} style={{ overflowAnchor: "none" }} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain break-words px-4 pb-6 pt-2">
          <Ribbon>{"Sound"}</Ribbon>
          <VolumeRow
            label={"Music"}
            volume={musicVolume}
            onChange={(next) => controller.setVolumes({ musicVolume: next })}
          />
          <VolumeRow
            label="SFX"
            volume={sfxVolume}
            onChange={(next) => {
              controller.setVolumes({ sfxVolume: next });
              window.setTimeout(() => controller.sfx.splash(false), 0);
            }}
          />

          <Ribbon>{"Other"}</Ribbon>
          <div className="pt-3">
            <p className="font-game text-base font-bold leading-tight">{"Effects quality"}</p>
            <div className="flex gap-2 pt-2" role="group" aria-label={"Choose effects quality"}>
              {([
                ["rendah", "Low"],
                ["sedang", "Medium"],
                ["tinggi", "High"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={fxQuality === value}
                  aria-label={`${"Effects quality"} ${label.toLowerCase()}`}
                  onClick={() => controller.setFxQuality(value)}
                  className={`font-game min-h-11 flex-1 rounded-xl px-3 py-2 font-bold ${fxQuality === value ? "ph-toggle-on" : "ph-panel-soft ph-btn"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ToggleRow
            label={"Reduce motion"}
            sublabel={"parallax • particles • transitions off"}
            on={fxReduced}
            onToggle={() => controller.setFxReducedMotion(!fxReduced)}
            ariaLabel={fxReduced ? "Turn off reduce motion" : "Turn on reduce motion"}
          />
          <ToggleRow
            label={"Vibration"}
            sublabel={"on bite/reel"}
            on={vibrateOn}
            onToggle={() => controller.setFxVibrate(!vibrateOn)}
            ariaLabel={vibrateOn ? "Turn off vibration" : "Turn on vibration"}
          />
          <div className="flex items-center gap-2 pt-3">
            <span className="min-w-0 flex-1">
              <span className="font-game block text-base font-bold leading-tight">{"Guides"}</span>
              <span className="block text-xs text-[var(--dim)]">{"pick a topic, tap the real button"}</span>
            </span>
            <button type="button" onClick={onOpenGuides}
              aria-label={"Open Guides menu, pick a topic to learn"}
              className="ph-toggle-on font-game min-h-11 min-w-[118px] shrink-0 px-4 py-2 text-base font-bold">
              {"Open"}
            </button>
          </div>

          <Ribbon>Save</Ribbon>
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <p className="min-w-0 flex-1 text-sm" role="status"
              aria-label={controller.saveStatus === "konflik"
                ? "Newer progress exists in another session, reload to continue"
                : controller.saveStatus === "gagal"
                ? "Last save failed"
                : controller.saveStatus === "menyimpan"
                  ? "Saving progress"
                  : controller.lastSavedAt
                    ? `${"Progress last saved"} ${new Date(controller.lastSavedAt).toLocaleString("en-US")}`
                    : "Progress not saved yet"}>
              {controller.saveStatus === "konflik" ? (
                <span className="font-semibold text-amber-700">
                  {"Newer progress in another session. Reload first."}
                </span>
              ) : controller.saveStatus === "gagal" ? (
                <span className="font-semibold text-red-700">
                  {"Save failed. Try again."}
                </span>
              ) : controller.saveStatus === "menyimpan" ? (
                <span className="text-[var(--dim)]">{"Saving…"}</span>
              ) : controller.lastSavedAt ? (
                <span className="text-[var(--dim)]">
                  {"Last saved"}{" "}
                  <b className="text-[var(--text)]">
                    {new Date(controller.lastSavedAt).toLocaleString("en-US")}
                  </b>
                </span>
              ) : (
                <span className="text-[var(--dim)]">{"Not saved yet."}</span>
              )}
            </p>
            {controller.saveStatus === "gagal" && (
              <button type="button" onClick={controller.retrySave}
                aria-label={"Try saving again"}
                className="font-game min-h-11 btn-sambal rounded-full px-4 py-2 font-bold">
                {"Save Again"}
              </button>
            )}
          </div>

          <p className="pt-3 text-sm font-semibold text-[var(--dim)]">
            {"Import replaces progress • current save goes to Backup Slot first."}
          </p>
          <div className="flex flex-wrap gap-2 pt-3">
            <button type="button" onClick={controller.doExport}
              className="font-game flex min-h-11 items-center gap-1.5 rounded-full btn-sambal px-4 py-2 font-bold">
              <Upload size={16} /> {"Export Save"}
            </button>
            <button type="button" onClick={controller.downloadExport}
              className="font-game flex min-h-11 items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
              <Download size={16} /> {"Download Save File"}
            </button>
          </div>
          {controller.exportText && (
            <div className="pt-3">
              <label htmlFor="export-save-text" className="text-sm font-semibold">{"Save export code"}</label>
              <textarea id="export-save-text" ref={exportRef} value={controller.exportText} readOnly rows={3}
                autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                onFocus={(e) => e.target.select()}
                className="mt-1 w-full break-all rounded-2xl bg-black/25 px-3 py-2 text-xs text-[var(--text)] ring-1 ring-[var(--border)]" />
              <button type="button"
                onClick={() => {
                  void controller.copyText(controller.exportText, "Export code copied.").then((ok) => {
                    if (!ok) {
                      allowFocusRef.current = true;
                      exportRef.current?.focus();
                      exportRef.current?.select();
                      controller.showNotice("Copy manually from the selected text box.");
                    }
                  });
                }}
                className="font-game mt-2 flex min-h-11 items-center gap-1.5 btn-sambal rounded-full px-4 py-2 font-bold">
                <Copy size={16} /> {"Copy Export Code"}
              </button>
            </div>
          )}

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck size={16} className="text-[#2f7ee8]" /> {"Backup"}
            </p>
            <div className="pt-2">
              <BackupSlotCard
                info={backups?.find((b) => b.kind === "manual")}
                loading={backups === undefined}
                controller={controller} />
            </div>
          </div>

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <ImportSaveBox controller={controller} />
          </div>

          <ResetRow controller={controller} />

          <div className="flex items-center gap-2 border-t border-[var(--border)] pt-4">
            <span className="min-w-0 flex-1">
              <span className="font-game block text-base font-bold leading-tight">{"Game Update"}</span>
              <span className="block text-xs text-[var(--dim)]" role="status">
                {updateChecking
                  ? "Checking latest release\u2026"
                  : updateMessage ?? `Version ${GAME_VERSION}`}
              </span>
            </span>
            <button type="button" onClick={onCheckUpdate}
              disabled={updateChecking || !onCheckUpdate}
              aria-label={"Check for game updates now"}
              className="ph-toggle-on font-game min-h-11 min-w-[118px] shrink-0 whitespace-nowrap px-4 py-2 text-base font-bold">
              {updateChecking ? "Checking\u2026" : "Check Update"}
            </button>
          </div>

          {/* What's New dibuat tombol (permintaan Andrian
              2 Jan 2027): daftar update TIDAK tampil langsung
              di Settings. Dipencet, popup Settings tertutup
              dan popup What's New muncul (App yang mengatur,
              isi sama persis banner pembaruan awal game). */}
          <div className="flex items-center gap-2 pt-4">
            <span className="min-w-0 flex-1">
              <span className="font-game block text-base font-bold leading-tight">{"What's New"}</span>
              <span className="block text-xs text-[var(--dim)]">
                Version {WHATS_NEW.version} • {WHATS_NEW.title}
              </span>
            </span>
            <button type="button" onClick={onOpenWhatsNew}
              disabled={!onOpenWhatsNew}
              aria-label={"Open What's New popup with the update list"}
              className="ph-toggle-on font-game min-h-11 min-w-[118px] shrink-0 whitespace-nowrap px-4 py-2 text-base font-bold">
              {"What's New"}
            </button>
          </div>

          <RedeemRow controller={controller} />

          <p className="pt-5 text-center">
            <span className="font-game block text-lg font-bold">Lost Fish</span>
            <span className="font-game block pt-1 text-sm font-bold">
              {"by"} driannmlnaa
            </span>
            <span className="block pt-0.5 text-xs text-[var(--dim)]">
              GitHub: driannmlnaa
            </span>
            <span className="block pt-1.5 text-xs text-[var(--dim)]">
              {"Version"} {GAME_VERSION} • {ZONES.length} {"zones"} • {ALL_FISH.length} {"fish"}
            </span>
          </p>
          {/* Credit paling bawah, di bawah nama: logo ©,
              diketuk membuka popup copyright. */}
          <div className="flex justify-center pt-3">
            <button type="button" onClick={() => setCopyrightOpen(true)}
              aria-label={"View copyright"}
              className="font-game flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold text-[var(--dim)]">
              <Copyright size={18} aria-hidden="true" />
              Copyright
            </button>
          </div>
        </div>
      </div>
      {copyrightOpen && (
        <PopupCard title="Copyright" zClass="z-[70]" scroll
          onClose={() => setCopyrightOpen(false)}>
          <p className="font-game flex items-center justify-center gap-1.5 text-center text-lg font-bold">
            <Copyright size={20} aria-hidden="true" />
            Lost Fish
          </p>
          <p className="font-game pt-1 text-center text-sm font-bold">
            {"by"} driannmlnaa
          </p>
          <p className="pt-4 text-sm leading-relaxed">
            {"Background music:"}{" "}
            <a href="https://opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track"
              target="_blank" rel="noreferrer"
              aria-label={"Background music source: First Light Particles by Yoiyami on OpenGameArt"}
              className="font-semibold text-[#1d6fd1] underline">
              “First Light Particles” — Yoiyami
            </a>{" "}
            (OpenGameArt), {"license"}{" "}
            <a href="https://creativecommons.org/publicdomain/zero/1.0/"
              target="_blank" rel="noreferrer"
              aria-label={"CC0 1.0 Universal license"}
              className="font-semibold text-[#1d6fd1] underline">
              CC0 1.0
            </a>{" "}
            {"(copyright-free)."}
          </p>
        </PopupCard>
      )}
    </div>
  );
}
