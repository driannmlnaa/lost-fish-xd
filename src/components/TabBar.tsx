import { Lock } from "lucide-react";
import {
  IconMenuCrew, IconMenuDock, IconMenuItem,
  IconMenuUpgrade, IconRod, type PixelIconProps,
} from "./PixelIcons";
import type { ComponentType } from "react";
import { G8, aquariumSlotsFor } from "../data/balance";
import { systemUnlocked } from "../engine/systemEconomy";
import {
  anyGeneratorAffordable, anyUpgradeAffordable, nextZone,
} from "../engine/economy";
import { GEAR_OPTIONS, gearCost } from "../data/gear";
import {
  tabUnlock, type MainTab, type ScreenId,
} from "../engine/ux";
import type { BuyAmt } from "../engine/types";
import { useGameSelector } from "../hooks/useGameStore";

/* Navigasi utama: lima menu bawah tersendiri yang setara —
   Joran (paling kiri), Item, Kru, Talenta, Dermaga. Beranda/Home tidak ada di
   menu karena tampilan default tanpa panel memang home;
   ketuk menu aktif lagi kembali ke home penuh.
   Misi dan Pengaturan dari ikon HUD, Peta dari banner
   preview map kiri atas, Koleksi dari ikon adegan di bawah Pasar (panelnya
   tetap panel bawah yang sama). Dermaga terbuka bertahap:
   sebelum relevan tabnya terlihat bergembok, ketukan
   padanya menjelaskan syaratnya (onLocked), dan pemain lama
   tidak pernah dikunci lagi (tabUnlock memakai zona
   tertinggi yang pernah dibuka). */

export type Tab = ScreenId;

/* Semua menu terpisah, bukan tab dalam satu panel:
   Item = pilihan peralatan, Kru = pembantu otomatis
   (ikon armada layar), Talenta = upgrade level
   (ikon satu panah ke atas). */
const TABS: { id: MainTab; label: string; Icon: ComponentType<PixelIconProps> }[] = [
  { id: "joran", label: "Rod", Icon: IconRod },
  { id: "item", label: "Item", Icon: IconMenuItem },
  { id: "kru", label: "Crew", Icon: IconMenuCrew },
  { id: "talenta", label: "Talent", Icon: IconMenuUpgrade },
  { id: "dermaga", label: "Dock", Icon: IconMenuDock },
];

/* Badge tiap tab berlangganan boolean/jumlahnya sendiri, jadi tick
   koin tidak me-render ulang seluruh tab bar — hanya badge yang
   nilainya benar-benar berubah. */
function TabBadge({ tab, buyAmt }: {
  tab: MainTab; buyAmt: BuyAmt;
}) {
  const badge = useGameSelector((s) => {
    if (!tabUnlock(s, tab).unlocked) return 0;
    if (tab === "peta") {
      const next = nextZone(s);
      return next && s.coins >= next.cost ? 1 : 0;
    }
    if (tab === "kru") return anyGeneratorAffordable(s, buyAmt) ? 1 : 0;
    if (tab === "talenta") return anyUpgradeAffordable(s) ? 1 : 0;
    if (tab === "joran" || tab === "item") {
      /* Badge Joran hanya joran terjangkau; badge Item hanya
         peralatan selain joran (jorannya pindah menu sendiri). */
      return GEAR_OPTIONS.some((o) =>
        (tab === "joran") === (o.slot === "joran") &&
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
      /* Badge adopsi hanya bila belum punya pet sama sekali:
         unequip sengaja tidak memunculkan badge lagi. */
      if (systemUnlocked(s, "pet") && !s.systems.pet.activeId &&
          Object.keys(s.systems.pet.owned).length === 0 &&
          s.coins >= G8.pet.baseCost) count += 1;
      return count;
    }
    return 0;
  }, 0);
  if (!badge) return null;
  /* Badge alert selalu tanda seru (perlu upgrade = "!"),
     bukan angka, di pojok ikon besar menu. */
  return (
    <span className="ph-badge absolute -right-1 -top-5 z-20 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">!</span>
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
        ? `${label} menu locked. ${reason}`
        : active
          ? `Close ${label} panel, back to full home`
          : `Open ${label} panel, angler stays visible above`}
      data-tutorial={`tab-${id}`} data-guide={`tab-${id}`}
      className={`ph-btn ph-menu-tile relative flex h-[54px] min-w-0 flex-col items-center justify-end overflow-visible px-0.5 pb-1.5 text-[11px] font-bold ${
        active ? "ph-menu-tile-active"
        : locked ? "opacity-75 saturate-50"
        : ""}`}>
      {/* Ikon menu jangan dihilangkan (permintaan Andrian
          2 Jan 2027): ikon besar selalu tampil ngangkat
          keluar tile biru, di home maupun saat panel
          terbuka dan menu naik di atas isi panel. */}
      {/* Tanpa transform di ikon: layer transform bikin
          kotak terang/shadow di belakang ikon menu
          (2 Jan 2027). Posisi tengah pakai margin saja. */}
      <span className="ph-menu-icon pointer-events-none absolute -top-6 left-1/2 z-10 -ml-6">
        <Icon className="h-12 w-12" />
        {locked && (
          <Lock size={14} aria-hidden="true"
            className="absolute -bottom-1 -right-2 rounded-full bg-[#12163d] p-0.5 text-[#ffd23c]" />
        )}
      </span>
      <span className="font-game relative z-10 leading-tight">{label}</span>
      <TabBadge tab={id} buyAmt={buyAmt} />
    </button>
  );
}

/* Menu setara semua: lebar, tinggi tile, ikon, dan label sama
   persis untuk kelimanya. Button menu TIDAK transparan,
   cukup card background di belakangnya yang dihapus
   (koreksi Andrian 2 Jan 2027): tile biru glossy solid
   seperti semula, di belakang barisan menu tidak ada
   background ungu/biru/krem apa pun — adegan/air tembus
   terlihat di sela-sela tombol; pasir menyambung langsung
   ke halaman isi menu di bawahnya tanpa celah, tepi
   atasnya sedikit lebih tinggi dari dasar button
   sehingga button terlihat duduk di atas pasir.
   Menu aktif solid biru lebih terang sejajar menu lain
   (tidak naik), outline kuning segala sisi.
   Panel terbuka menu naik di atas isi panel (App) dengan
   ikon besar tetap tampil dan ruang ikon pt-7 tetap —
   tinggi menu tidak berubah saat panel membuka/menutup,
   jadi tidak ada lompatan layout. */
export function TabBar({ tab, buyAmt, onSelect, onLocked, atBottom = true }: {
  tab: ScreenId;
  buyAmt: BuyAmt;
  onSelect: (tab: MainTab) => void;
  onLocked: (reason: string) => void;
  atBottom?: boolean;
}) {
  return (
    <nav className={`ph-menu-bar ${atBottom ? "ph-menu-bar-bottom pb-safe" : ""} relative z-20 w-full px-2 pt-7`}
      aria-label="Game menu">
      <div className="relative z-10 grid w-full min-w-0 grid-cols-5 items-stretch gap-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <TabButton key={id} id={id} label={label} Icon={Icon}
            active={tab === id} buyAmt={buyAmt}
            onSelect={onSelect} onLocked={onLocked} />
        ))}
      </div>
      {/* Pasir di bawah button: tepi atasnya naik 14px di
          belakang dasar button (button duduk di atas pasir),
          bawahnya menyatu tanpa celah ke panel isi menu. */}
      <div className="ph-menu-sand -mx-2" aria-hidden="true" />
    </nav>
  );
}
