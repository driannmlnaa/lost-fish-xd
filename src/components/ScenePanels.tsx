import { useEffect, useRef, useState } from "react";
import {
  Cloud, Lock, Sparkles, Store, Swords, X, type LucideIcon,
} from "lucide-react";
import { petById } from "../data/systems";
import { dailyKeyAt, eventById } from "../data/world";
import { bossStatus } from "../engine/economy";
import { scenePanelUnlock, type ScenePanelId } from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { BossCard, EventPanel, WeatherStrip } from "./WorldSections";

/* Ikon adegan (Giliran B): cuaca, event, bos, dan pasar tidak
   lagi ditumpuk sebagai strip di bawah tombol lempar. Keempatnya
   ikon berlabel di dalam adegan (target >= 44px) yang membuka
   panel di dalam adegan juga — panel tidak pernah menimpa
   tombol Lempar Umpan atau statistik, dan selalu bisa ditutup.
   Keadaan terkunci dijelaskan di panelnya dengan syarat persis;
   badge menandai yang butuh perhatian (tawaran event, bos bisa
   ditantang, buff masakan berjalan). */

const PANELS: { id: ScenePanelId; label: string; Icon: LucideIcon }[] = [
  { id: "cuaca", label: "Cuaca", Icon: Cloud },
  { id: "event", label: "Event", Icon: Sparkles },
  { id: "bos", label: "Bos", Icon: Swords },
  { id: "pasar", label: "Pasar", Icon: Store },
];

const PANEL_TITLES: Record<ScenePanelId, string> = {
  cuaca: "Cuaca & Fase Jam",
  event: "Event Keputusan",
  bos: "Bos Zona",
  pasar: "Pasar & Dermaga",
};

function usePanelBadge(id: ScenePanelId): number {
  return useGameSelector((s) => {
    if (id === "event") {
      return s.event.offerId && s.clockMs < s.event.offerExpiresAt ? 1 : 0;
    }
    if (id === "bos") {
      return bossStatus(s, s.zoneId, dailyKeyAt(s.clockMs)).canFight ? 1 : 0;
    }
    if (id === "pasar") {
      const buffs = s.systems.cooking.buffs
        .filter((b) => b.until > s.clockMs).length;
      const dishReady = s.systems.cooking.queue &&
        s.clockMs >= s.systems.cooking.queue.readyAt ? 1 : 0;
      return buffs + dishReady;
    }
    return 0;
  }, 0);
}

function PanelIcon({ id, label, Icon, open, onToggle }: {
  id: ScenePanelId;
  label: string;
  Icon: LucideIcon;
  open: boolean;
  onToggle: () => void;
}) {
  const badge = usePanelBadge(id);
  const locked = useGameSelector(
    (s) => !scenePanelUnlock(s, id).unlocked, false);
  return (
    <button type="button" onClick={onToggle}
      aria-expanded={open}
      aria-pressed={open}
      aria-label={locked
        ? `${label} terkunci, ketuk untuk melihat syaratnya`
        : badge > 0
          ? `${label}, ada yang butuh perhatian, ketuk untuk membuka panel`
          : `Buka panel ${label}`}
      className={`ph-btn relative flex h-[52px] w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[12px] font-bold ${
        open
          ? "ph-nav-active ring-[#8a5a00]"
          : "anyaman"}`}>
      <span className="relative">
        <Icon size={20} />
        {locked && (
          <Lock size={12} aria-hidden="true"
            className="absolute -bottom-1 -right-2 rounded-full bg-[#12163d] p-0.5 text-[#ffd23c]" />
        )}
      </span>
      {label}
      {badge > 0 && (
        <span className="ph-badge absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-bold">
          {badge}
        </span>
      )}
    </button>
  );
}

function LockedNote({ reason }: { reason: string }) {
  return (
    <p className="flex items-start gap-2 text-sm leading-relaxed">
      <Lock size={17} className="mt-0.5 shrink-0 text-[#ffc93c]" />
      <span>{reason}</span>
    </p>
  );
}

/* Ringkasan pasar/dermaga: buff masakan yang berjalan (tidak
   pernah diam-diam), isi keranjang, pet aktif, lalu jalan
   pintas ke subtab Pasar di Dermaga. */
function MarketSummary({ controller }: { controller: GameController }) {
  const buffText = useGameSelector((s) => s.systems.cooking.buffs
    .filter((b) => b.until > s.clockMs)
    .map((b) => {
      const mins = Math.max(1, Math.ceil((b.until - s.clockMs) / 60000));
      const label = b.category === "semua" ? "Semua penghasilan"
        : b.category === "manual" ? "Manual"
        : b.category === "mutasi" ? "Mutasi" : "Bos";
      return `${label} +${Math.round(b.magnitude * 100)}% (${mins} mnt)`;
    }).join(" • "), "");
  const summary = useGameSelector((s) => ({
    mode: s.systems.basketMode,
    count: s.systems.inventory.length,
    petId: s.systems.pet.activeId,
    petLevel: s.systems.pet.activeId
      ? s.systems.pet.owned[s.systems.pet.activeId]?.level ?? 0 : 0,
    marketLevel: s.systems.market.level,
  }), { mode: "jual" as const, count: 0, petId: null, petLevel: 0, marketLevel: 0 });
  const { mode, count, petId, petLevel, marketLevel } = summary;
  const modeLabel = mode === "jual" ? "jual semua"
    : mode === "umum" ? "umum"
    : mode === "pilihan" ? "pilihan" : "semua";
  return (
    <div>
      {buffText && (
        <p className="pb-1 text-sm font-semibold text-[#7ef0c1]">
          Buff masakan: {buffText}
        </p>
      )}
      <p className="text-sm leading-relaxed">
        Keranjang {count} ikan • mode {modeLabel}
        {petId
          ? ` • ${petById(petId).name} Lv${petLevel}`
          : " • belum ada pet aktif"}
        {marketLevel > 0
          ? ` • Pasar Lv${marketLevel}`
          : " • pasar belum dibangun"}
      </p>
      <button type="button"
        onClick={() => controller.openDermaga("pasar")}
        aria-label="Buka Pasar Ikan di tab Dermaga"
        className="font-game mt-2 min-h-11 rounded-full btn-sambal px-4 py-2 font-bold">
        Buka Pasar di Dermaga
      </button>
    </div>
  );
}

function PanelBody({ id, controller }: {
  id: ScenePanelId;
  controller: GameController;
}) {
  const unlockKey = useGameSelector((s) => {
    const u = scenePanelUnlock(s, id);
    return u.unlocked ? "1|" : `0|${u.reason}`;
  }, "1|");
  if (unlockKey.startsWith("0|")) {
    return <LockedNote reason={unlockKey.slice(2)} />;
  }
  if (id === "cuaca") return <WeatherStrip />;
  if (id === "bos") return <BossCard controller={controller} />;
  if (id === "pasar") return <MarketSummary controller={controller} />;
  return <EventBody controller={controller} />;
}

function EventBody({ controller }: { controller: GameController }) {
  const hasEvent = useGameSelector((s) =>
    (s.event.offerId !== "" && s.clockMs < s.event.offerExpiresAt) ||
    (s.event.activeId !== "" && s.clockMs < s.event.activeUntil), false);
  if (!hasEvent) {
    return (
      <p className="text-sm leading-relaxed">
        Belum ada tawaran event sekarang. Tawaran muncul berkala
        dan badge di ikon Event menyala saat ada yang harus kamu
        putuskan — auto-cast tidak memilih sendiri.
      </p>
    );
  }
  return <EventPanel controller={controller} />;
}

export function SceneOverlays({ controller, hideIcons = false,
  open: controlledOpen, onOpenChange, variant = "anyaman" }: {
  controller: GameController;
  /* Pixel Harbor V1: ikon cuaca/pasar/bos/event ada di HUD
     Beranda, jadi di sini hanya lembar panelnya yang dirender
     dan status buka dikendalikan Beranda. Default lama utuh. */
  hideIcons?: boolean;
  open?: ScenePanelId | null;
  onOpenChange?: (id: ScenePanelId | null) => void;
  variant?: "anyaman" | "pixel";
}) {
  const [internalOpen, setInternalOpen] = useState<ScenePanelId | null>(null);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (id: ScenePanelId | null) => {
    if (onOpenChange) onOpenChange(id);
    else setInternalOpen(id);
  };
  /* Tawaran event tidak boleh terlewat diam-diam: badge saja
     mudah luput saat fokus melempar, jadi tawaran baru juga
     diumumkan sekali lewat notifikasi. */
  const offerId = useGameSelector((s) =>
    s.event.offerId && s.clockMs < s.event.offerExpiresAt
      ? s.event.offerId : "", "");
  const announcedRef = useRef("");
  useEffect(() => {
    if (offerId && announcedRef.current !== offerId) {
      announcedRef.current = offerId;
      const name = eventById(offerId)?.name ?? "baru";
      controller.showNotice(
        `Event ${name} menunggu keputusanmu — ketuk ikon Event di adegan.`);
    }
    if (!offerId) announcedRef.current = "";
  }, [offerId, controller]);
  return (
    <>
      {!hideIcons && (
        <div className="absolute bottom-2 right-2 z-20 flex gap-1.5"
          role="group" aria-label="Panel adegan: cuaca, event, bos, pasar">
          {PANELS.map(({ id, label, Icon }) => (
            <PanelIcon key={id} id={id} label={label} Icon={Icon}
              open={open === id}
              onToggle={() => setOpen(open === id ? null : id)} />
          ))}
        </div>
      )}
      {open && (
        <section role="dialog" aria-label={`Panel ${PANEL_TITLES[open]}`}
          className={variant === "pixel"
            ? "anim-pop-in ph-sheet absolute inset-x-2 bottom-[150px] z-30 max-h-[calc(100%-240px)] overflow-y-auto p-3"
            : "anim-pop-in ph-sheet absolute inset-x-2 bottom-2 z-30 max-h-[calc(100%-16px)] overflow-y-auto rounded-3xl p-3"}>
          <div className="flex items-center justify-between gap-2 pb-2">
            <h3 className="font-game text-base font-bold">
              {PANEL_TITLES[open]}
            </h3>
            <button type="button" onClick={() => setOpen(null)}
              aria-label={`Tutup panel ${PANEL_TITLES[open]}`}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/25 ring-1 ring-[var(--border)]">
              <X size={18} />
            </button>
          </div>
          <PanelBody id={open} controller={controller} />
        </section>
      )}
    </>
  );
}
