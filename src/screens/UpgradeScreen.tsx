import { useMemo, useState, type ReactNode } from "react";
import { Coins, Gem, Lock, Sparkles, Wrench } from "lucide-react";
import { GameIcon } from "../components/GameIcon";
import { RodImage, rodImageFor } from "../components/RodIcon";
import { PopupCard } from "../components/PopupCard";
import { SkillTreeMap } from "../components/SkillTreeMap";
import { SKILL_BRANCHES, SKILLS, type SkillLayer } from "../data/skills";
import { BeforeAfter, BottomSheet, EmptyState, FilterChips } from "../components/Ui";
import {
  GENERATORS, UPGRADES, ZONES, rarityById,
  type GeneratorDef, type UpgradeDef,
} from "../data/gameData";
import {
  castMs, clickMult, critChance, critMult, effIncomePerSec,
  generatorEachCps, generatorUnlocked, generatorMilestoneMult,
  generatorNextMilestone, generatorPurchase, generatorSynergyMult,
  offlineRate, pearlMult, prestigeMult, rarityWeights, skillStatus, styleOf,
  synergyStatuses, tasMultOf, up, upgradeCost, upgradePurchase,
  visibleGearOptions, zoneBonus,
} from "../engine/economy";
import {
  GEAR_SLOTS, gearCost, gearOptionsForSlot, type GearOption,
} from "../data/gear";
import { fmt } from "../engine/format";
import {
  durationText, pelayaranTreeUnlocked, timeToAffordSec,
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
  `×${n >= 100 ? fmt(n) : n.toFixed(2).replace(".", ",")}`;

/* ETA mampu beli sebagai teks berkuantisasi: tick koin hanya
   me-render ulang kartu saat perkiraannya berubah berarti. */
function useEtaText(cost: number): string {
  return useGameSelector((s) => {
    const sec = timeToAffordSec(cost, s.coins, effIncomePerSec(s));
    if (sec === null) return "waktu belum bisa diperkirakan";
    if (sec === 0) return "";
    return `mampu dalam ${durationText(Math.round(sec / 5) * 5)} bila terus mancing`;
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
    <div className={`ph-ribbon-card ml-1 ${locked ? "opacity-80 saturate-50" : ""}`}>
      <span className="ph-ribbon-icon" aria-hidden="true">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="ph-ribbon-title">
          <span className="font-game min-w-0 truncate text-[14px] font-bold leading-tight">
            {title}
          </span>
        </div>
        {/* Ruang kanan buat ikon info kecil supaya deskripsi
            singkat tidak pernah tertutup ikon. */}
        <div className={`min-h-[36px] py-1 pl-[48px] ${onInfo ? "pr-8" : "pr-2"}`}>{children}</div>
      </div>
      {onInfo && (
        <button type="button" onClick={onInfo} aria-label={infoLabel ?? `Detail ${title}`}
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
          aria-label={n === "max" ? "Beli sebanyak mungkin" : `Beli ${n} sekaligus`}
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
  const unlockZoneName = ZONES[def.unlockZone - 1]?.name ?? `zona ${def.unlockZone}`;
  const buyAmount = Math.max(1, amount);
  const eachAfter = each *
    (generatorMilestoneMult(owned + buyAmount) / milestoneMult);
  const totalBefore = each * owned;
  const totalAfter = eachAfter * (owned + buyAmount);

  if (!unlocked) {
    return (
      <RibbonCard locked
        icon={<Lock size={22} />}
        title={def.name}
        price={<><Coins size={14} /> {fmt(def.cost, notation)}</>}
        action={<span className="font-game ph-buy-off grid min-h-10 place-items-center px-2 text-[13px] font-bold">Terkunci</span>}>
        <span className="block truncate text-[12px] font-semibold leading-tight text-[#c22e2e]">
          Buka zona {def.unlockZone} ({unlockZoneName}) dulu.
        </span>
        <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
          +{fmt(def.cps, notation)}/detik dasar
        </span>
      </RibbonCard>
    );
  }
  return (
    <div data-tutorial={first ? "upgrade-first" : undefined}>
    <RibbonCard
      icon={<GameIcon name={def.icon} size={26} />}
      title={`${def.name} [${owned}]`}
      onInfo={() => setDetail(true)}
      infoLabel={`Detail ${def.name}, dimiliki ${owned}`}
      price={<><Coins size={14} /> {fmt(cost, notation)}</>}
      action={
        <button type="button" onClick={() => controller.buyGenerator(def.id)}
          aria-label={amount > 0
            ? `Beli ${amount} ${def.name} seharga ${fmt(cost, notation)} koin`
            : `Beli ${def.name} seharga ${fmt(cost, notation)} koin, koin belum cukup`}
          className={`font-game min-h-10 whitespace-nowrap px-2 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
          Beli{buyAmount > 1 ? ` ×${buyAmount}` : ""}
        </button>
      }>
      <span className="block truncate text-[12px] font-semibold leading-tight text-[#1d6fd1]">
        +{fmt(each, notation)}/detik tiap satu
        {synergyMult > 1 ? ` • sinergi ${mult(synergyMult)}` : ""}
      </span>
      <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
        +{fmt(totalBefore, notation)} → +{fmt(totalAfter, notation)}/dtk
        {nextMilestone && owned > 0 ? ` • milestone ${nextMilestone}` : ""}
        {!afford && eta ? ` • ${eta}` : ""}
      </span>
    </RibbonCard>
      {detail && (
        <BottomSheet title={def.name} onClose={() => setDetail(false)}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{def.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Dimiliki</span><b>{owned} unit</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Tiap satu sekarang</span>
              <b>+{fmt(each, notation)}/detik</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Total jenis ini</span>
              <b>+{fmt(totalBefore, notation)} → +{fmt(totalAfter, notation)}/detik</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Milestone</span>
              <b>{mult(milestoneMult)}{nextMilestone ? `, berikutnya ${nextMilestone} unit` : ", semua tercapai"}</b>
            </p>
            {!afford && eta && <p className="text-sm font-semibold text-[#ffc93c]">{eta}.</p>}
          </div>
          <button type="button" onClick={() => controller.buyGenerator(def.id)}
            aria-label={`Beli ${buyAmount} ${def.name} seharga ${fmt(cost, notation)} koin`}
            className={`font-game mt-4 min-h-11 w-full rounded-full px-5 py-3 text-lg font-bold ${
              afford ? "ph-nav-active" : "bg-black/25 text-[var(--dim)]"}`}>
            Beli {buyAmount} • {fmt(cost, notation)} koin
          </button>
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
  const next: GameState = {
    ...s, upgrades: { ...s.upgrades, [def.id]: level + Math.max(1, amount) },
  };
  const pct = (x: number) => `${(x * 100).toFixed(1).replace(".", ",")}%`;
  switch (def.id) {
    case "joran":
      return { label: "Pengali tangkapan manual", before: mult(clickMult(s)), after: mult(clickMult(next)) };
    case "umpan": {
      const share = (st: GameState) => {
        const w = rarityWeights(st);
        const total = w.reduce((a, b) => a + b, 0);
        return total > 0 ? w.slice(2).reduce((a, b) => a + b, 0) / total : 0;
      };
      return { label: "Peluang Epik ke atas", before: pct(share(s)), after: pct(share(next)) };
    }
    case "reel":
      return {
        label: "Jeda lemparan",
        before: `${(castMs(s) / 1000).toFixed(2).replace(".", ",")} dtk`,
        after: `${(castMs(next) / 1000).toFixed(2).replace(".", ",")} dtk`,
      };
    case "tas":
      return { label: "Pengali penghasilan otomatis dasar", before: mult(tasMultOf(s)), after: mult(tasMultOf(next)) };
    case "magnet":
      return {
        label: "Tangkapan kritis",
        before: `${pct(critChance(s))} (${mult(critMult(s))})`,
        after: `${pct(critChance(next))} (${mult(critMult(next))})`,
      };
    case "lampu":
      return { label: "Laju penghasilan offline", before: pct(offlineRate(s)), after: pct(offlineRate(next)) };
    default:
      return { label: "Level", before: `Lv${level}`, after: `Lv${level + Math.max(1, amount)}` };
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
  const buyAmount = Math.max(1, amount);
  const effectKey = useGameSelector((s) => {
    const e = upgradeEffect(s, def,
      upgradePurchase(def, up(s, def.id), s.coins, controller.buyAmt).amount);
    return `${e.label}|${e.before}|${e.after}`;
  }, "");
  const [label = "", before = "", after = ""] = effectKey.split("|");
  const eta = useEtaText(cost);
  return (
    <div>
    <RibbonCard
      icon={<GameIcon name={def.icon} size={26} />}
      title={`${def.name} [${level}]`}
      onInfo={() => setDetail(true)}
      infoLabel={`Detail ${def.name} level ${level}`}
      price={<><Coins size={14} /> {fmt(cost, notation)}</>}
      action={
        <button type="button" onClick={() => controller.buyUpgrade(def.id)}
          aria-label={`Naikkan ${def.name} ${buyAmount} level ke level ${level + buyAmount} seharga ${fmt(cost, notation)} koin`}
          className={`font-game min-h-10 whitespace-nowrap px-1 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
          {buyAmount > 1 ? `Naik ×${buyAmount}` : "Tingkatkan"}
        </button>
      }>
      {label && <BeforeAfter label={label} before={before} after={after} />}
      <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
        Level {level} → {level + buyAmount}{!afford && eta ? ` • ${eta}` : ""}
      </span>
    </RibbonCard>
      {detail && (
        <BottomSheet title={`${def.name} Lv${level}`} onClose={() => setDetail(false)}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">{def.desc}</p>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">{label}</span>
              <b>{before} → {after}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Harga {buyAmount} level berikutnya</span>
              <b>{fmt(cost, notation)} koin</b>
            </p>
            {!afford && eta && <p className="text-sm font-semibold text-[#ffc93c]">{eta}.</p>}
          </div>
          <button type="button" onClick={() => controller.buyUpgrade(def.id)}
            aria-label={`Naikkan ${def.name} ${buyAmount} level ke level ${level + buyAmount} seharga ${fmt(cost, notation)} koin`}
            className={`font-game mt-4 min-h-11 w-full rounded-full px-5 py-3 text-lg font-bold ${
              afford ? "ph-nav-active" : "bg-black/25 text-[var(--dim)]"}`}>
            Naik ke Lv{level + buyAmount} • {fmt(cost, notation)} koin
          </button>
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
  const names: Record<string, string> = {
    "rantai-dermaga": "Rantai Dermaga (Kucing + Teman + Perahu)",
    "armada-pintar": "Armada Pintar (Jaring + Drone + Kapal)",
    "penjaga-palung": "Penjaga Palung (Armada + Stasiun + Gerbang)",
    "pelabuhan-awan": "Pelabuhan Awan (Pelabuhan Terapung + Menara Arus + Kota Dermaga)",
    "jantung-cermin": "Jantung Cermin (Armada Awan + Stasiun Matahari + Cermin Samudra + Jantung Semesta)",
  };
  return (
    <section className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]" aria-label="Sinergi pembantu">
      <h3 className="font-game font-bold">Sinergi Pembantu</h3>
      <p className="pb-2 text-xs text-[var(--dim)]">
        Sinergi aktif bila semua anggotanya mencapai jumlah minimum; produksi
        tiap anggota dikali ×1,28. Menyeimbangkan trio bisa mengalahkan
        menumpuk satu jenis termurah.
      </p>
      <div className="grid gap-1.5 md:grid-cols-2">
        {parsed.map((syn) => (
          <div key={syn.id} className={`rounded-2xl p-2.5 ring-1 ${
            syn.active ? "bg-emerald-500/15 ring-emerald-400/60" : "bg-black/20 ring-[var(--border)]"}`}>
            <p className="font-game text-sm font-bold leading-tight">{names[syn.id] ?? syn.id}</p>
            <p className="pt-0.5 text-xs text-[var(--dim)]">
              {syn.active
                ? `AKTIF ×1,28 (jumlah ${syn.counts.split("/").join(" / ")})`
                : `Belum aktif: butuh ${syn.need} tiap anggota (sekarang ${syn.counts.split("/").join(" / ")})`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* Efek singkat satu baris dari mods (kartu Item ringkas);
   deskripsi panjang hanya di popup tombol i. */
function gearShortEffect(option: GearOption): string {
  const m = option.mods;
  /* Persen persis, termasuk setengah persen (kritis +1,5%,
     offline +1,5%) — jangan dibulatkan jadi +2%. */
  const pctNum = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
  const pct = (v: number) => `${v >= 1 ? "+" : "−"}${pctNum(Math.abs((v - 1) * 100))}%`;
  const parts: string[] = [];
  if (m.manual) parts.push(`Manual ${pct(m.manual)}`);
  if (m.idle) parts.push(`Otomatis ${pct(m.idle)}`);
  if (m.castFactor) parts.push(`Lempar ${m.castFactor < 1 ? "lebih cepat" : "lebih lambat"} ${Math.abs(Math.round((m.castFactor - 1) * 100))}%`);
  if (m.tensionGain) parts.push(`Tegangan ${pct(m.tensionGain)}`);
  if (m.tensionRecover) parts.push(`Pulih tegangan ${pct(m.tensionRecover)}`);
  if (m.reelRate) parts.push(`Gulung ${pct(m.reelRate)}`);
  if (m.rareWeight) parts.push(`Epik+ ×${String(m.rareWeight).replace(".", ",")}`);
  if (m.mutation) parts.push(`Mutasi ×${String(m.mutation).replace(".", ",")}`);
  if (m.critChanceAdd) parts.push(`Kritis ${m.critChanceAdd > 0 ? "+" : "−"}${pctNum(Math.abs(m.critChanceAdd * 100))}%`);
  if (m.critMultAdd) parts.push(`Nilai kritis ${m.critMultAdd > 0 ? "+" : "−"}${String(Math.abs(m.critMultAdd)).replace(".", ",")}×`);
  if (m.win) parts.push(`Menang minigame ${pct(m.win)}`);
  if (m.skip) parts.push(`Skip minigame ${pct(m.skip)}`);
  if (m.fail) parts.push(`Sisik lepas ${pct(m.fail)}`);
  if (m.bigValue) parts.push(`Ikan besar ${pct(m.bigValue)}`);
  if (m.smallValue) parts.push(`Ikan kecil ${pct(m.smallValue)}`);
  if (m.bossReward) parts.push(`Hadiah bos ${pct(m.bossReward)}`);
  if (m.offlineRateAdd) parts.push(`Offline ${m.offlineRateAdd > 0 ? "+" : "−"}${pctNum(Math.abs(m.offlineRateAdd * 100))}%`);
  if (m.goldenFreq) parts.push(`Ikan Emas ${pct(m.goldenFreq)}`);
  if (m.goldenBonus) parts.push(`Bonus Emas ${pct(m.goldenBonus)}`);
  return parts.length ? parts.join(" • ") : "Seimbang";
}

/* Warna rarity versi gelap buat kartu Item yang terang
   (warna rarity asli terlalu pucat di latar krem). */
const RARITY_TEXT_COLOR: Record<string, string> = {
  biasa: "#4a7d8c", langka: "#1273a8", epik: "#7c3aed",
  legendaris: "#b07d00", mitos: "#d6336c", ilahi: "#a97b00",
  kosmik: "#9333ea",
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
  const unlockZoneName = ZONES[option.unlockZone - 1]?.name ?? `zona ${option.unlockZone}`;
  const gearAction = equipped ? (
    <span className="font-game ph-buy-off grid min-h-10 place-items-center px-1 text-center text-[13px] font-bold">Dipakai</span>
  ) : owned ? (
    <button type="button" onClick={() => controller.equipGear(option.id)}
      aria-label={`Pakai ${option.name}`}
      className="font-game ph-buy-green min-h-10 px-2 py-1 text-[13px] font-bold">
      Pakai
    </button>
  ) : !unlocked ? (
    <span className="font-game ph-buy-off grid min-h-10 place-items-center px-1 text-center text-[13px] font-bold">Terkunci</span>
  ) : (
    <button type="button" onClick={() => controller.buyGear(option.id)}
      aria-label={`Beli ${option.name} seharga ${fmt(cost, notation)} koin`}
      className={`font-game min-h-10 px-2 py-1 text-[13px] font-bold ${afford ? "ph-buy-green" : "ph-buy-off"}`}>
      Beli
    </button>
  );
  return (
    <div>
    <RibbonCard locked={!bright && !unlocked && !owned}
      icon={option.slot === "joran" && rodImageFor(option.id)
        ? <RodImage gearId={option.id} width={54} />
        : <GameIcon name={GEAR_SLOTS.find((g) => g.id === option.slot)?.icon ?? "wrench"} size={26} />}
      title={option.name}
      onInfo={() => setDetail(true)}
      infoLabel={`Detail peralatan ${option.name}`}
      price={owned || cost === 0
        ? <span className="text-sm">{equipped ? "Terpasang" : owned ? "Dimiliki" : "Gratis"}</span>
        : <><Coins size={14} /> {fmt(cost, notation)}</>}
      action={gearAction}>
      <span className="block truncate text-[12px] font-semibold leading-tight text-[#1d6fd1]">
        {gearShortEffect(option)}
      </span>
      <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
        {option.rarity && (
          <b style={{ color: RARITY_TEXT_COLOR[option.rarity] }}>
            {rarityById(option.rarity).symbol} {rarityById(option.rarity).name}
            {" • "}
          </b>
        )}
        {GEAR_SLOTS.find((g) => g.id === option.slot)?.name}
        {equipped ? " • ✓ Terpasang" : owned ? " • Dimiliki" : ""}
        {!owned && !unlocked ? ` • Buka zona ${option.unlockZone} (${unlockZoneName}) dulu` : ""}
        {!owned && unlocked && !afford && eta ? ` • ${eta}` : ""}
      </span>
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
                alt={`Gambar ${option.name}`} />
              {option.rarity && (
                <p className="font-game pt-1 text-sm font-bold"
                  style={{ color: rarityById(option.rarity).color }}>
                  {rarityById(option.rarity).symbol} {rarityById(option.rarity).name}
                  {" • "}Zona {option.unlockZone} {unlockZoneName}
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
              <span className="text-[var(--dim)]">Terbuka di</span>
              <b>Zona {option.unlockZone} {unlockZoneName}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Status</span>
              <b>{equipped ? "Terpasang" : owned ? "Dimiliki" : unlocked ? "Belum dimiliki" : `Terkunci sampai zona ${option.unlockZone}`}</b>
            </p>
            {!owned && (
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Harga sekali beli</span>
                <b>{fmt(cost, notation)} koin</b>
              </p>
            )}
            <p className="text-sm text-[var(--dim)]">
              Peralatan dimiliki selamanya dan tidak hilang saat Pindah
              Musim maupun Pelayaran. Pasang yang cocok dengan cuaca,
              zona, dan bos yang kamu hadapi.
            </p>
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
   (paling kiri), jadi Item tinggal 5 slot peralatan lain. */
const ITEM_SLOTS = GEAR_SLOTS.filter((slot) => slot.id !== "joran");

function GearSection({ controller }: { controller: GameController }) {
  /* Tampil berurutan per slot: yang dimiliki/terbuka zona
     plus satu terkunci berikutnya; terkunci sesudahnya
     baru muncul setelah yang paling bawah dibeli/terbuka. */
  const visibleKey = useGameSelector((s) => ITEM_SLOTS.map((slot) =>
    visibleGearOptions(s, slot.id).map((o) => o.id).join(",")).join("|"), "");
  const visibleBySlot = new Map(ITEM_SLOTS.map((slot, i) => [
    slot.id, new Set((visibleKey.split("|")[i] ?? "").split(",").filter(Boolean)),
  ]));
  const hiddenCount = ITEM_SLOTS.reduce(
    (sum, slot) => sum + gearOptionsForSlot(slot.id).length, 0) -
    [...visibleBySlot.values()].reduce((sum, ids) => sum + ids.size, 0);
  return (
    <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
      aria-label="Item peralatan pilihan">
      <h3 className="font-game flex items-center gap-2 text-[15px] font-bold">
        <Wrench size={19} className="text-[#7ef0c1]" /> Peralatan Pilihan
      </h3>
      <p className="truncate pb-1.5 text-[11px] text-[var(--dim)]">
        Dibeli sekali, dimiliki selamanya, tidak hilang saat Pindah Musim/Pelayaran. Detail di tombol i.
      </p>
      <div className="flex flex-col gap-2.5">
        {ITEM_SLOTS.map((slot) => (
          <div key={slot.id}>
            <p className="font-game flex items-center gap-1.5 pb-1 text-[13px] font-bold">
              <GameIcon name={slot.icon} size={16} /> {slot.name}
              <span className="text-[11px] font-semibold text-[var(--dim)]">• {slot.hint}</span>
            </p>
            <div className="grid gap-1.5">
              {gearOptionsForSlot(slot.id)
                .filter((option) => visibleBySlot.get(slot.id)?.has(option.id))
                .map((option) => (
                  <GearOptionCard key={option.id} option={option} controller={controller} />
                ))}
            </div>
          </div>
        ))}
      </div>
      {hiddenCount > 0 && (
        <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
          Masih ada {hiddenCount} peralatan lagi — muncul berurutan setelah
          yang terkunci di tiap slot dibeli atau zonanya terbuka.
        </p>
      )}
    </section>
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
      Bonus sekarang: joran ×{fmt(click, notation)} • otomatis ×{fmt(auto, notation)} • permata ×{prestige.toFixed(1).replace(".", ",")}
      {pearl > 1 ? ` • mutiara ×${fmt(pearl, notation)}` : ""}
      {styleIdle !== 1 ? ` • gaya musim idle ×${styleIdle.toFixed(2).replace(".", ",")}` : ""}
      {" "}• kritis {critPct}% (×{fmt(critX, notation)})
    </p>
  );
}

type GenFilter = "semua" | "dimiliki" | "belum" | "terjangkau" | "terkunci";
type GenSort = "urutan" | "harga" | "penghasilan" | "payback";
type UpFilter = "semua" | "terjangkau";
type UpSort = "urutan" | "harga" | "level";

/* Menu Item tersendiri (bukan tab di dalam panel Upgrade):
   pilihan Peralatan selain joran, 5 slot x 3 pilihan. */
export function ItemScreen({ controller }: { controller: GameController }) {
  return (
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <GearSection controller={controller} />
      </div>
    </div>
  );
}


/* Menu Joran tersendiri (paling kiri): 16 joran tangga
   rarity satu per zona, gambar sheet Andrian per joran.
   Semua 16 tampil sekaligus dalam daftar yang bisa digulir
   dan terang penuh, termasuk yang belum kebeli/terkunci
   (permintaan Andrian 31 Des 2026 malam: jangan cuma 3,
   jangan digelapkan); status terkunci cukup label
   Terkunci + harga + syarat zona di kartunya.
   Joran terpasang tampil besar di atas dan gambarnya sama
   dengan yang di tangan character (warna equip). */
export function JoranScreen({ controller }: { controller: GameController }) {
  const equippedId = useGameSelector((s) => s.gear.equipped.joran, "joran-bambu");
  const rods = gearOptionsForSlot("joran");
  const equipped = rods.find((o) => o.id === equippedId) ?? rods[0]!;
  return (
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <section className="mt-2 overflow-hidden rounded-3xl ring-1 ring-[var(--border)]"
          aria-label={`Joran terpasang ${equipped.name}`}
          style={{
            background: equipped.rarity
              ? `radial-gradient(circle at 50% 38%, ${rarityById(equipped.rarity).color}66, #12163d 80%)`
              : "#12163d",
          }}>
          <div className="grid place-items-center px-3 pb-2.5 pt-3">
            <RodImage gearId={equipped.id} width={252}
              alt={`Gambar ${equipped.name} yang terpasang`} />
            <p className="font-game pt-1 text-center text-[16px] font-bold leading-tight"
              style={{ color: "#ffffff", textShadow: "0 1.5px 0 rgba(0,0,0,0.5)" }}>
              {equipped.name}
            </p>
            <p className="text-center text-[12px] font-semibold leading-tight"
              style={{ color: equipped.rarity ? rarityById(equipped.rarity).color : "#cdd6ff" }}>
              {equipped.rarity
                ? `${rarityById(equipped.rarity).symbol} ${rarityById(equipped.rarity).name} • `
                : ""}
              Zona {equipped.unlockZone} {ZONES[equipped.unlockZone - 1]?.name ?? ""}
              {" • Terpasang"}
            </p>
            <p className="pt-0.5 text-center text-[12px] font-semibold leading-tight text-[#a8e8ff]">
              {gearShortEffect(equipped)}
            </p>
          </div>
        </section>
        <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
          aria-label="Daftar joran">
          <p className="truncate pb-1.5 text-[11px] text-[var(--dim)]">
            16 joran, satu per zona. Dibeli sekali, dimiliki selamanya. Detail di tombol i.
          </p>
          <div className="grid gap-1.5">
            {rods.map((option) => (
              <GearOptionCard key={option.id} option={option}
                controller={controller} bright />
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
        def, index, owned: Number(owned), cost: Number(cost),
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
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        {/* Isi Kru di dalam card besar, sama seperti Item. */}
        <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
          aria-label="Kru pembantu otomatis">
        {/* Urutan isi panel: deskripsi singkat, pilihan
            x1/x10/x100/Max, baru daftar kartu. */}
        <p className="truncate pb-1.5 text-[11px] text-[var(--dim)]">
          Tanpa batas level • milestone ×1,38 • ketuk kartu buat detail
        </p>
        <div className="pb-2">
          <BuyAmtSelector controller={controller} label="Jumlah beli pembantu" />
        </div>
        {generators.length === 0 ? (
          <EmptyState title="Tidak ada pembantu di saringan ini"
            body="Belum ada pembantu yang cocok. Mancing lagi buat menambah koin, atau tampilkan semua pembantu."
            actionLabel="Tampilkan semua pembantu"
            onAction={() => setGenFilter("semua")} />
        ) : (
          <div className="grid gap-1.5 md:grid-cols-2">
            {generators.map((row, i) => (
              <GeneratorCard key={row.def.id} def={row.def}
                controller={controller} first={i === 0} />
            ))}
          </div>
        )}
        {genHidden > 0 && (
          <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
            Masih ada {genHidden} kru lagi — muncul berurutan setelah
            opsi berikutnya dibeli.
          </p>
        )}
        </section>
        <details className="ph-panel mt-3 rounded-3xl px-3 py-1 ring-1 ring-[var(--border)]">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Saring &amp; urutkan pembantu
          </summary>
          <div className="flex flex-col gap-2 pb-3">
            <FilterChips label="Saring pembantu" value={genFilter} onPick={setGenFilter}
              options={[
                { value: "semua", text: "Semua" },
                { value: "dimiliki", text: "Dimiliki" },
                { value: "belum", text: "Belum punya" },
                { value: "terjangkau", text: "Terjangkau" },
                { value: "terkunci", text: "Terkunci" },
              ]} />
            <FilterChips label="Urutkan pembantu" value={genSort} onPick={setGenSort}
              options={[
                { value: "urutan", text: "Urutan" },
                { value: "harga", text: "Harga termurah" },
                { value: "penghasilan", text: "Penghasilan terbesar" },
                { value: "payback", text: "Balik modal tercepat" },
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

/* Tombol pohon skill di paling atas menu Talenta: Skill
   Musim dan Skill Pelayaran, UI-nya kartu ribbon yang
   sama persis dengan kartu menu lain (Joran/Item/Kru/
   Talenta). Dipencet Buka, pohonnya muncul sebagai popup
   layar penuh sendiri-sendiri, jadi panel Talenta tidak
   dipenuhi peta pohon. Pelayaran terkunci sampai
   Pelayaran pertama. Ikon Musim di HUD tetap buat Pindah
   Musim/permata. */
function SkillTreeMenuButton({ layer, onOpen }: {
  layer: SkillLayer; onOpen: () => void;
}) {
  const musim = layer === "musim";
  const balance = useGameSelector(
    (s) => (musim ? s.gems : s.pearls), 0);
  const owned = useGameSelector(
    (s) => (musim ? s.musimSkills : s.pelayaranSkills).length, 0);
  const available = useGameSelector(
    (s) => SKILLS.filter((def) =>
      def.layer === layer && skillStatus(s, def) === "available").length, 0);
  const unlocked = useGameSelector(
    (s) => musim || pelayaranTreeUnlocked(s), musim);
  const branches = SKILL_BRANCHES.filter((b) => b.layer === layer);
  const name = musim ? "Skill Musim" : "Skill Pelayaran";
  const currency = musim ? "permata" : "mutiara";
  return (
    <RibbonCard
      icon={<GameIcon name="skill-tree" size={26} />}
      title={`${name} [${owned}/12]`}
      locked={!unlocked}
      price={musim
        ? <><Gem size={14} /> {fmt(balance)}</>
        : <><Sparkles size={14} /> {fmt(balance)}</>}
      action={unlocked ? (
        <button type="button" onClick={onOpen}
          aria-label={`Buka ${name} layar penuh, pohon skill ${branches.map((b) => b.name).join(", ")}. Saldo ${fmt(balance)} ${currency}, ${owned} dari 12 node dimiliki${available > 0 ? `, ${available} skill bisa diambil sekarang` : ""}.`}
          className="font-game ph-buy-green min-h-10 whitespace-nowrap px-1 py-1 text-[13px] font-bold">
          Buka
        </button>
      ) : (
        <button type="button" disabled
          aria-label={`${name} terkunci. Terbuka sesudah Pelayaran pertamamu.`}
          className="font-game ph-buy-off flex min-h-10 items-center justify-center gap-1 whitespace-nowrap px-1 py-1 text-[13px] font-bold">
          <Lock size={13} /> Terkunci
        </button>
      )}>
      <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
        {musim
          ? branches.map((b) => b.name).join(" • ")
          : "Arus Pulang • Abadi • Samudra"}
      </span>
      <span className="block truncate text-[11px] leading-tight text-[var(--dim)]">
        {unlocked
          ? `${owned}/12 node${available > 0 ? ` • ${available} bisa diambil` : ` • pakai ${currency}`}`
          : "Sesudah Pelayaran pertama"}
      </span>
    </RibbonCard>
  );
}

/* Menu Talenta tersendiri: tombol Skill Musim dan Skill
   Pelayaran di atas,
   lalu enam upgrade level tanpa batas (Joran Sakti,
   Umpan Wangi, Reel Kilat, Tas Pendingin, Magnet Koin,
   Lampu Dermaga). */
export function TalentaScreen({ controller }: { controller: GameController }) {
  const [openSkillLayer, setOpenSkillLayer] =
    useState<SkillLayer | null>(null);
  const [upFilter, setUpFilter] = useState<UpFilter>("semua");
  const [upSort, setUpSort] = useState<UpSort>("urutan");
  const upKey = useGameSelector((s) => UPGRADES.map((u) => {
    const level = up(s, u.id);
    const cost = upgradeCost(u.cost, u.growth, level);
    return `${level}:${cost}:${s.coins >= cost ? 1 : 0}`;
  }).join("|"), "");

  const upgrades = useMemo(() => {
    const all = UPGRADES.map((def, index) => {
      const [level = "0", cost = "0", afford = "0"] =
        (upKey.split("|")[index] ?? "").split(":");
      return {
        def, index, level: Number(level), cost: Number(cost),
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
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        {/* Isi Talenta di dalam card besar, sama seperti Item. */}
        <section className="mt-2 ph-panel rounded-3xl p-2.5 ring-1 ring-[var(--border)]"
          aria-label="Talenta tanpa batas">
        {/* Pohon skill paling atas: tombolnya sama gaya
            kartu menu lain, dipencet Buka baru pohonnya
            muncul layar penuh sendiri-sendiri. */}
        <div className="grid gap-1.5 pb-2.5">
          <SkillTreeMenuButton layer="musim"
            onOpen={() => setOpenSkillLayer("musim")} />
          <SkillTreeMenuButton layer="pelayaran"
            onOpen={() => setOpenSkillLayer("pelayaran")} />
        </div>
        {/* Urutan sama seperti Kru: deskripsi singkat,
            pilihan x1/x10/x100/Max, baru daftar kartu. */}
        <p className="truncate pb-1.5 text-[11px] text-[var(--dim)]">
          Tanpa batas level • efek naik tiap level • ketuk kartu buat detail
        </p>
        <div className="pb-2">
          <BuyAmtSelector controller={controller} label="Jumlah naik talenta" />
        </div>
        {upgrades.length === 0 ? (
          <EmptyState title="Belum ada talenta yang terjangkau"
            body="Koinmu belum cukup buat talenta mana pun. Mancing manual adalah cara tercepat menambah koin sekarang."
            actionLabel="Tampilkan semua talenta"
            onAction={() => setUpFilter("semua")} />
        ) : (
          <div className="grid gap-1.5 md:grid-cols-2">
            {upgrades.map((row) => (
              <UpgradeCard key={row.def.id} def={row.def} controller={controller} />
            ))}
          </div>
        )}
        {upHidden > 0 && (
          <p className="pt-2 text-center text-[11px] text-[var(--dim)]">
            Masih ada {upHidden} talenta lagi — muncul berurutan setelah
            opsi berikutnya dibeli.
          </p>
        )}
        </section>
        <details className="ph-panel mt-3 rounded-3xl px-3 py-1 ring-1 ring-[var(--border)]">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Saring &amp; urutkan talenta
          </summary>
          <div className="flex flex-col gap-2 pb-3">
            <FilterChips label="Saring talenta" value={upFilter} onPick={setUpFilter}
              options={[
                { value: "semua", text: "Semua" },
                { value: "terjangkau", text: "Terjangkau" },
              ]} />
            <FilterChips label="Urutkan talenta" value={upSort} onPick={setUpSort}
              options={[
                { value: "urutan", text: "Urutan" },
                { value: "harga", text: "Harga termurah" },
                { value: "level", text: "Level tertinggi" },
              ]} />
          </div>
        </details>
        <BonusSummary />
      </div>
      {/* Skill tree layar penuh khusus dia: Musim dan
          Pelayaran masing-masing popup sendiri, tiga
          cabang, beli skill, capstone saling mengunci.
          Tutup lewat X/Escape kembali ke Talenta. */}
      {openSkillLayer && (
        <PopupCard
          title={openSkillLayer === "musim"
            ? "Skill Musim" : "Skill Pelayaran"}
          fullscreen zClass="z-[58]"
          onClose={() => setOpenSkillLayer(null)}>
          <SkillTreeMap layer={openSkillLayer} controller={controller}
            embedded fullscreen />
        </PopupCard>
      )}
    </div>
  );
}
