import { useEffect, useRef, useState } from "react";
import {
  Anchor, BookOpen, Check, ChevronRight,
  CircleHelp, List, Map as MapIcon, PawPrint, Settings,
  Sparkles, Swords, Target, Trophy, Users, Wrench, X,
  type LucideIcon,
} from "lucide-react";
import type { GameController } from "../hooks/useGameController";
import { PopupCard } from "./PopupCard";

/* ============================================================
   Guides (permintaan Andrian 2 Jan 2027): menu tersendiri
   yang bisa dibuka lagi kapan pun, isinya daftar
   bagian/topik supaya pemain langsung loncat ke bagian
   yang ia mau tanpa mengulang dari awal. Guides
   interaktif, bukan cuma Next/Skip: langkah yang menyuruh
   membuka menu tertentu meng-outline/highlight tombol
   aslinya (navbar bawah / HUD / adegan) dengan outline
   kuning saja (tanpa panah/label penunjuk, permintaan
   Andrian 2 Jan 2027), dan pemain menekan tombol aslinya
   untuk lanjut — fungsi guides menunjukkan tempat tombol
   dan gunanya, bukan menyuruh pemain mencari sendiri.
   Next hanya cadangan kecil (mis. tombol masih terkunci),
   plus Topics untuk balik ke daftar dan X untuk tutup.
   Topik Getting Started juga jadi tutorial pemain baru:
   langkahnya tersinkron ke tutorialStep save (0..4,
   selesai/ditutup = 99), pemain lama tidak dipaksa.
   ============================================================ */

export type GuideStep = {
  anchor?: string;
  title: string;
  body: string;
  /* Nama tombol asli yang harus ditekan untuk lanjut. */
  actionLabel?: string;
  /* Tab yang terbuka sesudah tombol ditekan: bila panel/
     popup itu sudah terbuka saat langkah mulai, pemain
     tidak disuruh menekannya lagi (menekan = menutup). */
  expectTab?: string;
};

export type GuideTopic = {
  id: string;
  title: string;
  desc: string;
  Icon: LucideIcon;
  steps: readonly GuideStep[];
};

const menuStep = (
  anchor: string, name: string, where: string, purpose: string,
  expectTab: string,
): GuideStep => ({
  anchor,
  title: name,
  body: `${name} is ${where}. ${purpose} Tap the highlighted ${name} button to open it.`,
  actionLabel: name,
  expectTab,
});

export const GUIDE_TOPICS: readonly GuideTopic[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    desc: "Cast, Crew, first buy, Map, Missions",
    Icon: CircleHelp,
    steps: [
      {
        anchor: "cast", title: "Cast",
        body: "CAST is the big orange button above the menu. Tap the highlighted CAST button to throw your bait — every fish you catch becomes coins.",
        actionLabel: "CAST",
      },
      menuStep("tab-kru", "Crew", "in the bottom menu, middle button",
        "Crew helpers catch fish and earn coins automatically, even while you upgrade.", "kru"),
      {
        anchor: "upgrade-first", title: "Buy your first Crew",
        body: "This highlighted card is the first Crew you can hire. Tap its green Buy button — from then on it earns coins every second on its own.",
        actionLabel: "Buy",
      },
      menuStep("tab-peta", "Map", "the location banner at the top-left",
        "There are 16 zones; deeper zones hold pricier, rarer fish.", "peta"),
      {
        anchor: "hud-misi", title: "Mission",
        body: "Mission is in the top bar, first small button. Close the Map with its red X first, then tap the highlighted Mission button — missions pay gems and unlock the Season Shift.",
        actionLabel: "Mission",
        expectTab: "misi",
      },
    ],
  },
  {
    id: "cast-reel",
    title: "Cast & Reel",
    desc: "Throwing bait and the reel minigame",
    Icon: Target,
    steps: [
      {
        anchor: "cast", title: "Cast",
        body: "CAST is the big orange button above the menu. Tap the highlighted CAST button to throw; tap the water itself works too.",
        actionLabel: "CAST",
      },
      {
        anchor: "bait", title: "Bait",
        body: "Your active bait sits in this chip above CAST. Tap the highlighted bait chip to change bait or practice the reel minigame — when a fish bites, hold to reel it in without snapping the line.",
        actionLabel: "Bait",
      },
    ],
  },
  {
    id: "rod",
    title: "Rod",
    desc: "Buy and equip fishing rods",
    Icon: Sparkles,
    steps: [
      menuStep("tab-joran", "Rod", "in the bottom menu, far left",
        "Better rods catch rarer fish and make the reel minigame easier; the rod you equip is the one in your angler's hands.", "joran"),
      {
        title: "Inside Rod",
        body: "Each rod card shows its price and bonuses. Buy a rod once, then tap Equip to hold it. Tap the active Rod button again to close the panel and return home.",
      },
    ],
  },
  {
    id: "item",
    title: "Item",
    desc: "Reel, Line, Special Bait, Hook, Boat",
    Icon: Wrench,
    steps: [
      menuStep("tab-item", "Item", "in the bottom menu, second from the left",
        "Gear besides the rod: Reel, Line, Special Bait, Hook and Boat, each with its own bonus.", "item"),
      {
        title: "Inside Item",
        body: "Use the Reel / Line / Special Bait / Hook / Boat submenu at the top of the panel, then buy and equip gear the same way as rods.",
      },
    ],
  },
  {
    id: "crew",
    title: "Crew",
    desc: "Helpers that earn coins automatically",
    Icon: Users,
    steps: [
      menuStep("tab-kru", "Crew", "in the bottom menu, middle button",
        "Crew helpers earn coins every second automatically; buying more of the same helper stacks its income.", "kru"),
      {
        anchor: "upgrade-first", title: "Hiring Crew",
        body: "This highlighted card is the next Crew you can hire. Tap its green Buy button to hire, and use the ×1 / ×10 / ×100 / Max switch above the list to buy in bulk.",
        actionLabel: "Buy",
      },
    ],
  },
  {
    id: "talent",
    title: "Talent",
    desc: "Permanent level-up upgrades",
    Icon: Trophy,
    steps: [
      menuStep("tab-talenta", "Talent", "in the bottom menu, second from the right",
        "Talents are permanent upgrades that level up, boosting coin value, luck, idle income and more.", "talenta"),
      {
        title: "Inside Talent",
        body: "Each talent card shows its level and next bonus. Crew and Talent each keep their own ×1 / ×10 / ×100 / Max switch, so changing one never changes the other. The red ! badge follows that menu's own selected amount: if nothing is affordable at that amount, the badge disappears.",
      },
    ],
  },
  {
    id: "dock",
    title: "Dock",
    desc: "Backpack, Aquarium, Cook, Market",
    Icon: Anchor,
    steps: [
      menuStep("tab-dermaga", "Dock", "in the bottom menu, far right",
        "The Dock holds your Backpack, Aquarium, cooking and the Market. It unlocks as you reach deeper zones — a lock badge means keep fishing first.", "dermaga"),
      {
        title: "Inside Dock",
        body: "Sell fish from the Backpack, display your best catches in the Aquarium for bonuses, cook dishes for buffs, and trade at the Market.",
      },
    ],
  },
  {
    id: "map-zones",
    title: "Map & Zones",
    desc: "16 zones, pricier fish deeper down",
    Icon: MapIcon,
    steps: [
      menuStep("tab-peta", "Map", "the location banner at the top-left",
        "The banner shows your current zone; tapping it opens the Map of all 16 zones.", "peta"),
      {
        title: "Choosing a zone",
        body: "Each zone card shows its fish and unlock price. Deeper zones pay far more per fish but their rare fish fight harder on the reel. Close the Map with the red X.",
      },
    ],
  },
  {
    id: "missions-season",
    title: "Missions & Season",
    desc: "Daily missions, gems, Season Shift",
    Icon: BookOpen,
    steps: [
      menuStep("hud-misi", "Mission", "in the top bar, first small button",
        "Daily, weekly and carryover missions pay coins and gems; the red ! means a reward is ready to claim.", "misi"),
      {
        title: "Season Shift",
        body: "Inside Missions you also find Achievements and the Season Shift — resetting the season for permanent multipliers once you have pushed far enough.",
      },
    ],
  },
  {
    id: "skill",
    title: "Skill",
    desc: "Season Skills and Voyage Skills",
    Icon: Sparkles,
    steps: [
      menuStep("hud-skill", "Skill", "in the top bar, second small button",
        "Skills are powerful one-time choices bought with season and voyage points.", "skill"),
      {
        title: "Taking a skill",
        body: "Available skills glow in the tree; tap one to see its effect and take it. The red ! on the Skill button means a skill is ready now.",
      },
    ],
  },
  {
    id: "boss-event",
    title: "Boss & Event",
    desc: "Zone bosses and timed events",
    Icon: Swords,
    steps: [
      {
        anchor: "hud-boss", title: "Boss",
        body: "Boss is in the top bar, third small button. Every zone has a boss fish; tap the highlighted Boss button to see it and challenge it in a multi-phase reel fight for a big coin reward.",
        actionLabel: "Boss",
      },
      {
        anchor: "hud-event", title: "Event",
        body: "Event is in the top bar, far right. Close the Boss popup first, then tap the highlighted Event button — events offer timed choices and bonuses when they appear.",
        actionLabel: "Event",
      },
    ],
  },
  {
    id: "collection-pet",
    title: "Collection & Pet",
    desc: "Fish Index and your companion pet",
    Icon: PawPrint,
    steps: [
      {
        anchor: "tab-koleksi", title: "Fish Collection",
        body: "The book button on the left edge opens the Fish Index: every fish you have caught, its rarity, odds and records. Tap the highlighted book button to open it.",
        actionLabel: "Collection",
        expectTab: "koleksi",
      },
      {
        anchor: "pet", title: "Pet",
        body: "The paw button above the book opens your Pet. Close the Collection first, then tap the highlighted paw button — an adopted pet sits on your boat and boosts your income.",
        actionLabel: "Pet",
        expectTab: "pet",
      },
    ],
  },
  {
    id: "settings-guides",
    title: "Settings & Guides",
    desc: "Sound, save, and reopening Guides",
    Icon: Settings,
    steps: [
      {
        anchor: "settings", title: "Settings",
        body: "The gear at the top-right opens Settings: sound, effects, save backup, redeem codes — and the Guides menu, so you can reopen any topic here whenever you like.",
        actionLabel: "Settings",
        expectTab: "pengaturan",
      },
      {
        anchor: "guides", title: "Guides button",
        body: "The question-mark button on the left edge opens this Guides menu directly from home. Close Settings first, then tap the highlighted question-mark button any time you want a refresher.",
        actionLabel: "Guides",
      },
    ],
  },
];

export function guideTopicById(id: string): GuideTopic {
  return GUIDE_TOPICS.find((t) => t.id === id) ?? GUIDE_TOPICS[0]!;
}

/* Daftar topik Guides: menu tersendiri, dibuka dari ikon
   tanda tanya di tepi kiri Beranda atau dari Settings. */
export function GuidesMenu({ onPick, onClose }: {
  onPick: (topicId: string) => void;
  onClose: () => void;
}) {
  return (
    <PopupCard title="Guides" onClose={onClose} scroll>
      <p className="pb-3 text-sm leading-relaxed text-[var(--dim)]">
        Pick a topic and the guide will point at the real
        button on screen — tap that button to move on.
      </p>
      <div className="flex flex-col gap-2">
        {GUIDE_TOPICS.map((topic) => (
          <button key={topic.id} type="button"
            onClick={() => onPick(topic.id)}
            aria-label={`Open guide: ${topic.title}. ${topic.desc}. ${topic.steps.length} steps.`}
            className="ph-panel-soft ph-btn flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff3d6] text-[#9a6200]">
              <topic.Icon size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-game block truncate text-base font-bold leading-tight">
                {topic.title}
              </span>
              <span className="block text-xs leading-snug text-[var(--dim)]">
                {topic.desc}
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-[var(--dim)]">
              {topic.steps.length} steps
            </span>
            <ChevronRight size={18} aria-hidden="true"
              className="shrink-0 text-[var(--dim)]" />
          </button>
        ))}
      </div>
    </PopupCard>
  );
}

type AnchorRect = {
  x: number; y: number; w: number; h: number; locked: boolean;
};

export function GuideRunner({ controller, topic, step, hidden,
  onStep, onClose, onTopics }: {
  controller: GameController;
  topic: GuideTopic;
  step: number;
  hidden: boolean;
  onStep: (step: number) => void;
  onClose: () => void;
  onTopics: () => void;
}) {
  const done = step >= topic.steps.length;
  const current = done ? undefined : topic.steps[step];
  const [rect, setRect] = useState<AnchorRect | null>(null);
  const startTabRef = useRef(controller.tab);
  const advancedRef = useRef(false);

  /* Tab saat langkah mulai: bila panel/popup tujuan sudah
     terbuka, tombol aslinya tidak disuruh ditekan lagi. */
  useEffect(() => {
    startTabRef.current = controller.tab;
    advancedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id, step]);

  const advance = () => {
    if (advancedRef.current) return;
    advancedRef.current = true;
    onStep(step + 1);
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  const alreadyOpen = !!current?.expectTab &&
    startTabRef.current === current.expectTab;
  const wantsPress = !!current?.anchor && !!current.actionLabel && !alreadyOpen;

  /* Outline kuning di tombol asli saja, tanpa panah/
     label penunjuk. Menekan tombol asli yang
     di-outline = lanjut, kecuali tombolnya masih
     terkunci. */
  useEffect(() => {
    if (hidden || !current?.anchor) {
      setRect(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(
      `[data-guide="${current.anchor}"], [data-tutorial="${current.anchor}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    el.classList.add("guide-highlight");
    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect({
        x: r.left, y: r.top, w: r.width, h: r.height,
        locked: el.getAttribute("aria-disabled") === "true",
      });
    };
    measure();
    const id = window.setInterval(measure, 300);
    window.addEventListener("resize", measure);
    let timer = 0;
    const onClick = () => {
      if (el.getAttribute("aria-disabled") === "true") return;
      if (!wantsPress) return;
      /* Beri waktu panel/popup tujuan membuka dulu. */
      timer = window.setTimeout(() => advanceRef.current(), 420);
    };
    el.addEventListener("click", onClick);
    return () => {
      el.classList.remove("guide-highlight");
      window.clearInterval(id);
      window.removeEventListener("resize", measure);
      el.removeEventListener("click", onClick);
      window.clearTimeout(timer);
    };
  }, [current, hidden, wantsPress]);

  if (hidden) return null;

  return (
    <>
      {/* Kartu guide tidak pernah melewati bawah layar HP:
          tinggi maks sisa viewport di bawah offset atasnya,
          header + tombol terkunci, teks digulir di tengah. */}
      <div className="pointer-events-none fixed inset-x-0 z-[84] box-border flex w-full max-w-[100dvw] justify-center overflow-x-clip px-3"
        style={{
          top: "calc(env(safe-area-inset-top, 0px) + 176px)",
          maxHeight: "calc(100dvh - env(safe-area-inset-top, 0px) - 176px - var(--ph-popup-margin-bottom))",
        }}
        role="dialog"
        aria-label={done
          ? `Guide ${topic.title} done`
          : `Guide ${topic.title}: ${current?.title}`}>
        <div className="anim-fade-in ph-sheet pointer-events-auto box-border flex max-h-full w-full min-w-0 max-w-[min(28rem,calc(100dvw-1.5rem))] flex-col overflow-hidden break-words rounded-3xl p-4">
          <p className="font-game flex min-w-0 shrink-0 items-center gap-2 font-bold text-[#ffc93c]">
            <CircleHelp size={19} strokeWidth={2.4} className="shrink-0" />
            <span className="min-w-0 truncate">
              {done ? `${topic.title} — done` : current?.title}
            </span>
            <span className="ml-auto shrink-0 text-xs font-semibold text-[var(--dim)]">
              {done ? topic.steps.length : step + 1}/{topic.steps.length}
            </span>
            <button type="button" onClick={onClose}
              aria-label="Close guide"
              className="ph-panel-soft ph-btn grid h-10 w-10 shrink-0 place-items-center rounded-full">
              <X size={16} aria-hidden="true" />
            </button>
          </p>
          <p className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain break-words pt-1 text-sm leading-relaxed text-white/90">
            {done
              ? `That's the ${topic.title} guide. Reopen Guides any time from the question-mark button on the left edge or in Settings.`
              : current?.body}
            {!done && alreadyOpen && (
              <> It is already open, so tap Next to continue.</>
            )}
            {!done && rect?.locked && wantsPress && (
              <> It is still locked — tap it to see what unlocks it, or use Next anyway.</>
            )}
          </p>
          <div className="flex min-w-0 shrink-0 flex-wrap gap-2 pt-3">
            <button type="button" onClick={onTopics}
              aria-label="Back to the Guides topic list"
              className="ph-panel-soft ph-btn font-game flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight text-white">
              <List size={17} aria-hidden="true" />
              Topics
            </button>
            {done ? (
              <button type="button" onClick={onClose}
                aria-label="Finish guide and close"
                className="btn-sambal font-game flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight">
                <Check size={17} aria-hidden="true" />
                Done
              </button>
            ) : wantsPress && !rect?.locked ? (
              <button type="button" onClick={advance}
                aria-label={`Next guide step without pressing ${current?.actionLabel}`}
                className="ph-panel-soft ph-btn font-game min-h-11 min-w-0 flex-1 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight text-white">
                Next anyway
              </button>
            ) : (
              <button type="button" onClick={advance}
                aria-label={step === topic.steps.length - 1
                  ? "Finish guide" : "Next guide step"}
                className="btn-sambal font-game min-h-11 min-w-0 flex-1 whitespace-normal rounded-full px-4 py-2.5 font-bold leading-tight">
                {step === topic.steps.length - 1 ? "Finish" : "Next"}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
