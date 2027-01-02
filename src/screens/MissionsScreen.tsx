import { useRef, useState } from "react";
import {
  CalendarDays, Check, Gem, Sparkles, Star, Trophy,
} from "lucide-react";
import { ForgottenQuests } from "../components/ForgottenQuests";
import {
  AutomationPanel, PelayaranCard,
} from "../components/SeasonSections";
import { ExpeditionPanel } from "../components/ExpeditionPanel";
import { GH } from "../data/balance";
import { SkillTrees } from "../components/SkillTreeMap";
import { ConfirmDialog, EmptyState, FilterChips } from "../components/Ui";
import { SEASON_STYLES } from "../data/skills";
import { ACHIEVEMENTS, type Achievement } from "../data/achievements";
import { ALL_FISH, fishById } from "../data/gameData";
import {
  achievementDone, achievementMetricValue, biggestRecord, bossWinsTotal,
  claimableAchievements, collectionCount, gearAltOwnedCount, genTotal,
  nextGemTarget, offlineCapSec, offlineRate, prestigeGain,
  prestigeProgress,
} from "../engine/economy";
import { missionProgress } from "../engine/actions";
import { missionTemplateById } from "../data/world";
import type { CarryoverEntry, MissionEntry } from "../engine/types";
import type { SeasonStyleId } from "../engine/types";
import { fmt, fmtFull } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Layar Misi & Musim (dari ikon papan misi HUD, bukan tab
   bawah): isinya dipisah 4 menu tab di dalam popup
   (permintaan Andrian 1 Jan 2027) — Misi Harian (harian,
   kontrak mingguan, tertunda), Pencapaian (achievement +
   statistik), Musim (Pindah Musim, Pelayaran, Ekspedisi,
   Otomatisasi, pohon skill). Klaim Semua tetap di atas
   tab supaya hadiah siap dari tab mana pun sekali ketuk;
   tab yang punya hadiah siap dikasih badge tanda seru.
   Pengaturan & Save terpisah di SettingsScreen (Giliran B). */

function PrestigeCard({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const gain = useGameSelector((s) => prestigeGain(s), 0);
  const runEarned = useGameSelector((s) => s.runEarned, 0);
  const target = useGameSelector((s) => nextGemTarget(s), 0);
  const progress = useGameSelector((s) => prestigeProgress(s), 0);
  const styleNow = useGameSelector((s) => s.seasonStyle, "seimbang" as SeasonStyleId);
  const [confirm, setConfirm] = useState(false);
  const [style, setStyle] = useState<SeasonStyleId>("nelayan");
  return (
    <section className="mt-2 rounded-3xl bg-gradient-to-br from-[#155e75] to-[#312e81] p-4 text-white ring-1 ring-[#4cc9f0]/50">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold text-white"><Star size={20} className="text-[#ffc93c]" /> Season Shift (Prestige Layer 1)</h3>
      <p className="pt-1 text-sm font-bold text-white">
        +4% everything per gem • {SEASON_STYLES.find((x) => x.id === styleNow)?.name} style
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-3">
        <span className="font-game flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 font-bold">
          <Gem size={17} className="text-[#4cc9f0]" /> Gain +{gain} gems
        </span>
        <span className="text-xs text-white/85">{fmt(runEarned, notation)} coins this season</span>
      </div>
      <div className="pt-3">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white/90">
          <span>Next gem</span>
          <span className="whitespace-nowrap">{fmt(runEarned, notation)} / {fmt(target, notation)} coins ({Math.floor(progress * 100)}%)</span>
        </div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/40 ring-1 ring-white/25" role="progressbar"
          aria-label="Progress to the next gem" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.floor(progress * 100)}>
          <div className="h-full rounded-full bg-[#ffc93c] transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <button type="button" disabled={gain < 1} onClick={() => setConfirm(true)}
        aria-label={gain < 1 ? "Season Shift requirements not met yet" : `Season Shift, gain ${gain} gems`}
        className={`font-game mt-3 min-h-11 rounded-full px-5 py-2.5 font-bold ${gain < 1
          ? "cursor-not-allowed bg-white/25 text-white ring-1 ring-white/60"
          : "ph-nav-active"}`}>
        {gain < 1 ? `Need ${fmt(target, notation)} coins this season` : `Season Shift (+${gain} gems)`}
      </button>
      {confirm && gain >= 1 && (
        <ConfirmDialog
          title={`Shift season and gain +${gain} gems?`}
          body={(
            <>
              <p><b className="text-[var(--text)]">Lost:</b> coins, zones, crew,
                upgrades, kitchen &amp; market levels, and active cooking buffs.</p>
              <p className="pt-2"><b className="text-[var(--text)]">Kept:</b> gems,
                pearls, both skill trees, collection, records, gear, pets,
                aquarium, backpack, dishes, market position, bosses, missions, story,
                and statistics.</p>
              <p className="pt-3 font-semibold text-[var(--text)]">Choose the next season style:</p>
              <span className="grid gap-2 pt-2 sm:grid-cols-2" role="group" aria-label="Choose a season style">
                {SEASON_STYLES.map((opt) => (
                  <button key={opt.id} type="button" aria-pressed={style === opt.id}
                    aria-label={`Season style ${opt.name}: ${opt.desc}`}
                    onClick={() => setStyle(opt.id)}
                    className={`min-h-11 rounded-2xl p-2.5 text-left ring-1 ${
                      style === opt.id
                        ? "ph-nav-active ring-[#ffc93c]"
                        : "bg-black/25 text-[var(--text)] ring-[var(--border)]"}`}>
                    <span className="font-game block font-bold">{opt.name}</span>
                    <span className="block text-xs leading-snug opacity-85">{opt.desc}</span>
                  </button>
                ))}
              </span>
              <p className="pt-3">A backup is made first.</p>
            </>
          )}
          confirmLabel="Yes, shift season"
          danger={false}
          onCancel={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); void controller.prestige(style); }}
        />
      )}
    </section>
  );
}

function MissionCard({ achievement, controller }: {
  achievement: Achievement;
  controller: GameController;
}) {
  const claimed = useGameSelector((s) => s.claimed.includes(achievement.id), false);
  const done = useGameSelector((s) => achievementDone(s, achievement), false);
  const progress = useGameSelector(
    (s) => Math.min(achievementMetricValue(s, achievement), achievement.target), 0);
  return (
    <div className={`flex items-center gap-3 ph-panel rounded-3xl p-3 ring-1 ${done && !claimed ? "ring-[#ffc93c]" : "ring-[var(--border)]"} ${claimed ? "opacity-60" : ""}`}>
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${claimed ? "bg-emerald-500/25 text-emerald-300" : "ph-panel-soft text-[#ffc93c]"}`}>
        {claimed ? <Check size={22} /> : <Trophy size={22} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-game block font-bold leading-tight">{achievement.name}</span>
        <span className="block text-xs text-[var(--dim)]">
          {achievement.desc} • +{achievement.gems} gems
          {!claimed && ` • ${fmtFull(Math.floor(progress))}/${fmtFull(achievement.target)}`}
        </span>
      </span>
      {done && !claimed && (
        <button type="button" onClick={() => controller.claim(achievement.id)}
          aria-label={`Claim achievement ${achievement.name}`}
          className="font-game flex shrink-0 items-center gap-1 rounded-full btn-sambal px-3 py-1.5 text-sm font-bold">
          <Gem size={15} /> +{achievement.gems}
        </button>
      )}
    </div>
  );
}


function PeriodMissionCard({ entry, weekly, controller, periodKey }: {
  entry: MissionEntry;
  weekly: boolean;
  controller: GameController;
  /* Kunci periode asal untuk kontrak tertunda. */
  periodKey?: string;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const progressKey = useGameSelector((s) => {
    const prog = missionProgress(s, entry);
    return `${prog.current}|${prog.done ? 1 : 0}`;
  }, "0|0");
  const template = missionTemplateById(entry.templateId);
  if (!template) return null;
  const [current = "0", done = "0"] = progressKey.split("|");
  const name = template.name.replace("{n}", String(entry.target));
  const pct = Math.min(100, (Number(current) / entry.target) * 100);
  return (
    <div className={`ph-panel rounded-3xl p-3 ring-1 ${
      done === "1" && !entry.claimed ? "ring-[#ffc93c]" : "ring-[var(--border)]"
    } ${entry.claimed ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
          entry.claimed ? "bg-emerald-500/25 text-emerald-300" : "ph-panel-soft text-[#4cc9f0]"}`}>
          {entry.claimed ? <Check size={22} /> : <CalendarDays size={22} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-game block font-bold leading-tight">{name}</span>
          <span className="block text-xs text-[var(--dim)]">
            {fmtFull(Math.min(Number(current), entry.target))}/{fmtFull(entry.target)}
            {" "}• +{fmt(entry.rewardCoins, notation)} coins
            {periodKey && ` • carried over ${periodKey}`}
          </span>
        </span>
        {done === "1" && !entry.claimed && (
          <button type="button"
            onClick={() => controller.claimMission(
              weekly, entry.templateId, periodKey)}
            aria-label={`Claim ${periodKey ? "carried-over contract" : weekly ? "weekly contract" : "daily mission"} ${name}`}
            className="font-game shrink-0 rounded-full btn-sambal px-3.5 py-1.5 text-sm font-bold">
            Claim
          </button>
        )}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30" role="progressbar"
        aria-label={`Mission progress: ${name}`} aria-valuenow={Math.floor(pct)}
        aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-[#4cc9f0]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}


/* Klaim semua (89): achievement + harian + mingguan yang siap
   sekaligus; label menunjukkan total hadiahnya. */
function ClaimAllBar({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const key = useGameSelector((s) => {
    const achievements = claimableAchievements(s);
    let periodCount = 0;
    let periodCoins = 0;
    for (const list of [
      s.missions.daily, s.missions.weekly, s.missions.carryover,
    ]) {
      for (const entry of list) {
        if (!entry.claimed && missionProgress(s, entry).done) {
          periodCount += 1;
          periodCoins += entry.rewardCoins;
        }
      }
    }
    return [
      achievements.length,
      achievements.reduce((sum, a) => sum + a.gems, 0),
      periodCount, Math.floor(periodCoins),
    ].join("|");
  }, "0|0|0|0");
  const [achCount = "0", gems = "0", periodCount = "0", coins = "0"] =
    key.split("|");
  const total = Number(achCount) + Number(periodCount);
  if (total === 0) return null;
  const parts: string[] = [];
  if (Number(gems) > 0) parts.push(`+${gems} gems`);
  if (Number(coins) > 0) parts.push(`+${fmt(Number(coins), notation)} coins`);
  return (
    <button type="button" onClick={controller.claimAll}
      aria-label={`Claim all ${total} ready rewards: ${parts.join(" and ")}`}
      className="font-game mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full btn-sambal px-5 py-3 font-bold">
      <Gem size={18} /> Claim All ({total}: {parts.join(" + ")})
    </button>
  );
}

function PeriodMissions({ controller }: { controller: GameController }) {
  const dailyKey = useGameSelector((s) => s.missions.dailyKey, "");
  const weeklyKey = useGameSelector((s) => s.missions.weeklyKey, "");
  const dailyEntries = useGameSelector(
    (s) => JSON.stringify(s.missions.daily), "[]");
  const weeklyEntries = useGameSelector(
    (s) => JSON.stringify(s.missions.weekly), "[]");
  const carryoverEntries = useGameSelector(
    (s) => JSON.stringify(s.missions.carryover), "[]");
  const daily = JSON.parse(dailyEntries) as MissionEntry[];
  const weekly = JSON.parse(weeklyEntries) as MissionEntry[];
  const carryover = JSON.parse(carryoverEntries) as CarryoverEntry[];
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clockText = controller.clockSynced
    ? "" : "Server clock unreachable for now.";
  if (daily.length === 0 && weekly.length === 0 && carryover.length === 0) {
    return (
      <section className="mt-5 ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]">
        <h3 className="font-game flex items-center gap-2 text-lg font-bold">
          <CalendarDays size={19} className="text-[#4cc9f0]" /> Daily Missions & Weekly Contracts
        </h3>
        <p className="pt-1 text-sm font-semibold text-[var(--dim)]">
          Reach Zone 2 first • daily 00:00 • weekly Monday ({tz}) {clockText}
        </p>
      </section>
    );
  }
  return (
    <section className="mt-5" aria-label="Daily missions and weekly contracts">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <CalendarDays size={19} className="text-[#4cc9f0]" /> Daily Missions & Weekly Contracts
      </h3>
      <p className="pb-2 text-xs font-semibold text-[var(--dim)]">
        Daily 00:00 • weekly Monday ({tz}) • carryover max {GH.contracts.carryoverCap} {clockText}
      </p>
      {carryover.length > 0 && (
        <>
          <p className="font-game pb-1.5 text-sm font-bold">
            Carried over • {carryover.length}
          </p>
          <div className="grid gap-2 pb-1 md:grid-cols-2">
            {carryover.map((entry) => (
              <PeriodMissionCard
                key={`${entry.period}-${entry.periodKey}-${entry.templateId}`}
                entry={entry} weekly={entry.period === "weekly"}
                periodKey={entry.periodKey} controller={controller} />
            ))}
          </div>
        </>
      )}
      <p className="font-game pb-1.5 pt-2 text-sm font-bold">Daily • {dailyKey}</p>
      <div className="grid gap-2 md:grid-cols-2">
        {daily.map((entry) => (
          <PeriodMissionCard key={entry.templateId} entry={entry}
            weekly={false} controller={controller} />
        ))}
      </div>
      <p className="font-game pb-1.5 pt-3 text-sm font-bold">
        Weekly • {weeklyKey}
      </p>
      <div className="grid gap-2 md:grid-cols-2">
        {weekly.map((entry) => (
          <PeriodMissionCard key={entry.templateId} entry={entry}
            weekly controller={controller} />
        ))}
      </div>
    </section>
  );
}

type AchievementFilter = "semua" | "siap" | "belum" | "terklaim" | string;
type AchievementSort = "siap" | "hadiah" | "progress";

function MissionsList({ controller }: { controller: GameController }) {
  const [filter, setFilter] = useState<AchievementFilter>("semua");
  const [sort, setSort] = useState<AchievementSort>("siap");
  /* Status + progress persen tiap achievement sebagai satu
     kunci; tick koin hanya mengubahnya saat persen berubah. */
  const statusKey = useGameSelector((s) => ACHIEVEMENTS.map((a) => {
    const claimed = s.claimed.includes(a.id);
    const done = achievementDone(s, a);
    const pct = Math.min(100, Math.floor(
      (achievementMetricValue(s, a) / Math.max(1, a.target)) * 100));
    return `${claimed ? 2 : done ? 0 : 1}:${pct}`;
  }).join("|"), "");
  const claimableCount = useGameSelector((s) => claimableAchievements(s).length, 0);
  const categories = [...new Set(ACHIEVEMENTS.map((a) => a.category ?? "General"))];
  const rows = ACHIEVEMENTS.map((achievement, index) => {
    const [rank = "1", pct = "0"] =
      (statusKey.split("|")[index] ?? "").split(":");
    return { achievement, index, rank: Number(rank), pct: Number(pct) };
  });
  const filtered = rows.filter((r) =>
    filter === "semua" ? true
    : filter === "siap" ? r.rank === 0
    : filter === "belum" ? r.rank === 1
    : filter === "terklaim" ? r.rank === 2
    : (r.achievement.category ?? "General") === filter);
  const sorted = [...filtered].sort((a, b) =>
    sort === "hadiah"
      ? b.achievement.gems - a.achievement.gems || a.rank - b.rank || a.index - b.index
      : sort === "progress"
        ? a.rank - b.rank || b.pct - a.pct || a.index - b.index
        : a.rank - b.rank || a.index - b.index);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pb-2 pt-5">
        <h3 className="font-game flex items-center gap-2 text-lg font-bold">
          <Trophy size={19} className="text-[#ffc93c]" /> Achievements ({ACHIEVEMENTS.length})
          {claimableCount > 0 && <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-white">{claimableCount} ready</span>}
        </h3>
      </div>
      <div className="flex flex-col gap-2 pb-2">
        <FilterChips label="Filter achievements" value={filter} onPick={setFilter}
          options={[
            { value: "semua", text: "All" },
            { value: "siap", text: "Ready to claim" },
            { value: "belum", text: "Not finished" },
            { value: "terklaim", text: "Already claimed" },
            ...categories.map((c) => ({ value: c, text: c })),
          ]} />
        <FilterChips label="Sort achievements" value={sort} onPick={setSort}
          options={[
            { value: "siap", text: "Ready to claim first" },
            { value: "hadiah", text: "Biggest reward" },
            { value: "progress", text: "Closest progress" },
          ]} />
      </div>
      {sorted.length === 0 ? (
        <EmptyState title="No achievements match this filter"
          body="Nothing matches yet."
          actionLabel="Show all achievements"
          onAction={() => setFilter("semua")} />
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {sorted.map((row) => (
            <MissionCard key={row.achievement.id}
              achievement={row.achievement} controller={controller} />
          ))}
        </div>
      )}
    </>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="ph-panel rounded-2xl px-3 py-2 ring-1 ring-[var(--border)]">
      <div className="font-game text-lg font-bold leading-tight">{value}</div>
      <div className="text-[11px] text-[var(--dim)]">{label}</div>
    </div>
  );
}

function StatsGrid() {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const catches = useGameSelector((s) => s.catches, 0);
  const casts = useGameSelector((s) => s.casts, 0);
  const crits = useGameSelector((s) => s.crits, 0);
  const golden = useGameSelector((s) => s.goldenCaught, 0);
  const reelWins = useGameSelector((s) => s.reelWins, 0);
  const reelFails = useGameSelector((s) => s.reelFails, 0);
  const reelSkips = useGameSelector((s) => s.reelSkips, 0);
  const lifetime = useGameSelector((s) => s.lifetimeEarned, 0);
  const prestigeCount = useGameSelector((s) => s.prestigeCount, 0);
  const gens = useGameSelector((s) => genTotal(s), 0);
  const collection = useGameSelector((s) => collectionCount(s), 0);
  const offlinePct = useGameSelector((s) => Math.round(offlineRate(s) * 100), 4);
  const offlineCapH = useGameSelector((s) => Math.round(offlineCapSec(s) / 3600), 12);
  const pearlsTotal = useGameSelector((s) => s.pearlsTotal, 0);
  const pelayaranCount = useGameSelector((s) => s.pelayaranCount, 0);
  const mutations = useGameSelector((s) => s.mutationsCaught, 0);
  const ilahi = useGameSelector((s) => s.ilahiCaught, 0);
  const kosmik = useGameSelector((s) => s.kosmikCaught, 0);
  const perfect = useGameSelector((s) => s.perfectReels, 0);
  const biggestKey = useGameSelector((s) => {
    const b = biggestRecord(s);
    return b ? `${b.fishId}|${b.weightKg}` : "";
  }, "");
  const bossWins = useGameSelector((s) => bossWinsTotal(s), 0);
  const gearAlt = useGameSelector((s) => gearAltOwnedCount(s), 0);
  const eventChoices = useGameSelector((s) => s.eventChoices, 0);
  const dailyClaimed = useGameSelector((s) => s.dailyMissionsClaimed, 0);
  const styleName = useGameSelector(
    (s) => SEASON_STYLES.find((x) => x.id === s.seasonStyle)?.name ?? "Balanced",
    "Balanced");
  return (
    <>
      <h3 className="font-game pb-2 pt-5 text-lg font-bold">Statistics</h3>
      <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-3">
        <StatTile label="Fish caught" value={fmtFull(catches)} />
        <StatTile label="Total casts" value={fmtFull(casts)} />
        <StatTile label="Critical catches" value={fmtFull(crits)} />
        <StatTile label="Golden Fish caught" value={fmtFull(golden)} />
        <StatTile label="Big fish reeled in" value={fmtFull(reelWins)} />
        <StatTile label="Big fish lost / skipped" value={`${fmtFull(reelFails)} / ${fmtFull(reelSkips)}`} />
        <StatTile label="Lifetime coins" value={fmt(lifetime, notation)} />
        <StatTile label="Season Shifts" value={`${prestigeCount}×`} />
        <StatTile label="Crew members" value={fmtFull(gens)} />
        <StatTile label="Fish collection" value={`${collection}/${ALL_FISH.length}`} />
        <StatTile label="Mutated fish" value={fmtFull(mutations)} />
        <StatTile label="✧ Secret / ☀ Divine" value={`${fmtFull(kosmik)} / ${fmtFull(ilahi)}`} />
        <StatTile label="Perfect catches" value={fmtFull(perfect)} />
        <StatTile label="Heaviest record"
          value={biggestKey
            ? `${fishById(biggestKey.split("|")[0] ?? "")?.name ?? "?"} ${Number(biggestKey.split("|")[1]).toFixed(1)} kg`
            : "none yet"} />
        <StatTile label="Offline rate" value={`${offlinePct}% (max ${offlineCapH} hours)`} />
        <StatTile label="Lifetime pearls" value={fmtFull(pearlsTotal)} />
        <StatTile label="Voyages" value={`${pelayaranCount}×`} />
        <StatTile label="Bosses defeated" value={fmtFull(bossWins)} />
        <StatTile label="Alternate gear" value={`${gearAlt}/12`} />
        <StatTile label="Event choices" value={fmtFull(eventChoices)} />
        <StatTile label="Daily missions completed" value={fmtFull(dailyClaimed)} />
        <StatTile label="Season style" value={styleName} />
      </div>
    </>
  );
}

type MisiTab = "harian" | "pencapaian" | "musim" | "forgotten";

const MISI_TABS: readonly {
  id: MisiTab; label: string; Icon: typeof CalendarDays;
}[] = [
  { id: "harian", label: "Daily Missions", Icon: CalendarDays },
  { id: "pencapaian", label: "Achievements", Icon: Trophy },
  { id: "musim", label: "Season", Icon: Star },
  { id: "forgotten", label: "Forgotten", Icon: Sparkles },
];

export function MissionsScreen({ controller }: { controller: GameController }) {
  const [tab, setTab] = useState<MisiTab>("harian");
  const scrollRef = useRef<HTMLDivElement>(null);
  const periodClaimable = useGameSelector((s) =>
    [...s.missions.daily, ...s.missions.weekly, ...s.missions.carryover]
      .filter((e) => !e.claimed && missionProgress(s, e).done).length, 0);
  const achievementClaimable = useGameSelector(
    (s) => claimableAchievements(s).length, 0);
  const badgeFor = (id: MisiTab) =>
    id === "harian" ? periodClaimable
    : id === "pencapaian" ? achievementClaimable : 0;
  const pickTab = (id: MisiTab) => {
    setTab(id);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  /* Tanpa tombol Back (permintaan Andrian 2 Jan 2027):
     tutup popup cukup lewat X. Menu 4 tab DIKUNCI di atas,
     di luar area gulir — bukan sticky di dalam guliran —
     jadi menu tidak pernah bergerak naik menutupi tombol
     X saat isi digulir; yang digulir hanya isi di bawah
     menu. Jarak atas menu cukup di bawah X yang menjorok
     sedikit dari baris judul, jadi tab Forgotten tidak
     tertutup X. */
  return (
    <div className="flex h-full min-h-0 flex-col">
      <h2 className="sr-only">Missions & Season</h2>
      <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pt-2">
        <ClaimAllBar controller={controller} />
        <div className="mt-3 grid grid-cols-4 gap-1.5 pb-2"
          role="group" aria-label="Missions popup menu">
          {MISI_TABS.map(({ id, label, Icon }) => {
            const badge = badgeFor(id);
            return (
              <button key={id} type="button" aria-pressed={tab === id}
                aria-label={`Open the ${label} tab${badge > 0
                  ? `, ${badge} rewards ready to claim` : ""}`}
                onClick={() => pickTab(id)}
                className={`font-game relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-2 text-[11px] font-bold ring-1 ${
                  tab === id
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                <Icon size={19} aria-hidden="true" />
                {label}
                {badge > 0 && (
                  <span aria-hidden="true"
                    className="ph-badge font-game absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">
                    !
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div ref={scrollRef}
        className="ph-panel-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-4">
        <div className="mx-auto max-w-3xl">
        {tab === "harian" && <PeriodMissions controller={controller} />}
        {tab === "pencapaian" && (
          <>
            <MissionsList controller={controller} />
            <StatsGrid />
          </>
        )}
        {tab === "forgotten" && <ForgottenQuests controller={controller} />}
        {tab === "musim" && (
          <>
            <PrestigeCard controller={controller} />
            <ExpeditionPanel controller={controller} />
            <PelayaranCard controller={controller} />
            <AutomationPanel controller={controller} />
            <SkillTrees controller={controller} />
          </>
        )}
        </div>
      </div>
    </div>
  );
}
