import { useState } from "react";
import { Coins, Sparkles, X } from "lucide-react";
import { WHATS_NEW } from "../data/version";
import { fmt } from "../engine/format";
import { PopupCard } from "./PopupCard";
import { durationText } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Notifikasi ditumpuk maks 3 (88), di atas tombol utama dan
   navigasi bawah supaya tidak menutupinya; tiap notifikasi
   bisa ditutup sendiri. Hadiah sudah masuk dompet sebelum
   notifikasi tampil, jadi menutupnya tidak menghilangkan
   apa pun. Popupnya transparan (ph-notice: kaca navy tembus
   pandang, teks putih tetap terbaca) dan cepat hilang —
   durasi singkat di showNotice, keluar memudar 0,2 detik. */
export function NoticeStack({ controller }: { controller: GameController }) {
  if (controller.notices.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-56 z-40 flex flex-col items-center gap-1.5 px-4"
      aria-live="polite">
      {controller.notices.map((notice) => (
        <div key={notice.id} role="status"
          className={`${notice.leaving ? "anim-notice-out pointer-events-none" : "anim-pop-in pointer-events-auto"} ph-notice flex max-w-md items-center gap-2 rounded-3xl py-1.5 pl-4 pr-1.5 text-sm font-semibold`}>
          <span className="font-game min-w-0">{notice.text}</span>
          <button type="button" aria-label="Tutup notifikasi"
            onClick={() => controller.dismissNotice(notice.id)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15">
            <X size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* Hasil offline: BUKAN popup selamat datang. Box kecil tema
   krem di buritan sampan, di belakang character (kiri
   character, tidak menutupi muka/badan/joran), dirender di
   dalam adegan PixelHarborHome. Koin sudah langsung masuk
   dompet saat load; ketuk box buat ambil/tutup, tidak bisa
   dobel. Rincian pembantu/pet/batas cap ada di aria-label. */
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
    `Hasil offline +${fmt(summary.gain, notation)} koin. ` +
    `Kamu pergi ${durationText(summary.elapsedSec).replace("±", "sekitar ")}. ` +
    `Pembantu otomatis +${fmt(helperGain, notation)} koin` +
    (summary.petGain > 0
      ? `, buruan pet +${fmt(summary.petGain, notation)} koin`
      : "") +
    `. Batas offline dihitung maks ${Math.round(summary.capSec / 3600)} jam` +
    (capped ? ", yang dihitung hanya batas itu" : "") +
    `. Koin sudah masuk dompet. Ketuk untuk ambil dan menutup box ini.`;
  return (
    <button type="button" onClick={controller.dismissOffline}
      aria-label={detail}
      className={`anim-pop-in pointer-events-auto absolute z-20 rounded-2xl border-2 border-[#8a5a34] bg-[#fff6e3] text-left text-[#1b2250] shadow-[0_4px_0_rgba(27,34,80,0.45)] ${
        compact
          ? "left-[1%] top-[23%] w-[30%] max-w-[128px] px-2 py-1.5"
          : "left-[1.5%] top-[33%] w-[30%] max-w-[140px] px-2.5 py-2"
      }`}>
      {/* Ekor kecil menunjuk ke character di sampan. */}
      <span aria-hidden="true"
        className="absolute -right-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r-2 border-t-2 border-[#8a5a34] bg-[#fff6e3]" />
      <span className="relative block">
        <span className={`font-game flex items-center gap-0.5 whitespace-nowrap font-bold leading-tight text-[11px]`}>
          <Coins size={compact ? 13 : 15} className="shrink-0 text-[#b87700]" aria-hidden="true" />
          Hasil offline
          <X size={11} className="ml-auto shrink-0 text-[#8a5a34]" aria-hidden="true" />
        </span>
        <span className={`font-game block truncate font-bold leading-tight text-[#9a6200] ${compact ? "text-base" : "text-xl"}`}>
          +{fmt(summary.gain, notation)}
        </span>
        <span className={`block leading-tight text-[#46538a] ${compact ? "text-[9.5px]" : "text-[10.5px]"}`}>
          Pergi {durationText(summary.elapsedSec)}
          {summary.petGain > 0 && <> • pet +{fmt(summary.petGain, notation)}</>}
          <br />
          Sudah masuk dompet
        </span>
        <span className={`font-game mt-1 inline-block whitespace-nowrap rounded-full bg-[#f5b921] font-bold leading-tight text-[#5b3a00] ring-1 ring-[#b87700] ${compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]"}`}>
          Ketuk ambil
        </span>
      </span>
    </button>
  );
}

/* Pengumuman sekali tampil untuk save hasil migrasi: arti singkatan
   berubah di Giliran 3 (sekarang M = juta, B = miliar). */
export function NotationNoticeModal({ controller }: { controller: GameController }) {
  const seen = useGameSelector((s) => s.notationNoticeSeen, true);
  if (seen || controller.offlineGain > 0) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4">
      <div className="anim-pop-in ph-sheet w-full max-w-sm rounded-3xl p-5" role="dialog" aria-modal="true" aria-label="Arti singkatan angka berubah">
        <h2 className="font-game text-2xl font-bold">Arti singkatan berubah</h2>
        <p className="pt-2 text-sm text-[var(--dim)]">
          Mulai sekarang angka besar disingkat begini: <b className="text-[var(--text)]">K</b> = ribu,{" "}
          <b className="text-[var(--text)]">M</b> = juta, <b className="text-[var(--text)]">B</b> = miliar,{" "}
          <b className="text-[var(--text)]">T</b> = triliun, lalu Qa, Qi, Sx, dan seterusnya.
        </p>
        <p className="pt-2 text-sm text-[var(--dim)]">
          Jadi <b className="text-[#ffc93c]">1M = 1.000.000</b> dan{" "}
          <b className="text-[#ffc93c]">1B = 1.000.000.000</b>. Koinmu tidak berubah,
          cuma cara menuliskannya.
        </p>
        <button type="button" aria-label="Paham, tutup pengumuman singkatan"
          onClick={controller.dismissNotationNotice}
          className="btn-sambal font-game min-h-11 mt-4 w-full rounded-full px-6 py-3 text-lg font-bold">
          Paham, Lanjut Mancing
        </button>
      </div>
    </div>
  );
}

/* Banner pembaruan di awal game: banner kecil tema krem di
   bawah baris misi, di atas adegan (tidak menutupi tombol
   Lempar/menu bawah), tampil sekali per versi catatan
   (WHATS_NEW) sesudah tutorial selesai. Tombol Selengkapnya
   membuka popup daftar pembaruan lengkap; menutup banner
   (X) atau popupnya mencatat versi ini sudah dilihat, jadi
   tidak tampil lagi sampai ada catatan versi berikutnya.
   Banner disembunyikan App saat popup/panel lain terbuka,
   tanpa mencatat dilihat. */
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
      <PopupCard title="Pembaruan Lost Fish" scroll
        onClose={closeDetail}>
        <p className="flex justify-center pb-2">
          <span className="font-game whitespace-nowrap rounded-full bg-[#f5b921] px-3 py-1 text-sm font-bold text-[#5b3a00] ring-1 ring-[#b87700]">
            Versi {WHATS_NEW.version}
          </span>
        </p>
        <p className="font-game pb-3 text-center text-lg font-bold leading-tight">
          {WHATS_NEW.title}
        </p>
        <ol className="flex flex-col gap-2">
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
        <button type="button" onClick={closeDetail}
          aria-label="Mengerti, tutup daftar pembaruan"
          className="btn-sambal font-game mt-4 min-h-12 w-full whitespace-nowrap rounded-full px-6 text-base font-bold">
          Mengerti
        </button>
      </PopupCard>
    );
  }
  if (hidden || tutorialStep < 99 || seenVersion === WHATS_NEW.version) {
    return null;
  }
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 146px)" }}>
      <div role="status" aria-label={`Pembaruan versi ${WHATS_NEW.version} sudah tiba`}
        className="anim-pop-in ph-sheet pointer-events-auto flex w-full max-w-[536px] items-center gap-2 rounded-3xl py-2 pl-3 pr-1.5">
        <span aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f5b921] text-[#7a4d00] ring-1 ring-[#b87700]">
          <Sparkles size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-game block whitespace-nowrap text-[14px] font-bold leading-tight">
            Pembaruan {WHATS_NEW.version}
          </span>
          <span className="block whitespace-nowrap text-[12.5px] leading-tight text-[#46538a]">
            {WHATS_NEW.title}
          </span>
        </span>
        <button type="button" onClick={() => setDetailOpen(true)}
          aria-label="Selengkapnya, lihat daftar pembaruan"
          className="btn-sambal font-game min-h-11 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] font-bold">
          Selengkapnya
        </button>
        <button type="button" onClick={controller.dismissWhatsNew}
          aria-label="Tutup banner pembaruan"
          className="grid h-11 w-10 shrink-0 place-items-center rounded-full text-[#46538a]">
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
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-4"
      role="alertdialog" aria-modal="true"
      aria-label="Progres lebih baru ada di sesi lain">
      <div className="anim-pop-in ph-sheet w-full max-w-sm rounded-3xl p-5">
        <h2 className="font-game text-2xl font-bold">
          Progres lebih baru ada di sesi lain
        </h2>
        <p className="pt-2 text-sm text-[var(--dim)]">
          Game ini juga terbuka di sesi lain dan progres di sana lebih
          baru, jadi penyimpanan sesi ini dihentikan supaya progres
          yang lebih baru tidak tertimpa. Otomatisasi sesi ini juga
          berhenti.
        </p>
        <p className="pt-2 text-sm text-[var(--dim)]">
          Ketuk <b className="text-[var(--text)]">Muat ulang</b> untuk
          memuat progres terbaru dari server dan melanjutkan dari sana.
          Perubahan yang belum tersimpan di sesi ini tidak digabungkan.
        </p>
        <button type="button" aria-label="Muat ulang progres terbaru"
          onClick={() => void controller.reloadLatest()}
          className="btn-sambal font-game min-h-11 mt-4 w-full rounded-full px-6 py-3 text-lg font-bold">
          Muat ulang
        </button>
      </div>
    </div>
  );
}
