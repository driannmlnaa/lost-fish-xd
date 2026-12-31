import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Copy, Download, Minus, Plus, ShieldAlert, X,
} from "lucide-react";
import { ImportSaveBox } from "../components/ImportSaveBox";
import { ConfirmDialog } from "../components/Ui";
import { ZONES } from "../data/gameData";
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

import { GAME_VERSION } from "../data/version";

const BACKUP_KIND_TEXT: Record<BackupSlotInfo["kind"], string> = {
  legacy: "Cadangan lama",
  rotating: "Cadangan bergilir",
  protected: "Cadangan terlindungi",
  quarantine: "Karantina save rusak",
};

function Ribbon({ children }: { children: ReactNode }) {
  return (
    <h3 className="ph-settings-ribbon font-game mt-4 px-4 py-1.5 text-center text-lg font-bold leading-tight first:mt-0">
      {children}
    </h3>
  );
}

/* Baris volume: label kiri, tombol kurang merah bulat, angka
   tingkat 0-10, tombol tambah hijau bulat. Tingkat langsung
   mengubah volume tersimpan (0,0-1,0 per 0,1). */
function VolumeRow({ label, sublabel, volume, onChange }: {
  label: string;
  sublabel: string;
  volume: number;
  onChange: (next: number) => void;
}) {
  const level = Math.max(0, Math.min(10, Math.round(volume * 10)));
  return (
    <div className="flex items-center gap-2 pt-3">
      <span className="min-w-0 flex-1">
        <span className="font-game block text-base font-bold leading-tight">{label}</span>
        <span className="block text-xs text-[var(--dim)]">{sublabel}</span>
      </span>
      <button type="button" disabled={level <= 0}
        aria-label={`Kurangi ${label.toLowerCase()}, sekarang tingkat ${level}`}
        onClick={() => onChange((level - 1) / 10)}
        className="ph-stepper-minus grid h-11 w-11 shrink-0 place-items-center">
        <Minus size={22} strokeWidth={3.5} />
      </button>
      <span className="font-game w-9 shrink-0 text-center text-2xl font-bold"
        role="status" aria-label={`${label} tingkat ${level} dari 10`}>
        {level}
      </span>
      <button type="button" disabled={level >= 10}
        aria-label={`Tambah ${label.toLowerCase()}, sekarang tingkat ${level}`}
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
        {on ? "Menyala" : "Mati"}
      </button>
    </div>
  );
}

function BackupRow({ info, controller }: { info: BackupSlotInfo; controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const summary = info.summary;
  /* Hapus cadangan: konfirmasi menampilkan slot, jenis/alasan,
     dan waktu. Cadangan terlindungi dan cadangan lama memakai
     langkah kedua yang lebih tegas supaya tidak terhapus oleh
     satu ketukan tidak sengaja. Batal di langkah mana pun
     tidak menghapus apa pun. */
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);
  const extraConfirm = info.kind === "protected" || info.kind === "legacy";
  const whenText = info.updatedAt
    ? new Date(info.updatedAt).toLocaleString("id-ID")
    : "";
  const doDelete = () => {
    setConfirmStep(0);
    setDeleting(true);
    void controller.deleteBackup(info)
      .finally(() => setDeleting(false));
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-black/20 px-3 py-2 ring-1 ring-[var(--border)]">
      <span className="min-w-0 flex-1">
        <span className="font-game block text-sm font-bold leading-tight">{info.label}</span>
        <span className="block text-xs text-[var(--dim)]">
          {!info.updatedAt
            ? `Slot ${info.slot} • Masih kosong`
            : summary
              ? `Slot ${info.slot} • ${whenText} • ${fmt(summary.coins, notation)} koin • ${fmtFull(summary.gems)} permata • ${fmtFull(summary.catches)} ikan • ${summary.unlockedZoneIds.length}/${ZONES.length} zona`
              : `Slot ${info.slot} • ${whenText} • isi tidak bisa dibaca`}
        </span>
      </span>
      {summary && (
        <button type="button" disabled={deleting}
          onClick={() => controller.restoreBackup(info)}
          aria-label={`Pulihkan ${info.label}`}
          className="font-game min-h-11 shrink-0 ph-panel-soft ph-btn rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-50">
          Pulihkan
        </button>
      )}
      {info.updatedAt && (
        <button type="button" disabled={deleting}
          onClick={() => setConfirmStep(1)}
          aria-label={`Hapus ${info.label} slot ${info.slot}`}
          className="font-game min-h-11 shrink-0 rounded-full bg-red-100 px-3.5 py-1.5 text-sm font-bold text-red-700 ring-1 ring-red-400 disabled:opacity-50">
          {deleting ? "Menghapus…" : "Hapus"}
        </button>
      )}
      {confirmStep === 1 && (
        <ConfirmDialog
          title={`Hapus ${info.label}?`}
          body={(
            <>
              <p>
                Slot {info.slot} • {BACKUP_KIND_TEXT[info.kind]} • {info.label}
              </p>
              <p className="pt-1">Dibuat {whenText}.</p>
              <p className="pt-2 font-semibold text-red-200">
                Cadangan ini dihapus permanen dan tidak bisa dibatalkan
                atau dipulihkan lagi.
              </p>
              <p className="pt-2">
                Save utama yang sedang berjalan dan cadangan lain
                tidak ikut terhapus dan tidak berubah.
              </p>
              {extraConfirm && (
                <p className="pt-2">
                  Ini {info.kind === "legacy"
                    ? "cadangan lama yang tidak pernah ditimpa otomatis"
                    : "cadangan terlindungi pengaman sebelum reset/impor"},
                  jadi ada satu konfirmasi lagi sesudah ini.
                </p>
              )}
            </>
          )}
          confirmLabel={extraConfirm ? "Lanjut hapus" : "Ya, hapus cadangan"}
          cancelLabel="Batal, simpan cadangan"
          onCancel={() => setConfirmStep(0)}
          onConfirm={() => {
            if (extraConfirm) setConfirmStep(2);
            else doDelete();
          }}
        />
      )}
      {confirmStep === 2 && (
        <ConfirmDialog
          title={`Yakin hapus ${info.label}?`}
          body={(
            <>
              <p>
                Slot {info.slot} • {BACKUP_KIND_TEXT[info.kind]} • {info.label},
                dibuat {whenText}.
              </p>
              <p className="pt-2 font-semibold text-red-200">
                {info.kind === "legacy"
                  ? "Cadangan lama ini satu-satunya salinan dari versi lama dan tidak akan dibuat lagi otomatis."
                  : "Cadangan terlindungi ini pengamanmu sebelum reset/impor; sesudah dihapus, progres di dalamnya tidak bisa dipulihkan lagi."}
              </p>
              <p className="pt-2">
                Penghapusan permanen dan tidak bisa dibatalkan. Save
                utama dan cadangan lain tetap utuh.
              </p>
            </>
          )}
          confirmLabel="Ya, hapus permanen"
          cancelLabel="Batal, simpan cadangan"
          onCancel={() => setConfirmStep(0)}
          onConfirm={doDelete}
        />
      )}
    </div>
  );
}

function ResetRow({ controller }: { controller: GameController }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="pt-4">
      <button type="button" onClick={() => setConfirm(true)}
        aria-label="Hapus save dan mulai dari nol"
        className="min-h-11 text-sm font-semibold text-red-700 underline underline-offset-4">
        Hapus save dan mulai dari nol
      </button>
      {confirm && (
        <ConfirmDialog
          title="Hapus save dan mulai dari nol?"
          body={(
            <>
              <p>Seluruh progres diganti game baru dan tutorial mulai lagi
                dari awal.</p>
              <p className="pt-2">Save lama dicadangkan dulu ke cadangan
                terlindungi sebelum reset dan bisa dipulihkan kapan pun
                dari Pengaturan, jadi ini bisa dibatalkan
                lewat pemulihan cadangan.</p>
            </>
          )}
          confirmLabel="Ya, hapus semua"
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); void controller.reset(); }}
        />
      )}
    </div>
  );
}

export function SettingsScreen({ controller, onClose,
  onCheckUpdate, updateChecking = false, updateMessage = null }: {
  controller: GameController;
  onClose?: () => void;
  onCheckUpdate?: () => void;
  updateChecking?: boolean;
  updateMessage?: string | null;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const fxQuality = useGameSelector((s) => s.fxQuality, "sedang");
  const fxReduced = useGameSelector((s) => s.fxReducedMotion, false);
  const sfxVolume = useGameSelector((s) => s.sfxVolume, 0.8);
  const musicVolume = useGameSelector((s) => s.musicVolume, 0.35);
  const soundOn = useGameSelector((s) => s.sound, true);
  const vibrateOn = useGameSelector((s) => s.fxVibrate, true);
  const exportRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const backups = controller.backups;
  const close = onClose ?? controller.goBack;

  /* Popup selalu dibuka dari atas (bagian Suara), bukan
     posisi gulir terakhir. */
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [backups === undefined]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="anim-fade-in fixed inset-0 z-[55] grid place-items-center px-3 py-4"
      role="dialog" aria-modal="true" aria-label="Pengaturan & Save">
      {/* Ketuk luar card menutup popup. */}
      <button type="button" aria-label="Tutup Pengaturan"
        onClick={close}
        className="absolute inset-0 h-full w-full bg-black/65" />
      <div className="ph-settings-card anim-pop-in relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[430px] flex-col">
        {/* Cincin spiral buku catatan di tepi atas card. */}
        <div className="pointer-events-none absolute inset-x-0 -top-4 flex justify-between px-9"
          aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="ph-spiral-ring" />
          ))}
        </div>
        {/* X merah besar selalu terlihat di pojok kanan atas. */}
        <button type="button" onClick={close}
          aria-label="Tutup Pengaturan"
          className="ph-settings-close absolute -right-2 -top-3 z-10 grid h-14 w-14 place-items-center rounded-full">
          <X size={30} strokeWidth={3.5} />
        </button>
        <h2 className="font-game shrink-0 px-12 pb-1 pt-6 text-center text-[32px] font-bold leading-none tracking-wide">
          PENGATURAN
        </h2>
        <div ref={scrollRef} style={{ overflowAnchor: "none" }} className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-2">
          <Ribbon>Suara</Ribbon>
          <VolumeRow
            label="Suara Latar"
            sublabel="Ambience air & pad lembut, mulai sesudah ketukan pertama"
            volume={musicVolume}
            onChange={(next) => controller.setVolumes({ musicVolume: next })}
          />
          <VolumeRow
            label="SFX"
            sublabel="Efek cipratan, sambaran, dan hadiah"
            volume={sfxVolume}
            onChange={(next) => {
              controller.setVolumes({ sfxVolume: next });
              window.setTimeout(() => controller.sfx.splash(false), 0);
            }}
          />
          <ToggleRow
            label="Suara"
            sublabel={soundOn
              ? "Mute utama untuk Suara Latar dan SFX"
              : "Sedang mati (mute utama), tingkat volume tetap tersimpan"}
            on={soundOn}
            onToggle={controller.toggleSound}
            ariaLabel={soundOn ? "Matikan suara" : "Nyalakan suara"}
          />

          <Ribbon>Lainnya</Ribbon>
          <div className="pt-3">
            <p className="font-game text-base font-bold leading-tight">Kualitas efek</p>
            <p className="pt-0.5 text-xs text-[var(--dim)]">
              Rendah mengurangi partikel, gelombang, dan parallax buat HP
              yang lebih ringan. Hanya tampilan, hasil mancing tidak berubah.
            </p>
            <div className="flex gap-2 pt-2" role="group" aria-label="Pilih kualitas efek">
              {([
                ["rendah", "Rendah"], ["sedang", "Sedang"], ["tinggi", "Tinggi"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={fxQuality === value}
                  aria-label={`Kualitas efek ${label.toLowerCase()}`}
                  onClick={() => controller.setFxQuality(value)}
                  className={`font-game min-h-11 flex-1 rounded-xl px-3 py-2 font-bold ${fxQuality === value ? "ph-toggle-on" : "ph-panel-soft ph-btn"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ToggleRow
            label="Kurangi gerak"
            sublabel="Mematikan parallax, partikel besar, koin terbang, transisi zona"
            on={fxReduced}
            onToggle={() => controller.setFxReducedMotion(!fxReduced)}
            ariaLabel={fxReduced ? "Matikan kurangi gerak" : "Nyalakan kurangi gerak"}
          />
          <ToggleRow
            label="Getar"
            sublabel="Getar pendek saat ikan menyambar dan menarik"
            on={vibrateOn}
            onToggle={() => controller.setFxVibrate(!vibrateOn)}
            ariaLabel={vibrateOn ? "Matikan getar" : "Nyalakan getar"}
          />
          <div className="pt-3">
            <p className="font-game text-base font-bold leading-tight">Format angka</p>
            <p className="pt-0.5 text-xs text-[var(--dim)]">
              Singkatan: K ribu, M juta, B miliar, T triliun, dan seterusnya.
              Notasi ilmiah: contoh 1,23e6 untuk 1.230.000.
            </p>
            <div className="flex gap-2 pt-2" role="group" aria-label="Pilih format angka">
              <button type="button" aria-pressed={notation === "suffix"}
                aria-label="Pakai format singkatan K M B"
                onClick={() => controller.setNotation("suffix")}
                className={`font-game min-h-11 flex-1 rounded-xl px-3 py-2 font-bold ${notation === "suffix" ? "ph-toggle-on" : "ph-panel-soft ph-btn"}`}>
                Singkatan (K, M, B…)
              </button>
              <button type="button" aria-pressed={notation === "scientific"}
                aria-label="Pakai format notasi ilmiah"
                onClick={() => controller.setNotation("scientific")}
                className={`font-game min-h-11 flex-1 rounded-xl px-3 py-2 font-bold ${notation === "scientific" ? "ph-toggle-on" : "ph-panel-soft ph-btn"}`}>
                Ilmiah (1,23e6)
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-3">
            <span className="min-w-0 flex-1">
              <span className="font-game block text-base font-bold leading-tight">Petunjuk Menu</span>
              <span className="block text-xs text-[var(--dim)]">Ulangi tutorial dari awal</span>
            </span>
            <button type="button" onClick={controller.replayTutorial}
              aria-label="Tunjukkan petunjuk menu, ulangi tutorial dari awal"
              className="ph-toggle-on font-game min-h-11 min-w-[118px] shrink-0 px-4 py-2 text-base font-bold">
              Tunjukkan!
            </button>
          </div>

          <Ribbon>Save</Ribbon>
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <p className="min-w-0 flex-1 text-sm" role="status"
              aria-label={controller.saveStatus === "konflik"
                ? "Progres lebih baru ada di sesi lain, muat ulang untuk melanjutkan"
                : controller.saveStatus === "gagal"
                ? "Penyimpanan terakhir gagal"
                : controller.saveStatus === "menyimpan"
                  ? "Sedang menyimpan progres"
                  : controller.lastSavedAt
                    ? `Progres terakhir tersimpan ${new Date(controller.lastSavedAt).toLocaleString("id-ID")}`
                    : "Progres belum tersimpan"}>
              {controller.saveStatus === "konflik" ? (
                <span className="font-semibold text-amber-700">
                  Progres lebih baru ada di sesi lain. Penyimpanan sesi ini
                  dihentikan; ketuk Muat ulang pada pemberitahuan untuk
                  memuat progres terbaru.
                </span>
              ) : controller.saveStatus === "gagal" ? (
                <span className="font-semibold text-red-700">
                  Penyimpanan terakhir gagal. Progres di layar tetap aman;
                  coba simpan lagi.
                </span>
              ) : controller.saveStatus === "menyimpan" ? (
                <span className="text-[var(--dim)]">Menyimpan progres…</span>
              ) : controller.lastSavedAt ? (
                <span className="text-[var(--dim)]">
                  Terakhir tersimpan{" "}
                  <b className="text-[var(--text)]">
                    {new Date(controller.lastSavedAt).toLocaleString("id-ID")}
                  </b>
                </span>
              ) : (
                <span className="text-[var(--dim)]">Belum tersimpan di sesi ini.</span>
              )}
            </p>
            {controller.saveStatus === "gagal" && (
              <button type="button" onClick={controller.retrySave}
                aria-label="Coba simpan lagi"
                className="font-game min-h-11 btn-sambal rounded-full px-4 py-2 font-bold">
                Simpan Lagi
              </button>
            )}
          </div>

          <p className="pt-3 text-sm text-[var(--dim)]">
            Ekspor save buat cadangan atau pindah perangkat. Impor akan mengganti progres
            yang sedang berjalan, tapi save sekarang otomatis dicadangkan dulu ke
            cadangan terlindungi sebelum impor.
            Kode ekspor lama tetap diterima dan dimigrasi otomatis.
          </p>
          <div className="flex flex-wrap gap-2 pt-3">
            <button type="button" onClick={controller.doExport}
              className="font-game flex min-h-11 items-center gap-1.5 rounded-full btn-sambal px-4 py-2 font-bold">
              <Download size={16} /> Ekspor Save
            </button>
            <button type="button" onClick={controller.downloadExport}
              className="font-game flex min-h-11 items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
              <Download size={16} /> Unduh File Save
            </button>
          </div>
          {controller.exportText && (
            <div className="pt-3">
              <label htmlFor="export-save-text" className="text-sm font-semibold">Kode ekspor save</label>
              <textarea id="export-save-text" ref={exportRef} value={controller.exportText} readOnly rows={3}
                onFocus={(e) => e.target.select()}
                className="mt-1 w-full break-all rounded-2xl bg-black/25 px-3 py-2 text-xs text-[var(--text)] ring-1 ring-[var(--border)]" />
              <button type="button"
                onClick={() => {
                  void controller.copyText(controller.exportText, "Kode ekspor tersalin.").then((ok) => {
                    if (!ok) {
                      exportRef.current?.focus();
                      exportRef.current?.select();
                      controller.showNotice("Salin manual dari kotak teks yang sudah terpilih.");
                    }
                  });
                }}
                className="font-game mt-2 flex min-h-11 items-center gap-1.5 btn-sambal rounded-full px-4 py-2 font-bold">
                <Copy size={16} /> Salin Kode Ekspor
              </button>
            </div>
          )}

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <ShieldAlert size={16} className="text-[#2f7ee8]" /> Cadangan lokal
            </p>
            <p className="pt-1 text-xs text-[var(--dim)]">
              Cadangan terlindungi sebelum reset/impor terpisah dari cadangan bergilir:
              auto-prestige, cadangan berkala 30 menit, prestige, migrasi, dan bermain
              sesudah reset tidak pernah menggusurnya. Cadangan bergilir hanya berputar
              di tiga slotnya sendiri. Cadangan lama tidak pernah ditimpa otomatis.
              Pilih sendiri mana yang dipulihkan; sebelum pulihkan, save berjalan
              dicadangkan dulu sebagai pengaman bergilir. Tombol Hapus menghapus
              satu cadangan permanen sesudah konfirmasi (cadangan terlindungi dan
              cadangan lama dikonfirmasi dua kali); save utama tidak ikut terhapus,
              dan slot yang kosong bisa dipakai lagi cadangan kelasnya.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              {backups === undefined && <p className="text-sm text-[var(--dim)]">Memuat daftar cadangan…</p>}
              {backups?.map((info) => (
                <BackupRow key={info.slot} info={info} controller={controller} />
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <ImportSaveBox controller={controller} />
          </div>

          <ResetRow controller={controller} />

          <div className="flex items-center gap-2 border-t border-[var(--border)] pt-4">
            <span className="min-w-0 flex-1">
              <span className="font-game block text-base font-bold leading-tight">Update Game</span>
              <span className="block text-xs text-[var(--dim)]" role="status">
                {updateChecking
                  ? "Mengecek Release terbaru\u2026"
                  : updateMessage ?? `Versi sekarang ${GAME_VERSION}. Cek Release terbaru di GitHub.`}
              </span>
            </span>
            <button type="button" onClick={onCheckUpdate}
              disabled={updateChecking || !onCheckUpdate}
              aria-label="Cek update game sekarang"
              className="ph-toggle-on font-game min-h-11 min-w-[118px] shrink-0 whitespace-nowrap px-4 py-2 text-base font-bold disabled:opacity-60">
              {updateChecking ? "Mengecek\u2026" : "Cek Update"}
            </button>
          </div>

          <p className="border-t border-[var(--border)] pt-4 text-center">
            <span className="font-game block text-lg font-bold">Galatamax Abyss</span>
            <span className="block pt-0.5 text-xs text-[var(--dim)]">
              Versi {GAME_VERSION} • Game incremental memancing — 16 zona,
              100 ikan, dari Kolam Desa sampai Inti Samudra Semesta.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
