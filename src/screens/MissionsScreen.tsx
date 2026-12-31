import { useState } from "react";
import {
  ArrowLeft, CalendarDays, Check, Gem, Star, Trophy,
} from "lucide-react";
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

/* Layar Misi & Musim (dari ikon trofi HUD, bukan tab):
   prestige, pohon skill, misi, achievement, statistik.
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
    <section className="mt-2 rounded-3xl bg-gradient-to-br from-[#155e75] to-[#312e81] p-4 ring-1 ring-[#4cc9f0]/50">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold"><Star size={20} className="text-[#ffc93c]" /> Pindah Musim (Prestige Lapis 1)</h3>
      <p className="pt-1 text-sm text-white/80">
        Mulai lagi dari Kolam Desa, tapi dapat permata. Tiap permata yang belum
        dibelanjakan = <b className="text-white">+4% semua penghasilan</b>; permata juga
        bisa dibelanjakan ke pohon skill Musim di bawah. Gaya musim sekarang:{" "}
        <b className="text-white">{SEASON_STYLES.find((x) => x.id === styleNow)?.name}</b>.
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-3">
        <span className="font-game flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 font-bold">
          <Gem size={17} className="text-[#4cc9f0]" /> Dapat +{gain} permata
        </span>
        <span className="text-xs text-white/85">Musim ini sudah hasilkan {fmt(runEarned, notation)} koin</span>
      </div>
      <div className="pt-3">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white/90">
          <span>Progress ke permata berikutnya</span>
          <span className="whitespace-nowrap">{fmt(runEarned, notation)} / {fmt(target, notation)} koin ({Math.floor(progress * 100)}%)</span>
        </div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/40 ring-1 ring-white/25" role="progressbar"
          aria-label="Progress ke permata berikutnya" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.floor(progress * 100)}>
          <div className="h-full rounded-full bg-[#ffc93c] transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <div className="grid gap-2 pt-3 text-xs text-white/85 sm:grid-cols-2">
        <p className="rounded-2xl bg-black/25 p-2.5">
          <b className="text-white">Hilang:</b> koin, zona, pembantu, upgrade, level dapur &amp; pasar (lisensi musiman), dan buff masakan aktif.
        </p>
        <p className="rounded-2xl bg-black/25 p-2.5">
          <b className="text-white">Tetap:</b> permata, mutiara, kedua pohon skill,
          koleksi, rekor, peralatan, pet + levelnya, akuarium + pajangan,
          keranjang, hidangan, posisi pasar, bos, misi, cerita,
          achievement terklaim, statistik, dan pengaturan otomatisasi.
        </p>
      </div>
      <button type="button" disabled={gain < 1} onClick={() => setConfirm(true)}
        aria-label={gain < 1 ? "Pindah Musim belum memenuhi syarat" : `Pindah Musim, dapat ${gain} permata`}
        className={`font-game mt-3 min-h-11 rounded-full px-5 py-2.5 font-bold ${gain < 1
          ? "cursor-not-allowed bg-white/25 text-white ring-1 ring-white/60"
          : "ph-nav-active"}`}>
        {gain < 1 ? `Hasilkan lebih dari ${fmt(target, notation)} koin musim ini dulu` : `Pindah Musim (+${gain} permata)`}
      </button>
      {confirm && gain >= 1 && (
        <ConfirmDialog
          title={`Pindah Musim dan dapat +${gain} permata?`}
          body={(
            <>
              <p><b className="text-[var(--text)]">Hilang:</b> koin, zona, pembantu,
                upgrade, level dapur &amp; pasar, dan buff masakan aktif.</p>
              <p className="pt-2"><b className="text-[var(--text)]">Tetap:</b> permata,
                mutiara, kedua pohon skill, koleksi, rekor, peralatan, pet,
                akuarium, keranjang, hidangan, posisi pasar, bos, misi, cerita,
                dan statistik.</p>
              <p className="pt-3 font-semibold text-[var(--text)]">Pilih gaya musim berikutnya:</p>
              <span className="grid gap-2 pt-2 sm:grid-cols-2" role="group" aria-label="Pilih gaya musim">
                {SEASON_STYLES.map((opt) => (
                  <button key={opt.id} type="button" aria-pressed={style === opt.id}
                    aria-label={`Gaya musim ${opt.name}: ${opt.desc}`}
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
              <p className="pt-3">Cadangan server dibuat dulu sebelum reset.</p>
            </>
          )}
          confirmLabel="Ya, pindah musim"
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
          {achievement.desc} • hadiah {achievement.gems} permata
          {!claimed && ` • progres ${fmtFull(Math.floor(progress))}/${fmtFull(achievement.target)}`}
          {` • ${achievement.category}`}
        </span>
      </span>
      {done && !claimed && (
        <button type="button" onClick={() => controller.claim(achievement.id)}
          aria-label={`Klaim misi ${achievement.name}`}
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
            Progres {fmtFull(Math.min(Number(current), entry.target))}/{fmtFull(entry.target)}
            {" "}• hadiah {fmt(entry.rewardCoins, notation)} koin
            {periodKey && ` • tertunda dari ${periodKey}`}
          </span>
        </span>
        {done === "1" && !entry.claimed && (
          <button type="button"
            onClick={() => controller.claimMission(
              weekly, entry.templateId, periodKey)}
            aria-label={`Klaim ${periodKey ? "kontrak tertunda" : weekly ? "kontrak mingguan" : "misi harian"} ${name}`}
            className="font-game shrink-0 rounded-full btn-sambal px-3.5 py-1.5 text-sm font-bold">
            Klaim
          </button>
        )}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30" role="progressbar"
        aria-label={`Progres misi ${name}`} aria-valuenow={Math.floor(pct)}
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
  if (Number(gems) > 0) parts.push(`+${gems} permata`);
  if (Number(coins) > 0) parts.push(`+${fmt(Number(coins), notation)} koin`);
  return (
    <button type="button" onClick={controller.claimAll}
      aria-label={`Klaim semua ${total} hadiah siap: ${parts.join(" dan ")}`}
      className="font-game mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full btn-sambal px-5 py-3 font-bold">
      <Gem size={18} /> Klaim Semua ({total} hadiah: {parts.join(" + ")})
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
    ? "Periode mengikuti jam server tersinkron, jadi mengganti jam perangkat tidak mereset atau memfarm kontrak."
    : "Jam server belum terjangkau: sementara periode mengikuti jam perangkat, dan tidak akan mundur saat server tersambung lagi.";
  if (daily.length === 0 && weekly.length === 0 && carryover.length === 0) {
    return (
      <section className="mt-5 ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]">
        <h3 className="font-game flex items-center gap-2 text-lg font-bold">
          <CalendarDays size={19} className="text-[#4cc9f0]" /> Misi Harian & Kontrak Mingguan
        </h3>
        <p className="pt-1 text-sm text-[var(--dim)]">
          Terbuka setelah zona 2. Misi harian berganti tengah malam,
          kontrak mingguan berganti Senin ({tz}); tidak ada hukuman
          bolos dan yang belum terklaim tidak hilang. {clockText}
        </p>
      </section>
    );
  }
  return (
    <section className="mt-5" aria-label="Misi harian dan kontrak mingguan">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <CalendarDays size={19} className="text-[#4cc9f0]" /> Misi Harian & Kontrak Mingguan
      </h3>
      <p className="pb-2 text-xs text-[var(--dim)]">
        Harian berganti tengah malam, kontrak mingguan berganti
        Senin ({tz}). Target kontrak menyesuaikan tahapmu dan
        tidak memaksa sistem yang belum terbuka; hadiahnya
        dibatasi supaya tidak merusak ekonomi. Tidak ada hukuman
        bolos: kontrak baru hanya dibuat saat kamu bermain, dan
        yang belum selesai atau belum terklaim saat periode
        berganti pindah ke daftar tertunda di bawah — progres dan
        hadiahnya tetap bisa diselesaikan dan diklaim kapan pun.
        Daftar tertunda menampung {GH.contracts.carryoverCap} yang
        belum selesai; yang sudah selesai tidak pernah dibuang,
        yang belum selesai tertua digantikan bila daftar penuh.
        Progres tidak hilang karena prestige. {clockText}
      </p>
      {carryover.length > 0 && (
        <>
          <p className="font-game pb-1.5 text-sm font-bold">
            Tertunda dari periode lalu • {carryover.length}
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
      <p className="font-game pb-1.5 pt-2 text-sm font-bold">Harian • {dailyKey}</p>
      <div className="grid gap-2 md:grid-cols-2">
        {daily.map((entry) => (
          <PeriodMissionCard key={entry.templateId} entry={entry}
            weekly={false} controller={controller} />
        ))}
      </div>
      <p className="font-game pb-1.5 pt-3 text-sm font-bold">
        Kontrak mingguan • mulai {weeklyKey}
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
  const categories = [...new Set(ACHIEVEMENTS.map((a) => a.category ?? "Umum"))];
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
    : (r.achievement.category ?? "Umum") === filter);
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
          <Trophy size={19} className="text-[#ffc93c]" /> Achievement (60)
          {claimableCount > 0 && <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-white">{claimableCount} bisa diklaim</span>}
        </h3>
      </div>
      <div className="flex flex-col gap-2 pb-2">
        <FilterChips label="Saring achievement" value={filter} onPick={setFilter}
          options={[
            { value: "semua", text: "Semua" },
            { value: "siap", text: "Siap diklaim" },
            { value: "belum", text: "Belum selesai" },
            { value: "terklaim", text: "Sudah diklaim" },
            ...categories.map((c) => ({ value: c, text: c })),
          ]} />
        <FilterChips label="Urutkan achievement" value={sort} onPick={setSort}
          options={[
            { value: "siap", text: "Siap diklaim dulu" },
            { value: "hadiah", text: "Hadiah terbesar" },
            { value: "progress", text: "Progress terdekat" },
          ]} />
      </div>
      {sorted.length === 0 ? (
        <EmptyState title="Tidak ada achievement di saringan ini"
          body={filter === "siap"
            ? "Belum ada yang siap diklaim. Selesaikan misi harian atau tangkap ikan lagi, lalu kembali ke sini."
            : "Belum ada achievement yang cocok dengan saringan ini."}
          actionLabel="Tampilkan semua achievement"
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
    (s) => SEASON_STYLES.find((x) => x.id === s.seasonStyle)?.name ?? "Seimbang",
    "Seimbang");
  return (
    <>
      <h3 className="font-game pb-2 pt-5 text-lg font-bold">Statistik</h3>
      <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-3">
        <StatTile label="Ikan tertangkap" value={fmtFull(catches)} />
        <StatTile label="Total lemparan" value={fmtFull(casts)} />
        <StatTile label="Tangkapan kritis" value={fmtFull(crits)} />
        <StatTile label="Ikan Emas ditangkap" value={fmtFull(golden)} />
        <StatTile label="Ikan besar ditaklukkan" value={fmtFull(reelWins)} />
        <StatTile label="Ikan besar lepas / dilewati" value={`${fmtFull(reelFails)} / ${fmtFull(reelSkips)}`} />
        <StatTile label="Koin seumur hidup" value={fmt(lifetime, notation)} />
        <StatTile label="Pindah musim" value={`${prestigeCount}×`} />
        <StatTile label="Pembantu otomatis" value={fmtFull(gens)} />
        <StatTile label="Koleksi ikan" value={`${collection}/${ALL_FISH.length}`} />
        <StatTile label="Ikan bermutasi" value={fmtFull(mutations)} />
        <StatTile label="☀ Ilahi / ✧ Kosmik" value={`${fmtFull(ilahi)} / ${fmtFull(kosmik)}`} />
        <StatTile label="Tangkapan sempurna" value={fmtFull(perfect)} />
        <StatTile label="Rekor terberat"
          value={biggestKey
            ? `${fishById(biggestKey.split("|")[0] ?? "")?.name ?? "?"} ${Number(biggestKey.split("|")[1]).toFixed(1).replace(".", ",")} kg`
            : "belum ada"} />
        <StatTile label="Offline rate" value={`${offlinePct}% (maks ${offlineCapH} jam)`} />
        <StatTile label="Mutiara seumur hidup" value={fmtFull(pearlsTotal)} />
        <StatTile label="Pelayaran" value={`${pelayaranCount}×`} />
        <StatTile label="Bos dikalahkan" value={fmtFull(bossWins)} />
        <StatTile label="Peralatan alternatif" value={`${gearAlt}/12`} />
        <StatTile label="Event dipilih" value={fmtFull(eventChoices)} />
        <StatTile label="Misi harian selesai" value={fmtFull(dailyClaimed)} />
        <StatTile label="Gaya musim" value={styleName} />
      </div>
      <p className="pt-3 text-xs text-[var(--dim)]">Progres tersimpan otomatis. Tutup game-nya, pembantu tetap bekerja sampai batas offline-mu.</p>
    </>
  );
}

export function MissionsScreen({ controller }: { controller: GameController }) {
  return (
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-2 pt-1">
          <button type="button" onClick={controller.goBack}
            aria-label="Kembali ke tab sebelumnya"
            className="font-game flex min-h-11 items-center gap-1 ph-panel-soft ph-btn rounded-full px-3.5 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
            <ArrowLeft size={16} /> Kembali
          </button>
          <h2 className="sr-only">Misi & Musim</h2>
        </div>
        <ClaimAllBar controller={controller} />
        <PrestigeCard controller={controller} />
        <PeriodMissions controller={controller} />
        <ExpeditionPanel controller={controller} />
        <PelayaranCard controller={controller} />
        <AutomationPanel controller={controller} />
        <SkillTrees controller={controller} />
        <MissionsList controller={controller} />
        <StatsGrid />
      </div>
    </div>
  );
}
