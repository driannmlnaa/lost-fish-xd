import { useMemo, useState, type ReactNode } from "react";
import { Coins, Lock } from "lucide-react";
import { GameIcon } from "../components/GameIcon";
import { RodImage, rodImageFor } from "../components/RodIcon";
import { BottomSheet, EmptyState, FilterChips } from "../components/Ui";
import {
  GENERATORS, UPGRADES, ZONES, rarityById,
  type GeneratorDef, type UpgradeDef,
} from "../data/gameData";
import {
  LEVEL_CAP, castMs, clickMult, critChance, critMult, effIncomePerSec,
  generatorEachCps, generatorUnlocked, generatorMilestoneMult,
  generatorNextMilestone, generatorPurchase, generatorSynergyMult,
  offlineRate, pearlMult, prestigeMult, rarityWeights, styleOf,
  synergyStatuses, tasMultOf, up, upgradeCost, upgradePurchase,
  visibleGearOptions, zoneBonus,
} from "../engine/economy";
import {
  GEAR_SLOTS, gearCost, gearOptionsForSlot,
  type GearOption, type GearSlotId,
} from "../data/gear";
import { addBuff, buffParts, multBuff, pctNum, shortBuff } from "../data/shortBuff";
import { fmt } from "../engine/format";
import {
  durationText, timeToAffordSec,
} from "../engine/ux";
import type { GameState } from "../engine/types";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Layar upgrade (Giliran 10): tiap kartu menunjukkan
   perbandingan sebelum -> sesudah (78), perkiraan waktu mampu
   membeli (79), ketuk kartu membuka bottom sheet detail (76),
   tombol harga tetap membeli langsung. Daftar panjang bisa
   difilter/diurutkan (91) tanpa mengubah data. */

const mult = (n: number): string =>
  `×${n >= 100 ? fmt(n) : n.toFixed(2)}`;

/* ETA mampu beli sebagai teks berkuantisasi: tick koin hanya
   me-render ulang kartu saat perkiraannya berubah berarti. */
function useEtaText(cost: number): string {
  return useGameSelector((s) => {
    const sec = timeToAffordSec(cost, s.coins, effIncomePerSec(s));
    if (sec === null) return "";
    if (sec === 0) return "";
    return `affordable in ${durationText(Math.round(sec / 5) * 5)}`;
  }, "");
}

/* Kartu pita biru (pola acuan user): ikon besar menjorok kiri,
   nama + [level] putih di pita, info i kuning, badan krem
   deskripsi navy, kolom kanan abu harga + tombol hijau. */
function RibbonCard({ icon, title, onInfo, infoLabel, price, action, children, locked }: {
  icon: ReactNode;
  title: string;
  onInfo?: () => void;
  infoLabel?: string;
  price: ReactNode;
  action: ReactNode;
  children: ReactNode;
  locked?: boolean;
}) {
  return (
    <div className={`ph-ribbon-card min-w-0 max-w-full ${locked ? "opacity-80 saturate-50" : ""}`}>
      <span className="ph-ribbon-icon" aria-hidden="true">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="ph-ribbon-title">
          <span className="font-game min-w-0 truncate text-[14px] font-bold leading-tight">
            {title}
          </span>
        </div>
        {/* Ruang kanan buat ikon info kecil supaya deskripsi
            singkat tidak pernah tertutup ikon. */}
        <div className={`min-h-[36px] min-w-0 overflow-hidden py-1 pl-[54px] ${onInfo ? "pr-8" : "pr-2"}`}>{children}</div>
      </div>
      {onInfo && (
        <button type="button" onClick={onInfo} aria-label={infoLabel ?? `${title} details`}
          className="ph-info-btn">i</button>
      )}
      <div className="ph-price-col">
        <span className="font-game flex items-center justify-center gap-1 text-[14px] font-bold leading-tight"
          style={{ textShadow: "0 1.5px 0 rgba(0,0,0,0.45)" }}>
          {price}
        </span>
        {action}
      </div>
    </div>
  );
}

/* Pemilih jumlah beli x1/x10/x100/Max: kecil, kotak
   membulat (bukan bulat besar), sama di Kru dan Talenta. */
function BuyAmtSelector({ controller, label }: {
  controller: GameController; label: string;
}) {
  return (
    <div className="ph-panel-soft ml-auto flex w-fit gap-1 rounded-xl p-1 ring-1 ring-[var(--border)]"
      role="group" aria-label={label}>
      {([1, 10, 100, "max"] as const).map((n) => (
        <button key={String(n)} type="button" onClick={() => controller.setBuyAmt(n)}
          aria-pressed={controller.buyAmt === n}
          aria-label={n === "max" ? "Buy as many as possible" : `Buy ${n} at once`}
          style={{ minHeight: 0, height: 28 }}
          className={`font-game whitespace-nowrap rounded-lg px-2.5 text-[12px] font-bold leading-none ${controller.buyAmt === n ? "ph-nav-active" : "text-[var(--dim)]"}`}>
          {n === "max" ? "Max" : `×${n}`}
        </button>
      ))}
    </div>
  );
}

function GeneratorCard({ def, controller, first }: {
  def: GeneratorDef; controller: GameController; first?: boolean;
}) {
  const [detail, setDetail] = useState(false);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const owned = useGameSelector((s) => s.generators[def.id] ?? 0, 0);
  const amount = useGameSelector(
    (s) => generatorPurchase(def, s.generators[def.id] ?? 0, s.coins, controller.buyAmt).amount, 0);
  const cost = useGameSelector(
    (s) => generatorPurchase(def, s.generators[def.id] ?? 0, s.coins, controller.buyAmt).cost, def.cost);
  const afford = useGameSelector(
    (s) => generatorPurchase(def, s.generators[def.id] ?? 0, s.coins, controller.buyAmt).afford, false);
  const each = useGameSelector((s) => generatorEachCps(s, def), def.cps);
  const milestoneMult = generatorMilestoneMult(owned);
  const nextMilestone = generatorNextMilestone(owned);
  const synergyMult = useGameSelector((s) => generatorSynergyMult(s, def.id), 1);
  const unlocked = useGameSelector((s) => generatorUnlocked(s, def), def.unlockZone <= 1);
  const eta = useEtaText(cost);
  const unlockZoneName = ZONES[def.unlockZone - 1]?.name ?? `Zone ${def.unlockZone}`;
  const maxed = owned >= LEVEL_CAP;
  const buyAmount = maxed ? 0 : Math.max(1, amount);
  const eachAfter = each *
    (generatorMilestoneMult(owned + buyAmount) / milestoneMult);
  const totalBefore = each * owned;
  const totalAfter = eachAfter * (owned + buyAmount);

  if (!unlocked) {
    return (
      <div className="min-w-0 max-w-full">
      <RibbonCard locked
        icon={<Lock size={22} />}
        title={def.name}
        onInfo={() => setDetail(true)}
        infoLabel={`${def.name} details, locked until Zone ${def.unlockZone}`}
        price={<><Coins size={14} /> {fmt(def.cost, notation)}</>}
        action={<span className="font-game ph-buy-off grid min-h-10 place-items-center px-2 text-[13px] font-bold">Locked</span>}>
        <span className="block text-[13px] font-bold leading-tight text-[#1d6fd1]">
          +{fmt(def.cps, notation)}/sec
        </span>
      </RibbonCard>
      {detail && (
        <BottomSheet title={def.name} onClose={() => setDetail(false)}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{def.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Unlocks in</span>
              <b>Zone {def.unlockZone} {unlockZoneName}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Each</span>
              <b>+{fmt(def.cps, notation)}/sec</b>
            </p>
          </div>
        </BottomSheet>
      )}
      </div>
    );
  }
  return (
    <div className="min-w-0 max-w-full" data-tutorial={first ? "upgrade-first" : undefined} data-guide={first ? "upgrade-first" : undefined}>
    <RibbonCard
      icon={<GameIcon name={def.icon} size={26} />}
      title={`${def.name} [${owned}/${LEVEL_CAP}]`}
      onInfo={() => setDetail(true)}
      infoLabel={`${def.name} details, ${owned} of ${LEVEL_CAP} owned${maxed ? ", maxed" : ""}`}
      price={maxed ? "MAX" : <><Coins size={14} /> {fmt(cost, notation)}</>}
      action={maxed ? (
        <span className="font-game ph-buy-off grid min-h-10 place-items-center px-2 text-[13px] font-bold"
          aria-label={`${def.name} is maxed at ${LEVEL_CAP}`}>MAX</span>
      ) : (
        <button type="button" onClick={() => controller.buyGenerator(def.id)}
          aria-label={amount > 0
            ? `Buy ${amount} ${def.name} for ${fmt(cost, notation)} coins`
            : `Buy ${def.name} for ${fmt(cost, notation)} coins, not enough coins yet`}
          className={`font-game min-h-10 whitespace-nowrap px-2 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
          Buy{buyAmount > 1 ? ` ×${buyAmount}` : ""}
        </button>
      )}>
      <span className="block text-[13px] font-bold leading-tight text-[#1d6fd1]">
        +{fmt(each, notation)}/sec
        {synergyMult > 1 ? ` • +${pctNum((synergyMult - 1) * 100)}% synergy` : ""}
      </span>
      <span className="block text-[11px] leading-tight text-[var(--dim)]">
        total +{fmt(totalAfter, notation)}/sec
      </span>
    </RibbonCard>
      {detail && (
        <BottomSheet title={def.name} onClose={() => setDetail(false)}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{def.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Owned</span>
              <b>{owned}/{LEVEL_CAP} units{maxed ? " (MAX)" : ""}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Each</span>
              <b>+{fmt(each, notation)}/sec</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Total</span>
              <b>+{fmt(totalBefore, notation)} → +{fmt(totalAfter, notation)}/sec</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Milestone</span>
              <b>{mult(milestoneMult)}{nextMilestone ? `, next at ${nextMilestone} units` : ", all reached"}</b>
            </p>
            {!maxed && !afford && eta && <p className="text-sm font-semibold text-[#ffc93c]">{eta}.</p>}
          </div>
          {maxed ? (
            <p className="font-game mt-4 grid min-h-11 place-items-center rounded-full bg-black/25 px-5 py-3 text-lg font-bold text-[var(--dim)]">
              MAX {LEVEL_CAP}
            </p>
          ) : (
            <button type="button" onClick={() => controller.buyGenerator(def.id)}
              aria-label={`Buy ${buyAmount} ${def.name} for ${fmt(cost, notation)} coins`}
              className={`font-game mt-4 min-h-11 w-full rounded-full px-5 py-3 text-lg font-bold ${
                afford ? "ph-nav-active" : "bg-black/25 text-[var(--dim)]"}`}>
              Buy {buyAmount} • {fmt(cost, notation)} coins
            </button>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

/* Efek upgrade sebelum -> sesudah dihitung dari fungsi engine
   yang sama dengan state level+1 (tanpa mengubah state asli). */
function upgradeEffect(s: GameState, def: UpgradeDef, amount = 1): {
  label: string; before: string; after: string;
} {
  const level = up(s, def.id);
  const amt = Math.min(Math.max(1, amount), Math.max(0, LEVEL_CAP - level));
  const next: GameState = {
    ...s, upgrades: { ...s.upgrades, [def.id]: level + amt },
  };
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  switch (def.id) {
    case "joran":
      return { label: "Manual", before: mult(clickMult(s)), after: mult(clickMult(next)) };
    case "umpan": {
      const share = (st: GameState) => {
        const w = rarityWeights(st);
        const total = w.reduce((a, b) => a + b, 0);
        return total > 0 ? w.slice(2).reduce((a, b) => a + b, 0) / total : 0;
      };
      return { label: "Epic+ luck", before: pct(share(s)), after: pct(share(next)) };
    }
    case "reel":
      return {
        label: "Delay",
        before: `${(castMs(s) / 1000).toFixed(2)} sec`,
        after: `${(castMs(next) / 1000).toFixed(2)} sec`,
      };
    case "tas":
      return { label: "Idle", before: mult(tasMultOf(s)), after: mult(tasMultOf(next)) };
    case "magnet":
      return {
        label: "Crit",
        before: `${pct(critChance(s))} (${mult(critMult(s))})`,
        after: `${pct(critChance(next))} (${mult(critMult(next))})`,
      };
    case "lampu":
      return { label: "Offline", before: pct(offlineRate(s)), after: pct(offlineRate(next)) };
    default:
      return { label: "Level", before: `Lv${level}`, after: `Lv${level + amt}` };
  }
}

/* Buff singkat kartu Talenta: selisih nyata dari jumlah
   level yang akan dibeli, gaya "+10% luck". Rincian
   sebelum -> sesudah tetap di tombol info. */
function upgradeShort(s: GameState, def: UpgradeDef, amount = 1): string {
  const level = up(s, def.id);
  if (level >= LEVEL_CAP) return "MAX level";
  const amt = Math.min(Math.max(1, amount), LEVEL_CAP - level);
  const next: GameState = {
    ...s, upgrades: { ...s.upgrades, [def.id]: level + amt },
  };
  switch (def.id) {
    case "joran":
      return multBuff(clickMult(next) / clickMult(s), "manual");
    case "umpan": {
      const share = (st: GameState) => {
        const w = rarityWeights(st);
        const total = w.reduce((a, b) => a + b, 0);
        return total > 0 ? w.slice(2).reduce((a, b) => a + b, 0) / total : 0;
      };
      const before = share(s);
      return before > 0 ? multBuff(share(next) / before, "luck") : "+0% luck";
    }
    case "reel":
      return multBuff(castMs(next) / castMs(s), "delay");
    case "tas":
      return multBuff(tasMultOf(next) / tasMultOf(s), "idle");
    case "magnet": {
      const parts = [addBuff(critChance(next) - critChance(s), "crit")];
      const multDelta = critMult(next) - critMult(s);
      if (multDelta) parts.push(`+${pctNum(multDelta)}× crit value`);
      return parts.join(" • ");
    }
    case "lampu":
      return addBuff(offlineRate(next) - offlineRate(s), "offline");
    default:
      return `+${amt} level`;
  }
}

function UpgradeCard({ def, controller }: { def: UpgradeDef; controller: GameController }) {
  const [detail, setDetail] = useState(false);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const level = useGameSelector((s) => up(s, def.id), 0);
  const amount = useGameSelector(
    (s) => upgradePurchase(def, up(s, def.id), s.coins, controller.buyAmt).amount, 1);
  const cost = useGameSelector(
    (s) => upgradePurchase(def, up(s, def.id), s.coins, controller.buyAmt).cost, def.cost);
  const afford = useGameSelector(
    (s) => upgradePurchase(def, up(s, def.id), s.coins, controller.buyAmt).afford, false);
  const maxed = level >= LEVEL_CAP;
  const buyAmount = maxed ? 0 : Math.max(1, amount);
  const effectKey = useGameSelector((s) => {
    const amt = upgradePurchase(def, up(s, def.id), s.coins, controller.buyAmt).amount;
    const e = upgradeEffect(s, def, amt);
    return `${e.label}|${e.before}|${e.after}|${upgradeShort(s, def, amt)}`;
  }, "");
  const [label = "", before = "", after = "", short = ""] = effectKey.split("|");
  const eta = useEtaText(cost);
  return (
    <div className="min-w-0 max-w-full">
    <RibbonCard
      icon={<GameIcon name={def.icon} size={26} />}
      title={`${def.name} [${level}/${LEVEL_CAP}]`}
      onInfo={() => setDetail(true)}
      infoLabel={`${def.name} details, level ${level} of ${LEVEL_CAP}${maxed ? ", maxed" : ""}`}
      price={maxed ? "MAX" : <><Coins size={14} /> {fmt(cost, notation)}</>}
      action={maxed ? (
        <span className="font-game ph-buy-off grid min-h-10 place-items-center px-2 text-[13px] font-bold"
          aria-label={`${def.name} is maxed at level ${LEVEL_CAP}`}>MAX</span>
      ) : (
        <button type="button" onClick={() => controller.buyUpgrade(def.id)}
          aria-label={`Raise ${def.name} by ${buyAmount} levels to level ${level + buyAmount} for ${fmt(cost, notation)} coins`}
          className={`font-game min-h-10 whitespace-nowrap px-1 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
          {buyAmount > 1 ? `Level ×${buyAmount}` : "Level Up"}
        </button>
      )}>
      <span className="block text-[13px] font-bold leading-tight text-[#1d6fd1]">
        {short}
      </span>
    </RibbonCard>
      {detail && (
        <BottomSheet title={`${def.name} Lv${level}/${LEVEL_CAP}`} onClose={() => setDetail(false)}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{def.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">{label}</span>
              <b>{maxed ? before : `${before} → ${after}`}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">
                {maxed ? "Level" : `Price for ${buyAmount} levels`}
              </span>
              <b>{maxed ? `MAX ${LEVEL_CAP}` : `${fmt(cost, notation)} coins`}</b>
            </p>
            {!maxed && !afford && eta && <p className="text-sm font-semibold text-[#ffc93c]">{eta}.</p>}
          </div>
          {maxed ? (
            <p className="font-game mt-4 grid min-h-11 place-items-center rounded-full bg-black/25 px-5 py-3 text-lg font-bold text-[var(--dim)]">
              MAX Lv{LEVEL_CAP}
            </p>
          ) : (
            <button type="button" onClick={() => controller.buyUpgrade(def.id)}
              aria-label={`Raise ${def.name} by ${buyAmount} levels to level ${level + buyAmount} for ${fmt(cost, notation)} coins`}
              className={`font-game mt-4 min-h-11 w-full rounded-full px-5 py-3 text-lg font-bold ${
                afford ? "ph-nav-active" : "bg-black/25 text-[var(--dim)]"}`}>
              Level up to Lv{level + buyAmount} • {fmt(cost, notation)} coins
            </button>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

function SynergySection() {
  const statuses = useGameSelector(
    (s) => synergyStatuses(s).map((x) =>
      `${x.id}:${x.active ? 1 : 0}:${x.counts.join("/")}:${x.needEach}`).join("|"), "");
  const parsed = statuses ? statuses.split("|").map((row) => {
    const [id, active, counts, need] = row.split(":");
    return { id: id ?? "", active: active === "1", counts: counts ?? "", need: need ?? "" };
  }) : [];
  const names: Record<string, [string, string]> = {
    "rantai-dermaga": ["Dock Chain", "Fishing Cat + Fishing Buddy + Small Boat"],
    "armada-pintar": ["Smart Fleet", "Smart Net + Bait Drone + Fishing Ship"],
    "penjaga-palung": ["Trench Guardians", "Sea Fleet + Trench Station + Star Gate"],
    "pelabuhan-awan": ["Cloud Harbor", "Floating Harbor + Current Tower + Dock City"],
    "jantung-cermin": ["Mirror Heart", "Cloud Fleet + Sun Station + Ocean Mirror + Heart of the Universe"],
  };
  return (
    <section className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]" aria-label="Crew synergy">
      <h3 className="font-game pb-2 font-bold">Crew Synergy</h3>
      <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
        {parsed.map((syn) => (
          <div key={syn.id} className={`rounded-2xl p-2.5 ring-1 ${
            syn.active ? "bg-emerald-500/15 ring-emerald-400/60" : "bg-black/20 ring-[var(--border)]"}`}>
            <p className="font-game text-sm font-bold leading-tight">
              {names[syn.id]?.[0] ?? syn.id}{" "}
              <span className="text-[#1d7a16]">+28% idle</span>
            </p>
            <p className="pt-0.5 text-[11px] leading-tight text-[var(--dim)]">
              {names[syn.id]?.[1] ?? ""}
            </p>
            <p className="pt-0.5 text-xs font-semibold text-[var(--dim)]">
              {syn.active
                ? `ACTIVE • ${syn.counts.split("/").join(" / ")}`
                : `needs ${syn.need} of each member • ${syn.counts.split("/").join(" / ")}`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* Warna rarity versi gelap buat kartu Item yang terang
   (warna rarity asli terlalu pucat di latar krem). */
const RARITY_TEXT_COLOR: Record<string, string> = {
  biasa: "#4a7d8c", langka: "#1273a8", epik: "#7c3aed",
  legendaris: "#b07d00", mitos: "#d6336c", ilahi: "#a97b00",
  kosmik: "#0f7a4d", iconic: "#6d28d9",
};

/* bright: kartu tidak diredupkan walau terkunci (menu Joran:
   16 gambar joran tampil terang penuh, status terkunci cukup
   dari label Terkunci + harga + syarat zona di kartu). */
function GearOptionCard({ option, controller, bright }: {
  option: GearOption;
  controller: GameController;
  bright?: boolean;
}) {
  const [detail, setDetail] = useState(false);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const owned = useGameSelector((s) => s.gear.owned.includes(option.id), false);
  const equipped = useGameSelector(
    (s) => s.gear.equipped[option.slot] === option.id, false);
  const unlocked = useGameSelector(
    (s) => s.unlockedZoneIds.length >= option.unlockZone, false);
  const cost = gearCost(option);
  const afford = useGameSelector((s) => s.coins >= gearCost(option), false);
  const eta = useEtaText(cost);
  const unlockZoneName = ZONES[option.unlockZone - 1]?.name ?? `Zone ${option.unlockZone}`;
  const gearAction = equipped ? (
    <span className="font-game ph-buy-off grid min-h-10 place-items-center px-1 text-center text-[13px] font-bold">In use</span>
  ) : owned ? (
    <button type="button" onClick={() => controller.equipGear(option.id)}
      aria-label={`Equip ${option.name}`}
      className="font-game ph-buy-green min-h-10 px-2 py-1 text-[13px] font-bold">
      Equip
    </button>
  ) : !unlocked ? (
    <span className="font-game ph-buy-off grid min-h-10 place-items-center px-1 text-center text-[13px] font-bold">Locked</span>
  ) : (
    <button type="button" onClick={() => controller.buyGear(option.id)}
      aria-label={`Buy ${option.name} for ${fmt(cost, notation)} coins`}
      className={`font-game min-h-10 px-2 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
      Buy
    </button>
  );
  return (
    <div className="min-w-0 max-w-full">
    <RibbonCard locked={!bright && !unlocked && !owned}
      icon={option.slot === "joran" && rodImageFor(option.id)
        ? <RodImage gearId={option.id} width={54} />
        : <GameIcon name={GEAR_SLOTS.find((g) => g.id === option.slot)?.icon ?? "wrench"} size={26} />}
      title={option.name}
      onInfo={() => setDetail(true)}
      infoLabel={`${option.name} gear details`}
      price={owned || cost === 0
        ? <span className="text-sm">{equipped ? "Equipped" : owned ? "Owned" : "Free"}</span>
        : <><Coins size={14} /> {fmt(cost, notation)}</>}
      action={gearAction}>
      <span className="block text-[13px] font-bold leading-tight text-[#1d6fd1]">
        {shortBuff(option.mods)}
      </span>
      {option.rarity && (
        <span className="block text-[11px] font-bold leading-tight"
          style={{ color: RARITY_TEXT_COLOR[option.rarity] }}>
          {rarityById(option.rarity).symbol} {rarityById(option.rarity).name}
        </span>
      )}
    </RibbonCard>
      {detail && (
        <BottomSheet title={option.name} onClose={() => setDetail(false)}>
          {option.slot === "joran" && rodImageFor(option.id) && (
            <div className="mb-3 grid place-items-center rounded-3xl py-3 ring-1 ring-[var(--border)]"
              style={{
                background: option.rarity
                  ? `radial-gradient(circle at 50% 42%, ${rarityById(option.rarity).color}66, #12163d 78%)`
                  : "#12163d",
              }}>
              <RodImage gearId={option.id} width={240}
                alt={`Picture of ${option.name}`} />
              {option.rarity && (
                <p className="font-game pt-1 text-sm font-bold"
                  style={{ color: rarityById(option.rarity).color }}>
                  {rarityById(option.rarity).symbol} {rarityById(option.rarity).name}
                  {" • "}Zone {option.unlockZone} {unlockZoneName}
                </p>
              )}
            </div>
          )}
          <p className="text-sm leading-relaxed text-[var(--dim)]">{option.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            {option.rarity && (
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Rarity</span>
                <b style={{ color: RARITY_TEXT_COLOR[option.rarity] }}>
                  {rarityById(option.rarity).symbol} {rarityById(option.rarity).name}
                </b>
              </p>
            )}
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Unlocks in</span>
              <b>Zone {option.unlockZone} {unlockZoneName}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Status</span>
              <b>{equipped ? "Equipped" : owned ? "Owned" : unlocked ? "Not owned yet" : `Locked until Zone ${option.unlockZone}`}</b>
            </p>
            {!owned && (
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Price</span>
                <b>{fmt(cost, notation)} coins</b>
              </p>
            )}
            {!owned && unlocked && !afford && eta && (
              <p className="text-sm font-semibold text-[#ffc93c]">{eta}.</p>
            )}
          </div>
          <div className="pt-4">{gearAction}</div>
        </BottomSheet>
      )}
    </div>
  );
}

/* Slot menu Item: joran pindah ke menu Joran sendiri
   (paling kiri), jadi Item tinggal 5 slot peralatan lain.
   Di dalam menu Item ada menu lagi per slot (permintaan
   Andrian 1 Jan 2027): Reel, Line, Special Bait, Hook,
   Boat — bar tab mentok kiri-kanan-atas panel, garis di
   bawahnya saja (sama kayak tab Dock), isi di bawahnya
   hanya peralatan slot yang dipilih. Badge ! di tab slot
   yang ada peralatan terjangkau belum dimiliki, sama
   syaratnya dengan badge menu Item di bawah. */
const ITEM_SLOTS = GEAR_SLOTS.filter((slot) => slot.id !== "joran");

function GearSection({ controller }: { controller: GameController }) {
  const [slotId, setSlotId] = useState<GearSlotId>("reel");
  const slot = ITEM_SLOTS.find((x) => x.id === slotId) ?? ITEM_SLOTS[0]!;
  /* Tampil berurutan per slot: yang dimiliki/terbuka zona
     plus satu terkunci berikutnya; terkunci sesudahnya
     baru muncul setelah yang paling bawah dibeli/terbuka. */
  const visibleKey = useGameSelector((s) => ITEM_SLOTS.map((x) =>
    visibleGearOptions(s, x.id).map((o) => o.id).join(",")).join("|"), "");
  const alertKey = useGameSelector((s) => ITEM_SLOTS.map((x) =>
    visibleGearOptions(s, x.id).some((o) =>
      !s.gear.owned.includes(o.id) &&
      s.unlockedZoneIds.length >= o.unlockZone &&
      gearCost(o) > 0 && s.coins >= gearCost(o)) ? "1" : "0").join(""), "");
  const visibleIds = new Set(
    (visibleKey.split("|")[ITEM_SLOTS.indexOf(slot)] ?? "")
      .split(",").filter(Boolean));
  const options = gearOptionsForSlot(slot.id)
    .filter((option) => visibleIds.has(option.id));
  const hiddenCount = gearOptionsForSlot(slot.id).length - options.length;
  return (
    <>
      <div className="sticky top-0 z-10 grid grid-cols-5 gap-1.5 border-b-2 border-[#8fa3e8] bg-[#fff6e3] px-3 py-2"
        style={{ width: "calc(100% + 24px)", marginLeft: -12, maxWidth: "none" }}
        role="group" aria-label="Item menu">
        {ITEM_SLOTS.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={slotId === x.id}
            aria-label={`Open the ${x.name} item menu${alertKey[i] === "1" ? ", an affordable item is waiting" : ""}`}
            onClick={() => setSlotId(x.id)}
            className={`font-game relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-2 text-[11px] font-bold leading-tight ring-1 ${
              slotId === x.id
                ? "ph-nav-active ring-[#ffc93c]"
                : "ph-panel-soft ring-[var(--border)]"}`}>
            <GameIcon name={x.icon} size={20} />
            <span className="text-center">{x.name}</span>
            {alertKey[i] === "1" && (
              <span className="ph-badge font-game absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold"
                aria-hidden="true">!</span>
            )}
          </button>
        ))}
      </div>
      <section className="mt-3 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
        aria-label={`${slot.name} items`}>
        <h3 className="font-game flex items-center gap-1.5 text-[15px] font-bold">
          <GameIcon name={slot.icon} size={19} /> {slot.name}
          <span className="text-[11px] font-semibold text-[var(--dim)]">
            {slot.hint}
          </span>
        </h3>
        <div className="grid grid-cols-1 gap-1.5 pt-2">
          {options.map((option) => (
            <GearOptionCard key={option.id} option={option} controller={controller} />
          ))}
        </div>
        {hiddenCount > 0 && (
          <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
            +{hiddenCount} more {slot.name} items
          </p>
        )}
      </section>
    </>
  );
}

function BonusSummary() {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const click = useGameSelector((s) => clickMult(s), 1);
  const auto = useGameSelector((s) => tasMultOf(s) * zoneBonus(s), 1);
  const prestige = useGameSelector((s) => prestigeMult(s), 1);
  const pearl = useGameSelector((s) => pearlMult(s), 1);
  const styleIdle = useGameSelector((s) => styleOf(s).idle, 1);
  const critPct = useGameSelector((s) => Math.round(critChance(s) * 100), 5);
  const critX = useGameSelector((s) => critMult(s), 6);
  return (
    <p className="pt-3 text-center text-xs text-[var(--dim)]">
      manual ×{fmt(click, notation)} • idle ×{fmt(auto, notation)} • gems ×{prestige.toFixed(1)}
      {pearl > 1 ? ` • pearls ×${fmt(pearl, notation)}` : ""}
      {styleIdle !== 1 ? ` • style idle ×${styleIdle.toFixed(2)}` : ""}
      {" "}• crit {critPct}% ×{fmt(critX, notation)}
    </p>
  );
}

type GenFilter = "semua" | "dimiliki" | "belum" | "terjangkau" | "terkunci";
type GenSort = "urutan" | "harga" | "penghasilan" | "payback";
type UpFilter = "semua" | "terjangkau";
type UpSort = "urutan" | "harga" | "level";

/* Menu Item tersendiri (bukan tab di dalam panel Upgrade):
   di dalamnya menu lagi Reel, Line, Special Bait, Hook,
   Boat; tiap menu isinya pilihan peralatan slot itu. */
export function ItemScreen({ controller }: { controller: GameController }) {
  return (
    <div className="ph-panel-scroll h-full w-full max-w-full overflow-x-hidden overflow-y-auto px-3 pb-4">
      <div className="mx-auto w-full min-w-0 max-w-full">
        <GearSection controller={controller} />
      </div>
    </div>
  );
}



/* Kartu joran khusus panel Rod: thumbnail besar di panggung
   tint rarity, nama + rarity/zona, buff sebagai chip, kolom
   aksi kanan yang bersih. Menggantikan RibbonCard di panel
   ini saja (panel lain tidak berubah). Semua 16 joran tampil
   terang penuh termasuk yang terkunci. */
function BuffChips({ mods, light }: {
  mods: GearOption["mods"]; light?: boolean;
}) {
  const parts = buffParts(mods);
  if (!parts.length) {
    return (
      <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
        light ? "bg-white/25 text-white" : "bg-[#cfe7ff] text-[#14509e] ring-1 ring-[#9fd0f5]"}`}>
        balanced
      </span>
    );
  }
  return (
    <>
      {parts.map((part) => (
        <span key={part}
          className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-tight ${
            light
              ? part.startsWith("−")
                ? "bg-[#ff8a70]/35 text-[#ffe3da]"
                : "bg-white/25 text-white"
              : part.startsWith("−")
                ? "bg-[#ffe9e4] text-[#b03a1e]"
                : "bg-[#cfe7ff] text-[#14509e] ring-1 ring-[#9fd0f5]"}`}>
          {part}
        </span>
      ))}
    </>
  );
}

function RodCard({ option, controller }: {
  option: GearOption; controller: GameController;
}) {
  const [detail, setDetail] = useState(false);
  const notation = useGameSelector((s) => s.notation, "suffix");
  const owned = useGameSelector((s) => s.gear.owned.includes(option.id), false);
  const equipped = useGameSelector(
    (s) => s.gear.equipped.joran === option.id, false);
  const unlocked = useGameSelector(
    (s) => s.unlockedZoneIds.length >= option.unlockZone, false);
  const cost = gearCost(option);
  const afford = useGameSelector((s) => s.coins >= gearCost(option), false);
  const eta = useEtaText(cost);
  const rarity = option.rarity ? rarityById(option.rarity) : null;
  const zoneName = ZONES[option.unlockZone - 1]?.name ?? "";
  const action = equipped ? (
    <span className="font-game grid min-h-10 place-items-center rounded-xl border-2 border-[#b07d00] bg-gradient-to-b from-[#ffe082] to-[#f2b63c] px-1 text-center text-[13px] font-bold text-[#5c3d00]">
      Equipped
    </span>
  ) : owned ? (
    <button type="button" onClick={() => controller.equipGear(option.id)}
      aria-label={`Equip ${option.name}`}
      className="font-game ph-buy-green min-h-10 px-2 py-1 text-[13px] font-bold">
      Equip
    </button>
  ) : !unlocked ? (
    <span className="font-game ph-buy-off grid min-h-10 place-items-center px-1 text-center text-[13px] font-bold">
      Locked
    </span>
  ) : (
    <button type="button" onClick={() => controller.buyGear(option.id)}
      aria-label={`Buy ${option.name} for ${fmt(cost, notation)} coins`}
      className={`font-game min-h-10 px-2 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
      Buy
    </button>
  );
  return (
    <div className="ph-lazy-card min-w-0 max-w-full">
      <div className={`flex items-stretch gap-2.5 rounded-2xl border-2 p-2.5 ${
          equipped
            ? "border-[#f2b63c] bg-gradient-to-b from-[#fff8e1] to-[#ffefc4] shadow-[0_3px_0_rgba(176,125,0,0.45)]"
            : "border-[#b9d7f2] bg-gradient-to-b from-white to-[#e8f4ff] shadow-[0_3px_0_rgba(70,83,138,0.35)]"}`}>
        <div className="grid w-[76px] shrink-0 place-items-center self-center rounded-xl px-1 py-1.5 ring-1"
          style={{
            background: rarity
              ? `radial-gradient(circle at 50% 42%, ${rarity.color}55, #dff2ff 82%)`
              : "#dff2ff",
            ["--tw-ring-color" as string]: rarity ? `${rarity.color}99` : "#b9d7f2",
          }}>
          <RodImage gearId={option.id} width={68} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <p className="font-game min-w-0 flex-1 text-[14px] font-bold leading-tight text-[#123a6e]">
              {option.name}
            </p>
            <button type="button" onClick={() => setDetail(true)}
              aria-label={`Details for ${option.name}`}
              style={{ minHeight: 0, minWidth: 0, height: 24, width: 24, padding: 0 }}
              className="font-game grid shrink-0 place-items-center rounded-full border-2 border-[#0b4f9e] bg-gradient-to-b from-[#54c4ff] to-[#1673d8] text-[12px] font-bold text-white shadow-[0_2px_0_rgba(8,48,110,0.55)]">
              i
            </button>
          </div>
          <p className="pt-0.5 text-[11px] font-bold leading-tight"
            style={{ color: option.rarity ? RARITY_TEXT_COLOR[option.rarity] : "#5b7a9e" }}>
            {rarity ? `${rarity.symbol} ${rarity.name} • ` : ""}
            Zone {option.unlockZone}{zoneName ? ` ${zoneName}` : ""}
          </p>
          <div className="flex flex-wrap gap-1 pt-1.5">
            <BuffChips mods={option.mods} />
          </div>
        </div>
        <div className="flex w-[70px] shrink-0 flex-col justify-center gap-1.5">
          <p className="font-game flex items-center justify-center gap-1 text-center text-[12px] font-bold leading-tight text-[#123a6e]">
            {equipped ? "In use"
              : owned ? "Owned"
              : cost === 0 ? "Free"
              : <><Coins size={13} className="text-[#b07d00]" />{fmt(cost, notation)}</>}
          </p>
          {action}
          {!owned && !unlocked && (
            <p className="flex items-center justify-center gap-0.5 text-center text-[10px] font-bold leading-tight text-[#5b7a9e]">
              <Lock size={10} aria-hidden="true" /> Zone {option.unlockZone}
            </p>
          )}
        </div>
      </div>
      {detail && (
        <BottomSheet title={option.name} onClose={() => setDetail(false)} blueGlass>
          <div className="mb-3 grid place-items-center rounded-3xl py-3 ring-1 ring-white/30"
            style={{
              background: rarity
                ? `radial-gradient(circle at 50% 42%, ${rarity.color}66, rgba(11,79,158,0.55) 80%)`
                : "rgba(11,79,158,0.55)",
            }}>
            <RodImage gearId={option.id} width={240}
              alt={`Picture of ${option.name}`} />
            {rarity && (
              <p className="font-game pt-1 text-sm font-bold text-white">
                {rarity.symbol} {rarity.name} • Zone {option.unlockZone} {zoneName}
              </p>
            )}
          </div>
          <p className="text-sm leading-relaxed text-white/90">{option.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-white/75">Status</span>
              <b>{equipped ? "Equipped" : owned ? "Owned" : unlocked ? "Not owned yet" : `Locked until Zone ${option.unlockZone}`}</b>
            </p>
            {!owned && (
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-white/75">Price</span>
                <b>{fmt(cost, notation)} coins</b>
              </p>
            )}
            {!owned && unlocked && !afford && eta && (
              <p className="text-sm font-semibold text-[#ffe082]">{eta}.</p>
            )}
          </div>
          <div className="pt-4">{action}</div>
        </BottomSheet>
      )}
    </div>
  );
}

/* Menu Joran tersendiri (paling kiri): 16 joran tangga
   rarity satu per zona, gambar sheet Andrian per joran.
   Semua 16 tampil sekaligus dalam daftar yang bisa digulir
   dan terang penuh, termasuk yang belum kebeli/terkunci
   (permintaan Andrian 31 Des 2026 malam: jangan cuma 3,
   jangan digelapkan); status terkunci cukup label Locked +
   harga + syarat zona di kartunya. Joran terpasang tampil
   sebagai hero horizontal ringkas biru menu di atas (bukan
   kartu gelap raksasa), gambarnya sama dengan yang di
   tangan character. */
export function JoranScreen({ controller }: { controller: GameController }) {
  const equippedId = useGameSelector((s) => s.gear.equipped.joran, "joran-bambu");
  const rods = gearOptionsForSlot("joran");
  const equipped = rods.find((o) => o.id === equippedId) ?? rods[0]!;
  const rarity = equipped.rarity ? rarityById(equipped.rarity) : null;
  return (
    <div className="ph-panel-scroll h-full w-full max-w-full overflow-x-hidden overflow-y-auto px-3 pb-4">
      <div className="mx-auto w-full min-w-0 max-w-full">
        <section className="mt-2 overflow-hidden rounded-3xl border-2 border-[#102a52] shadow-[0_4px_0_rgba(8,48,110,0.55)]"
          aria-label={`Equipped rod ${equipped.name}`}
          style={{
            background: rarity
              ? `radial-gradient(circle at 24% 42%, ${rarity.color}73, transparent 58%), linear-gradient(180deg, #54c4ff 0%, #1d8fe8 55%, #0b4f9e 100%)`
              : "linear-gradient(180deg, #54c4ff 0%, #1d8fe8 55%, #0b4f9e 100%)",
          }}>
          <div className="flex items-center gap-2 px-3 py-3">
            <div className="grid w-[38%] shrink-0 place-items-center">
              <RodImage gearId={equipped.id} width={150}
                alt={`Picture of the equipped ${equipped.name}`} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-game inline-block rounded-full border border-[#b07d00] bg-gradient-to-b from-[#ffe082] to-[#f2b63c] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#5c3d00]">
                EQUIPPED
              </span>
              <p className="font-game pt-1.5 text-[17px] font-bold leading-tight text-white"
                style={{ textShadow: "0 1.5px 0 rgba(8,48,110,0.85)" }}>
                {equipped.name}
              </p>
              <p className="pt-0.5 text-[12px] font-bold leading-tight text-[#d8f3ff]">
                {rarity ? `${rarity.symbol} ${rarity.name} • ` : ""}
                Zone {equipped.unlockZone} {ZONES[equipped.unlockZone - 1]?.name ?? ""}
              </p>
              <div className="flex flex-wrap gap-1 pt-2">
                <BuffChips mods={equipped.mods} light />
              </div>
            </div>
          </div>
        </section>
        <section className="mt-2.5" aria-label="Rod list">
          <div className="grid grid-cols-1 gap-2">
            {rods.map((option) => (
              <RodCard key={option.id} option={option}
                controller={controller} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* Menu Kru tersendiri: 16 tier pembantu otomatis
   (Kucing Pemancing sampai Jantung Semesta) dengan pilihan
   beli x1/x10/x100/Max, milestone, dan sinergi. */
export function KruScreen({ controller }: { controller: GameController }) {
  const [genFilter, setGenFilter] = useState<GenFilter>("semua");
  const [genSort, setGenSort] = useState<GenSort>("urutan");
  /* Kunci ringkas buat filter/sortir: jumlah dimiliki dan
     bendera terjangkau/terbuka. Tick koin yang tidak
     mengubah bendera tidak me-render ulang daftar. */
  const genKey = useGameSelector((s) => GENERATORS.map((g) => {
    const owned = s.generators[g.id] ?? 0;
    const purchase = generatorPurchase(g, owned, s.coins, 1);
    return `${owned}:${purchase.cost}:${purchase.afford ? 1 : 0}:${generatorUnlocked(s, g) ? 1 : 0}`;
  }).join("|"), "");

  const generators = useMemo(() => {
    const all = GENERATORS.map((def, index) => {
      const [owned = "0", cost = "0", afford = "0", unlocked = "0"] =
        (genKey.split("|")[index] ?? "").split(":");
      return {
        def, index, owned: Number(owned),
        cost: Number(owned) >= LEVEL_CAP ? Infinity : Number(cost),
        afford: afford === "1", unlocked: unlocked === "1",
      };
    });
    /* Tampil berurutan: yang dimiliki plus satu berikutnya
       di paling bawah (visibleGenerators di economy);
       saringan/urutan bekerja di dalam yang tampil saja. */
    const nextIndex = all.find((r) => r.owned === 0)?.index;
    const rows = all.filter((r) => r.owned > 0 || r.index === nextIndex);
    const filtered = rows.filter((r) =>
      genFilter === "semua" ? true
      : genFilter === "dimiliki" ? r.owned > 0
      : genFilter === "belum" ? r.unlocked && r.owned === 0
      : genFilter === "terjangkau" ? r.unlocked && r.afford
      : !r.unlocked);
    const sorted = [...filtered].sort((a, b) =>
      genSort === "harga" ? a.cost - b.cost
      : genSort === "penghasilan" ? b.def.cps - a.def.cps
      : genSort === "payback"
        ? (a.cost / Math.max(1, a.def.cps)) - (b.cost / Math.max(1, b.def.cps))
        : a.index - b.index);
    return sorted;
  }, [genKey, genFilter, genSort]);
  const genHidden = genKey
    ? Math.max(0, genKey.split("|")
        .filter((row) => Number(row.split(":")[0] ?? 0) === 0).length - 1)
    : 0;

  return (
    <div className="ph-panel-scroll h-full w-full max-w-full overflow-x-hidden overflow-y-auto px-3 pb-4">
      <div className="mx-auto w-full min-w-0 max-w-full">
        {/* Isi Kru di dalam card besar, sama seperti Item. */}
        <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
          aria-label="Automatic crew">
        {/* Urutan isi panel: deskripsi singkat, pilihan
            x1/x10/x100/Max, baru daftar kartu. */}
        <div className="pb-2">
          <BuyAmtSelector controller={controller} label="Crew buy amount" />
        </div>
        {generators.length === 0 ? (
          <EmptyState title="No crew match this filter"
            body="Nothing matches this filter yet."
            actionLabel="Show all crew"
            onAction={() => setGenFilter("semua")} />
        ) : (
          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
            {generators.map((row, i) => (
              <GeneratorCard key={row.def.id} def={row.def}
                controller={controller} first={i === 0} />
            ))}
          </div>
        )}
        {genHidden > 0 && (
          <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
            +{genHidden} more crew
          </p>
        )}
        </section>
        <details className="ph-panel mt-3 rounded-3xl px-3 py-1 ring-1 ring-[var(--border)]">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Filter &amp; sort crew
          </summary>
          <div className="flex flex-col gap-2 pb-3">
            <FilterChips label="Filter crew" value={genFilter} onPick={setGenFilter}
              options={[
                { value: "semua", text: "All" },
                { value: "dimiliki", text: "Owned" },
                { value: "belum", text: "Not owned" },
                { value: "terjangkau", text: "Affordable" },
                { value: "terkunci", text: "Locked" },
              ]} />
            <FilterChips label="Sort crew" value={genSort} onPick={setGenSort}
              options={[
                { value: "urutan", text: "Order" },
                { value: "harga", text: "Lowest price" },
                { value: "penghasilan", text: "Highest income" },
                { value: "payback", text: "Fastest payback" },
              ]} />
          </div>
        </details>

        <div className="pt-4">
          <SynergySection />
        </div>
        <BonusSummary />
      </div>
    </div>
  );
}

/* Menu Talenta tersendiri: enam upgrade level mentok
   500 (Joran Sakti, Umpan Wangi, Reel Kilat, Tas
   Pendingin, Magnet Koin, Lampu Dermaga). Skill bukan di
   sini lagi (permintaan Andrian 1 Jan 2027): menu Skill
   sendiri di header, sejajar Mission/Boss/Event. */
export function TalentaScreen({ controller }: { controller: GameController }) {
  const [upFilter, setUpFilter] = useState<UpFilter>("semua");
  const [upSort, setUpSort] = useState<UpSort>("urutan");
  const upKey = useGameSelector((s) => UPGRADES.map((u) => {
    const level = up(s, u.id);
    const cost = upgradeCost(u.cost, u.growth, level);
    return `${level}:${cost}:${level < LEVEL_CAP && s.coins >= cost ? 1 : 0}`;
  }).join("|"), "");

  const upgrades = useMemo(() => {
    const all = UPGRADES.map((def, index) => {
      const [level = "0", cost = "0", afford = "0"] =
        (upKey.split("|")[index] ?? "").split(":");
      return {
        def, index, level: Number(level),
        cost: Number(level) >= LEVEL_CAP ? Infinity : Number(cost),
        afford: afford === "1",
      };
    });
    /* Tampil berurutan sama seperti Kru: yang sudah
       berlevel plus satu berikutnya di paling bawah. */
    const nextIndex = all.find((r) => r.level === 0)?.index;
    const rows = all.filter((r) => r.level > 0 || r.index === nextIndex);
    const filtered = rows.filter((r) =>
      upFilter === "semua" || r.afford);
    return [...filtered].sort((a, b) =>
      upSort === "harga" ? a.cost - b.cost
      : upSort === "level" ? b.level - a.level
      : a.index - b.index);
  }, [upKey, upFilter, upSort]);
  const upHidden = upKey
    ? Math.max(0, upKey.split("|")
        .filter((row) => Number(row.split(":")[0] ?? 0) === 0).length - 1)
    : 0;

  return (
    <div className="ph-panel-scroll h-full w-full max-w-full overflow-x-hidden overflow-y-auto px-3 pb-4">
      <div className="mx-auto w-full min-w-0 max-w-full">
        {/* Isi Talenta di dalam card besar, sama seperti Item. */}
        <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
          aria-label="Talents, max level 500">
        {/* Urutan sama seperti Kru: deskripsi singkat,
            pilihan x1/x10/x100/Max, baru daftar kartu. */}
        <div className="pb-2">
          <BuyAmtSelector controller={controller} label="Talent level-up amount" />
        </div>
        {upgrades.length === 0 ? (
          <EmptyState title="No affordable talents yet"
            body="Not enough coins yet."
            actionLabel="Show all talents"
            onAction={() => setUpFilter("semua")} />
        ) : (
          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
            {upgrades.map((row) => (
              <UpgradeCard key={row.def.id} def={row.def} controller={controller} />
            ))}
          </div>
        )}
        {upHidden > 0 && (
          <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
            +{upHidden} more talents
          </p>
        )}
        </section>
        <details className="ph-panel mt-3 rounded-3xl px-3 py-1 ring-1 ring-[var(--border)]">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Filter &amp; sort talents
          </summary>
          <div className="flex flex-col gap-2 pb-3">
            <FilterChips label="Filter talents" value={upFilter} onPick={setUpFilter}
              options={[
                { value: "semua", text: "All" },
                { value: "terjangkau", text: "Affordable" },
              ]} />
            <FilterChips label="Sort talents" value={upSort} onPick={setUpSort}
              options={[
                { value: "urutan", text: "Order" },
                { value: "harga", text: "Lowest price" },
                { value: "level", text: "Highest level" },
              ]} />
          </div>
        </details>
        <BonusSummary />
      </div>
    </div>
  );
}
