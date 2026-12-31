import { useEffect, useRef, useState } from "react";
import { CloudOff, Sparkles, Target } from "lucide-react";
import {
  IconCoin, IconGem, IconQuest, IconSettings,
} from "./PixelIcons";
import { claimableAchievements, cpsOf } from "../engine/economy";
import { missionProgress } from "../engine/actions";
import { fmt, fmtFull } from "../engine/format";
import { goalHint, nextGoal } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* HUD atas. Tiap potongan berlangganan datanya sendiri: tick koin
   hanya me-render ulang angka koin, bukan permata/tombol suara.
   Angka koin ditampilkan dengan hitungan halus (59): nilai
   tampil mengejar nilai asli engine secara eksponensial,
   tidak pernah mengubah nilai sebenarnya. */

function useSmoothNumber(target: number, reducedMotion: boolean): number {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  useEffect(() => {
    if (reducedMotion) {
      displayRef.current = target;
      setDisplay(target);
      return;
    }
    let raf = 0;
    const step = () => {
      const cur = displayRef.current;
      const diff = target - cur;
      /* Sudah dekat / lompatan raksasa (impor, offline):
         langsung samakan supaya angka tidak berbohong lama. */
      if (Math.abs(diff) <= Math.max(1, Math.abs(target) * 0.0005)) {
        displayRef.current = target;
        setDisplay(target);
        return;
      }
      const next = cur + diff * 0.16;
      displayRef.current = next;
      setDisplay(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reducedMotion]);
  return display;
}

function CoinDisplay({ pulseKey, controller }: {
  pulseKey: number; controller: GameController;
}) {
  const coins = useGameSelector((s) => s.coins, 0);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const cps = useGameSelector((s) => cpsOf(s), 0);
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const shown = useSmoothNumber(coins, reduced);
  const shownText = fmt(shown, notation);
  return (
    <div className="anyaman flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl px-2 py-1.5">
      <span key={pulseKey}
        className={`shrink-0 ${pulseKey > 0 && !reduced ? "anim-hud-pulse" : ""}`}>
        <IconCoin className="h-8 w-8" />
      </span>
      <div className="min-w-0 leading-tight">
        <div className={`ph-text-sm font-game truncate font-bold text-[#ffd23c] ${shownText.length > 6 ? "text-[15px]" : "text-lg"}`}>{shownText}</div>
        <div className="truncate text-[11px] font-semibold text-[var(--tinta-redup)]" title="Penghasilan otomatis per detik">
          +{fmt(cps, notation)}/dtk
          <SaveInline controller={controller} />
        </div>
      </div>
    </div>
  );
}

function GemDisplay() {
  const gems = useGameSelector((s) => s.gems, 0);
  const pearls = useGameSelector((s) => s.pearls, 0);
  const showPearls = useGameSelector((s) => s.pearlsTotal > 0, false);
  return (
    <>
      <div className="anyaman flex shrink-0 items-center gap-1 rounded-2xl px-2 py-1.5" title="Permata belum dibelanjakan: tiap 1 permata = +4% semua penghasilan">
        <IconGem className="h-7 w-7" />
        <span className="ph-text-sm font-game text-base font-bold">{fmtFull(gems)}</span>
      </div>
      {showPearls && (
        <div className="anyaman flex shrink-0 items-center gap-1 rounded-2xl px-2 py-1.5" title="Saldo mutiara Pelayaran">
          <Sparkles size={16} className="text-[#f0abfc]" />
          <span className="ph-text-sm font-game text-base font-bold">{fmtFull(pearls)}</span>
        </div>
      )}
    </>
  );
}

/* Tujuan berikutnya (Giliran 10): pembelian berarti terdekat
   dengan progress + perkiraan waktu dari penghasilan efektif
   engine. Ketuk buat lompat ke tab-nya. Selector string
   berkuantisasi supaya tick koin tidak me-render ulang HUD
   tiap 100 ms — hanya saat persen/ETA berubah berarti. */
export function GoalBar({ controller, compact = false }: {
  controller: GameController;
  compact?: boolean;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const goalKey = useGameSelector((s) => {
    const goal = nextGoal(s);
    const eta = goal.etaSec === null ? "?"
      : goal.etaSec === 0 ? "0"
      : String(Math.round(goal.etaSec / 5) * 5);
    return [
      goal.kind, goal.label, goal.tab,
      Math.floor(goal.progress * 100), eta,
      goal.affordable ? 1 : 0, Math.floor(s.coins), goal.cost,
    ].join("|");
  }, "");
  if (!goalKey) return null;
  const [kind = "", label = "", tab = "upgrade", pct = "0",
    eta = "?", affordable = "0", coins = "0", cost = "0"] = goalKey.split("|");
  const progress = Math.min(100, Math.max(0, Number(pct) || 0));
  /* Petunjuk menyebut tempat yang benar-benar ada di layar
     ini (Giliran A): tombol Lempar Umpan hanya ada di tab
     Mancing; di tab lain kartu tujuan ini sendiri yang
     diketuk buat pindah tab. */
  const etaLabel = goalHint(
    {
      kind: kind as "lempar" | "zona" | "pembantu" | "upgrade" | "selesai",
      label, cost: Number(cost), progress: progress / 100,
      etaSec: eta === "?" ? null : Number(eta),
      affordable: affordable === "1",
      tab: tab as "mancing" | "peta" | "upgrade",
    },
    controller.tab,
  );
  return (
    <button type="button"
      onClick={() => controller.setTab(tab as "mancing" | "peta" | "upgrade")}
      aria-label={`Tujuan berikutnya: ${label}. ${etaLabel}. Ketuk untuk membuka tab terkait.`}
      className={`anyaman block w-full rounded-2xl px-3 text-left ${compact ? "min-h-11 py-1" : "mt-1.5 py-1.5"}`}>
      <span className="flex items-start gap-2 text-xs font-semibold leading-tight">
        <Target size={15} className="mt-px shrink-0 text-[#ffd23c]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">
            {affordable === "1" && kind !== "lempar" && kind !== "selesai"
              ? <>Siap dinaikkan: <b>{label}</b></>
              : <>Tujuan: <b>{label}</b></>}
            {kind !== "lempar" && kind !== "selesai" && affordable !== "1" && (
              <span className="text-[var(--tinta-redup)]">
                {" "}• {fmt(Number(coins), notation)}/{fmt(Number(cost), notation)} koin
              </span>
            )}
          </span>
          {(!compact || affordable === "1") && (
            <span className={`block truncate pt-0.5 ${affordable === "1" ? "font-bold text-[#1d7a16]" : "text-[var(--tinta-redup)]"}`}>
              {etaLabel}
            </span>
          )}
        </span>
      </span>
      <span className="mt-1 block h-1.5 overflow-hidden rounded-full border border-[#12163d] bg-[#12163d]/80"
        role="progressbar" aria-label={`Progress tujuan ${label}`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span className="block h-full rounded-full bg-gradient-to-r from-[#179cf1] to-[#4cc9f0] transition-all"
          style={{ width: `${progress}%` }} />
      </span>
    </button>
  );
}

/* Status simpan ringkas sebaris dengan penghasilan/detik
   (Giliran A: baris sendiri memakan tinggi HUD di semua tab).
   Keadaan gagal/konflik tetap tampil sebagai tombol/peringatan
   tersendiri di bawah kartu tujuan karena butuh tindakan. */
function SaveInline({ controller }: { controller: GameController }) {
  const { saveStatus, lastSavedAt } = controller;
  if (saveStatus === "gagal" || saveStatus === "konflik") return null;
  if (saveStatus === "menyimpan") {
    return <span aria-label="Sedang menyimpan progres"> • menyimpan…</span>;
  }
  if (!lastSavedAt) {
    return <span aria-label="Progres belum tersimpan"> • belum tersimpan</span>;
  }
  const time = new Date(lastSavedAt).toLocaleTimeString("id-ID",
    { hour: "2-digit", minute: "2-digit" });
  return (
    <span aria-label={`Progres tersimpan pukul ${time}`}>
      {" "}• ✓ {time}
    </span>
  );
}

export function SaveAlert({ controller }: { controller: GameController }) {
  const { saveStatus } = controller;
  if (saveStatus === "konflik") {
    return (
      <div className="flex justify-end pt-1.5">
        <span className="flex min-h-11 items-center gap-1 rounded-full bg-[#ffc93c]/20 px-3 py-1 text-xs font-bold text-[#ffc93c] ring-1 ring-[#ffc93c]/60"
          aria-label="Progres lebih baru ada di sesi lain">
          <CloudOff size={14} /> Sesi lain lebih baru
        </span>
      </div>
    );
  }
  if (saveStatus === "gagal") {
    return (
      <div className="flex justify-end pt-1.5">
        <button type="button" onClick={controller.retrySave}
          aria-label="Penyimpanan gagal, ketuk untuk mencoba menyimpan lagi"
          className="flex min-h-11 items-center gap-1 rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-[#ff9d9d] ring-1 ring-red-400/60">
          <CloudOff size={14} /> Gagal tersimpan • coba lagi
        </button>
      </div>
    );
  }
  return null;
}

/* Ikon Misi & Pengaturan di HUD (Giliran B): keduanya layar
   penuh, bukan tab, jadi bilah bawah cukup 5 tab dan
   Pengaturan & Save terpisah dari Misi. Badge trofi = hadiah
   siap diklaim (achievement + misi periode), sama seperti
   badge tab Misi dulu. Mute suara pindah ke Pengaturan. */
function HudNavButtons({ controller }: { controller: GameController }) {
  const claimable = useGameSelector((s) => {
    const missions = [
      ...s.missions.daily, ...s.missions.weekly, ...s.missions.carryover,
    ]
      .filter((e) => !e.claimed && missionProgress(s, e).done).length;
    return claimableAchievements(s).length + missions;
  }, 0);
  const onMisi = controller.tab === "misi";
  const onSettings = controller.tab === "pengaturan";
  return (
    <>
      <button type="button"
        aria-label={claimable > 0
          ? `Buka Misi & Musim, ${claimable} hadiah siap diklaim`
          : "Buka Misi & Musim"}
        aria-pressed={onMisi}
        data-tutorial="hud-misi"
        onClick={() => controller.setTab("misi")}
        className={`ph-btn relative flex h-[52px] w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold ${
          onMisi ? "ph-nav-active" : "anyaman"}`}>
        <IconQuest className="h-6 w-6" />
        <span className={onMisi ? "" : "ph-text-sm font-game"}>Misi</span>
        {claimable > 0 && (
          <span className="ph-badge absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">
            {claimable}
          </span>
        )}
      </button>
      <button type="button"
        aria-label="Buka Pengaturan & Save"
        aria-pressed={onSettings}
        onClick={() => controller.setTab("pengaturan")}
        className={`ph-btn flex h-[52px] w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold ${
          onSettings ? "ph-nav-active" : "anyaman"}`}>
        <IconSettings className="h-6 w-6" />
        <span className={onSettings ? "" : "ph-text-sm font-game"}>Setelan</span>
      </button>
    </>
  );
}

export function Hud({ controller, pulseKey = 0 }: {
  controller: GameController;
  pulseKey?: number;
}) {
  return (
    <header className="shrink-0 px-3 pb-1.5" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)" }}>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-1.5">
          <CoinDisplay pulseKey={pulseKey} controller={controller} />
          <GemDisplay />
          <HudNavButtons controller={controller} />
        </div>
        <GoalBar controller={controller} />
        <SaveAlert controller={controller} />
      </div>
    </header>
  );
}
