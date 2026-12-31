import { Coins, X } from "lucide-react";
import { fmt } from "../engine/format";
import { durationText } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { FishShape } from "./FishShape";

/* Notifikasi ditumpuk maks 3 (88), di atas tombol utama dan
   navigasi bawah supaya tidak menutupinya; tiap notifikasi
   bisa ditutup sendiri. Hadiah sudah masuk dompet sebelum
   notifikasi tampil, jadi menutupnya tidak menghilangkan
   apa pun. */
export function NoticeStack({ controller }: { controller: GameController }) {
  if (controller.notices.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-56 z-40 flex flex-col items-center gap-1.5 px-4"
      aria-live="polite">
      {controller.notices.map((notice) => (
        <div key={notice.id} role="status"
          className="anim-pop-in ph-sheet pointer-events-auto flex max-w-md items-center gap-2 rounded-3xl py-1.5 pl-4 pr-1.5 text-sm font-semibold text-white">
          <span className="font-game min-w-0">{notice.text}</span>
          <button type="button" aria-label="Tutup notifikasi"
            onClick={() => controller.dismissNotice(notice.id)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10">
            <X size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* Ringkasan offline (94): lama pergi, koin masuk + rincian
   pembantu/pet, dan batas cap. Koin sudah langsung masuk
   dompet saat load; ringkasan ini tidak bisa diklaim dobel. */
export function OfflineModal({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const summary = controller.offlineSummary;
  if (controller.offlineGain <= 0 || !summary) return null;
  const helperGain = Math.max(0, summary.gain - summary.petGain);
  const capped = summary.elapsedSec > summary.capSec;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4"
      role="dialog" aria-modal="true" aria-label="Ringkasan hasil selama kamu pergi">
      <div className="anim-pop-in ph-sheet max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl p-5 text-center">
        <div className="anim-bob mx-auto w-fit"><FishShape color="#ffc93c" size={84} /></div>
        <h2 className="font-game pt-2 text-2xl font-bold">Selamat datang lagi!</h2>
        <p className="pt-1 text-sm text-[var(--dim)]">
          Kamu pergi {durationText(summary.elapsedSec).replace("±", "sekitar ")}.
          Selama itu pembantumu tetap memancing:
        </p>
        <div className="font-game flex items-center justify-center gap-2 py-3 text-3xl font-bold text-[#ffc93c]">
          <Coins size={28} /> +{fmt(summary.gain, notation)}
        </div>
        <div className="grid gap-1.5 text-left text-sm">
          <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
            <span className="text-[var(--dim)]">Pembantu otomatis ({summary.ratePct}% laju)</span>
            <b>+{fmt(helperGain, notation)} koin</b>
          </p>
          {summary.petGain > 0 && (
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Buruan pet (koin, tanpa spesimen)</span>
              <b>+{fmt(summary.petGain, notation)} koin</b>
            </p>
          )}
          <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
            <span className="text-[var(--dim)]">Batas offline dihitung</span>
            <b>maks {Math.round(summary.capSec / 3600)} jam</b>
          </p>
        </div>
        {capped && (
          <p className="pt-2 text-xs text-[var(--dim)]">
            Kamu pergi lebih lama dari batasnya, jadi yang dihitung
            hanya {Math.round(summary.capSec / 3600)} jam pertama.
            Naikkan Lampu Dermaga / skill offline buat batas lebih panjang.
          </p>
        )}
        <p className="pb-3 pt-2 text-xs text-[var(--dim)]">
          Koinnya sudah masuk dompetmu, tidak perlu diklaim dan tidak bisa dobel.
        </p>
        <button type="button" aria-label="Tutup ringkasan offline"
          onClick={controller.dismissOffline}
          className="btn-sambal font-game min-h-11 w-full rounded-full px-6 py-3 text-lg font-bold">
          Oke, Lanjut Mancing
        </button>
      </div>
    </div>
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
          cuma cara menuliskannya. Di Pengaturan &amp; Save ada juga opsi notasi ilmiah.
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
          memuat progres terbaru dari penyimpanan lokal dan melanjutkan dari sana.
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
