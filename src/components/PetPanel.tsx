import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import { PetShape } from "./PetShape";
import { G8 } from "../data/balance";
import {
  PETS, SYSTEM_UNLOCKS, petEvolutionName, petRoleParams,
} from "../data/systems";
import { effIncomePerSec } from "../engine/economy";
import { etaText } from "../engine/ux";
import {
  petAdoptCost, petLevelUpCost, systemUnlocked,
} from "../engine/systemEconomy";
import { fmt } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Popup Pet (permintaan Andrian 1 Jan 2027): Pet bukan lagi
   menu di Dock, melainkan popup sendiri dari ikon Pet di
   atas Index. Isinya sama persis kartu pet lama di Dermaga:
   adopsi, equip/unequip, level up, info milestone. Kucing
   putih di kartu berlatar biru langit supaya kelihatan
   (dulu kotak putih, kucingnya samar). */

const pct = (x: number): string =>
  `${(x * 100).toFixed(x * 100 % 1 === 0 ? 0 : 1)}%`;

function durationText(ms: number): string {
  if (ms <= 0) return "now";
  const sec = Math.ceil(ms / 1000);
  if (sec < 60) return `${sec} sec`;
  const mins = Math.ceil(sec / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}

export function PetPanel({ controller }: { controller: GameController }) {
  const [petInfo, setPetInfo] = useState<string | null>(null);
  const [now, setNow] = useState(() => controller.systemNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(controller.systemNow()), 1000);
    return () => window.clearInterval(id);
  }, [controller]);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const coins = useGameSelector((s) => s.coins, 0);
  const systems = useGameSelector((s) => s.systems, null);
  const zones = useGameSelector((s) => s.unlockedZoneIds.length, 1);
  const state = useGameSelector((s) => s, null);
  if (!systems || !state) return null;
  if (!systemUnlocked(state, "pet")) {
    const def = SYSTEM_UNLOCKS.find((x) => x.id === "pet")!;
    return (
      <div className="ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]">
        <p className="font-game text-lg font-bold">Pet is not unlocked yet</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Unlock Zone {def.zone} first ({zones} unlocked).
        </p>
        <button type="button" onClick={() => controller.setTab("peta")}
          aria-label="Open the zone map"
          className="font-game mt-3 btn-sambal rounded-full px-4 py-2 font-bold">
          View Zone Map
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {PETS.map((def) => {
        const progress = systems.pet.owned[def.id];
        const params = petRoleParams(def.id);
        const active = systems.pet.activeId === def.id;
        const adoptCost = petAdoptCost(state);
        const levelCost = progress ? petLevelUpCost(state, def.id) : 0;
        return (
          <div key={def.id}
            className={`ph-panel rounded-3xl p-3 ring-1 ${
              active ? "ring-[#7ef0c1]" : "ring-[var(--border)]"}`}>
            {/* Kartu pet simpel: nama + chip buff + bar level.
                Detail (milestone, statistik) hanya di info (i). */}
            <div className="flex items-start gap-3">
              {/* Pet diam, tidak goyang (permintaan Andrian). */}
              <div className="grid shrink-0 place-items-center rounded-3xl bg-gradient-to-b from-[#bfe9ff] to-[#5aa9e6] p-1.5 ring-1 ring-[#8fa3e8]">
                <PetShape petId={def.id} level={progress?.level ?? 1}
                  size={72} label={`${def.name} the ${def.species}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-game truncate text-xl font-bold leading-tight">
                    {def.name}
                  </p>
                  {active && <span className="shrink-0 rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-bold text-emerald-950">ACTIVE</span>}
                  <button type="button" aria-label={`Info ${def.name}`}
                    aria-expanded={petInfo === def.id}
                    onClick={() => setPetInfo(petInfo === def.id ? null : def.id)}
                    className="ph-panel-soft ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-[var(--border)]">
                    <Info size={17} aria-hidden="true" />
                  </button>
                </div>
                <p className="truncate text-[13px] font-semibold text-[var(--dim)]">
                  {petEvolutionName(def.id, progress?.level ?? 1)}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    `Idle +${pct(params.idlePerLevel)}/lv`,
                    `Catch ${params.intervalSec}s`,
                    `Golden +${pct(params.goldenChancePerLevel)}/lv`,
                    `Offline ${pct(params.offlineFactor)}`,
                  ].map((chip) => (
                    <span key={chip}
                      className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-[#1d7a16] ring-1 ring-emerald-600/20">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {progress && (
              <div className="mt-2.5 flex items-center gap-2">
                <span className="font-game shrink-0 text-[13px] font-bold">
                  Lv {progress.level}/{G8.pet.maxLevel}
                </span>
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-black/10"
                  role="progressbar" aria-label={`${def.name} level`}
                  aria-valuenow={progress.level} aria-valuemin={1}
                  aria-valuemax={G8.pet.maxLevel}>
                  <div className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${(progress.level / G8.pet.maxLevel) * 100}%` }} />
                </div>
                <span className="shrink-0 text-[12px] font-semibold text-[var(--dim)]">
                  {active && systems.pet.nextCatchAt > now
                    ? `next catch ±${durationText(systems.pet.nextCatchAt - now)}`
                    : `XP ${progress.xp}`}
                </span>
              </div>
            )}
            {petInfo === def.id && (
              <div className="mt-2 flex flex-col gap-1 text-[12px] leading-relaxed text-[var(--dim)]">
                <p><span className="font-bold text-[#1d7a16]">{def.role}</span> — {def.desc}</p>
                {progress && (
                  <p>
                    Catches {progress.catches} • golden helps {progress.goldenHelps}
                    {" "}• XP {progress.xp}
                    {" "}• max golden {pct(def.id === "camar" && progress.level >= 30 ? 0.75 : params.goldenChanceCap)}
                    {progress.level < G8.pet.maxLevel
                      ? ` • idle +${pct(params.idlePerLevel * progress.level)} → +${pct(params.idlePerLevel * (progress.level + 1))}`
                      : ""}
                  </p>
                )}
                {def.milestones.map((milestone) => (
                  <p key={milestone.level}
                    className={(progress?.level ?? 0) >= milestone.level
                      ? "font-semibold text-[#1d7a16]" : ""}>
                    {(progress?.level ?? 0) >= milestone.level ? "✓ " : ""}
                    Lv{milestone.level}: {milestone.text}
                  </p>
                ))}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              {!progress ? (
                <button type="button" aria-label={`Adopt ${def.name}`}
                  onClick={() => controller.adoptPet(def.id)}
                  className={`font-game min-h-11 min-w-0 flex-1 break-words rounded-full px-4 py-2 font-bold leading-tight ring-1 ${
                    coins >= adoptCost
                      ? "ph-nav-active ring-[#ffc93c]"
                      : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                  Adopt • {fmt(adoptCost, notation)} coins
                  {coins < adoptCost && (
                    <span className="block break-words text-[11px] font-semibold leading-tight">
                      {etaText(adoptCost, coins, effIncomePerSec(state))}
                    </span>
                  )}
                </button>
              ) : (
                <>
                  {active ? (
                    <button type="button" aria-label={`Unequip ${def.name}`}
                      onClick={() => controller.unequipPet(def.id)}
                      className="font-game btn-sell-all min-h-11 min-w-0 flex-1 whitespace-nowrap rounded-full px-4 py-2 font-bold">
                      Unequip
                    </button>
                  ) : (
                    <button type="button" aria-label={`Equip ${def.name}`}
                      onClick={() => controller.setActivePet(def.id)}
                      className="font-game btn-jual min-h-11 min-w-0 flex-1 whitespace-nowrap rounded-full px-4 py-2 font-bold">
                      Equip
                    </button>
                  )}
                  {progress.level < G8.pet.maxLevel ? (
                    <button type="button" aria-label={`Level up ${def.name}`}
                      onClick={() => controller.levelUpPet(def.id)}
                      className={`font-game min-h-11 min-w-0 flex-1 break-words rounded-full px-4 py-2 font-bold leading-tight ring-1 ${
                        coins >= levelCost
                          ? "ph-nav-active ring-[#ffc93c]"
                          : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                      Lv Up • {fmt(levelCost, notation)}
                      {coins < levelCost && (
                        <span className="block break-words text-[11px] font-semibold leading-tight">
                          {etaText(levelCost, coins, effIncomePerSec(state))}
                        </span>
                      )}
                    </button>
                  ) : (
                    <span className="font-game grid min-h-11 flex-1 place-items-center whitespace-nowrap rounded-full bg-emerald-500/15 px-4 py-2 font-bold text-[#1d7a16] ring-1 ring-emerald-600/30">
                      MAX Lv
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
      {systems.pet.lastCatchText && (
        <p className="text-[12px] text-[var(--dim)]">{systems.pet.lastCatchText}</p>
      )}
    </div>
  );
}
