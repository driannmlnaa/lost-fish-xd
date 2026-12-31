import { useState } from "react";
import { Copy, Download, ShieldAlert } from "lucide-react";
import { SafeAreaTopScrim } from "../components/SafeAreaTopScrim";
import { ImportSaveBox } from "../components/ImportSaveBox";
import { NoticeStack } from "../components/Modals";
import { ConfirmDialog } from "../components/Ui";
import { ZONES } from "../data/gameData";
import { fmt, fmtFull } from "../engine/format";
import type { GameController } from "../hooks/useGameController";

/* Layar pemulihan save rusak: save utama belum ditimpa dan tidak
   akan ditimpa sampai pemain memilih sendiri. Cadangan lama dan
   slot bergilir yang valid bisa dipulihkan dari sini. */
export function RecoveryScreen({ controller }: { controller: GameController }) {
  const [confirmFresh, setConfirmFresh] = useState(false);
  const corrupt = controller.corrupt;
  if (!corrupt) return null;
  const validBackups = (controller.backups ?? []).filter(
    (b) => b.summary && b.stateText !== corrupt.raw,
  );
  return (
    <div className="ph-screen min-h-dvh overflow-y-auto text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="pb-safe mx-auto max-w-xl px-4" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 20px)" }}>
        <div className="anim-pop-in ph-panel rounded-3xl p-5 ring-1 ring-red-400/60">
          <h1 className="font-game flex items-center gap-2 text-2xl font-bold">
            <ShieldAlert size={26} className="shrink-0 text-red-300" /> Save tidak bisa dibaca
          </h1>
          <p className="pt-2 text-sm text-[var(--dim)]">
            {corrupt.error} Save aslimu <b className="text-[var(--text)]">belum ditimpa</b> dan tidak akan
            ditimpa sampai kamu memilih sendiri di bawah ini. Pilih cara melanjutkan:
          </p>

          {controller.backups === undefined && (
            <p className="pt-4 text-sm text-[var(--dim)]">Memuat daftar cadangan server…</p>
          )}
          {validBackups.length > 0 && (
            <div className="flex flex-col gap-2 pt-4">
              {validBackups.map((info) => (
                <div key={info.slot} className="rounded-2xl bg-black/25 p-3 ring-1 ring-[#4cc9f0]/50">
                  <p className="text-sm">
                    <b>{info.label}</b>
                    {info.updatedAt ? ` (${new Date(info.updatedAt).toLocaleString("id-ID")})` : ""}
                    {info.summary
                      ? `: ${fmt(info.summary.coins)} koin, ${fmtFull(info.summary.gems)} permata, ${fmtFull(info.summary.catches)} ikan, ${info.summary.unlockedZoneIds.length}/${ZONES.length} zona.`
                      : "."}
                  </p>
                  <button type="button" onClick={() => controller.restoreBackup(info)}
                    aria-label={`Pulihkan ${info.label}`}
                    className="font-game mt-2 rounded-full btn-sambal px-4 py-2 font-bold">
                    Pulihkan {info.label}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4"><ImportSaveBox controller={controller} /></div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <p className="text-sm font-semibold">Simpan salinan save yang rusak</p>
            <p className="pt-1 text-xs text-[var(--dim)]">Buat jaga-jaga sebelum memilih apa pun.</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button"
                onClick={() => controller.downloadText(corrupt.raw, "save-memancing-rusak.json")}
                className="font-game flex items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
                <Download size={16} /> Unduh Save Rusak
              </button>
              <button type="button"
                onClick={() => {
                  void controller.copyText(corrupt.raw, "Save rusak tersalin.").then((ok) => {
                    if (!ok) controller.showNotice("Gagal menyalin otomatis, pakai tombol unduh.");
                  });
                }}
                className="font-game flex items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
                <Copy size={16} /> Salin Save Rusak
              </button>
            </div>
          </div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <button type="button" onClick={() => setConfirmFresh(true)}
              aria-label="Mulai game baru dari nol"
              className="min-h-11 text-sm font-semibold text-red-300 underline underline-offset-4">
              Mulai game baru dari nol
            </button>
            {confirmFresh && (
              <ConfirmDialog
                title="Mulai game baru dari nol?"
                body={(
                  <>
                    <p>Save yang rusak diganti game baru dan tutorial
                      mulai lagi dari awal.</p>
                    <p className="pt-2">Salinan save rusak disimpan ke slot
                      karantina server, jadi masih bisa diunduh/diperiksa
                      nanti dari Pengaturan &amp; Save.</p>
                  </>
                )}
                confirmLabel="Ya, mulai baru"
                onCancel={() => setConfirmFresh(false)}
                onConfirm={() => void controller.recoveryFresh()}
              />
            )}
          </div>
        </div>
        <NoticeStack controller={controller} />
      </main>
    </div>
  );
}
