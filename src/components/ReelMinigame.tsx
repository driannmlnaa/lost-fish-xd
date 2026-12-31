import { useCallback, useEffect, useRef, useState } from "react";
import { Coins, Fish, Hand, Info, Timer, X } from "lucide-react";
import { FishShape } from "./FishShape";
import { QUALITY_BUDGET, splashParticles } from "../data/art";
import { getGameState, useGameSelector } from "../hooks/useGameStore";
import type { Sfx } from "../hooks/useSound";
import { G6 } from "../data/balance";
import type { FishShapeId, MutationId } from "../data/gameData";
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
  putus: "Senar putus!",
  kabur: "Ikan kabur…",
  waktu: "Kelamaan, ikan lepas…",
};

export function ReelMinigame({
  mode, fishName, fishId = null, weightKg = 6, fishColor, fishShape = "standar", mutationId = null,
  mutationText = null, sizeText = null,
  rarity, rarityName, rarityColor,
  initialPattern, sky, water, winValueText, skipValueText, failValueText,
  beep, sfx = null, onResolve, onClose, startTension, tensionGainFactor,
  reelRateFactor = 1, recoverFactor = 1,
  winMultText = "×1,90", skipMultText = "×0,35", failMultText = "×0,30",
  bossPhases = null, bossRewardText = null,
}: {
  mode: "real" | "practice" | "boss";
  /* Bos: 3 fase berurutan, pola berubah tiap fase, tegangan
     terbawa sebagian. Mundur = gagal aman tanpa hukuman koin. */
  bossPhases?: { name: string; pattern: ReelPatternId; rarity: number }[] | null;
  bossRewardText?: string | null;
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
  const tensionLabel = snap.tension > 0.82 ? "MAU PUTUS!" : snap.tension > 0.58 ? "Hati-hati" : "Aman";
  const tensionColor = snap.tension > 0.82 ? "#ff5d5d" : snap.tension > 0.58 ? "#ffc93c" : "#34d399";
  const phaseChip = snap.phase === "berontak"
    ? { text: "BERONTAK! LEPAS!", bg: "#dc2626" }
    : snap.phase === "melawan"
      ? { text: "Melawan", bg: "#b45309" }
      : { text: "Tenang — tarik!", bg: "#047857" };

  /* Geometri adegan (viewBox 360x200): ujung joran melengkung turun
     mengikuti tegangan; ikan mendekat mengikuti progress. */
  const bendScale = 0.72 + Math.min(0.75, weightKg / 42);
  const rodTip = {
    x: 152 - snap.tension * 40 * bendScale,
    y: 36 + snap.tension * 48 * bendScale,
  };
  const rodCtrl = { x: 96, y: 58 + snap.tension * 34 * bendScale };
  const fishX = 322 - snap.progress * 168;
  const fishY = 140 + (reducedMotion ? 0 : Math.sin(snap.elapsed * (2 + snap.force * 6)) * (3 + snap.force * 7));
  const fishRotate = reducedMotion ? 0 : Math.sin(snap.elapsed * 26) * snap.force * 9;
  const lineColor = snap.tension > 0.82 ? "#ff5d5d" : snap.tension > 0.58 ? "#ffc93c" : "rgba(255,255,255,0.9)";
  const outcomeBanner = snap.outcome === "win"
    ? (maxTensionRef.current < G6.perfectTensionMax
        ? "SEMPURNA!"
        : mode === "boss" ? "BOS TUMBANG!" : "DAPAT IKANNYA!")
    : snap.outcome === "fail"
      ? (FAIL_TEXT[snap.failReason ?? ""] ?? "Ikan lepas…")
      : null;

  /* Label tombol utama pendek dan tetap satu baris di semua
     keadaan; ukuran tombol tidak berubah (h-[72px] tetap). */
  const holdLabel = !holding ? "TAHAN"
    : snap.phase === "berontak" ? "LEPAS!"
    : "MENARIK\u2026";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-3 py-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Minigame tarik ikan">
      <div className="anim-pop-in relative flex h-full max-h-[660px] w-full max-w-md flex-col ph-sheet rounded-3xl p-3">
        {/* kepala ringkas: nama+rarity, pola satu baris, waktu.
            Detail lain (ukuran, mutasi, hadiah, SEMPURNA,
            instruksi) di popup info tombol i. */}
        <div className="flex shrink-0 items-start justify-between gap-2">
          <div className="min-w-0">
            {(mode !== "real") && (
              <div className="font-game truncate text-[11px] font-bold uppercase tracking-wide text-[#9a6200]">
                {mode === "practice" ? "Latihan tarik ikan"
                  : `Bos zona — Fase ${bossPhase + 1}/${bossPhases?.length ?? 3}: ${bossPhases?.[bossPhase]?.name ?? ""}`}
              </div>
            )}
            <div className="ph-text-sm font-game truncate whitespace-nowrap text-xl font-bold leading-tight">
              {fishName}{" "}
              <span className="text-sm font-semibold" style={{ color: rarityColor }}>{rarityName}</span>
            </div>
            <div className="truncate whitespace-nowrap text-[11px] text-[var(--dim)]">
              Pola <b className="text-[var(--text)]">{pattern.name}</b> • {pattern.desc}
            </div>
          </div>
          <span className="font-game flex shrink-0 items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-sm font-bold" aria-label={`Waktu tarikan ${snap.elapsed.toFixed(1)} detik`}>
            <Timer size={15} /> {snap.elapsed.toFixed(1).replace(".", ",")} dtk
          </span>
        </div>

        {mode === "practice" && (
          <div className="flex gap-1.5 pt-2" role="group" aria-label="Pilih pola perlawanan latihan">
            {REEL_PATTERNS.map((p) => (
              <button key={p.id} type="button" aria-pressed={patternId === p.id}
                aria-label={`Latihan pola ${p.name}`}
                onClick={() => startGame(p.id)}
                className={`font-game flex-1 rounded-full px-2 py-1.5 text-xs font-bold ring-1 ${patternId === p.id ? "ph-nav-active ring-[#ffc93c]" : "bg-black/25 text-[var(--dim)] ring-[var(--border)]"}`}>
                {p.name}
              </button>
            ))}
          </div>
        )}

        {/* adegan tarik-menarik */}
        <div className="relative mt-2 min-h-[140px] flex-1 touch-none overflow-hidden rounded-2xl ring-1 ring-black/30"
          style={{ background: `linear-gradient(180deg, ${sky[0]} 0%, ${sky[1]} 50%, ${water[0]} 50.5%, ${water[1]} 100%)` }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 360 200" preserveAspectRatio="none" aria-hidden="true">
            {/* sampan kayu kecil + layar krem berlogo ikan biru,
                konsep logo yang sama dengan Beranda */}
            <path d="M15 64 L15 140 L2 140 Q5 100 15 64 Z" fill="#fff3d6" stroke="#1b2250" strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="10" cy="106" rx="5" ry="3.4" fill="#1d8ae0" />
            <polygon points="6,106 2,102 2,110" fill="#1d8ae0" />
            <rect x="13" y="58" width="4.5" height="104" rx="2" fill="#8a5a3a" stroke="#1b2250" strokeWidth="1.6" />
            <g stroke="#1b2250" strokeWidth="2" strokeLinejoin="round">
              <path d="M0 156 Q48 148 96 156 L86 178 Q48 188 10 178 Z" fill="#a96f42" />
              <path d="M0 156 Q48 148 96 156 L92 164 Q48 158 4 164 Z" fill="#c98a52" />
            </g>
            <rect x="30" y="154" width="6" height="22" rx="2" fill="#9aa7c4" stroke="#1b2250" strokeWidth="1.6" />
            <rect x="66" y="154" width="6" height="20" rx="2" fill="#9aa7c4" stroke="#1b2250" strokeWidth="1.6" />
            {/* pemancing yang sama persis: rambut cokelat
                berponi, topi biru logo ikan putih, hoodie biru,
                celana gelap, dua lengan memegang joran */}
            <path d="M27 116 Q38 111 49 116 L51 144 L25 144 Z" fill="#1d6fe0" stroke="#1b2250" strokeWidth="2" />
            <rect x="36.5" y="114" width="3" height="28" fill="#eaf4ff" />
            <path d="M28 142 Q44 138 56 146 L54 156 L30 154 Z" fill="#26304d" stroke="#1b2250" strokeWidth="2" />
            <rect x="24" y="100" width="5" height="16" rx="2.5" fill="#6b4028" />
            <circle cx="38" cy="104" r="12" fill="#ffcf9e" stroke="#1b2250" strokeWidth="2" />
            <path d="M26 108 Q27 94 38 93 Q49 94 50 108 L44 100 L39 109 L34 100 L29 108 Z" fill="#6b4028" stroke="#1b2250" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M25 100 Q27 86 38 86 Q49 86 51 100 Z" fill="#1673e6" stroke="#1b2250" strokeWidth="2" strokeLinejoin="round" />
            <rect x="47" y="97" width="15" height="5" rx="2.5" fill="#0f5cc4" stroke="#1b2250" strokeWidth="1.6" />
            <ellipse cx="42" cy="94" rx="4.6" ry="2.9" fill="#ffffff" />
            <polygon points="38,94 34.5,91.5 34.5,96.5" fill="#ffffff" />
            <circle cx="44" cy="93.2" r="0.9" fill="#1673e6" />
            <ellipse cx="43" cy="106" rx="2.2" ry="3" fill="#1450b4" />
            <circle cx="43.8" cy="104.8" r="0.8" fill="#fff" />
            <ellipse cx="34" cy="110" rx="3" ry="2" fill="#ffb59e" />
            <path d="M40 111 q3 2.4 6 0" stroke="#b5632e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M44 120 L56 128" stroke="#1d6fe0" strokeWidth="7" strokeLinecap="round" />
            <path d="M47 122 L52 126" stroke="#eaf4ff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M40 128 L52 134" stroke="#f2b98a" strokeWidth="6" strokeLinecap="round" />
            {/* joran melengkung mengikuti tegangan */}
            <path d={`M48 124 Q ${rodCtrl.x} ${rodCtrl.y} ${rodTip.x} ${rodTip.y}`}
              stroke="#7c4a21" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx={rodTip.x} cy={rodTip.y} r="3.5" fill="#ffc93c" />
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
              <FishShape color={fishColor} size={64 + rarity * 8} flip shape={fishShape}
                mutation={mutationId} speciesId={fishId} animated={!reducedMotion} />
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
            <span className="flex items-center gap-1"><Fish size={14} className="text-[#4cc9f0]" /> Ikan mendekat</span>
            <span>{progressPct}%</span>
          </div>
          <div className="mt-1 h-4 overflow-hidden rounded-full border-2 border-[#12163d] bg-[#12163d]/80" role="progressbar" aria-label="Progress ikan mendekat" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#4cc9f0] to-[#34d399]" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between pt-2 text-xs font-semibold">
            <span>Tegangan senar</span>
            <span style={{ color: tensionColor }}>{tensionLabel} {tensionPct}%</span>
          </div>
          <div className="relative mt-1 h-4 overflow-hidden rounded-full border-2 border-[#12163d] bg-[#12163d]/80" role="progressbar" aria-label="Tegangan senar" aria-valuenow={tensionPct} aria-valuemin={0} aria-valuemax={100}>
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
              ? <span className="truncate">Hadiah bos <b className="text-[#ffc93c]">{bossRewardText}</b> • 3 fase</span>
              : mode === "real"
                ? <span className="truncate">Menang <b className="text-[#ffc93c]">+{winValueText}</b> • Lewati <b>+{skipValueText}</b> • Lepas <b>+{failValueText}</b></span>
                : <span className="truncate">Latihan • tanpa hadiah</span>}
          </p>
          <button type="button" onClick={() => setInfoOpen(!infoOpen)}
            aria-expanded={infoOpen}
            aria-label="Info minigame: pola, hadiah, dan cara main"
            className="ph-panel-soft ph-btn grid h-9 w-9 shrink-0 place-items-center rounded-full">
            <Info size={17} />
          </button>
        </div>
        {infoOpen && (
          <div className="anim-pop-in ph-sheet absolute inset-x-3 bottom-[150px] z-10 max-h-[46%] overflow-y-auto p-3 text-xs leading-relaxed text-[var(--dim)]"
            role="dialog" aria-label="Info minigame tarik ikan">
            <div className="flex items-start justify-between gap-2">
              <p className="font-game text-sm font-bold text-[var(--text)]">Cara main &amp; hadiah</p>
              <button type="button" onClick={() => setInfoOpen(false)}
                aria-label="Tutup info minigame"
                className="ph-panel-soft ph-btn grid h-9 w-9 shrink-0 place-items-center rounded-full">
                <X size={16} />
              </button>
            </div>
            <p className="pt-1">
              Tahan tombol untuk menarik • lepas saat ikan berontak
              supaya senar tidak putus.
            </p>
            <p className="pt-1">
              Pola <b className="text-[var(--text)]">{pattern.name}</b>: {pattern.hint}
            </p>
            {(mutationText || sizeText) && (
              <p className="pt-1">
                {[mutationText, sizeText].filter(Boolean).join(" \u2022 ")}
              </p>
            )}
            {mode === "boss" ? (
              <p className="pt-1">
                Menangkan <b className="text-[#ffc93c]">3 fase</b> berurutan untuk hadiah{" "}
                <b className="text-[#ffc93c]">{bossRewardText}</b>. Gagal atau mundur:
                tanpa kehilangan koin, bos bersembunyi 1 jam. Auto-cast tidak bisa
                menyelesaikan bos.
              </p>
            ) : mode === "real" ? (
              <>
                <p className="pt-1">
                  Menang <b className="text-[#ffc93c]">+{winValueText}</b> ({winMultText}) •
                  Lewati <b>+{skipValueText}</b> ({skipMultText}) •
                  Lepas <b>+{failValueText}</b> sisik ({failMultText})
                </p>
                <p className="pt-1">
                  Menang tanpa tegangan menyentuh zona merah ={" "}
                  <b className="text-[#1d7a16]">SEMPURNA</b>: nilai ×1,12 lagi
                  + peluang mutasi kedua.
                </p>
              </>
            ) : (
              <p className="pt-1">Latihan tanpa hadiah dan tanpa risiko — cuma buat merasakan tiga polanya.</p>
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
                ? `Menang dalam ${practiceResult.duration.toFixed(1).replace(".", ",")} detik!`
                : `${FAIL_TEXT[practiceResult.failReason ?? ""] ?? "Ikan lepas\u2026"} (${practiceResult.duration.toFixed(1).replace(".", ",")} detik)`}
            </p>
            <p className="truncate whitespace-nowrap pb-2 text-xs text-[var(--dim)]">Ketuk pola di atas buat coba lagi, atau tutup latihan.</p>
            <button type="button" onClick={onClose} aria-label="Tutup latihan tarik ikan"
              className="btn-sambal font-game h-14 w-full whitespace-nowrap rounded-full px-6 text-lg font-bold">
              Tutup Latihan
            </button>
          </div>
        ) : (
          <>
            <button
              ref={holdBtnRef}
              type="button"
              aria-label="Tahan untuk menarik ikan, lepas untuk mengulur senar"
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
              aria-label={mode === "practice" ? "Tutup latihan tarik ikan"
                : mode === "boss" ? "Mundur dari bos tanpa hukuman koin"
                : `Lewati minigame, dapat ${skipValueText} koin`}
              className="ph-panel-soft ph-btn font-game mt-2 flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-6 text-sm font-bold">
              <X size={16} className="shrink-0" />
              <span className="truncate whitespace-nowrap">
                {mode === "practice" ? "Tutup latihan"
                  : mode === "boss" ? "Mundur"
                  : `Lewati (+${skipValueText} koin)`}
              </span>
            </button>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
