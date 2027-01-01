import { useEffect } from "react";
import { GraduationCap } from "lucide-react";
import type { Tab } from "./TabBar";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Onboarding bertahap (86): menyorot satu tombol tiap langkah,
   bisa dilewati kapan pun, tidak mengunci lemparan pertama
   (kartu di atas navigasi, tombol yang disorot tetap bisa
   diketuk), dan tidak muncul lagi sesudah selesai/dilewati.
   Pemain lama hasil migrasi langsung selesai (save.ts). */

type Step = {
  anchor: string;
  title: string;
  body: string;
};

const STEPS: readonly Step[] = [
  {
    anchor: "cast",
    title: "1. Cast",
    body: "Tap Cast! Fish = coins.",
  },
  {
    anchor: "tab-kru",
    title: "2. Crew",
    body: "Open the Crew menu.",
  },
  {
    anchor: "upgrade-first",
    title: "3. Buy",
    body: "Buy the first one.",
  },
  {
    anchor: "tab-peta",
    title: "4. Map",
    body: "16 zones, fish get pricier.",
  },
  {
    anchor: "hud-misi",
    title: "5. Missions",
    body: "Mission icon = gems + Season Shift.",
  },
];

export function Tutorial({ controller, hidden }: {
  controller: GameController;
  hidden: boolean;
}) {
  const step = useGameSelector((s) => s.tutorialStep, 99);
  const casts = useGameSelector((s) => s.casts, 0);
  const bought = useGameSelector(
    (s) => s.generatorsBought +
      Object.values(s.upgrades).reduce((a, b) => a + b, 0), 0);
  const tab: Tab = controller.tab;
  const active = !hidden && step >= 0 && step < STEPS.length;
  const current = active ? STEPS[step] : undefined;

  /* Maju otomatis saat pemain benar-benar melakukan langkahnya. */
  useEffect(() => {
    if (!active) return;
    if (step === 0 && casts >= 1) controller.setTutorial(1);
    else if (step === 1 && (tab === "kru" || tab === "talenta")) controller.setTutorial(2);
    else if (step === 2 && bought >= 1) controller.setTutorial(3);
    else if (step === 3 && tab === "peta") controller.setTutorial(4);
  }, [active, step, casts, bought, tab, controller]);

  /* Sorot tombol langkah ini; bersihkan sorotan langkah lama. */
  useEffect(() => {
    if (!current) return;
    const el = document.querySelector<HTMLElement>(
      `[data-tutorial="${current.anchor}"]`);
    if (!el) return;
    el.classList.add("tutorial-highlight");
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return () => el.classList.remove("tutorial-highlight");
  }, [current, tab]);

  if (!current) return null;
  const isLast = step === STEPS.length - 1;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 box-border flex w-full max-w-[100dvw] justify-center overflow-x-clip px-3"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 176px)" }}
      role="dialog" aria-label={`Tutorial: ${current.title}`}>
      {/* Lebar kartu dikunci ke viewport HP (bukan max-w saja)
          dan animasinya fade, bukan pop membesar: kartu tidak
          brojol keluar layar / teks tidak kepotong kiri. */}
      <div className="anim-fade-in ph-sheet pointer-events-auto box-border w-full min-w-0 max-w-[min(28rem,calc(100dvw-1.5rem))] break-words rounded-3xl p-4">
        <p className="font-game flex min-w-0 items-center gap-2 font-bold text-[#ffc93c]">
          <GraduationCap size={19} className="shrink-0" />
          <span className="min-w-0">{current.title}</span>
          <span className="ml-auto shrink-0 text-xs font-semibold text-[var(--dim)]">
            {step + 1}/{STEPS.length}
          </span>
        </p>
        <p className="break-words pt-1 text-sm leading-relaxed text-white/90">{current.body}</p>
        <div className="flex min-w-0 flex-wrap gap-2 pt-3">
          <button type="button"
            onClick={() => controller.setTutorial(isLast ? 99 : step + 1)}
            aria-label={isLast ? "Finish tutorial" : "Next tutorial step"}
            className="btn-sambal font-game min-h-11 min-w-0 flex-1 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight">
            {isLast ? "Done" : "Next"}
          </button>
          <button type="button" onClick={() => controller.setTutorial(99)}
            aria-label="Skip tutorial"
            className="ph-panel-soft ph-btn font-game min-h-11 min-w-0 flex-1 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight text-white">
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}
