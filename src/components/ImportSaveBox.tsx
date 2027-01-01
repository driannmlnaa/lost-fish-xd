import { ClipboardCheck, FolderOpen } from "lucide-react";
import { ZONES } from "../data/gameData";
import { fmt, fmtFull } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Kotak impor save + konfirmasi ringkasan, dipakai di Pengaturan &
   Save dan layar pemulihan save rusak. Kode ekspor lama maupun
   baru diterima dan dimigrasi engine/save.ts. */
export function ImportSaveBox({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const { importText, importError, pendingImport } = controller;
  return (
    <div>
      <label htmlFor="import-save-text" className="text-sm font-semibold">{"Import save"}</label>
      <textarea id="import-save-text" value={importText} rows={3}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
        onChange={(e) => controller.onImportTextChange(e.target.value)}
        placeholder={"Paste your save export code here…"}
        className="mt-1 w-full break-all rounded-2xl bg-black/25 px-3 py-2 text-xs text-[var(--text)] ring-1 ring-[var(--border)] placeholder:text-[var(--dim)]" />
      <div className="flex flex-wrap gap-2 pt-2">
        <button type="button" onClick={() => controller.checkImport(importText)} disabled={!importText.trim()}
          className="font-game flex min-h-11 items-center gap-1.5 btn-sambal rounded-full px-4 py-2 font-bold disabled:opacity-40">
          <ClipboardCheck size={16} /> {"Check Import Code"}
        </button>
        <label htmlFor="import-save-file"
          className="font-game flex min-h-11 cursor-pointer items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
          <FolderOpen size={16} /> {"Choose Save File"}
        </label>
        <input id="import-save-file" type="file" accept=".json,.txt,application/json,text/plain" className="sr-only"
          aria-label={"Choose a save file to import"}
          onChange={(e) => { void controller.onImportFile(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {importError && <p role="alert" className="pt-2 text-sm font-semibold text-red-300">{importError}</p>}
      {pendingImport && (
        <div className="anim-pop-in mt-3 rounded-2xl bg-black/30 p-3 ring-1 ring-[#ffc93c]/60">
          <p className="text-sm">
            {pendingImport.source === "impor" ? "Import this save?" : `Restore ${pendingImport.source}?`}{" "}
            {"Contents:"} <b>{fmt(pendingImport.state.coins, notation)} {"coins"}</b>,{" "}
            <b>{fmtFull(pendingImport.state.gems)} {"gems"}</b>,{" "}
            <b>{fmtFull(pendingImport.state.catches)} {"fish caught"}</b>,{" "}
            <b>{pendingImport.state.unlockedZoneIds.length}/{ZONES.length} {"zones unlocked"}</b>,{" "}
            <b>{"Season Shifts"} {pendingImport.state.prestigeCount}×</b>.
            <span className="block pt-1">
              <b>{"Lost:"}</b>{" "}
              {"your current progress is replaced by this save."}
              <b> {"Still safe:"}</b>{" "}
              {pendingImport.source === "impor"
                ? "your current progress is first saved to the Backup Slot and can be loaded again from Settings."
                : "your current progress is backed up first as a safeguard before being replaced."}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button"
              onClick={() => void controller.applyImported(pendingImport.state, pendingImport.source)}
              className="font-game min-h-11 rounded-full btn-sambal px-4 py-2 font-bold">
              {`Yes, ${pendingImport.source === "impor" ? "import" : "restore"} this save`}
            </button>
            <button type="button" onClick={() => controller.setPendingImport(null)}
              className="font-game min-h-11 rounded-full bg-white/15 px-4 py-2 font-bold">{"Cancel"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
