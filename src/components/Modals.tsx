import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUp, ChevronRight, Fish, Sparkles, X } from "lucide-react";
import { WHATS_NEW } from "../data/version";
import { fmt } from "../engine/format";
import { PopupCard } from "./PopupCard";
import { durationText } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Notifikasi ditumpuk maks 3 (88), jenisnya dibedakan:
   mancing teal + ikon ikan, upgrade emas + panah naik,
   sistem navy. Di atas tombol utama dan
   navigasi bawah supaya tidak menutupinya. Hadiah sudah
   masuk dompet sebelum notifikasi tampil, jadi hilangnya
   tidak menghilangkan apa pun. Popupnya transparan
   (ph-notice: kaca navy tembus pandang, teks putih tetap
   terbaca) dan cepat hilang sendiri — durasi singkat di
   showNotice, keluar memudar 0,2 detik — jadi TANPA tombol
   X (permintaan Andrian 2 Jan 2027: fastclose tidak perlu
   X) dan tidak bisa dipencet sama sekali: seluruh kotak
   toast pointer-events-none, jadi tombol upgrade di
   bawahnya tetap bisa diklik selama toast masih tampil,
   sentuhan tembus ke tombol itu. Hanya notifikasi sticky
   yang tidak hilang sendiri yang tetap punya tombol X —
   dan pada sticky pun hanya tombol X-nya yang menangkap
   ketukan (pointer-events-auto), badan kotaknya tetap
   tembus supaya tidak menghalangi tombol di bawahnya.
   Letaknya tepat di bawah header (permintaan Andrian
   2 Jan 2027): header selesai di safe-area + 100px
   (padding 6 + baris koin 40 + gap 6 + baris
   Mission/Skill/Boss/Event 48), toast mulai 8px di
   bawahnya, bertumpuk ke bawah. */
export function NoticeStack({ controller }: { controller: GameController }) {
  if (controller.notices.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex flex-col items-center gap-1.5 px-4"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 108px)" }}
      aria-live="polite">
      {controller.notices.map((notice) => (
        <div key={notice.id} role="status"
          className={`${notice.leaving ? "anim-notice-out" : "anim-pop-in"} pointer-events-none ph-notice ${notice.kind === "mancing" ? "ph-notice-mancing" : notice.kind === "upgrade" ? "ph-notice-upgrade" : ""} flex w-full min-w-0 max-w-md items-center gap-2 rounded-3xl py-1.5 pl-4 ${notice.sticky ? "pr-1.5" : "pr-4"} text-sm font-semibold`}>
          {notice.kind === "mancing" && (
            <Fish size={17} className="shrink-0 text-[#7ef0c1]" aria-hidden="true" />
          )}
          {notice.kind === "upgrade" && (
            <ArrowUp size={17} className="shrink-0 text-[#ffd23c]" aria-hidden="true" />
          )}
          <span className="font-game min-w-0 break-words">{notice.text}</span>
          {notice.sticky && (
            <button type="button" aria-label="Close notification"
              onClick={() => controller.dismissNotice(notice.id)}
              className="pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15">
              <X size={17} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* Penghasilan offline: TIDAK bikin box baru — pakai box
   pendingin yang sudah ada di buritan sampan, di belakang
   character (FisherBoat). Tanpa tanda apa pun di atasnya;
   area pencet transparan menutupi box itu.
   Uang BELUM masuk dompet — box dipencet, baru koin masuk
   (claimOffline). Rincian ada di aria-label. */
export function OfflineEarningBox({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const summary = controller.offlineSummary;
  if (controller.offlineGain <= 0 || !summary) return null;
  const helperGain = Math.max(0, summary.gain - summary.petGain);
  const capped = summary.elapsedSec > summary.capSec;
  const detail =
    `Freezer box behind you holds offline earnings: ` +
    `+${fmt(summary.gain, notation)} coins. ` +
    `You were away ${durationText(summary.elapsedSec).replace("±", "about ")}. ` +
    `Crew +${fmt(helperGain, notation)} coins` +
    (summary.petGain > 0
      ? `, pet catches +${fmt(summary.petGain, notation)} coins`
      : "") +
    `. Offline time counts up to ${Math.round(summary.capSec / 3600)} hours` +
    (capped ? ", only that cap was counted" : "") +
    `. The coins are not in your wallet yet. Tap the freezer to open it and collect.`;
  return (
    <button type="button" onClick={controller.claimOffline}
      aria-label={detail}
      className={`pointer-events-auto absolute z-20 ${
        compact
          ? "left-[12%] top-[26.5%] h-[17%] w-[15%] min-h-11 min-w-11"
          : "left-[calc(199px-18.6dvh)] top-[calc(85dvh-322px)] h-[8%] w-[15%] min-h-11 min-w-11 sm:left-[19%] sm:top-[45.5%]"
      }`} />
  );
}

/* Pengumuman sekali tampil untuk save hasil migrasi: arti singkatan
   berubah di Giliran 3 (sekarang M = juta, B = miliar). */
export function NotationNoticeModal({ controller }: { controller: GameController }) {
  const seen = useGameSelector((s) => s.notationNoticeSeen, true);
  if (seen || controller.offlineGain > 0) return null;
  /* Portal + aturan popup Android sama seperti PopupCard:
     card maks setinggi viewport, judul/tombol terkunci,
     isi digulir di dalam. */
  return createPortal(
    <div className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center bg-black/60 ph-popup-shell">
      <div className="anim-pop-in ph-sheet flex ph-popup-max-h w-full min-w-0 max-w-sm flex-col overflow-hidden rounded-3xl p-5" role="dialog" aria-modal="true" aria-label="Number abbreviation meanings changed">
        <h2 className="font-game min-w-0 shrink-0 break-words text-2xl font-bold leading-tight">Abbreviations changed</h2>
        <p className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain break-words pt-2 text-sm font-semibold text-[var(--dim)]">
          K thousand • M million • B billion • T trillion • Qa, Qi, Sx…
        </p>
        <button type="button" aria-label="Got it, close the abbreviation notice"
          onClick={controller.dismissNotationNotice}
          className="btn-sambal font-game min-h-11 mt-4 w-full shrink-0 whitespace-normal rounded-full px-6 py-3 text-lg font-bold leading-tight">
          Got it
        </button>
      </div>
    </div>,
    document.body,
  );
}

/* Banner pembaruan di awal game: banner kecil tema krem di
   bawah baris misi, di atas adegan (tidak menutupi tombol
   Lempar/menu bawah), tampil sekali per versi catatan
   (WHATS_NEW) sesudah tutorial selesai. Tombol Detail
   membuka popup daftar pembaruan lengkap; menutup banner
   (X) atau popupnya mencatat versi ini sudah dilihat, jadi
   tidak tampil lagi sampai ada catatan versi berikutnya.
   Banner disembunyikan App saat popup/panel lain terbuka,
   tanpa mencatat dilihat. Badan banner pointer-events-none
   (permintaan Andrian 2 Jan 2027: notifikasi tidak boleh
   menghalangi tombol di bawahnya) — hanya tombol Details
   dan X yang menangkap ketukan, karena banner ini tidak
   hilang sendiri dan memang perlu jalan menutupnya. */
/* Popup What's New: daftar update versi ini (WHATS_NEW).
   Dibuka dari tombol Details banner awal game dan dari
   tombol What's New di Settings — dari Settings, popup
   Settings ditutup dulu baru popup ini muncul (permintaan
   Andrian 2 Jan 2027: bukan daftar langsung tampil di
   Settings). */
export function WhatsNewPopup({ title = "What's New", onClose }: {
  title?: string;
  onClose: () => void;
}) {
  return (
    <PopupCard title={title} scroll onClose={onClose}>
      <p className="flex justify-center pb-2">
        <span className="font-game whitespace-nowrap rounded-full bg-[#f5b921] px-3 py-1 text-sm font-bold text-[#5b3a00] ring-1 ring-[#b87700]">
          Version {WHATS_NEW.version}
        </span>
      </p>
      <p className="font-game pb-3 text-center text-lg font-bold leading-tight">
        {WHATS_NEW.title}
      </p>
      <ol className="flex flex-col gap-2"
        aria-label={`What's new in Lost Fish version ${WHATS_NEW.version}`}>
        {WHATS_NEW.items.map((item, i) => (
          <li key={item}
            className="ph-panel-soft flex items-start gap-2.5 rounded-2xl px-3 py-2.5">
            <span aria-hidden="true"
              className="font-game mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f5b921] text-[13px] font-bold text-[#5b3a00] ring-1 ring-[#b87700]">
              {i + 1}
            </span>
            <span className="min-w-0 text-[15px] font-semibold leading-snug">
              {item}
            </span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onClose}
        aria-label="Got it, close the update list"
        className="btn-sambal font-game mt-4 min-h-12 w-full whitespace-nowrap rounded-full px-6 text-base font-bold">
        Got it
      </button>
    </PopupCard>
  );
}

export function WhatsNewBanner({ controller, hidden = false }: {
  controller: GameController;
  hidden?: boolean;
}) {
  const seenVersion = useGameSelector(
    (s) => s.whatsNewSeenVersion, WHATS_NEW.version);
  const tutorialStep = useGameSelector((s) => s.tutorialStep, 99);
  const [detailOpen, setDetailOpen] = useState(false);
  const closeDetail = () => {
    setDetailOpen(false);
    controller.dismissWhatsNew();
  };
  if (detailOpen) {
    return (
      <WhatsNewPopup title="Lost Fish Update" onClose={closeDetail} />
    );
  }
  if (hidden || tutorialStep < 99 || seenVersion === WHATS_NEW.version) {
    return null;
  }
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 box-border flex w-full max-w-[100dvw] justify-center overflow-x-clip px-3"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 146px)" }}>
      <div role="status" aria-label={`Update version ${WHATS_NEW.version} has arrived`}
        className="anim-fade-in ph-sheet pointer-events-none box-border flex w-full min-w-0 max-w-[min(536px,calc(100dvw-1.5rem))] items-center gap-2 rounded-3xl py-2 pl-3 pr-1.5">
        <span aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f5b921] text-[#7a4d00] ring-1 ring-[#b87700]">
          <Sparkles size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-game block truncate text-[14px] font-bold leading-tight">
            Update {WHATS_NEW.version}
          </span>
          <span className="block truncate text-[12.5px] leading-tight text-[#46538a]">
            {WHATS_NEW.title}
          </span>
        </span>
        <button type="button" onClick={() => setDetailOpen(true)}
          aria-label="Details, see the update list"
          className="btn-sambal font-game pointer-events-auto flex min-h-11 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-3 text-[13px] font-bold">
          Details
          <ChevronRight size={15} aria-hidden="true" className="shrink-0" />
        </button>
        <button type="button" onClick={controller.dismissWhatsNew}
          aria-label="Close the update banner"
          className="pointer-events-auto grid h-11 w-10 shrink-0 place-items-center rounded-full text-[#46538a]">
          <X size={18} strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}

/* Konflik save dua sesi (hotfix save): sesi ini berbasis revisi
   lama dan server menolak penyimpanannya supaya progres lebih
   baru dari sesi lain tidak tertimpa. Penyimpanan dan otomatisasi
   sesi ini berhenti; satu-satunya jalan keluar memuat progres
   terbaru. Tidak ada penggabungan diam-diam. */
export function SaveConflictModal({ controller }: { controller: GameController }) {
  if (!controller.staleSession) return null;
  /* Portal ke body + aturan popup Android: selalu di atas
     popup lain (termasuk Season Skills fullscreen z-58),
     card maks setinggi viewport, isi digulir di dalam,
     tombol Reload terkunci di bawah tidak kepotong. */
  return createPortal(
    <div className="fixed inset-0 z-[60] grid grid-cols-[minmax(0,1fr)] place-items-center bg-black/70 ph-popup-shell"
      role="alertdialog" aria-modal="true"
      aria-label="Newer progress exists in another session">
      <div className="anim-pop-in ph-sheet flex ph-popup-max-h w-full min-w-0 max-w-sm flex-col overflow-hidden rounded-3xl p-5">
        <h2 className="font-game min-w-0 shrink-0 break-words text-2xl font-bold leading-tight">
          Newer progress in another session
        </h2>
        <p className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain break-words pt-2 text-sm text-[var(--dim)]">
          Saving in this session has stopped so the newer progress
          is not overwritten. Reload to continue from the latest;
          this session's changes are not merged.
        </p>
        <button type="button" aria-label="Reload the latest progress"
          onClick={() => void controller.reloadLatest()}
          className="btn-sambal font-game min-h-11 mt-4 w-full shrink-0 whitespace-normal rounded-full px-6 py-3 text-lg font-bold leading-tight">
          Reload
        </button>
      </div>
    </div>,
    document.body,
  );
}
