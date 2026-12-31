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
    title: "Langkah 1: Lempar umpan",
    body: "Ketuk tombol oranye Lempar Umpan (atau ketuk airnya). Ikan yang naik langsung jadi koin.",
  },
  {
    anchor: "tab-kru",
    title: "Langkah 2: Buka menu Kru",
    body: "Koinmu sudah naik. Di menu Kru ada pembantu otomatis; menu Talenta di sebelahnya berisi upgrade tanpa batas level.",
  },
  {
    anchor: "upgrade-first",
    title: "Langkah 3: Beli yang pertama",
    body: "Beli pembantu atau upgrade pertama yang mampu kamu bayar. Pembantu menghasilkan koin sendiri, juga saat kamu pergi.",
  },
  {
    anchor: "tab-peta",
    title: "Langkah 4: Peta zona",
    body: "16 zona dibuka berurutan dengan koin; ikan makin mahal tiap zona. Tujuan berikutnya selalu tampil di atas layar.",
  },
  {
    anchor: "hud-misi",
    title: "Langkah 5: Misi & musim",
    body: "Ketuk ikon trofi di atas buat misi dan permata, lalu Pindah Musim buat pengali permanen. Ikon gerigi di sebelahnya buat pengaturan & save. Selamat memancing!",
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
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 176px)" }}
      role="dialog" aria-label={`Tutorial: ${current.title}`}>
      <div className="anim-pop-in ph-sheet pointer-events-auto w-full max-w-md rounded-3xl p-4">
        <p className="font-game flex items-center gap-2 font-bold text-[#ffc93c]">
          <GraduationCap size={19} /> {current.title}
          <span className="ml-auto text-xs font-semibold text-[var(--dim)]">
            {step + 1}/{STEPS.length}
          </span>
        </p>
        <p className="pt-1 text-sm leading-relaxed text-white/90">{current.body}</p>
        <div className="flex flex-wrap gap-2 pt-3">
          <button type="button"
            onClick={() => controller.setTutorial(isLast ? 99 : step + 1)}
            aria-label={isLast ? "Selesai tutorial" : "Langkah tutorial berikutnya"}
            className="btn-sambal font-game min-h-11 flex-1 rounded-full px-4 py-2.5 font-bold">
            {isLast ? "Selesai, mulai mancing" : "Berikutnya"}
          </button>
          <button type="button" onClick={() => controller.setTutorial(99)}
            aria-label="Lewati tutorial"
            className="ph-panel-soft ph-btn font-game min-h-11 rounded-full px-4 py-2.5 font-bold text-white">
            Lewati tutorial
          </button>
        </div>
      </div>
    </div>
  );
}
