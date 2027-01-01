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
            <ShieldAlert size={26} className="shrink-0 text-red-300" /> Save cannot be read
          </h1>
          <p className="pt-2 text-sm text-[var(--dim)]">
            {corrupt.error} Your original save <b className="text-[var(--text)]">has not been overwritten</b> and will not be
            overwritten until you choose below. Pick how to continue:
          </p>

          {controller.backups === undefined && (
            <p className="pt-4 text-sm text-[var(--dim)]">Loading server backup list…</p>
          )}
          {validBackups.length > 0 && (
            <div className="flex flex-col gap-2 pt-4">
              {validBackups.map((info) => (
                <div key={info.slot} className="rounded-2xl bg-black/25 p-3 ring-1 ring-[#4cc9f0]/50">
                  <p className="text-sm">
                    <b>{info.label}</b>
                    {info.updatedAt ? ` (${new Date(info.updatedAt).toLocaleString("en-US")})` : ""}
                    {info.summary
                      ? `: ${fmt(info.summary.coins)} coins, ${fmtFull(info.summary.gems)} gems, ${fmtFull(info.summary.catches)} fish, ${info.summary.unlockedZoneIds.length}/${ZONES.length} zones.`
                      : "."}
                  </p>
                  <button type="button" onClick={() => controller.restoreBackup(info)}
                    aria-label={`Restore ${info.label}`}
                    className="font-game mt-2 rounded-full btn-sambal px-4 py-2 font-bold">
                    Restore {info.label}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4"><ImportSaveBox controller={controller} /></div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <p className="text-sm font-semibold">Keep a copy of the corrupt save</p>
            <p className="pt-1 text-xs text-[var(--dim)]">Just in case, before you choose anything.</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button"
                onClick={() => controller.downloadText(corrupt.raw, "lost-fish-corrupt-save.json")}
                className="font-game flex items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
                <Download size={16} /> Download Corrupt Save
              </button>
              <button type="button"
                onClick={() => {
                  void controller.copyText(corrupt.raw, "Corrupt save copied.").then((ok) => {
                    if (!ok) controller.showNotice("Automatic copy failed, use the download button.");
                  });
                }}
                className="font-game flex items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
                <Copy size={16} /> Copy Corrupt Save
              </button>
            </div>
          </div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <button type="button" onClick={() => setConfirmFresh(true)}
              aria-label="Start a new game from scratch"
              className="min-h-11 text-sm font-semibold text-red-300 underline underline-offset-4">
              Start a new game from scratch
            </button>
            {confirmFresh && (
              <ConfirmDialog
                title="Start a new game from scratch?"
                body={(
                  <>
                    <p>The corrupt save is replaced by a new game and the tutorial
                      starts over.</p>
                    <p className="pt-2">A copy of the corrupt save is kept in the server
                      quarantine slot, so it can still be downloaded/inspected
                      later from Settings &amp; Save.</p>
                  </>
                )}
                confirmLabel="Yes, start fresh"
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
