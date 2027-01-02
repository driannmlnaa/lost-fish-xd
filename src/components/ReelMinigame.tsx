import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Coins, Fish, Hand, Info, Timer, X } from "lucide-react";
import { FishShape } from "./FishShape";
import { FisherBoat, FisherRod } from "./PixelSceneParts";
import { QUALITY_BUDGET, splashParticles } from "../data/art";
import { getGameState, useGameSelector } from "../hooks/useGameStore";
import type { Sfx } from "../hooks/useSound";
import { G6 } from "../data/balance";
import type { FishShapeId, MutationId } from "../data/gameData";
import { FORGOTTEN_PNG } from "../data/forgottenArt";
import { REEL_PATTERNS, type ReelPatternId } from "../data/reel";
import {
  initialReelState, stepReel, type ReelState,
} from "../engine/reel";

export type ReelOutcome = "win" | "fail" | "skip";

type Beep = (freq: number, dur?: number, delay?: number, type?: OscillatorType, vol?: number) => void;

function vibrate(pattern: number | number[]) {
  /* Sakelar Getar di Pengaturan (Giliran E) mematikan semua
     getar, termasuk minigame; fisika/pola tidak berubah. */
  if (!getGameState()?.fxVibrate) return;
  try { navigator.vibrate?.(pattern); } catch { /* getar opsional */ }
}

const FAIL_TEXT: Record<string, string> = {
  putus: "Line snapped!",
  kabur: "The fish got away…",
  waktu: "Too slow, the fish slipped free…",
};

export function ReelMinigame({
  mode, fishName, fishId = null, weightKg = 6, fishColor, fishShape = "standar", mutationId = null,
  mutationText = null, sizeText = null,
  rarity, rarityName, rarityColor,
  initialPattern, sky, water, winValueText, skipValueText, failValueText,
  beep, sfx = null, onResolve, onClose, startTension, tensionGainFactor,
  reelRateFactor = 1, recoverFactor = 1,
  winMultText = "×1.90", skipMultText = "×0.35", failMultText = "×0.30",
  bossPhases = null, bossRewardText = null, forgotten = false,
}: {
  mode: "real" | "practice" | "boss";
  /* Bos: 3 fase berurutan, pola berubah tiap fase, tegangan
     terbawa sebagian. Mundur = gagal aman tanpa hukuman koin. */
  bossPhases?: { name: string; pattern: ReelPatternId; rarity: number }[] | null;
  bossRewardText?: string | null;
  /* Minigame ekstrem Misi Forgotten: mundur = umpan khusus
     hancur + misi reset, tidak ada ikan dari skip. */
  forgotten?: boolean;
  fishName: string;
  fishId?: string | null;
  /* Berat ikan: joran melengkung lebih dalam untuk ikan
     lebih berat pada tegangan yang sama (50). */
  weightKg?: number;
  fishColor: string;
  fishShape?: FishShapeId;
  mutationId?: MutationId | null;
  mutationText?: string | null;
  sizeText?: string | null;
  rarity: number;
  rarityName: string;
  rarityColor: string;
  initialPattern: ReelPatternId;
  sky: [string, string];
  water: [string, string];
  winValueText: string;
  skipValueText: string;
  failValueText: string;
  beep: Beep;
  sfx?: Sfx | null;
  onResolve: (outcome: ReelOutcome, durationSec: number, perfect?: boolean) => void;
  onClose: () => void;
  /* Skill Senar Lentur (Giliran 5); kosong = rasa dasar. */
  startTension?: number;
  tensionGainFactor?: number;
  reelRateFactor?: number;
  recoverFactor?: number;
  winMultText?: string;
  skipMultText?: string;
  failMultText?: string;
}) {
  const [patternId, setPatternId] = useState<ReelPatternId>(initialPattern);
  const [bossPhase, setBossPhase] = useState(0);
  const bossPhaseRef = useRef(0);
  const totalElapsedRef = useRef(0);
  const [snap, setSnap] = useState<ReelState>(() => initialReelState({ startTension }));
  const [holding, setHolding] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [practiceResult, setPracticeResult] = useState<{ outcome: "win" | "fail"; duration: number; failReason: string | null } | null>(null);
  const [systemReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const gameReduced = useGameSelector((s) => s.fxReducedMotion, false);
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reducedMotion = systemReduced || gameReduced;

  const stateRef = useRef<ReelState>(initialReelState({ startTension }));
  const holdingRef = useRef(false);
  const seedRef = useRef(Math.floor(Math.random() * 1_000_000));
  const patternRef = useRef<ReelPatternId>(initialPattern);
  const resolvedRef = useRef(false);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const phaseRef = useRef<string>("tenang");
  const lastCreakRef = useRef(0);
  const lastDangerRef = useRef(0);
  const resolveTimerRef = useRef(0);
  const maxTensionRef = useRef(0);
  const holdBtnRef = useRef<HTMLButtonElement | null>(null);

  const pattern = REEL_PATTERNS.find((p) => p.id === patternId) ?? REEL_PATTERNS[0]!;

  const setHold = useCallback((value: boolean) => {
    holdingRef.current = value;
    setHolding(value);
  }, []);

  const finish = useCallback((outcome: "win" | "fail", duration: number, failReason: string | null) => {
    if (resolvedRef.current) return;
    if (mode === "boss" && outcome === "win" && bossPhases &&
        bossPhaseRef.current < bossPhases.length - 1) {
      /* Fase berikutnya: progress reset, tegangan terbawa
         sebagian, pola berganti. Sempurna dihitung dari seluruh
         pertarungan (maxTensionRef tidak direset). */
      totalElapsedRef.current += duration;
      const nextPhase = bossPhaseRef.current + 1;
      bossPhaseRef.current = nextPhase;
      setBossPhase(nextPhase);
      const next = bossPhases[nextPhase]!;
      patternRef.current = next.pattern;
      setPatternId(next.pattern);
      seedRef.current = Math.floor(Math.random() * 1_000_000);
      stateRef.current = initialReelState({
        startTension: Math.min(0.45, stateRef.current.tension * 0.6),
      });
      setSnap(stateRef.current);
      setHold(false);
      phaseRef.current = "tenang";
      lastTsRef.current = performance.now();
      beep(988, 0.16, 0, "triangle"); beep(1319, 0.22, 0.1, "triangle");
      vibrate([35, 50, 35]);
      const loop = (ts: number) => {
        const dt = Math.min(0.05, Math.max(0, (ts - lastTsRef.current) / 1000));
        lastTsRef.current = ts;
        if (dt > 0 && stateRef.current.outcome === "playing") {
          const stepped = stepReel(stateRef.current, holdingRef.current, dt,
            patternRef.current, seedRef.current,
            bossPhases[bossPhaseRef.current]?.rarity ?? rarity,
            { tensionGainFactor, reelRateFactor, recoverFactor });
          stateRef.current = stepped;
          maxTensionRef.current = Math.max(maxTensionRef.current, stepped.tension);
          setSnap(stepped);
          if (stepped.phase === "berontak" && phaseRef.current !== "berontak") {
            vibrate(35); beep(150, 0.09, 0, "square", 0.05);
            sfx?.splash(true);
          }
          phaseRef.current = stepped.phase;
          if (stepped.outcome !== "playing") {
            finishRef.current(stepped.outcome, stepped.elapsed, stepped.failReason);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
      return;
    }
    resolvedRef.current = true;
    const totalDuration = totalElapsedRef.current + duration;
    setHold(false);
    if (outcome === "win") {
      vibrate([45, 60, 45]);
      sfx?.splash(true);
      beep(784, 0.14, 0, "triangle"); beep(1047, 0.16, 0.1, "triangle"); beep(1319, 0.26, 0.2, "triangle");
    } else {
      vibrate(140);
      beep(392, 0.18, 0, "triangle"); beep(262, 0.28, 0.14, "triangle");
    }
    if (mode === "practice") {
      setPracticeResult({ outcome, duration: totalDuration, failReason });
    } else {
      /* Jeda sebentar supaya momen dapat/putus sempat terlihat.
         Sempurna = menang tanpa tegangan menyentuh zona merah. */
      const perfect = outcome === "win" &&
        maxTensionRef.current < G6.perfectTensionMax;
      resolveTimerRef.current = window.setTimeout(
        () => onResolve(outcome, totalDuration, perfect), 750);
    }
  }, [beep, bossPhases, mode, onResolve, rarity, recoverFactor, reelRateFactor, setHold, sfx, tensionGainFactor]);
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const startGame = useCallback((nextPattern: ReelPatternId) => {
    patternRef.current = nextPattern;
    setPatternId(nextPattern);
    seedRef.current = Math.floor(Math.random() * 1_000_000);
    stateRef.current = initialReelState({ startTension });
    maxTensionRef.current = stateRef.current.tension;
    resolvedRef.current = false;
    phaseRef.current = "tenang";
    setPracticeResult(null);
    setSnap(stateRef.current);
    setHold(false);
    lastTsRef.current = performance.now();
    cancelAnimationFrame(rafRef.current);
    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;
      if (dt > 0 && stateRef.current.outcome === "playing") {
        const next = stepReel(stateRef.current, holdingRef.current, dt, patternRef.current, seedRef.current,
          bossPhases?.[bossPhaseRef.current]?.rarity ?? rarity,
          { tensionGainFactor, reelRateFactor, recoverFactor });
        stateRef.current = next;
        maxTensionRef.current = Math.max(maxTensionRef.current, next.tension);
        setSnap(next);
        if (next.phase === "berontak" && phaseRef.current !== "berontak") {
          vibrate(35);
          beep(150, 0.09, 0, "square", 0.05);
          sfx?.splash(true);
        }
        phaseRef.current = next.phase;
        /* Klik ratchet reel saat menahan (64); makin tegang
           makin rapat + derit senar di zona bahaya. */
        if (holdingRef.current && ts - lastCreakRef.current > (next.tension > 0.8 ? 150 : 230)) {
          lastCreakRef.current = ts;
          sfx?.reelClick();
          if (next.tension > 0.8) beep(650 + next.tension * 550, 0.05, 0, "sawtooth", 0.025);
        }
        if (next.tension > 0.86 && ts - lastDangerRef.current > 650) {
          lastDangerRef.current = ts;
          vibrate(20);
        }
        if (next.outcome !== "playing") {
          finish(next.outcome, next.elapsed, next.failReason);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [beep, bossPhases, finish, rarity, recoverFactor, reelRateFactor, setHold, sfx, startTension, tensionGainFactor]);

  useEffect(() => {
    startGame(initialPattern);
    vibrate(30);
    beep(659, 0.1, 0, "triangle"); beep(988, 0.14, 0.09, "triangle");
    const onVis = () => { if (document.visibilityState === "hidden") setHold(false); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(resolveTimerRef.current);
      document.removeEventListener("visibilitychange", onVis);
      vibrate(0);
    };
    // Hanya sekali saat overlay dibuka; pola latihan diganti lewat chip.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Spasi = tahan (desktop). Diabaikan bila fokus di tombol lain
     supaya Spasi tetap bisa menekan tombol Lewati/Tutup. */
  useEffect(() => {
    const isHoldTarget = (e: KeyboardEvent) =>
      e.target === document.body || e.target === holdBtnRef.current;
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || !isHoldTarget(e)) return;
      e.preventDefault();
      if (!practiceResult) setHold(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      setHold(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [practiceResult, setHold]);

  const skip = () => {
    if (mode === "practice") { onClose(); return; }
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    setHold(false);
    vibrate(15);
    if (mode === "boss") {
      onResolve("fail", totalElapsedRef.current + stateRef.current.elapsed);
      return;
    }
    onResolve("skip", stateRef.current.elapsed);
  };

  const tensionPct = Math.round(snap.tension * 100);
  const progressPct = Math.round(snap.progress * 100);
  const tensionLabel = snap.tension > 0.82 ? "ABOUT TO SNAP!" : snap.tension > 0.58 ? "Careful" : "Safe";
  const tensionColor = snap.tension > 0.82 ? "#ff5d5d" : snap.tension > 0.58 ? "#ffc93c" : "#34d399";
  const phaseChip = snap.phase === "berontak"
    ? { text: "THRASHING! RELEASE!", bg: "#dc2626" }
    : snap.phase === "melawan"
      ? { text: "Fighting", bg: "#b45309" }
      : { text: "Calm — reel in!", bg: "#047857" };

  /* Geometri adegan (viewBox 360x200): ujung joran melengkung turun
     mengikuti tegangan; ikan mendekat mengikuti progress. */
  const bendScale = 0.72 + Math.min(0.75, weightKg / 42);
  const rodTip = {
    x: 168 - snap.tension * 40 * bendScale,
    y: 34 + snap.tension * 48 * bendScale,
  };
  const fishX = 322 - snap.progress * 168;
  const fishY = 140 + (reducedMotion ? 0 : Math.sin(snap.elapsed * (2 + snap.force * 6)) * (3 + snap.force * 7));
  const fishRotate = reducedMotion ? 0 : Math.sin(snap.elapsed * 26) * snap.force * 9;
  const lineColor = snap.tension > 0.82 ? "#ff5d5d" : snap.tension > 0.58 ? "#ffc93c" : "rgba(255,255,255,0.9)";
  const outcomeBanner = snap.outcome === "win"
    ? (maxTensionRef.current < G6.perfectTensionMax
        ? "PERFECT!"
        : mode === "boss" ? "BOSS DOWN!" : "GOT THE FISH!")
    : snap.outcome === "fail"
      ? (FAIL_TEXT[snap.failReason ?? ""] ?? "The fish got away…")
      : null;

  /* Label tombol utama pendek dan tetap satu baris di semua
     keadaan; ukuran tombol tidak berubah (h-[72px] tetap). */
  const holdLabel = !holding ? "HOLD"
    : snap.phase === "berontak" ? "RELEASE!"
    : "REELING\u2026";

  return (
    /* z-[60] di atas popup card (z-[55]) dan popup Peta
       (z-[55]): minigame tidak pernah jalan tertutup popup
       Bos/Peta. Popup Bos/Peta sendiri sudah ditutup di klik
       Challenge yang sama; ini pengaman lapis kedua. */
    <div className="fixed inset-0 z-[60] grid grid-cols-[minmax(0,1fr)] place-items-center bg-black/70 ph-popup-shell backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Reel-in minigame">
      <div className="anim-pop-in ph-sheet relative flex max-h-full w-full min-w-0 max-w-md flex-col overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl p-3 pb-4">
        {/* kepala ringkas: nama+rarity, pola satu baris, waktu.
            Detail lain (ukuran, mutasi, hadiah, SEMPURNA,
            instruksi) di popup info tombol i. */}
        <div className="flex shrink-0 items-start justify-between gap-2">
          <div className="min-w-0">
            {(mode !== "real") && (
              <div className="font-game truncate text-[11px] font-bold uppercase tracking-wide text-[#9a6200]">
                {mode === "practice" ? "Reel practice"
                  : `Zone boss — Phase ${bossPhase + 1}/${bossPhases?.length ?? 3}: ${bossPhases?.[bossPhase]?.name ?? ""}`}
              </div>
            )}
            <div className="ph-text-sm font-game truncate whitespace-nowrap text-xl font-bold leading-tight">
              {fishName}{" "}
              <span className="text-sm font-semibold" style={{ color: rarityColor }}>{rarityName}</span>
            </div>
            <div className="truncate whitespace-nowrap text-[11px] text-[var(--dim)]">
              Pattern <b className="text-[var(--text)]">{pattern.name}</b> • {pattern.desc}
            </div>
          </div>
          <span className="font-game flex shrink-0 items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-sm font-bold" aria-label={`Reel time ${snap.elapsed.toFixed(1)} seconds`}>
            <Timer size={15} /> {snap.elapsed.toFixed(1)} sec
          </span>
        </div>

        {mode === "practice" && (
          <div className="flex gap-1.5 pt-2" role="group" aria-label="Choose a practice fight pattern">
            {REEL_PATTERNS.map((p) => (
              <button key={p.id} type="button" aria-pressed={patternId === p.id}
                aria-label={`Practice pattern ${p.name}`}
                onClick={() => startGame(p.id)}
                className={`font-game flex-1 rounded-full px-2 py-1.5 text-xs font-bold ring-1 ${patternId === p.id ? "ph-nav-active ring-[#ffc93c]" : "bg-black/25 text-[var(--dim)] ring-[var(--border)]"}`}>
                {p.name}
              </button>
            ))}
          </div>
        )}

        {/* Adegan tarik-menarik: rasio tetap 360x200 persis
            viewBox-nya, jadi pemancing + sampan layar tidak
            pernah tertarik vertikal/horizontal (gepeng) di
            layar setinggi apa pun. Kartu menyesuaikan tinggi
            isinya, bukan adegan yang dipaksa memanjang. */}
        <div className="relative mt-2 aspect-[9/5] w-full shrink-0 touch-none overflow-hidden rounded-2xl ring-1 ring-black/30"
          style={{ background: `linear-gradient(180deg, ${sky[0]} 0%, ${sky[1]} 50%, ${water[0]} 50.5%, ${water[1]} 100%)` }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 360 200" aria-hidden="true">
            {/* Character + perahu layar + cooler + rod
                minigame = komponen beranda persis (FisherBoat
                + FisherRod yang sama dengan FisherRig semua
                zona): character voxel/blocky referensi Andrian
                wajah cuman mata, rod mengikuti joran
                terpasang. Skala seragam 0,27 (x = y) jadi
                proporsi sama dengan beranda, tidak gepeng;
                dasar perahu y936 lokal ditaruh di y176
                adegan. Kedua tangan menggenggam gagang
                (tangan utama ~80,128 dan bahu 72,110 /
                48,110 sesudah skala; gripCell 1,17 satuan
                skala tangan FisherRod), ujungnya turun
                mengikuti tegangan senar. */}
            <g transform="translate(60 176) scale(0.27) translate(-330 -936)">
              <FisherBoat reduced={reducedMotion} />
            </g>
            <FisherRod start={{ x: 80 + snap.tension * 5, y: 128 - snap.tension * 10 }} tip={rodTip} gripCell={1.17} lift={snap.tension} />
            {/* senar: makin tegang makin lurus, tebal, dan merah */}
            <path d={`M ${rodTip.x} ${rodTip.y} C ${rodTip.x + (fishX - rodTip.x) * 0.32} ${rodTip.y + 34 * (1 - snap.tension)}, ${rodTip.x + (fishX - rodTip.x) * 0.74} ${fishY + 22 * (1 - snap.tension)}, ${fishX} ${fishY}`}
              stroke={lineColor} strokeWidth={1.6 + snap.tension * 1.8} fill="none"
              strokeDasharray={snap.tension > 0.58 ? undefined : "5 4"} />
          </svg>
          {/* ikan yang melawan */}
          <div className="pointer-events-none absolute" style={{ left: `${(fishX / 360) * 100}%`, top: `${(fishY / 200) * 100}%`, transform: "translate(-50%, -50%)" }}>
            {(snap.phase === "berontak" || snap.outcome === "win") && !reducedMotion && (
              <>
                <div className="anim-ripple absolute -left-7 -top-3 h-7 w-16 rounded-[50%] border-2 border-white/80" />
                <div className="anim-ripple absolute -left-7 -top-3 h-7 w-16 rounded-[50%] border-2 border-white/50" style={{ animationDelay: "0.4s" }} />
                {splashParticles(
                  Math.floor(snap.elapsed * 2) + (snap.outcome === "win" ? 999 : 0),
                  QUALITY_BUDGET[quality].splashBig, 66,
                ).map((pt, i) => (
                  <span key={i} className="anim-splash-particle absolute left-0 top-0 rounded-full bg-[#dff6ff]"
                    style={{
                      width: pt.size, height: pt.size,
                      ["--dx" as string]: `${pt.dx}px`,
                      ["--dy" as string]: `${pt.dy}px`,
                      animationDelay: `${pt.delay}s`,
                      animationIterationCount: snap.outcome === "win" ? 1 : "infinite",
                    }} />
                ))}
              </>
            )}
            <div style={{ transform: `rotate(${fishRotate}deg)` }}>
              {/* Forgotten: PNG asli kiriman Andrian, bukan
                  sprite generik FishShape. */}
              {forgotten && fishId && FORGOTTEN_PNG[fishId] ? (
                <img src={FORGOTTEN_PNG[fishId]} alt="" aria-hidden="true"
                  width={512} height={512} decoding="async" draggable={false}
                  className="select-none object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]"
                  style={{
                    width: 64 + rarity * 8, height: 64 + rarity * 8,
                  }} />
              ) : (
                <FishShape color={fishColor} size={64 + rarity * 8} flip shape={fishShape}
                  mutation={mutationId} speciesId={fishId} animated={!reducedMotion} />
              )}
            </div>
          </div>
          <span className="font-game absolute right-2 top-2 rounded-full border-2 border-[#12163d] px-2.5 py-1 text-xs font-bold text-white shadow-[0_3px_0_rgba(9,11,38,0.55)]" style={{ background: phaseChip.bg }}>
            {phaseChip.text}
          </span>
          {outcomeBanner && (
            <div className="absolute inset-0 grid place-items-center bg-black/35">
              <span className="anim-pop-in ph-sheet ph-text font-game rounded-2xl px-5 py-3 text-2xl font-bold text-white">
                {outcomeBanner}
              </span>
            </div>
          )}
        </div>

        {/* meter progress + tegangan */}
        <div className="shrink-0 pt-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1"><Fish size={14} className="text-[#4cc9f0]" /> Progress</span>
            <span>{progressPct}%</span>
          </div>
          <div className="mt-1 h-4 overflow-hidden rounded-full border-2 border-[#12163d] bg-[#12163d]/80" role="progressbar" aria-label="Fish approach progress" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#4cc9f0] to-[#34d399]" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between pt-2 text-xs font-semibold">
            <span>Tension</span>
            <span style={{ color: tensionColor }}>{tensionLabel} {tensionPct}%</span>
          </div>
          <div className="relative mt-1 h-4 overflow-hidden rounded-full border-2 border-[#12163d] bg-[#12163d]/80" role="progressbar" aria-label="Line tension" aria-valuenow={tensionPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="absolute inset-y-0 left-0 bg-emerald-500/25" style={{ width: "58%" }} />
            <div className="absolute inset-y-0 bg-amber-400/25" style={{ left: "58%", width: "24%" }} />
            <div className="absolute inset-y-0 right-0 bg-red-500/35" style={{ width: "18%" }} />
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${tensionPct}%`, background: tensionColor }} />
          </div>
        </div>

        {/* ringkasan hadiah satu baris + tombol info */}
        <div className="flex shrink-0 items-center gap-1.5 pt-2">
          <p className="flex min-w-0 flex-1 items-center gap-1 truncate whitespace-nowrap text-xs text-[var(--dim)]">
            <Coins size={13} className="shrink-0 text-[#ffc93c]" />
            {mode === "boss"
              ? <span className="truncate">Boss reward <b className="text-[#ffc93c]">{bossRewardText}</b> • 3 phases</span>
              : forgotten
                ? <span className="truncate">Forgotten quest • Win <b className="text-[#ffc93c]">+{winValueText}</b> • Fail/retreat = bait destroyed, quest resets</span>
                : mode === "real"
                ? <span className="truncate">Win <b className="text-[#ffc93c]">+{winValueText}</b> • Skip <b>+{skipValueText}</b> • Lose <b>+{failValueText}</b></span>
                : <span className="truncate">Practice • no reward</span>}
          </p>
          <button type="button" onClick={() => setInfoOpen(!infoOpen)}
            aria-expanded={infoOpen}
            aria-label="Minigame info: pattern, rewards, and how to play"
            className="ph-panel-soft ph-btn flex h-9 shrink-0 items-center gap-0.5 rounded-full px-2">
            <Info size={17} />
            <ChevronDown size={14} aria-hidden="true"
              className={`shrink-0 transition-transform ${infoOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
        {infoOpen && (
          <div className="anim-pop-in ph-sheet absolute inset-x-3 bottom-[150px] z-10 max-h-[46%] overflow-x-hidden overflow-y-auto overscroll-contain break-words p-3 pb-4 text-xs leading-relaxed text-[var(--dim)]"
            role="dialog" aria-label="Reel minigame info">
            <div className="flex items-start justify-between gap-2">
              <p className="font-game text-sm font-bold text-[var(--text)]">How to play &amp; rewards</p>
              <button type="button" onClick={() => setInfoOpen(false)}
                aria-label="Close minigame info"
                className="ph-panel-soft ph-btn grid h-9 w-9 shrink-0 place-items-center rounded-full">
                <X size={16} />
              </button>
            </div>
            <p className="pt-1">
              Hold the button to reel in • release while the fish thrashes
              so the line does not snap.
            </p>
            <p className="pt-1">
              Pattern <b className="text-[var(--text)]">{pattern.name}</b>: {pattern.hint}
            </p>
            {(mutationText || sizeText) && (
              <p className="pt-1">
                {[mutationText, sizeText].filter(Boolean).join(" \u2022 ")}
              </p>
            )}
            {mode === "boss" ? (
              <p className="pt-1">
                Win <b className="text-[#ffc93c]">3 phases</b> ={" "}
                <b className="text-[#ffc93c]">{bossRewardText}</b>. Fail: the boss hides for 1 hour.
              </p>
            ) : forgotten ? (
              <p className="pt-1">
                Win <b className="text-[#ffc93c]">+{winValueText}</b> and the
                Forgotten fish is yours. Fail or retreat and the special
                bait is destroyed, the fish escapes, and the whole quest
                resets to zero. There is no skip catch.
              </p>
            ) : mode === "real" ? (
              <>
                <p className="pt-1">
                  Win <b className="text-[#ffc93c]">+{winValueText}</b> ({winMultText}) •
                  Skip <b>+{skipValueText}</b> ({skipMultText}) •
                  Lose <b>+{failValueText}</b> scales ({failMultText})
                </p>
                <p className="pt-1">
                  Win without tension touching the red zone ={" "}
                  <b className="text-[#1d7a16]">PERFECT</b>: value ×1.12 more
                  + a second mutation chance.
                </p>
              </>
            ) : (
              <p className="pt-1">Practice • no reward.</p>
            )}
          </div>
        )}

        {/* area tombol tinggi tetap: tombol utama sama persis
            ukurannya di semua keadaan, Lewati selalu utuh */}
        <div className="shrink-0 pt-2">
        {practiceResult ? (
          <div className="anim-pop-in flex h-[124px] flex-col justify-center text-center">
            <p className="font-game truncate whitespace-nowrap text-lg font-bold">
              {practiceResult.outcome === "win"
                ? `Won in ${practiceResult.duration.toFixed(1)} seconds!`
                : `${FAIL_TEXT[practiceResult.failReason ?? ""] ?? "The fish got away\u2026"} (${practiceResult.duration.toFixed(1)} seconds)`}
            </p>
            <p className="truncate whitespace-nowrap pb-2 text-xs text-[var(--dim)]">Tap a pattern to try again.</p>
            <button type="button" onClick={onClose} aria-label="Close reel practice"
              className="btn-sambal font-game h-14 w-full whitespace-nowrap rounded-full px-6 text-lg font-bold">
              Close Practice
            </button>
          </div>
        ) : (
          <>
            <button
              ref={holdBtnRef}
              type="button"
              aria-label="Hold to reel the fish in, release to let the line out"
              aria-pressed={holding}
              className={`btn-sambal ph-text font-game flex h-[72px] w-full touch-none select-none items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-[26px] font-bold leading-none ${holding ? "brightness-110" : ""}`}
              style={{ WebkitTouchCallout: "none" }}
              onPointerDown={(e) => {
                e.preventDefault();
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
                setHold(true);
              }}
              onPointerUp={() => setHold(false)}
              onPointerCancel={() => setHold(false)}
              onLostPointerCapture={() => setHold(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <Hand size={26} className="shrink-0" />
              <span className="whitespace-nowrap">{holdLabel}</span>
            </button>
            <button type="button" onClick={skip}
              aria-label={mode === "practice" ? "Close reel practice"
                : mode === "boss" ? "Retreat from the boss with no coin penalty"
                : forgotten ? "Retreat: the special bait is destroyed and the Forgotten quest resets"
                : `Skip the minigame, get ${skipValueText} coins`}
              className="ph-panel-soft ph-btn font-game mt-2 flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-6 text-sm font-bold">
              <X size={16} className="shrink-0" />
              <span className="truncate whitespace-nowrap">
                {mode === "practice" ? "Close practice"
                  : mode === "boss" ? "Retreat"
                  : forgotten ? "Retreat (bait destroyed, quest resets)"
                  : `Skip (+${skipValueText} coins)`}
              </span>
            </button>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
