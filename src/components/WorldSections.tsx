import {
  CloudFog, CloudLightning, CloudRain, Coins, Gem, MapPin, Sparkles,
  Sun, Swords, Timer, Trophy, X, type LucideIcon,
} from "lucide-react";
import { G7 } from "../data/balance";
import { multBuff, shortBuff } from "../data/shortBuff";
import { zoneById } from "../data/gameData";
import {
  PHASE_INFO, WEATHER_INFO, dailyKeyAt, dayPhaseAt, eventById,
  weatherAt, weatherForecast, type WeatherId,
} from "../data/world";
import { bossStatus } from "../engine/economy";
import { FishShape } from "./FishShape";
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

/* Buff singkat diturunkan dari angka balance, minus
   tradeoff tetap tampil. Desc panjang hanya di aria. */
function weatherBuff(weather: WeatherId): string {
  const e = G7.weather.effects[weather];
  const parts: string[] = [];
  if (e.rareWeight !== 1) parts.push(multBuff(e.rareWeight, "luck"));
  if (e.mutation !== 1) parts.push(multBuff(e.mutation, "mutation"));
  if (e.tension !== 1) parts.push(multBuff(e.tension, "tension"));
  if (e.golden !== 1) parts.push(multBuff(e.golden, "golden"));
  if (e.value !== 1) parts.push(multBuff(e.value, "value"));
  const body = parts.length ? parts.join(" • ") : "balanced";
  return weather === "aurora" ? `Zone 13+: ${body}` : body;
}
function phaseBuff(phase: keyof typeof G7.weather.phases): string {
  const e = G7.weather.phases[phase];
  const parts: string[] = [];
  if (e.rareWeight !== 1) parts.push(multBuff(e.rareWeight, "luck"));
  if (e.mutation !== 1) parts.push(multBuff(e.mutation, "mutation"));
  if (e.golden !== 1) parts.push(multBuff(e.golden, "golden"));
  if (e.value !== 1) parts.push(multBuff(e.value, "value"));
  return parts.length ? parts.join(" • ") : "balanced";
}
function choiceBuff(choice: {
  mods: Parameters<typeof shortBuff>[0];
  coinHoursCps?: number; travelRandom?: boolean;
}): string {
  const parts: string[] = [];
  const mods = shortBuff(choice.mods);
  if (mods !== "balanced") parts.push(mods);
  if (choice.travelRandom) parts.push("travel to a random zone");
  if (choice.coinHoursCps) parts.push("+instant coins");
  if (mods !== "balanced") parts.push("15 min");
  return parts.length ? parts.join(" • ") : "balanced";
}

const timeText = (ms: number): string =>
  new Date(ms).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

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
      aria-label={`Weather: ${WEATHER_INFO[weather].name}, ${PHASE_INFO[phase].name}. ${WEATHER_INFO[weather].desc}`}>
      <p className="font-game flex flex-wrap items-center gap-x-2 text-sm font-bold leading-tight">
        <Icon size={17} className="text-[#ffc93c]" />
        {WEATHER_INFO[weather].name} • {PHASE_INFO[phase].name}
        <span className="text-[11px] font-semibold text-[var(--dim)]">
          {timeText(clockMs)} ({tz})
        </span>
      </p>
      <p className="pt-0.5 text-[11px] leading-snug text-[var(--dim)]"
        title={`${WEATHER_INFO[weather].desc} ${PHASE_INFO[phase].desc}`}>
        {weatherBuff(weather)} • {phaseBuff(phase)}
      </p>
      <p className="pt-0.5 text-[11px] font-semibold leading-snug text-[#4cc9f0]">
        {forecast.map((f) =>
          `${timeText(f.startsAt)} ${WEATHER_INFO[f.weather].name}`).join(" • ")}
      </p>
    </div>
  );
}

export function EventPanel({ controller }: { controller: GameController }) {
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
        aria-label={`Active event ${def.name}: ${choice.label}, ${mins} min left`}>
        <p className="font-game text-sm font-bold leading-tight">
          {def.name}: {choice.label}
          <span className="text-emerald-300"> • {mins} min left</span>
        </p>
        <p className="pt-0.5 text-[12px] font-bold leading-snug text-[#1d7a16]">{choiceBuff(choice)}</p>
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
      aria-label={`Event ${def.name}, choose within ${mins} min`}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-game text-sm font-bold leading-tight">
          Event: {def.name}
          <span className="text-[#ffc93c]"> • choose within {mins} min</span>
        </p>
        <button type="button" onClick={controller.declineEvent}
          aria-label="Skip this event"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/25">
          <X size={16} />
        </button>
      </div>
      <div className="grid gap-2 pt-2 sm:grid-cols-2">
        {def.choices.map((choice) => (
          <button key={choice.id} type="button"
            onClick={() => controller.chooseEvent(choice.id)}
            aria-label={`Choose ${choice.label}: ${choice.desc}`}
            className="ph-panel rounded-2xl p-2.5 text-left ring-1 ring-[var(--border)] transition active:scale-[0.98]">
            <span className="font-game block text-sm font-bold">{choice.label}</span>
            <span className="block pt-0.5 text-[12px] font-bold leading-snug text-[#1d7a16]">
              {choiceBuff(choice)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* Popup Bos (dibenerin 1 Jan 2027): arena warna zona dengan
   ikan bosnya besar di tengah, nama + zona jelas, hadiah
   sebagai chip singkat, alasan terkunci tampil utuh, dan
   tombol Tantang lebar penuh di bawah — bukan lagi kartu
   sempit teks bertumpuk dengan tombol melayang di kanan. */
export function BossCard({ controller, onStarted }: {
  controller: GameController;
  /* Dipanggil sesudah Challenge berhasil memulai minigame:
     popup Bos langsung hilang, masuk popup minigame. */
  onStarted?: () => void;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const zone = useGameSelector((s) => zoneById(s.zoneId), zoneById("kolam-desa"));
  const statusKey = useGameSelector((s) => {
    const st = bossStatus(s, s.zoneId, dailyKeyAt(s.clockMs));
    return `${st.canFight ? 1 : 0}|${st.reason}|${st.wins}|${st.reward}|${st.firstWinGems}`;
  }, "");
  const [canFight = "0", reason = "", winsText = "0", rewardText = "0", gemsText = "0"] =
    statusKey.split("|");
  const wins = Number(winsText);
  const reward = Number(rewardText);
  const gems = Number(gemsText);
  const ready = canFight === "1";
  return (
    <div className="overflow-hidden rounded-[28px] border-2 border-[#7ea6e8] bg-gradient-to-b from-[#fffdf4] to-[#ffefcf] shadow-[0_5px_0_rgba(70,83,138,0.45)]"
      aria-label={`Zone boss ${zone.boss.name}. ${zone.boss.desc} ${ready
        ? `Reward: ${fmt(reward, notation)} coins${gems > 0 ? ` and ${gems} gems` : ""}.`
        : reason}`}>
      {/* Arena bos: langit ke air zona ini, sinar cahaya,
          gelembung, bos besar berpendar di atas bayangan,
          nama zona di pita biru. */}
      <div className="relative flex flex-col items-center overflow-hidden px-4 pb-3.5 pt-5"
        style={{
          background: `linear-gradient(180deg, ${zone.sky[0]} 0%, ${zone.water[0]} 58%, ${zone.water[1]} 100%)`,
        }}>
        <span aria-hidden="true"
          className="absolute inset-0 opacity-25 [background:repeating-linear-gradient(105deg,transparent_0_26px,rgba(255,255,255,0.5)_26px_38px,transparent_38px_72px)]" />
        <span aria-hidden="true"
          className="absolute left-1/2 top-[46%] h-32 w-52 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-white/35 blur-lg" />
        {["left-[12%] top-[22%] h-2.5 w-2.5", "left-[20%] top-[58%] h-2 w-2",
          "right-[14%] top-[30%] h-3 w-3", "right-[24%] top-[64%] h-2 w-2",
          "left-[38%] top-[14%] h-1.5 w-1.5"].map((pos) => (
          <span key={pos} aria-hidden="true"
            className={`absolute rounded-full border border-white/70 bg-white/25 ${pos}`} />
        ))}
        <span className="relative drop-shadow-[0_10px_14px_rgba(9,11,38,0.45)]">
          <FishShape color={zone.boss.color} size={150}
            shape={zone.boss.shape} speciesId={`bos-${zone.id}`} animated />
        </span>
        <span aria-hidden="true"
          className="relative -mt-3 h-3.5 w-36 rounded-[50%] bg-[#0b1038]/35 blur-[3px]" />
        <span className="font-game relative mt-2 flex items-center gap-1 bg-gradient-to-b from-[#4cc9f0] via-[#2f7fe0] to-[#1d5fc4] px-4 py-1 text-[12px] font-bold text-white shadow-[0_2px_5px_rgba(9,11,38,0.5)] [clip-path:polygon(0_0,100%_0,calc(100%-8px)_50%,100%_100%,0_100%,8px_50%)] [text-shadow:0_1px_2px_rgba(9,11,38,0.85)]">
          <MapPin size={12} aria-hidden="true" />
          {zone.name}
        </span>
      </div>
      <div className="px-4 pb-4 pt-3">
        <p className="font-game text-center text-[22px] font-bold leading-tight text-[#1b2250]">
          {zone.boss.name}
        </p>
        <p className="pt-1 text-center text-[13px] font-semibold leading-snug text-[#46538a]">
          {zone.boss.desc}
        </p>
        {/* Tiga fase pertarungan */}
        <div className="flex items-center justify-center gap-1.5 pt-3"
          aria-label="Three fight phases">
          {["Stalking", "Current", "Rebellion"].map((phase, i) => (
            <span key={phase}
              className="font-game flex items-center gap-1.5 rounded-full border border-[#8fa3e8] bg-[#e6eeff] px-2.5 py-1 text-[11.5px] font-bold text-[#1b2250]">
              <span aria-hidden="true"
                className="grid h-4.5 w-4.5 place-items-center rounded-full bg-[#2f7fe0] text-[10px] text-white">
                {i + 1}
              </span>
              {phase}
            </span>
          ))}
        </div>
        {/* Hadiah */}
        <div className="grid grid-cols-3 gap-1.5 pt-2.5">
          <span className="flex flex-col items-center gap-0.5 rounded-2xl border border-[#e8b84b] bg-[#fff3d6] px-1 py-2 text-center">
            <Coins size={17} aria-hidden="true" className="text-[#b45309]" />
            <span className="font-game text-[13px] font-bold leading-none text-[#7a4d00]">
              +{fmt(reward, notation)}
            </span>
            <span className="text-[10.5px] font-bold leading-none text-[#7a4d00]/75">coins</span>
          </span>
          <span className="flex flex-col items-center gap-0.5 rounded-2xl border border-[#7dd3fc] bg-[#e0f7fa] px-1 py-2 text-center">
            <Gem size={17} aria-hidden="true" className="text-[#0284c7]" />
            <span className="font-game text-[13px] font-bold leading-none text-[#075985]">
              {gems > 0 ? `+${gems}` : "—"}
            </span>
            <span className="text-[10.5px] font-bold leading-none text-[#075985]/75">
              {gems > 0 ? "first-win gems" : "gems claimed"}
            </span>
          </span>
          <span className="flex flex-col items-center gap-0.5 rounded-2xl border border-[#8fa3e8] bg-[#e6eeff] px-1 py-2 text-center">
            <Trophy size={17} aria-hidden="true" className="text-[#2f7fe0]" />
            <span className="font-game text-[13px] font-bold leading-none text-[#1b2250]">
              {wins}
            </span>
            <span className="text-[10.5px] font-bold leading-none text-[#46538a]">wins</span>
          </span>
        </div>
        {!ready && reason && (
          <p className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-[#f0a3a3] bg-gradient-to-b from-[#ffe9e9] to-[#ffd9d9] px-3 py-2.5 text-center text-[13px] font-bold leading-snug text-[#8f1d1d]">
            <Timer size={17} aria-hidden="true" className="shrink-0" />
            {reason}
          </p>
        )}
        <button type="button" disabled={!ready}
          onClick={() => {
            if (controller.startBoss(zone.id)) onStarted?.();
          }}
          aria-label={ready
            ? `Challenge boss ${zone.boss.name}`
            : `Boss ${zone.boss.name} cannot be challenged yet: ${reason}`}
          className={`font-game relative mt-3 flex h-14 w-full items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full text-lg font-bold ${
            ready
              ? "ph-btn border-[3px] border-[#7a0d16] bg-gradient-to-b from-[#ff5d5d] via-[#e81f2e] to-[#b3121f] text-white shadow-[0_5px_0_#7a0d16] [text-shadow:0_1px_2px_rgba(90,0,10,0.6)]"
              : "cursor-not-allowed border-[3px] border-[#aab4d8] bg-gradient-to-b from-[#e3e9f7] to-[#c9d3ec] text-[#46538a]"}`}>
          {ready && (
            <span aria-hidden="true"
              className="absolute inset-x-6 top-1 h-3 rounded-full bg-white/35 blur-[2px]" />
          )}
          <Swords size={21} aria-hidden="true" className="relative" />
          <span className="relative">Challenge</span>
        </button>
      </div>
    </div>
  );
}
