import { Lock } from "lucide-react";
import {
  IconMenuCollection, IconMenuDock, IconMenuItem,
  IconMenuUpgrade, type PixelIconProps,
} from "./PixelIcons";
import type { ComponentType } from "react";
import { G8, aquariumSlotsFor } from "../data/balance";
import { systemUnlocked } from "../engine/systemEconomy";
import { anyAffordable, nextZone } from "../engine/economy";
import { GEAR_OPTIONS, gearCost } from "../data/gear";
import {
  tabUnlock, type MainTab, type ScreenId,
} from "../engine/ux";
import type { BuyAmt } from "../engine/types";
import { useGameSelector } from "../hooks/useGameStore";

/* Navigasi utama: empat menu bawah tersendiri yang setara —
   Item, Upgrade, Koleksi, Dermaga. Beranda/Home tidak ada di
   menu karena tampilan default tanpa panel memang home;
   ketuk menu aktif lagi atau X panel kembali ke home penuh.
   Misi dan Pengaturan dari ikon HUD, Peta dari ikon di atas
   Auto. Koleksi/Dermaga terbuka bertahap: sebelum relevan
   tabnya terlihat bergembok, ketukan padanya menjelaskan
   syaratnya (onLocked), dan pemain lama tidak pernah dikunci
   lagi (tabUnlock memakai zona tertinggi yang pernah dibuka). */

export type Tab = ScreenId;

/* Item dan Upgrade menu terpisah, bukan tab dalam satu
   panel: Item = pilihan peralatan, Upgrade = pembantu +
   upgrade level (ikon satu panah ke atas). */
const TABS: { id: MainTab; label: string; Icon: ComponentType<PixelIconProps> }[] = [
  { id: "item", label: "Item", Icon: IconMenuItem },
  { id: "upgrade", label: "Upgrade", Icon: IconMenuUpgrade },
  { id: "koleksi", label: "Koleksi", Icon: IconMenuCollection },
  { id: "dermaga", label: "Dermaga", Icon: IconMenuDock },
];

/* Badge tiap tab berlangganan boolean/jumlahnya sendiri, jadi tick
   koin tidak me-render ulang seluruh tab bar — hanya badge yang
   nilainya benar-benar berubah. */
function TabBadge({ tab, buyAmt }: { tab: MainTab; buyAmt: BuyAmt }) {
  const badge = useGameSelector((s) => {
    if (!tabUnlock(s, tab).unlocked) return 0;
    if (tab === "peta") {
      const next = nextZone(s);
      return next && s.coins >= next.cost ? 1 : 0;
    }
    if (tab === "upgrade") return anyAffordable(s, buyAmt) ? 1 : 0;
    if (tab === "item") {
      return GEAR_OPTIONS.some((o) =>
        !s.gear.owned.includes(o.id) &&
        s.unlockedZoneIds.length >= o.unlockZone &&
        gearCost(o) > 0 && s.coins >= gearCost(o)) ? 1 : 0;
    }
    if (tab === "dermaga") {
      /* Badge: hidangan matang, slot akuarium kosong yang bisa
         diisi, atau fasilitas baru yang terjangkau. */
      let count = 0;
      if (s.systems.cooking.queue &&
          s.clockMs >= s.systems.cooking.queue.readyAt) count += 1;
      const slots = aquariumSlotsFor(s.systems.aquarium.level);
      if (slots > s.systems.aquarium.displays.length &&
          s.systems.inventory.length > 0) count += 1;
      if (systemUnlocked(s, "akuarium") && s.systems.aquarium.level === 0 &&
          s.coins >= G8.aquarium.baseCost) count += 1;
      if (systemUnlocked(s, "pet") && !s.systems.pet.activeId &&
          s.coins >= G8.pet.baseCost) count += 1;
      return count;
    }
    return 0;
  }, 0);
  if (!badge) return null;
  return (
    <span className="ph-badge absolute right-[18%] top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">{badge}</span>
  );
}

function TabButton({ id, label, Icon, active, buyAmt, onSelect, onLocked }: {
  id: MainTab;
  label: string;
  Icon: ComponentType<PixelIconProps>;
  active: boolean;
  buyAmt: BuyAmt;
  onSelect: (tab: MainTab) => void;
  onLocked: (reason: string) => void;
}) {
  const unlockKey = useGameSelector((s) => {
    const u = tabUnlock(s, id);
    return u.unlocked ? "1|" : `0|${u.reason}`;
  }, "1|");
  const locked = unlockKey.startsWith("0|");
  const reason = locked ? unlockKey.slice(2) : "";
  return (
    <button key={id} type="button"
      onClick={() => (locked ? onLocked(reason) : onSelect(id))}
      aria-pressed={active}
      aria-disabled={locked || undefined}
      aria-label={locked
        ? `Menu ${label} terkunci. ${reason}`
        : active
          ? `Tutup panel ${label}, kembali ke home penuh`
          : `Buka panel ${label}, pemancing tetap terlihat di atas`}
      data-tutorial={`tab-${id}`}
      className={`ph-btn relative flex h-[56px] flex-col items-center justify-center gap-0 rounded-2xl px-1 text-[11px] font-bold ${
        active ? "ph-nav-active"
        : locked ? "ph-tab-blue opacity-70 saturate-50"
        : "ph-tab-blue"}`}>
      <span className="relative">
        <Icon className="h-7 w-7" />
        {locked && (
          <Lock size={13} aria-hidden="true"
            className="absolute -bottom-1 -right-2 rounded-full bg-[#12163d] p-0.5 text-[#ffd23c]" />
        )}
      </span>
      <span className="font-game leading-tight">{label}</span>
      <TabBadge tab={id} buyAmt={buyAmt} />
    </button>
  );
}

/* Menu setara semua: lebar, tinggi, ikon, label, dan garis
   dasar sama persis untuk keempatnya, tidak ada yang menonjol.
   Menu aktif/dipencet hanya latarnya kuning (ph-nav-active)
   dengan teks gelap — tidak lebih tinggi, tidak terangkat,
   ikon tidak keluar kotak. Saat panel terbuka menu ini di
   tengah layar (di bawah adegan, di atas panel); safe-area
   bawah hanya saat menu benar-benar di dasar layar. */
export function TabBar({ tab, buyAmt, onSelect, onLocked, atBottom = true }: {
  tab: ScreenId;
  buyAmt: BuyAmt;
  onSelect: (tab: MainTab) => void;
  onLocked: (reason: string) => void;
  atBottom?: boolean;
}) {
  return (
    <nav className={`${atBottom ? "pb-safe" : "pb-2"} shrink-0 bg-gradient-to-b from-[#fffdf4] to-[#ffefcf] border-t-2 border-[#7ea6e8] px-2 pt-2`}
      aria-label="Menu game">
      <div className="relative grid grid-cols-4 items-stretch gap-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <TabButton key={id} id={id} label={label} Icon={Icon}
            active={tab === id} buyAmt={buyAmt}
            onSelect={onSelect} onLocked={onLocked} />
        ))}
      </div>
    </nav>
  );
}
