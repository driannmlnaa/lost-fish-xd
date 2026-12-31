import { Upload } from "lucide-react";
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
      <label htmlFor="import-save-text" className="text-sm font-semibold">Impor save</label>
      <textarea id="import-save-text" value={importText} rows={3}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
        onChange={(e) => controller.onImportTextChange(e.target.value)}
        placeholder="Tempel kode ekspor save di sini…"
        className="mt-1 w-full break-all rounded-2xl bg-black/25 px-3 py-2 text-xs text-[var(--text)] ring-1 ring-[var(--border)] placeholder:text-[var(--dim)]" />
      <div className="flex flex-wrap gap-2 pt-2">
        <button type="button" onClick={() => controller.checkImport(importText)} disabled={!importText.trim()}
          className="font-game flex min-h-11 items-center gap-1.5 btn-sambal rounded-full px-4 py-2 font-bold disabled:opacity-40">
          <Upload size={16} /> Periksa Kode Impor
        </button>
        <label htmlFor="import-save-file"
          className="font-game flex min-h-11 cursor-pointer items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
          <Upload size={16} /> Pilih File Save
        </label>
        <input id="import-save-file" type="file" accept=".json,.txt,application/json,text/plain" className="sr-only"
          aria-label="Pilih file save untuk diimpor"
          onChange={(e) => { void controller.onImportFile(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {importError && <p role="alert" className="pt-2 text-sm font-semibold text-red-300">{importError}</p>}
      {pendingImport && (
        <div className="anim-pop-in mt-3 rounded-2xl bg-black/30 p-3 ring-1 ring-[#ffc93c]/60">
          <p className="text-sm">
            {pendingImport.source === "impor" ? "Impor save" : `Pulihkan ${pendingImport.source.toLowerCase()}`} ini?
            Isinya: <b>{fmt(pendingImport.state.coins, notation)} koin</b>,{" "}
            <b>{fmtFull(pendingImport.state.gems)} permata</b>,{" "}
            <b>{fmtFull(pendingImport.state.catches)} ikan tertangkap</b>,{" "}
            <b>{pendingImport.state.unlockedZoneIds.length}/{ZONES.length} zona terbuka</b>,{" "}
            <b>pindah musim {pendingImport.state.prestigeCount}×</b>.
            <span className="block pt-1">
              <b>Hilang:</b> progres yang sedang berjalan diganti isi save ini.
              <b> Tetap aman:</b>{" "}
              {pendingImport.source === "impor"
                ? "progres sekarang otomatis disimpan dulu ke Slot Cadangan dan bisa dimuat lagi dari Pengaturan."
                : "progres sekarang dicadangkan dulu sebagai pengaman sebelum diganti."}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button"
              onClick={() => void controller.applyImported(pendingImport.state, pendingImport.source)}
              className="font-game min-h-11 rounded-full btn-sambal px-4 py-2 font-bold">
              Ya, {pendingImport.source === "impor" ? "impor" : "pulihkan"} save ini
            </button>
            <button type="button" onClick={() => controller.setPendingImport(null)}
              className="font-game min-h-11 rounded-full bg-white/15 px-4 py-2 font-bold">Batal</button>
          </div>
        </div>
      )}
    </div>
  );
}
