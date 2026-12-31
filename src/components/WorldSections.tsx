import {
  CloudFog, CloudLightning, CloudRain, Coins, Sparkles, Sun, Swords, X,
  type LucideIcon,
} from "lucide-react";
import { G7 } from "../data/balance";
import { zoneById } from "../data/gameData";
import {
  PHASE_INFO, WEATHER_INFO, dailyKeyAt, dayPhaseAt, eventById,
  weatherAt, weatherForecast, type WeatherId,
} from "../data/world";
import { bossStatus } from "../engine/economy";
import { fmt } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Dunia hidup di layar mancing: cuaca + fase jam + ramalan,
   tawaran/buff event keputusan, dan bos zona aktif. Semua
   berlangganan potongan state sempit; jam efektif diperbarui
   controller tiap tick. */

const WEATHER_ICONS: Record<WeatherId, LucideIcon> = {
  cerah: Sun,
  hujan: CloudRain,
  badai: CloudLightning,
  kabut: CloudFog,
  aurora: Sparkles,
};

const WEATHER_SHORT: Record<WeatherId, string> = {
  cerah: "normal, tanpa bonus/hukuman",
  hujan: "Epik+ ×1,25, mutasi +10%, tegangan +5%",
  badai: "mutasi ×1,6, nilai +5%, tegangan +18%",
  kabut: "Epik+ ×1,35, tegangan −5%, Emas jarang",
  aurora: "zona 13+: Epik+ ×1,8, mutasi +30%",
};
const PHASE_SHORT: Record<string, string> = {
  pagi: "Emas +30% sering",
  siang: "nilai +3%",
  senja: "Epik+ ×1,1, mutasi +25%",
  malam: "Epik+ ×1,3, mutasi +10%",
};

const timeText = (ms: number): string =>
  new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export function WeatherStrip() {
  /* Giliran I: kunci per menit — tampilan jam/cuaca/fase hanya
     berubah per menit/periode, bukan tiap tick 100 ms. */
  const minuteBucket = useGameSelector(
    (s) => (s.clockMs ? Math.floor(s.clockMs / 60000) : 0), 0);
  const clockMs = minuteBucket * 60000;
  const zoneId = useGameSelector((s) => s.zoneId, "kolam-desa");
  if (!clockMs) return null;
  const weather = weatherAt(clockMs);
  const phase = dayPhaseAt(clockMs);
  const Icon = WEATHER_ICONS[weather];
  const zoneNumber = zoneById(zoneId) ? undefined : undefined;
  void zoneNumber;
  const forecast = weatherForecast(clockMs, 3);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="mb-2 shrink-0 ph-panel rounded-2xl px-3 py-2 ring-1 ring-[var(--border)]"
      aria-label={`Cuaca ${WEATHER_INFO[weather].name}, ${PHASE_INFO[phase].name}. ${WEATHER_INFO[weather].desc}`}>
      <p className="font-game flex flex-wrap items-center gap-x-2 text-sm font-bold leading-tight">
        <Icon size={17} className="text-[#ffc93c]" />
        {WEATHER_INFO[weather].name} • {PHASE_INFO[phase].name}
        <span className="text-[11px] font-semibold text-[var(--dim)]">
          {timeText(clockMs)} ({tz})
        </span>
      </p>
      <p className="pt-0.5 text-[11px] leading-snug text-[var(--dim)]"
        title={`${WEATHER_INFO[weather].desc} ${PHASE_INFO[phase].desc}`}>
        {WEATHER_SHORT[weather]} • {PHASE_SHORT[phase]}
      </p>
      <p className="pt-0.5 text-[11px] font-semibold leading-snug text-[#4cc9f0]">
        Ramalan: {forecast.map((f) =>
          `${timeText(f.startsAt)} ${WEATHER_INFO[f.weather].name}`).join(" • ")}
      </p>
    </div>
  );
}

export function EventPanel({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const offerId = useGameSelector((s) => s.event.offerId, "");
  const activeId = useGameSelector((s) => s.event.activeId, "");
  const activeChoiceId = useGameSelector((s) => s.event.activeChoiceId, "");
  /* Giliran I: sisa menit event dihitung dari jam asli di dalam
     selector, jadi render ulang hanya saat angka menit berubah
     (kedaluwarsa tetap ditegakkan engine saat memilih). */
  const eventClockKey = useGameSelector((s) => {
    const activeMins = s.event.activeId && s.clockMs < s.event.activeUntil
      ? Math.max(1, Math.ceil((s.event.activeUntil - s.clockMs) / 60000)) : 0;
    const offerMins = s.event.offerId && s.clockMs < s.event.offerExpiresAt
      ? Math.max(1, Math.ceil((s.event.offerExpiresAt - s.clockMs) / 60000)) : 0;
    return `${activeMins}|${offerMins}`;
  }, "0|0");
  const [activeMinsText = "0", offerMinsText = "0"] = eventClockKey.split("|");
  const activeMins = Number(activeMinsText);
  const offerMins = Number(offerMinsText);
  const unlocked = useGameSelector((s) => s.unlockedZoneIds.length, 1);

  if (activeId && activeMins > 0) {
    const def = eventById(activeId);
    const choice = def?.choices.find((c) => c.id === activeChoiceId);
    if (!def || !choice) return null;
    const mins = activeMins;
    return (
      <div className="mb-2 shrink-0 rounded-2xl bg-emerald-500/15 px-3 py-2 ring-1 ring-emerald-400/60"
        aria-label={`Event aktif ${def.name}: ${choice.label}, ${mins} menit lagi`}>
        <p className="font-game text-sm font-bold leading-tight">
          {def.name}: {choice.label}
          <span className="text-emerald-300"> • {mins} menit lagi</span>
        </p>
        <p className="pt-0.5 text-[11px] leading-snug text-[var(--dim)]">{choice.desc}</p>
      </div>
    );
  }

  if (!offerId || offerMins <= 0) {
    if (unlocked < G7.event.unlockZone) return null;
    return null;
  }
  const def = eventById(offerId);
  if (!def) return null;
  const mins = offerMins;
  return (
    <section className="anim-pop-in mb-2 shrink-0 rounded-2xl bg-[#ffc93c]/15 px-3 py-2.5 ring-1 ring-[#ffc93c]/70"
      aria-label={`Event ${def.name}, pilih dalam ${mins} menit`}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-game text-sm font-bold leading-tight">
          Event: {def.name}
          <span className="text-[#ffc93c]"> • pilih dalam {mins} menit</span>
        </p>
        <button type="button" onClick={controller.declineEvent}
          aria-label="Lewati event ini"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/25">
          <X size={16} />
        </button>
      </div>
      <p className="pt-0.5 text-xs leading-snug text-[var(--dim)]">
        {def.desc} Auto-cast tidak memilih sendiri.
      </p>
      <div className="grid gap-2 pt-2 sm:grid-cols-2">
        {def.choices.map((choice) => (
          <button key={choice.id} type="button"
            onClick={() => controller.chooseEvent(choice.id)}
            aria-label={`Pilih ${choice.label}: ${choice.desc}`}
            className="ph-panel rounded-2xl p-2.5 text-left ring-1 ring-[var(--border)] transition active:scale-[0.98]">
            <span className="font-game block text-sm font-bold">{choice.label}</span>
            <span className="block pt-0.5 text-[11px] leading-snug text-[var(--dim)]">
              {choice.desc}
            </span>
            {choice.coinHoursCps ? (
              <span className="flex items-center gap-1 pt-1 text-[11px] font-bold text-[#ffc93c]">
                <Coins size={12} /> koin langsung (dibatasi {fmt(G7.event.coinCapFracLifetime * 100, notation)}% koin seumur hidup)
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}

export function BossCard({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const zone = useGameSelector((s) => zoneById(s.zoneId), zoneById("kolam-desa"));
  const statusKey = useGameSelector((s) => {
    const st = bossStatus(s, s.zoneId, dailyKeyAt(s.clockMs));
    return `${st.canFight ? 1 : 0}|${st.reason}|${st.wins}|${st.reward}|${st.firstWinGems}`;
  }, "");
  const [canFight = "0", reason = "", wins = "0", reward = "0", gems = "0"] =
    statusKey.split("|");
  return (
    <div className="mb-2 flex shrink-0 items-center gap-3 rounded-2xl bg-red-500/10 px-3 py-2 ring-1 ring-red-400/40"
      aria-label={`Bos zona ${zone.boss.name}. ${reason || `Hadiah ${fmt(Number(reward), notation)} koin`}`}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-500/20 text-red-300">
        <Swords size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-game block text-sm font-bold leading-tight">
          Bos: {zone.boss.name}
          {Number(wins) > 0 && (
            <span className="text-[11px] font-semibold text-[var(--dim)]">
              {" "}• menang {wins}×
            </span>
          )}
        </span>
        <span className="block text-[11px] leading-snug text-[var(--dim)]">
          {canFight === "1"
            ? `3 fase • hadiah ${fmt(Number(reward), notation)} koin${Number(gems) > 0 ? ` + ${gems} permata` : ""} • gagal tanpa hukuman`
            : reason}
        </span>
      </span>
      <button type="button" disabled={canFight !== "1"}
        onClick={() => controller.startBoss(zone.id)}
        aria-label={canFight === "1"
          ? `Tantang bos ${zone.boss.name}`
          : `Bos ${zone.boss.name} belum bisa ditantang: ${reason}`}
        className={`font-game shrink-0 rounded-full px-4 py-2 text-sm font-bold ${
          canFight === "1"
            ? "bg-red-500 text-white"
            : "cursor-not-allowed bg-black/25 text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
        Tantang
      </button>
    </div>
  );
}
