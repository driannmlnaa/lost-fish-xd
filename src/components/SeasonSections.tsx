import { useState } from "react";
import { Bot, Sailboat, Sparkles } from "lucide-react";
import {
  PELAYARAN_MIN_RUN, PELAYARAN_MIN_ZONES, autoBuyIncludesUpgrades,
  autoBuyIntervalMs, autoBuyUnlocked, autoCastIntervalMs, autoCastUnlocked,
  autoClaimUnlocked, autoPrestigeCooldownMs, autoPrestigeUnlocked,
  pearlMult, pelayaranGain, pelayaranProgress, unlockedCount,
} from "../engine/economy";
import { ConfirmDialog } from "./Ui";
import { fmt, fmtFull } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Bagian Giliran 5 di tab Misi: Pelayaran (prestige lapis 2),
   pohon skill dua lapis, dan panel otomatisasi. */

const multText = (n: number): string =>
  `×${n >= 100 ? fmt(n) : n.toFixed(2).replace(".", ",")}`;

export function PelayaranCard({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const gain = useGameSelector((s) => pelayaranGain(s), 0);
  const zones = useGameSelector((s) => unlockedCount(s), 1);
  const runEarned = useGameSelector((s) => s.runEarned, 0);
  const progress = useGameSelector((s) => pelayaranProgress(s), 0);
  const pearls = useGameSelector((s) => s.pearls, 0);
  const pearlsTotal = useGameSelector((s) => s.pearlsTotal, 0);
  const multNow = useGameSelector((s) => pearlMult(s), 1);
  const count = useGameSelector((s) => s.pelayaranCount, 0);
  const [confirm, setConfirm] = useState(false);
  const zoneOk = zones >= PELAYARAN_MIN_ZONES;
  const runOk = runEarned >= PELAYARAN_MIN_RUN;
  return (
    <section className="mt-3 rounded-3xl bg-gradient-to-br from-[#312e81] to-[#701a75] p-4 ring-1 ring-[#f0abfc]/50">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <Sailboat size={20} className="text-[#f0abfc]" /> Pelayaran (Prestige Lapis 2)
        {count > 0 && <span className="rounded-full bg-black/30 px-2 py-0.5 text-xs">{count}× berlayar</span>}
      </h3>
      <p className="pt-1 text-sm text-white/85">
        Berlayar ke samudra berikutnya: dapat <b className="text-white">mutiara</b> permanen
        (tiap mutiara total = pengali penghasilan majemuk, sekarang {multText(multNow)}),
        tapi lapis Musim ikut tereset. Mutiara yang dibelanjakan ke pohon Pelayaran
        tetap memberi pengali.
      </p>
      <div className="flex flex-wrap items-center gap-2 pt-3 text-sm">
        <span className="font-game flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 font-bold">
          <Sparkles size={16} className="text-[#f0abfc]" /> Dapat +{gain} mutiara
        </span>
        <span className="rounded-full bg-black/30 px-3 py-1.5 text-xs font-semibold">
          Saldo {fmtFull(pearls)} mutiara • total {fmtFull(pearlsTotal)}
        </span>
      </div>
      <ul className="pt-3 text-sm text-white/90">
        <li>{zoneOk ? "✓" : "•"} Syarat zona: buka {PELAYARAN_MIN_ZONES} zona pertama ({zones}/{PELAYARAN_MIN_ZONES})</li>
        <li>{runOk ? "✓" : "•"} Syarat run: hasilkan {fmt(PELAYARAN_MIN_RUN, notation)} koin musim ini
          {" "}({fmt(runEarned, notation)} / {fmt(PELAYARAN_MIN_RUN, notation)})</li>
      </ul>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-black/40 ring-1 ring-white/25" role="progressbar"
        aria-label="Progress syarat run Pelayaran" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.floor(progress * 100)}>
        <div className="h-full rounded-full bg-[#f0abfc] transition-all" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="grid gap-2 pt-3 text-xs text-white/85 sm:grid-cols-2">
        <p className="rounded-2xl bg-black/25 p-2.5">
          <b className="text-white">Hilang:</b> koin, zona, pembantu, upgrade,
          permata, pohon skill Musim, gaya musim, level dapur &amp; pasar,
          buff masakan, dan separuh level tiap pet.
        </p>
        <p className="rounded-2xl bg-black/25 p-2.5">
          <b className="text-white">Tetap:</b> mutiara + pohon Pelayaran, koleksi ikan,
          rekor, peralatan, pet, akuarium + pajangan, keranjang, hidangan,
          posisi pasar, bos, misi, cerita, achievement terklaim, statistik,
          dan pengaturan otomatisasi.
        </p>
      </div>
      <button type="button" disabled={gain < 1} onClick={() => setConfirm(true)}
        aria-label={gain < 1 ? "Pelayaran belum memenuhi syarat" : `Berlayar, dapat ${gain} mutiara`}
        className={`font-game mt-3 min-h-11 rounded-full px-5 py-2.5 font-bold ${gain < 1
          ? "cursor-not-allowed bg-white/25 text-white ring-1 ring-white/60"
          : "bg-[#f0abfc] text-[#4a044e]"}`}>
        {gain < 1 ? "Syarat Pelayaran belum terpenuhi" : `Berlayar (+${gain} mutiara)`}
      </button>
      {confirm && gain >= 1 && (
        <ConfirmDialog
          title={`Berlayar dan dapat +${gain} mutiara?`}
          body={(
            <>
              <p><b className="text-[var(--text)]">Hilang:</b> koin, zona, pembantu, upgrade,
                permata, pohon skill Musim, gaya musim, level dapur &amp; pasar,
                buff masakan, dan separuh level tiap pet.</p>
              <p className="pt-2"><b className="text-[var(--text)]">Tetap:</b> mutiara + pohon
                Pelayaran, koleksi, rekor, peralatan, pet, akuarium, keranjang,
                hidangan, posisi pasar, bos, misi, cerita, dan statistik.</p>
              <p className="pt-2">Cadangan lokal dibuat dulu sebelum reset, jadi
                progres lama bisa dipulihkan dari Pengaturan &amp; Save.</p>
            </>
          )}
          confirmLabel="Ya, berlayar"
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); void controller.pelayaran(); }}
        />
      )}
    </section>
  );
}

function ToggleButton({ on, disabled, label, onClick }: {
  on: boolean; disabled?: boolean; label: string; onClick: () => void;
}) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} disabled={disabled}
      onClick={onClick}
      className={`font-game shrink-0 rounded-full px-4 py-2 text-sm font-bold ring-1 ${
        disabled
          ? "cursor-not-allowed bg-black/25 text-[var(--dim)] ring-[var(--border)]"
          : on
            ? "bg-emerald-400 text-emerald-950 ring-emerald-400"
            : "bg-black/25 text-[var(--dim)] ring-[var(--border)]"}`}>
      {on ? "NYALA" : "MATI"}
    </button>
  );
}

function ChoiceRow<T extends string | number>({ label, options, value, disabled, onPick }: {
  label: string;
  options: readonly { value: T; text: string }[];
  value: T;
  disabled?: boolean;
  onPick: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-2" role="group" aria-label={label}>
      <span className="w-full text-xs font-semibold text-[var(--dim)]">{label}</span>
      {options.map((opt) => (
        <button key={String(opt.value)} type="button" disabled={disabled}
          aria-pressed={value === opt.value}
          aria-label={`${label}: ${opt.text}`}
          onClick={() => onPick(opt.value)}
          className={`font-game rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 ${
            disabled
              ? "cursor-not-allowed bg-black/25 text-[var(--dim)] ring-[var(--border)]"
              : value === opt.value
                ? "ph-nav-active ring-[#ffc93c]"
                : "bg-black/25 text-[var(--dim)] ring-[var(--border)]"}`}>
          {opt.text}
        </button>
      ))}
    </div>
  );
}

export function AutomationPanel({ controller }: { controller: GameController }) {
  const autoCastOn = useGameSelector((s) => s.automation.autoCast, false);
  const autoBuyMode = useGameSelector((s) => s.automation.autoBuyMode, "off" as const);
  const reserve = useGameSelector((s) => s.automation.autoBuyReservePct, 25);
  const autoPrestigeOn = useGameSelector((s) => s.automation.autoPrestige, false);
  const minGems = useGameSelector((s) => s.automation.autoPrestigeMinGems, 25);
  const castUnlocked = useGameSelector((s) => autoCastUnlocked(s), false);
  const buyUnlocked = useGameSelector((s) => autoBuyUnlocked(s), false);
  const prestigeUnlocked = useGameSelector((s) => autoPrestigeUnlocked(s), false);
  const claimUnlocked = useGameSelector((s) => autoClaimUnlocked(s), false);
  const buyUpgrades = useGameSelector((s) => autoBuyIncludesUpgrades(s), false);
  const castInterval = useGameSelector((s) => autoCastIntervalMs(s), 4000);
  const buyInterval = useGameSelector((s) => autoBuyIntervalMs(s), 2000);
  const cooldown = useGameSelector((s) => autoPrestigeCooldownMs(s), 600000);
  const autoCasts = useGameSelector((s) => s.autoCasts, 0);
  const autoBuys = useGameSelector((s) => s.autoBuys, 0);
  const autoPrestiges = useGameSelector((s) => s.autoPrestiges, 0);
  const lastAutoBuy = useGameSelector((s) => s.lastAutoBuy, "");

  return (
    <section className="mt-5 ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]" aria-label="Otomatisasi">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <Bot size={20} className="text-[#4cc9f0]" /> Otomatisasi
      </h3>
      <p className="pt-1 text-sm text-[var(--dim)]">
        Semua otomatisasi hanya berjalan saat aplikasi terbuka dan terlihat.
        Saat tab di latar belakang atau game ditutup, yang jalan hanya
        penghasilan offline pembantu seperti biasa.
        {claimUnlocked && " Klaim misi otomatis sedang aktif."}
      </p>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <div className="flex items-start gap-3">
          <span className="min-w-0 flex-1">
            <span className="font-game block font-bold">Auto-cast</span>
            <span className="block text-xs leading-snug text-[var(--dim)]">
              {castUnlocked
                ? `Melempar umpan sendiri tiap ${(castInterval / 1000).toFixed(0)} detik. Ikan besar (Epik ke atas) selalu dilewati dengan hadiah lewati — auto-cast tidak pernah memenangkan minigame. Jauh lebih lambat dari mancing manual. Sudah ${fmtFull(autoCasts)} lemparan otomatis.`
                : `Terkunci. Buka skill Lempar Otomatis (cabang Nelayan, pohon Musim) atau Mandor Abadi (pohon Pelayaran).${autoCastOn ? " Pengaturanmu masih NYALA dan akan jalan lagi begitu terbuka." : ""}`}
            </span>
          </span>
          <ToggleButton on={autoCastOn && castUnlocked} disabled={!castUnlocked}
            label={autoCastOn ? "Matikan auto-cast" : "Nyalakan auto-cast"}
            onClick={() => controller.setAutomation({ autoCast: !autoCastOn })} />
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <span className="font-game block font-bold">Auto-beli</span>
        <span className="block text-xs leading-snug text-[var(--dim)]">
          {buyUnlocked
            ? `Memeriksa tiap ${(buyInterval / 1000).toFixed(1).replace(".", ",")} detik dan membeli ${buyUpgrades ? "pembantu atau upgrade" : "pembantu saja"} mengikuti mode beli (×1/×10/×100/Max) di menu Kru/Talenta. Tidak pernah membeli zona, prestige, atau skill. Sudah ${fmtFull(autoBuys)} pembelian otomatis${lastAutoBuy ? `; terakhir: ${lastAutoBuy}` : ""}.`
            : `Terkunci. Buka skill Jadwal Dermaga (cabang Nelayan, pohon Musim) atau Mandor Abadi (pohon Pelayaran).${autoBuyMode !== "off" ? " Aturanmu tersimpan dan akan jalan lagi begitu terbuka." : ""}`}
        </span>
        <ChoiceRow label="Aturan auto-beli" disabled={!buyUnlocked}
          options={[
            { value: "off", text: "Mati" },
            { value: "termurah", text: "Termurah" },
            { value: "payback", text: "Payback tercepat" },
          ] as const}
          value={autoBuyMode}
          onPick={(v) => controller.setAutomation({ autoBuyMode: v })} />
        <ChoiceRow label="Koin disisakan (tidak dibelanjakan auto-beli)" disabled={!buyUnlocked}
          options={[0, 10, 25, 50].map((n) => ({ value: n, text: `${n}%` }))}
          value={reserve}
          onPick={(v) => controller.setAutomation({ autoBuyReservePct: v })} />
      </div>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <div className="flex items-start gap-3">
          <span className="min-w-0 flex-1">
            <span className="font-game block font-bold">Auto-prestige Musim</span>
            <span className="block text-xs leading-snug text-[var(--dim)]">
              {prestigeUnlocked
                ? `Pindah Musim sendiri (gaya musim tetap) bila permata yang didapat mencapai ambang di bawah. Tidak berjalan saat minigame aktif, cadangan lokal dibuat sebelum reset, ada pemberitahuan sesudahnya, dan cooldown ${Math.round(cooldown / 60000)} menit mencegah reset berputar. Hanya lapis Musim, tidak pernah Pelayaran. Sudah ${fmtFull(autoPrestiges)} kali.`
                : `Terkunci dan default mati. Buka capstone Musim Otomatis (cabang Nelayan) atau skill Musim Sendiri (pohon Pelayaran).${autoPrestigeOn ? " Pengaturanmu masih NYALA dan akan jalan lagi begitu terbuka." : ""}`}
            </span>
          </span>
          <ToggleButton on={autoPrestigeOn && prestigeUnlocked} disabled={!prestigeUnlocked}
            label={autoPrestigeOn ? "Matikan auto-prestige" : "Nyalakan auto-prestige"}
            onClick={() => controller.setAutomation({ autoPrestige: !autoPrestigeOn })} />
        </div>
        <ChoiceRow label="Ambang auto-prestige (permata didapat)" disabled={!prestigeUnlocked}
          options={[10, 25, 50, 100, 250].map((n) => ({ value: n, text: `≥${n}` }))}
          value={minGems}
          onPick={(v) => controller.setAutomation({ autoPrestigeMinGems: v })} />
      </div>
    </section>
  );
}
