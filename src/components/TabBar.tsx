import { Lock } from "lucide-react";
import {
  IconMenuCrew, IconMenuDock, IconMenuItem,
  IconMenuUpgrade, IconRod, type PixelIconProps,
} from "./PixelIcons";
import type { ComponentType } from "react";
import { G8, aquariumSlotsFor } from "../data/balance";
import { systemUnlocked } from "../engine/systemEconomy";
import { facilityCost } from "../engine/systemActions";
import {
  anyGearAffordable, anyGeneratorAffordable, anyUpgradeAffordable,
  nextZone,
} from "../engine/economy";
import { GEAR_SLOTS } from "../data/gear";
import { AlertBadge } from "./AlertBadge";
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
function TabBadge({ tab, buyAmt }: { tab: MainTab; buyAmt: BuyAmt }) {
  const badge = useGameSelector((s) => {
    if (!tabUnlock(s, tab).unlocked) return 0;
    if (tab === "peta") {
      const next = nextZone(s);
      return next && s.coins >= next.cost ? 1 : 0;
    }
    if (tab === "kru") return anyGeneratorAffordable(s, buyAmt) ? 1 : 0;
    /* Alert mengikuti mode beli menu itu sendiri
       (koreksi Andrian 2 Jan 2027): buyAmt di sini adalah
       mode Crew untuk tab Crew dan mode Talent untuk tab
       Talent — terpisah, jadi x100 di Crew hanya x100 di
       Crew dan tidak mengubah/menghilangkan alert Talent.
       Talent x100 yang tidak ada tombolnya terjangkau =
       alert Talent hilang. */
    if (tab === "talenta") return anyUpgradeAffordable(s, buyAmt) ? 1 : 0;
    if (tab === "joran") return anyGearAffordable(s, "joran") ? 1 : 0;
    if (tab === "item") {
      /* Badge Item hanya peralatan selain joran yang tampil
         di slotnya, sama syaratnya dengan badge tab slot. */
      return GEAR_SLOTS.some((slot) => slot.id !== "joran" &&
        anyGearAffordable(s, slot.id)) ? 1 : 0;
    }
    if (tab === "dermaga") {
      /* Badge Dock hanya aksi yang memang bisa dilakukan di
         Dock sekarang: hidangan matang siap dipakai, slot
         akuarium kosong yang bisa diisi, atau fasilitas
         (Aquarium/Kitchen/Market) yang bisa dibangun/dinaikkan
         levelnya dengan koin sekarang. Adopsi/level pet
         alertnya di tombol Pet, bukan Dock. */
      if (s.systems.cooking.queue &&
          s.clockMs >= s.systems.cooking.queue.readyAt) return 1;
      const slots = aquariumSlotsFor(s.systems.aquarium.level);
      if (slots > s.systems.aquarium.displays.length &&
          s.systems.inventory.length > 0) return 1;
      const facilities = [
        ["aquarium", "akuarium"],
        ["cooking", "masak"],
        ["market", "pasar"],
      ] as const;
      return facilities.some(([kind, systemId]) =>
        systemUnlocked(s, systemId) &&
        s.systems[kind].level < G8[kind].maxLevel &&
        s.coins >= facilityCost(kind, s.systems[kind].level)) ? 1 : 0;
    }
    return 0;
  }, 0);
  if (!badge) return null;
  /* Badge alert bersama: ukuran + posisi sama semua menu,
     di pojok kanan atas ikon besar menu bawah. */
  return <AlertBadge />;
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
        <TabBadge tab={id} buyAmt={buyAmt} />
      </span>
      <span className="font-game relative z-10 leading-tight">{label}</span>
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
   Menu aktif sejajar menu lain (tidak naik), outline
   tetap hitam/navy sama tile biasa, badan tombolnya
   kuning glossy dengan label navy gelap.
   Panel terbuka menu naik di atas isi panel (App) dengan
   ikon besar tetap tampil dan ruang ikon pt-7 tetap —
   tinggi menu tidak berubah saat panel membuka/menutup,
   jadi tidak ada lompatan layout. */
export function TabBar({ tab, crewBuyAmt, talentBuyAmt, onSelect, onLocked }: {
  tab: ScreenId;
  crewBuyAmt: BuyAmt;
  talentBuyAmt: BuyAmt;
  onSelect: (tab: MainTab) => void;
  onLocked: (reason: string) => void;
}) {
  return (
    <nav className="ph-menu-bar pb-safe relative z-20 w-full shrink-0 px-2 pt-7"
      aria-label="Game menu">
      <div className="relative z-10 grid w-full min-w-0 grid-cols-5 items-stretch gap-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <TabButton key={id} id={id} label={label} Icon={Icon}
            active={tab === id}
            buyAmt={id === "kru" ? crewBuyAmt
              : id === "talenta" ? talentBuyAmt : 1}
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
