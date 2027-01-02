import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ChefHat, Fish, Flower2, Gem, Heart, Landmark, TowerControl, Orbit,
  Info, PawPrint, Shell, Backpack, Star, Store, TreePine,
} from "lucide-react";
import { FishShape } from "../components/FishShape";
import {
  BottomSheet, ConfirmDialog, EmptyState, FilterChips,
} from "../components/Ui";
import { rarityFrameClass } from "../data/art";
import { FORGOTTEN_PNG } from "../data/forgottenArt";
import { effIncomePerSec } from "../engine/economy";
import { etaText } from "../engine/ux";
import { G8, aquariumSlotsFor } from "../data/balance";
import {
  fishById, fishRarityLabel, fishRarityOrder, isForgottenFishId,
  mutationById, rarityById, rarityIndex,
} from "../data/gameData";
import {
  AQUARIUM_DECOR, AQUARIUM_DECOR_MAX, AQUARIUM_THEMES, RECIPES,
  SYSTEM_UNLOCKS, aquariumThemeById, type SystemId,
} from "../data/systems";
import { fmt } from "../engine/format";
import {
  facilityCost, marketPositionCap, marketQuote,
  marketTurnoverRemaining, marketUnitPrice, pickIngredients,
  specimenLabel, specimenMarketValue, zoneNameOf,
} from "../engine/systemActions";
import {
  aquariumBonus, aquariumSetStatuses, nextSystemObjective,
  petGoldenChance, specimenProtected,
  systemUnlocked,
} from "../engine/systemEconomy";
import type {
  AquariumLane, BasketMode, Specimen,
} from "../engine/types";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Tab Dermaga (Giliran 8): akuarium, masak, pasar, dan
   keranjang spesimen yang menghubungkan keempatnya. Satu ikan
   fisik hanya bisa dipakai satu kali: dijual, dipajang, dimasak,
   atau dijual di pasar — itu keputusan intinya. */

const pct = (x: number): string =>
  `${(x * 100).toFixed(x * 100 % 1 === 0 ? 0 : 1)}%`;
const idxText = (x: number): string => x.toFixed(2);

function durationText(ms: number): string {
  if (ms <= 0) return "now";
  const sec = Math.ceil(ms / 1000);
  if (sec < 60) return `${sec} sec`;
  const mins = Math.ceil(sec / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}

const laneLabel = (lane: AquariumLane): string =>
  lane === "atas" ? "top" : lane === "tengah" ? "middle" : "bottom";
const categoryLabel = (category: string): string =>
  category === "semua" ? "everything"
  : category === "mutasi" ? "mutation"
  : category === "bos" ? "boss" : category;

const SECTION_ICONS: Record<SystemId, typeof PawPrint> = {
  akuarium: Fish, pet: PawPrint, masak: ChefHat, pasar: Store,
};

/* Ikon dekorasi tank (Giliran G): bentuk + label teks, bukan
   warna saja. Posisi di tank bergilir dari urutan pasang. */
const DECOR_ICONS: Record<string, typeof Flower2> = {
  teratai: Flower2,
  "akar-bakau": TreePine,
  "karang-merah": Shell,
  "bintang-laut": Star,
  "kristal-palung": Gem,
  "mercusuar-mini": TowerControl,
  "gerbang-mini": Landmark,
  "cincin-orbit": Orbit,
};

function SpecimenRow({
  specimen, notation, actions,
}: {
  specimen: Specimen;
  notation: "suffix" | "scientific";
  actions: { label: string; aria: string; onClick: () => void; danger?: boolean }[];
}) {
  const [detail, setDetail] = useState(false);
  const rarity = rarityById(specimen.rarityId);
  /* Forgotten: PNG asli + label Forgotten saja, frame
     hitam-abu — bukan sprite generik/rarity dasarnya. */
  const forgotten = isForgottenFishId(specimen.fishId);
  const rarityLabel = fishRarityLabel(specimen.fishId, specimen.rarityId);
  const rarityColor = forgotten ? "#52525b" : rarity.color;
  return (
    <div className={`${forgotten ? "forgotten-frame" : rarityFrameClass(specimen.rarityId)} ph-panel-soft rounded-2xl px-2.5 py-2`}
      style={{ "--rarity-color": forgotten ? "#a1a1aa" : rarity.color } as CSSProperties}>
      <button type="button" onClick={() => setDetail(true)}
        aria-label={`Specimen details: ${specimenLabel(specimen)}, ${rarityLabel}`}
        className="flex w-full items-center gap-2 text-left">
        <SpecimenArt specimen={specimen} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold leading-tight">
            {specimenLabel(specimen)}
            {specimen.favorite && <span className="text-[#ff5d8f]"> ♥ favorite</span>}
            {specimen.record && <span className="text-[#ffc93c]"> RECORD</span>}
          </span>
          {/* Kartu ikan akuarium ringkas (permintaan Andrian
              2 Jan 2027): tanpa deskripsi zona/berat/nilai —
              itu tetap ada di detail ketuk. Sisa info penting:
              nama, favorit/rekor, rarity, mutasi. */}
          <span className="block text-[11px] leading-snug text-[var(--dim)]">
            <span style={{ color: rarityColor }}>{rarityLabel}</span>
            {specimen.mutationId &&
              ` • ${mutationById(specimen.mutationId).symbol} ${mutationById(specimen.mutationId).name}`}
          </span>
        </span>
      </button>
      <div className="flex flex-wrap gap-1.5 pt-2">
        {actions.map((action) => (
          <button key={action.label} type="button" aria-label={action.aria}
            onClick={action.onClick}
            className={`font-game min-h-11 rounded-full px-3.5 py-2 text-sm font-bold ring-1 ${
              action.danger
                ? "bg-[#ff5d5d]/15 text-[#ff9d9d] ring-[#ff5d5d]/50"
                : "ph-panel-soft ring-[var(--border)]"}`}>
            {action.label}
          </button>
        ))}
      </div>
      {detail && (
        <BottomSheet title={specimenLabel(specimen)} onClose={() => setDetail(false)}>
          <div className="flex flex-col items-center text-center">
            <SpecimenArt specimen={specimen} size={forgotten ? 150 : 110} />
            <p className="font-game pt-1 text-lg font-bold" style={{ color: rarityColor }}>
              {rarityLabel}
              {specimen.mutationId
                ? ` • ${mutationById(specimen.mutationId).symbol} ${mutationById(specimen.mutationId).name} mutation ×${mutationById(specimen.mutationId).valueMult}`
                : ""}
            </p>
          </div>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Weight</span>
              <b>{specimen.weightKg.toFixed(1)} kg{specimen.record ? " • species RECORD" : ""}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Home zone</span>
              <b>{zoneNameOf(specimen.zoneId)}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Base value</span>
              <b>{fmt(specimen.baseValue, notation)} coins</b>
            </p>
            <p className="text-sm text-[var(--dim)]">
              One use only: display, cook, sell, or release.
              {specimen.favorite || specimen.record
                ? " Favorites/records always ask for confirmation and never become automatic cooking ingredients."
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-4">
            {actions.map((action) => (
              <button key={action.label} type="button" aria-label={action.aria}
                onClick={() => { setDetail(false); action.onClick(); }}
                className={`font-game min-h-11 rounded-full px-4 py-2 font-bold ring-1 ${
                  action.danger
                    ? "bg-[#ff5d5d]/15 text-[#ff9d9d] ring-[#ff5d5d]/50"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                {action.label}
              </button>
            ))}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

/* Backpack grid tile kecil rapi ala Fish It (permintaan
   Andrian 2 Jan 2027, referensi layout tas Fish It): ikan
   yang sama (spesies + rarity + mutasi sama) digabung jadi
   satu tile dengan badge jumlah ×N, tersusun baris-baris
   rapi di tray gelap. Ketuk tile membuka detail grup:
   tiap spesimen tetap bisa difavoritkan/dipajang/dijual/
   dilepas satu-satu dari sana. */
type SpecimenAction = {
  label: string; aria: string; onClick: () => void; danger?: boolean;
};
type BackpackGroup = {
  key: string;
  specimens: Specimen[];
  firstIndex: number;
};
const backpackGroupKey = (specimen: Specimen): string =>
  `${specimen.fishId}|${specimen.rarityId}|${specimen.mutationId ?? ""}`;

/* Gambar spesimen: 4 Forgotten memakai PNG kiriman Andrian
   yang sama dengan Fish Index/menu Misi, sisanya sprite
   pixel FishShape. */
function SpecimenArt({ specimen, size, animated }: {
  specimen: Specimen; size: number; animated?: boolean;
}) {
  const png = FORGOTTEN_PNG[specimen.fishId];
  if (png) {
    return (
      <img src={png} alt="" draggable={false} loading="lazy"
        width={size} height={size}
        className="shrink-0 select-none object-contain"
        style={{ width: size, height: size }} />
    );
  }
  const fish = fishById(specimen.fishId);
  return (
    <FishShape color={fish?.color ?? "#ffc93c"} size={size}
      shape={fish?.shape ?? "standar"} mutation={specimen.mutationId}
      speciesId={specimen.fishId} animated={animated} />
  );
}

function BackpackTile({ group, onOpen }: {
  group: BackpackGroup; onOpen: () => void;
}) {
  const best = group.specimens[0]!;
  const rarity = rarityById(best.rarityId);
  /* Forgotten: tile hitam-abu + ◆ Forgotten, bukan warna/
     simbol rarity dasarnya. Gambarnya PNG asli
     (SpecimenArt). */
  const forgotten = isForgottenFishId(best.fishId);
  const count = group.specimens.length;
  const hasFavorite = group.specimens.some((x) => x.favorite);
  const hasRecord = group.specimens.some((x) => x.record);
  const name = specimenLabel(best);
  return (
    <button type="button" onClick={onOpen}
      aria-label={`${name}, ${fishRarityLabel(best.fishId, best.rarityId)}${best.mutationId ? `, ${mutationById(best.mutationId).name} mutation` : ""}, ${count} in backpack. Open details`}
      title={name}
      className="ph-btn relative aspect-square min-w-0 overflow-hidden rounded-[10px] text-left"
      style={forgotten ? {
        background: "linear-gradient(165deg, #3f3f46 0%, #27272a 55%, #131315 100%)",
        boxShadow: "inset 0 0 0 1.5px #d4d4d8b3, inset 0 -10px 14px rgba(0,0,0,0.35)",
      } : {
        background: `linear-gradient(165deg, ${rarity.color}59 0%, #14404f 55%, #0b2a38 100%)`,
        boxShadow: `inset 0 0 0 1.5px ${rarity.color}b3, inset 0 -10px 14px rgba(0,0,0,0.35)`,
      }}>
      <span className="absolute left-1 top-0.5 flex items-center gap-0.5 text-[10px] font-black leading-none"
        style={{ color: forgotten ? "#e4e4e7" : rarity.color }} aria-hidden="true">
        {forgotten ? "◆" : rarity.symbol}
        {hasFavorite && <span className="text-[#ff5d8f]">♥</span>}
        {hasRecord && <span className="text-[#ffc93c]">★</span>}
      </span>
      {count > 1 && (
        <span className="font-game absolute right-1 top-1 rounded-md bg-black/60 px-1 py-px text-[10px] font-black leading-none text-white"
          aria-hidden="true">
          ×{count}
        </span>
      )}
      {best.mutationId && (
        <span className="absolute bottom-4 left-1 text-[10px] font-black leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
          aria-hidden="true">
          {mutationById(best.mutationId).symbol}
        </span>
      )}
      <span className="absolute inset-0 flex items-center justify-center pb-3.5">
        <SpecimenArt specimen={best} size={46} />
      </span>
      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1 pb-0.5 pt-2 text-center text-[9px] font-bold leading-tight text-white"
        aria-hidden="true">
        {name}
      </span>
    </button>
  );
}

export function DermagaScreen({ controller }: { controller: GameController }) {
  /* Pet bukan lagi menu Dock: popup sendiri dari ikon Pet
     di atas Index (components/PetPanel.tsx). */
  const [section, setSection] = useState<Exclude<SystemId, "pet">>("akuarium");
  /* Deep-link dari ikon Pasar di adegan (Giliran B). */
  const dermagaSeq = controller.dermagaSection.seq;
  const dermagaTarget = controller.dermagaSection.section;
  useEffect(() => {
    if (dermagaSeq > 0 && dermagaTarget !== "pet") setSection(dermagaTarget);
  }, [dermagaSeq, dermagaTarget]);
  const [basketFilter, setBasketFilter] = useState<
    "semua" | "favorit" | "rekor" | "mutasi" | "epik">("semua");
  const [basketSort, setBasketSort] = useState<
    "urutan" | "nilai" | "rarity" | "berat">("urutan");
  /* Tile backpack yang sedang dibuka detail grupnya. */
  const [openGroupKey, setOpenGroupKey] = useState<string | null>(null);
  const [recipeFilter, setRecipeFilter] = useState<
    "semua" | "bisa" | "punya">("semua");
  const [recipeInfo, setRecipeInfo] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string; body: string; label: string; run: () => void;
  } | null>(null);
  /* Ganti tab Aquarium/Pet/Cook/Market: gulir panel sampai
     bar tab nempel di atas, jadi isi tab baru mulai utuh
     tepat di bawah bar — bukan kepotong di belakang bar
     gara-gara posisi gulir tab sebelumnya. Penanda di atas
     bar yang diukur (bukan bar-nya, yang lagi nempel). */
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabMarkRef = useRef<HTMLDivElement>(null);
  const pickSection = (id: Exclude<SystemId, "pet">) => {
    setSection(id);
    const box = scrollRef.current;
    const mark = tabMarkRef.current;
    if (!box || !mark) return;
    /* +12 = mt-3 bar: bar mentok atas panel, isi tab utuh
       di bawah garis bawah bar. */
    const top = box.scrollTop +
      (mark.getBoundingClientRect().top - box.getBoundingClientRect().top) + 12;
    box.scrollTo({ top: Math.max(0, top) });
  };
  const [now, setNow] = useState(() => controller.systemNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(controller.systemNow()), 1000);
    return () => window.clearInterval(id);
  }, [controller]);

  const notation = useGameSelector((s) => s.notation, "suffix");
  const coins = useGameSelector((s) => s.coins, 0);
  const systems = useGameSelector((s) => s.systems, null);
  const zones = useGameSelector((s) => s.unlockedZoneIds.length, 1);
  const objective = useGameSelector((s) => nextSystemObjective(s), "");
  const state = useGameSelector((s) => s, null);
  const quote = useMemo(() => marketQuote(now, 0), [now]);
  /* Grup tile yang dibuka sudah habis (semua dijual/dilepas/
     dipajang): tutup detailnya, jangan tampilkan grup kosong. */
  useEffect(() => {
    if (openGroupKey && systems &&
        !systems.inventory.some((x) => backpackGroupKey(x) === openGroupKey)) {
      setOpenGroupKey(null);
    }
  }, [openGroupKey, systems]);

  if (!systems || !state) return null;

  /* Konfirmasi (93) buat spesimen favorit/rekor/langka yang
     dijual atau dilepas: akibatnya ditulis sebelum menyetujui. */
  const confirmProtected = (
    specimen: Specimen, verb: "jual" | "lepas", run: () => void,
  ) => {
    setPendingConfirm({
      title: `${verb === "jual" ? "Sell" : "Release"} ${specimenLabel(specimen)}?`,
      body: `This is a ${fishRarityLabel(specimen.fishId, specimen.rarityId)} specimen` +
        `${specimen.favorite ? ", one of your favorites" : ""}` +
        `${specimen.record ? " and its species record" : ""} ` +
        `(${specimen.weightKg.toFixed(1)} kg). ` +
        (verb === "jual"
          ? "Once sold, this specimen leaves the backpack and cannot be recovered. The collection and record stay logged."
          : "Once released, this specimen returns to the water and leaves the backpack. The collection and record stay logged."),
      label: verb === "jual" ? "Yes, sell this specimen" : "Yes, release this specimen",
      run,
    });
  };

  /* Aksi satu spesimen backpack (dipakai detail grup tile):
     favorit, pajang, jual, lepas — favorit/rekor/langka
     selalu konfirmasi dulu sebelum jual/lepas. */
  const backpackActions = (specimen: Specimen): SpecimenAction[] => {
    const protectedSpecimen = specimenProtected(specimen);
    const actions: SpecimenAction[] = [
      {
        label: specimen.favorite ? "♥ Favorite" : "Favorite",
        aria: `${specimen.favorite ? "Remove favorite" : "Mark as favorite"} ${specimenLabel(specimen)}`,
        onClick: () => controller.toggleFavorite(specimen.uid, false),
      },
    ];
    if (systems.aquarium.level > 0) {
      actions.push({
        label: "Display",
        aria: `Display ${specimenLabel(specimen)} in the aquarium`,
        onClick: () => controller.displaySpecimen(specimen.uid),
      });
    }
    if (systems.market.level > 0) {
      actions.push({
        label: `Sell ${fmt(specimenMarketValue(specimen, now), notation)}`,
        aria: `Sell ${specimenLabel(specimen)} at the market`,
        danger: protectedSpecimen,
        onClick: () => protectedSpecimen
          ? confirmProtected(specimen, "jual",
              () => controller.sellSpecimen(specimen.uid, true))
          : controller.sellSpecimen(specimen.uid, false),
      });
    }
    actions.push({
      label: "Release",
      aria: `Release ${specimenLabel(specimen)} back into the water`,
      danger: true,
      onClick: () => protectedSpecimen
        ? confirmProtected(specimen, "lepas",
            () => controller.releaseSpecimen(specimen.uid, true))
        : controller.releaseSpecimen(specimen.uid, false),
    });
    return actions;
  };

  /* Label jangan kebalik: mode "jual" = Auto Sell (tiap
     tangkapan langsung dijual, tidak masuk Backpack);
     tombol merah di bawah = Sell All (jual semua isi
     Backpack sekali ketuk). */
  const basketModes: { id: BasketMode; label: string; desc: string }[] = [
    { id: "jual", label: "Auto Sell", desc: "every catch → coins" },
    { id: "umum", label: "Keep common", desc: "Common/Rare → backpack" },
    { id: "pilihan", label: "Keep chosen", desc: "Epic+/mutation/record → backpack" },
    { id: "semua", label: "Keep all", desc: "everything → backpack" },
  ];

  /* Sell All: satu-satunya tombol bulk di Backpack (merah).
     Favorit/rekor tidak pernah ikut, jadi hitungan tombol
     hanya ikan yang benar-benar akan dijual. Sekali ketuk. */
  const basketBulk = systems.inventory
    .filter((x) => !specimenProtected(x));
  const basketProtectedCount =
    systems.inventory.length - basketBulk.length;
  const basketSellValue = basketBulk.reduce(
    (sum, x) => sum + specimenMarketValue(x, now), 0);

  const facilityButton = (
    kind: "aquarium" | "cooking" | "market", name: string, extra: string,
  ) => {
    const level = systems[kind].level;
    const max = G8[kind].maxLevel;
    if (level >= max) {
      return <p className="text-sm font-semibold text-[#7ef0c1]">{name} level {level} (maximum). {extra}</p>;
    }
    const cost = facilityCost(kind, level);
    return (
      <button type="button"
        aria-label={level === 0 ? `Build ${name}` : `Raise ${name} to level ${level + 1}`}
        onClick={() => controller.buyFacility(kind)}
        className={`font-game min-h-11 w-full rounded-full px-4 py-2.5 font-bold ring-1 ${
          coins >= cost
            ? "ph-nav-active ring-[#ffc93c]"
            : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
        {level === 0 ? `Build ${name}` : `${name} Lv${level} → Lv${level + 1}`}
        {` • ${fmt(cost, notation)} coins`}
        <span className="block text-[11px] font-semibold opacity-80">{extra}</span>
        {coins < cost && (
          <span className="block text-[11px] font-bold">
            {etaText(cost, coins, effIncomePerSec(state))}
          </span>
        )}
      </button>
    );
  };

  const lockedPanel = (id: SystemId) => {
    const def = SYSTEM_UNLOCKS.find((x) => x.id === id)!;
    return (
      <div className="ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]">
        <p className="font-game text-lg font-bold">{def.name} is not unlocked yet</p>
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
  };

  return (
    <div ref={scrollRef} className="ph-panel-scroll mx-auto h-full w-full min-w-0 max-w-full overflow-y-auto px-3 pb-4">
      <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
        <p className="font-game text-base font-bold leading-tight">
          Dock
        </p>
        <p className="mt-0.5 text-[12px] text-[var(--dim)]">{objective}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SYSTEM_UNLOCKS.filter((def) => def.id !== "pet").map((def) => {
            const open = systemUnlocked(state, def.id);
            return (
              <span key={def.id}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                  open
                    ? "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40"
                    : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                {def.name} {open ? "unlocked" : `Zone ${def.zone}`}
              </span>
            );
          })}
        </div>
        {!controller.clockSynced && (
          <p className="mt-2 text-[11px] text-[var(--dim)]">Server clock unreachable for now.</p>
        )}
      </div>

      {/* Keranjang spesimen */}
      <div className="mt-3 ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
        <p className="font-game flex items-center gap-2 text-base font-bold">
          <Backpack size={18} className="text-[#ffc93c]" />
          Backpack {systems.inventory.length}/{G8.basketCap}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {basketModes.map((mode) => (
            <button key={mode.id} type="button" aria-pressed={systems.basketMode === mode.id}
              aria-label={`Backpack mode: ${mode.label}`}
              onClick={() => controller.setBasket(mode.id, systems.basketAutoStore)}
              className={`rounded-2xl px-2.5 py-2 text-left ring-1 ${
                systems.basketMode === mode.id
                  ? "ph-nav-active ring-[#ffc93c]"
                  : "ph-panel-soft ring-[var(--border)]"}`}>
              <span className="font-game block text-sm font-bold">{mode.label}</span>
              <span className="block text-[11px] leading-tight opacity-80">{mode.desc}</span>
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={systems.basketAutoStore}
          aria-label="Auto-cast also stores catches in the backpack"
          onClick={() => controller.setBasket(systems.basketMode, !systems.basketAutoStore)}
          className={`font-game mt-2 w-full rounded-full px-3 py-2 text-sm font-bold ring-1 ${
            systems.basketAutoStore
              ? "ph-pressed-green"
              : "ph-panel-soft ring-[var(--border)]"}`}>
          Auto-cast stores catches: {systems.basketAutoStore ? "ON" : "OFF"}
        </button>
        <button type="button"
          aria-label={`Sell all ${basketBulk.length} fish in the backpack${systems.market.level > 0 ? ` for about ${fmt(basketSellValue, notation)} coins` : ""}, favorites and records are kept`}
          onClick={() => controller.sellAllBasket()}
          className="font-game btn-sell-all mt-2.5 flex min-h-12 w-full flex-col items-center justify-center rounded-2xl px-1 py-1.5 font-bold">
          <span className="text-base leading-none">Sell All</span>
          <span className="pt-1 text-[10px] font-bold leading-none opacity-90">
            {systems.market.level > 0
              ? `${basketBulk.length} fish • ~${fmt(basketSellValue, notation)} coins`
              : "Needs Fish Market"}
          </span>
        </button>
        {basketProtectedCount > 0 && (
          <p className="pt-1.5 text-center text-[11px] font-semibold text-[var(--dim)]">
            ♥ {basketProtectedCount} favorite/record kept safe — never sold by Sell All.
          </p>
        )}
        {systems.inventory.length === 0 ? (
          <div className="pt-2">
            <EmptyState title="The backpack is still empty"
              body="Pick a keep mode, then go fishing."
              actionLabel="Fish now"
              onAction={() => controller.setTab("mancing")} />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 pt-3">
              <FilterChips label="Filter backpack" value={basketFilter}
                onPick={setBasketFilter}
                options={[
                  { value: "semua", text: "All" },
                  { value: "favorit", text: "♥ Favorites" },
                  { value: "rekor", text: "Records" },
                  { value: "mutasi", text: "Mutated" },
                  { value: "epik", text: "✦ Epic and up" },
                ]} />
              <FilterChips label="Sort backpack" value={basketSort}
                onPick={setBasketSort}
                options={[
                  { value: "urutan", text: "Order caught" },
                  { value: "nilai", text: "Highest value" },
                  { value: "rarity", text: "Highest rarity" },
                  { value: "berat", text: "Heaviest" },
                ]} />
            </div>
            {(() => {
              const filtered = systems.inventory
                .map((specimen, index) => ({ specimen, index }))
                .filter(({ specimen }) =>
                  basketFilter === "semua" ? true
                  : basketFilter === "favorit" ? specimen.favorite
                  : basketFilter === "rekor" ? specimen.record
                  : basketFilter === "mutasi" ? !!specimen.mutationId
                  : rarityIndex(specimen.rarityId) >= 2);
              if (filtered.length === 0) {
                return (
                  <div className="pt-2">
                    <EmptyState title="No specimens match this filter"
                      body="Nothing in this filter."
                      actionLabel="Show all specimens"
                      onAction={() => setBasketFilter("semua")} />
                  </div>
                );
              }
              /* Ikan sama (spesies + rarity + mutasi) digabung
                 satu tile xN, baris-baris rapi ala tas Fish It.
                 Di dalam grup spesimen terbaik (nilai tertinggi)
                 jadi wakil tile + urutan pertama detailnya. */
              const byKey = new Map<string, BackpackGroup>();
              for (const { specimen, index } of filtered) {
                const key = backpackGroupKey(specimen);
                const group = byKey.get(key);
                if (group) group.specimens.push(specimen);
                else byKey.set(key, { key, specimens: [specimen], firstIndex: index });
              }
              const groups = [...byKey.values()];
              for (const group of groups) {
                group.specimens.sort((a, b) => b.baseValue - a.baseValue);
              }
              const bestValue = (g: BackpackGroup) =>
                g.specimens[0]?.baseValue ?? 0;
              const bestWeight = (g: BackpackGroup) =>
                Math.max(...g.specimens.map((x) => x.weightKg));
              groups.sort((a, b) =>
                basketSort === "nilai"
                  ? bestValue(b) - bestValue(a)
                  : basketSort === "rarity"
                    ? fishRarityOrder(b.specimens[0]!.fishId, b.specimens[0]!.rarityId) -
                        fishRarityOrder(a.specimens[0]!.fishId, a.specimens[0]!.rarityId) ||
                      bestValue(b) - bestValue(a)
                    : basketSort === "berat"
                      ? bestWeight(b) - bestWeight(a)
                      : a.firstIndex - b.firstIndex);
              /* Slot kosong melengkapi baris terakhir (minimal
                 dua baris) supaya tray terasa tas beneran.
                 Grid 5 kolom di HP, 6 kolom di layar lebar:
                 hitung kebutuhan dua-duanya, slot ekstra
                 disembunyikan per breakpoint. */
              const padFor = (cols: number) => Math.max(cols * 2,
                Math.ceil(groups.length / cols) * cols) - groups.length;
              const emptyPhone = padFor(5);
              const emptyWide = padFor(6);
              const emptySlots = Math.max(emptyPhone, emptyWide);
              return (
                <div className="mt-2.5 rounded-2xl bg-[#0d2f3f] p-2 shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)] ring-1 ring-[#0a2431]">
                  <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6"
                    role="group"
                    aria-label={`Backpack contents, ${filtered.length} fish in ${groups.length} stacks`}>
                    {groups.map((group) => (
                      <BackpackTile key={group.key} group={group}
                        onOpen={() => setOpenGroupKey(group.key)} />
                    ))}
                    {Array.from({ length: emptySlots }, (_, i) => (
                      <div key={`empty-${i}`} aria-hidden="true"
                        className={`aspect-square rounded-[10px] bg-white/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] ${
                          i < emptyPhone ? "" : "hidden sm:block"} ${
                          i < emptyWide ? "" : "sm:hidden"}`} />
                    ))}
                  </div>
                  <p className="pt-1.5 text-center text-[10px] font-semibold text-white/55">
                    {filtered.length} fish • {groups.length} stacks — tap a tile for details
                  </p>
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* Segmentasi tiga sistem (Pet popup sendiri): bar tab BUKAN card —
          mentok kiri-kanan (full-bleed melewati px-3 panel)
          dan mentok atas saat nempel (sticky top-0), cuma
          garis di bawahnya sebagai pemisah dari isi tab.
          Lebar calc + margin negatif inline supaya
          max-width:100% .ph-panel-scroll tidak menggesernya
          ke kiri saja. Isi tab mt-3 di bawah garis. */}
      <div ref={tabMarkRef} aria-hidden="true" className="h-0" />
      <div className="sticky top-0 z-10 mt-3 grid grid-cols-3 gap-1.5 border-b-2 border-[#8fa3e8] bg-[#fff6e3] px-3 py-2"
        style={{ width: "calc(100% + 24px)", marginLeft: -12, maxWidth: "none" }}
        role="group" aria-label="Dock menu">
        {SYSTEM_UNLOCKS.filter((def) => def.id !== "pet").map((def) => {
          const Icon = SECTION_ICONS[def.id];
          const open = systemUnlocked(state, def.id);
          return (
            <button key={def.id} type="button" aria-pressed={section === def.id}
              aria-label={`Open the ${def.name} section${open ? "" : `, locked until Zone ${def.zone}`}`}
              onClick={() => pickSection(def.id)}
              className={`font-game flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[12px] font-bold ring-1 ${
                section === def.id
                  ? "ph-nav-active ring-[#ffc93c]"
                  : "ph-panel-soft ring-[var(--border)]"}`}>
              <Icon size={19} />
              {def.name.replace("Kitchen", "Cook").replace("Fish Market", "Market")}
              {!open && <span className="text-[10px] opacity-75">Zone {def.zone}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
      {section === "akuarium" && (!systemUnlocked(state, "akuarium") ? lockedPanel("akuarium") : (
        <div className="flex flex-col gap-3">
          {facilityButton("aquarium", "Aquarium",
            systems.aquarium.level === 0
              ? `${aquariumSlotsFor(1)} slots • permanent`
              : systems.aquarium.level >= G8.aquarium.maxLevel
                ? `${aquariumSlotsFor(systems.aquarium.level)} slots`
                : `${aquariumSlotsFor(systems.aquarium.level)} slots now → ${aquariumSlotsFor(systems.aquarium.level + 1)} slots`)}
          <p className="text-[13px] font-bold text-[#1d7a16]">
            +{pct(G8.aquarium.perSlot)} idle/slot • set max +{pct(G8.aquarium.setBonusCap)}
            {" "}• now +{pct(aquariumBonus(state))}
          </p>
          {/* Tank visual (Giliran G): tema + dekorasi + tata
              tersimpan pemain. Ikan berenang pelan di posisi
              urutan/lajurnya; Kurangi gerak membuatnya diam. */}
          {(() => {
            const theme = aquariumThemeById(systems.aquarium.theme);
            /* Area aman tank: judul tema di kiri atas dan
               pill slots di kanan bawah tidak tertimpa ikan
               (referensi Andrian 2 Jan 2027). Lajur atas
               mulai di bawah judul, lajur bawah berhenti di
               atas pill slots; ikan Giant ikut ter-clamp. */
            const laneTop: Record<AquariumLane, number> = {
              atas: 19, tengah: 42, bawah: 64,
            };
            const count = systems.aquarium.displays.length;
            return (
          <div className="ph-on-dark relative h-52 overflow-hidden rounded-3xl ring-1 ring-[#4cc9f0]/50"
            style={{ background: `linear-gradient(180deg, ${theme.water[0]}, ${theme.water[1]})` }}
            aria-label={`Aquarium with the ${theme.name} theme holding ${count} display fish${(systems.aquarium.decor ?? []).length ? `, decor ${(systems.aquarium.decor ?? []).join(", ")}` : ""}`}>
            <span className="font-game absolute left-3 top-2 z-10 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold text-white">
              {theme.name}
            </span>
            {(systems.aquarium.decor ?? []).map((decorId, i) => {
              const Icon = DECOR_ICONS[decorId] ?? Shell;
              const spots = [
                "left-[4%] bottom-9", "right-[4%] top-10",
                "left-[44%] bottom-8", "left-[4%] top-10",
              ];
              return (
                <span key={decorId}
                  className={`absolute ${spots[i % spots.length]} grid h-11 w-11 place-items-center rounded-full bg-black/30 text-[#ffe9a8] ring-1 ring-white/30`}
                  aria-hidden="true">
                  <Icon size={24} />
                </span>
              );
            })}
            {count === 0 ? (
              <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm font-semibold text-white/80">
                The tank is empty.
              </p>
            ) : systems.aquarium.displays.map((specimen, i) => {
              const layout = systems.aquarium.layout?.[specimen.uid] ?? {
                lane: (["atas", "tengah", "bawah"] as const)[i % 3] ?? "tengah",
                flip: false,
              };
              /* Posisi x: titik tengah ikan tersebar rata per
                 lajur dan ter-clamp di dalam tank, jadi ikan
                 tepi tidak kepotong/bertumpuk. Tanpa label
                 deskripsi per ikan di tank — info rarity/
                 mutasi/rekor ada di daftar bawah tank. */
              const laneOf = (d: Specimen, idx: number) =>
                systems.aquarium.layout?.[d.uid]?.lane ??
                ((["atas", "tengah", "bawah"] as const)[idx % 3] ?? "tengah");
              const lanePeers = systems.aquarium.displays
                .map((d, idx) => ({ d, idx }))
                .filter(({ d, idx }) => laneOf(d, idx) === layout.lane);
              const laneIndex = Math.max(0,
                lanePeers.findIndex(({ d }) => d.uid === specimen.uid));
              const leftPct = ((laneIndex + 0.5) / lanePeers.length) * 100;
              /* Forgotten PNG persegi (ikan + halo): sedikit
                 lebih besar supaya ikannya kebaca di tank. */
              const fishSize = specimen.mutationId === "raksasa" ? 64
                : isForgottenFishId(specimen.fishId) ? 52 : 36;
              return (
                <div key={specimen.uid} className="absolute"
                  style={{
                    top: `min(${laneTop[layout.lane]}%, calc(100% - ${fishSize + 44}px))`,
                    left: `clamp(${fishSize / 2 + 6}px, ${leftPct}%, calc(100% - ${fishSize / 2 + 6}px))`,
                    transform: "translateX(-50%)",
                  }}>
                  <div className="anim-bob"
                    style={{
                      animationDelay: `${-i * 0.7}s`,
                      transform: layout.flip ? "scaleX(-1)" : undefined,
                    }}>
                    {/* Ukuran otomatis: semua mini, mutasi
                        Giant saja yang besar. Forgotten PNG
                        aslinya (SpecimenArt), bukan sprite
                        generik. */}
                    <SpecimenArt specimen={specimen} size={fishSize} animated />
                  </div>
                </div>
              );
            })}
            {[12, 34, 58, 82].map((left, i) => (
              <span key={left} className="anim-bubble absolute bottom-2 block h-2 w-2 rounded-full bg-white/50"
                style={{ left: `${left}%`, animationDelay: `${i * 0.9}s` }} />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-4 opacity-70"
              style={{ background: theme.floor }} aria-hidden="true" />
            <span className="font-game absolute bottom-5 right-3 z-10 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white">
              {count}/{aquariumSlotsFor(systems.aquarium.level)} slots
            </span>
          </div>
            );
          })()}
          {/* Tema + dekorasi: kosmetik, tanpa biaya/bonus */}
          <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
            <p className="font-game font-bold">Tank Layout</p>
            <p className="mt-0.5 text-[12px] text-[var(--dim)]">Cosmetic • no bonus</p>
            <p className="pt-2 text-xs font-bold text-[var(--dim)]">Water theme</p>
            <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Aquarium themes">
              {AQUARIUM_THEMES.map((theme) => {
                const open = state.highestZoneEver >= theme.unlockZone;
                const active = systems.aquarium.theme === theme.id;
                return (
                  <button key={theme.id} type="button" aria-pressed={active}
                    aria-label={open
                      ? `Use the ${theme.name} aquarium theme`
                      : `${theme.name} theme locked until Zone ${theme.unlockZone}`}
                    onClick={() => controller.setAquariumTheme(theme.id)}
                    className={`font-game min-h-11 rounded-full px-3.5 py-2 text-sm font-bold ring-1 ${
                      active
                        ? "ph-nav-active ring-[#ffc93c]"
                        : "ph-panel-soft ring-[var(--border)]"}`}>
                    {theme.name}{open ? "" : ` • Zone ${theme.unlockZone}`}
                  </button>
                );
              })}
            </div>
            <p className="pt-2 text-xs font-bold text-[var(--dim)]">
              Decor installed {(systems.aquarium.decor ?? []).length}/{AQUARIUM_DECOR_MAX}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Aquarium decor">
              {AQUARIUM_DECOR.map((decor) => {
                const Icon = DECOR_ICONS[decor.id] ?? Shell;
                const open = state.highestZoneEver >= decor.unlockZone;
                const installed = (systems.aquarium.decor ?? []).includes(decor.id);
                return (
                  <button key={decor.id} type="button" aria-pressed={installed}
                    aria-label={open
                      ? `${installed ? "Remove" : "Install"} ${decor.name} decor`
                      : `${decor.name} decor locked until Zone ${decor.unlockZone}`}
                    title={decor.desc}
                    onClick={() => controller.toggleAquariumDecor(decor.id)}
                    className={`font-game flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold ring-1 ${
                      installed
                        ? "ph-pressed-green"
                        : "ph-panel-soft ring-[var(--border)]"}`}>
                    <Icon size={16} />
                    {decor.name}{open ? (installed ? " ✓" : "") : ` • Zone ${decor.unlockZone}`}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {aquariumSetStatuses(state).map((set) => (
              <div key={set.id}
                className={`rounded-2xl px-3 py-2 ring-1 ${
                  set.active
                    ? "bg-emerald-400/15 ring-emerald-400/50"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                <p className="font-game text-sm font-bold">
                  {set.name} <span className="text-[#7ef0c1]">+{pct(set.bonus)}</span>
                  <span className="float-right">{set.current}/{set.target}{set.active ? " ACTIVE" : ""}</span>
                </p>
                <p className="text-[11px] text-[var(--dim)]">{set.desc}</p>
              </div>
            ))}
          </div>
          {systems.aquarium.level > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {/* Equip Best: susun ulang display jadi set
                  terbaik (bonus set + kualitas), yang kalah
                  tukar kembali ke backpack. Menghormati batas
                  bawah rarity filter backpack: Keep chosen
                  hanya Epic ke atas, slot kosong tidak diisi
                  Common/Rare. */}
              <button type="button"
                aria-label={systems.basketMode === "pilihan"
                  ? "Equip Best: display the best Epic or higher specimens only, following your Keep chosen filter; Common and Rare stay in the backpack and slots stay empty rather than filling with them"
                  : "Equip Best: display the best specimen set for the highest aquarium bonus, swapping weaker displays back to the backpack"}
                onClick={() => controller.equipBestAquarium()}
                className="btn-sambal font-game min-h-12 rounded-full px-4 py-2.5 font-bold">
                ★ Equip Best
              </button>
              <button type="button" aria-label="Fill empty aquarium slots from the backpack"
                onClick={() => controller.autoFillAquarium()}
                className="font-game ph-panel-soft ph-btn min-h-12 rounded-full px-4 py-2.5 font-bold ring-1 ring-[#4cc9f0]/60">
                Fill Empty Slots
              </button>
              {systems.basketMode === "pilihan" && (
                <p className="col-span-2 text-[12px] font-semibold text-[var(--dim)]">
                  Equip Best follows your Keep chosen filter: Epic and
                  above only — slots stay empty rather than filling
                  with Common/Rare.
                </p>
              )}
            </div>
          )}
          {systems.aquarium.displays.map((specimen, displayIndex) => {
            const layout = systems.aquarium.layout?.[specimen.uid] ?? {
              lane: (["atas", "tengah", "bawah"] as const)[displayIndex % 3] ?? "tengah",
              flip: false,
            };
            const laneNext: Record<AquariumLane, AquariumLane> = {
              atas: "tengah", tengah: "bawah", bawah: "atas",
            };
            return (
            <div key={specimen.uid} className="flex flex-col gap-1.5">
            <SpecimenRow specimen={specimen} notation={notation}
              actions={[
                {
                  label: specimen.favorite ? "♥ Favorite" : "Favorite",
                  aria: `${specimen.favorite ? "Remove favorite" : "Mark as favorite"} ${specimenLabel(specimen)}`,
                  onClick: () => controller.toggleFavorite(specimen.uid, true),
                },
                {
                  label: "Return",
                  aria: `Return ${specimenLabel(specimen)} to the backpack`,
                  onClick: () => controller.undisplaySpecimen(specimen.uid),
                },
              ]} />
            <div className="flex flex-wrap items-center gap-1.5 px-1"
              role="group" aria-label={`Arrange ${specimenLabel(specimen)} in the tank`}>
              <span className="text-[11px] font-bold text-[var(--dim)]">
                Position {displayIndex + 1}/{systems.aquarium.displays.length} • {laneLabel(layout.lane)} lane
              </span>
              <button type="button"
                aria-label={`Move ${specimenLabel(specimen)} left in the tank`}
                disabled={displayIndex === 0}
                onClick={() => controller.moveDisplay(specimen.uid, -1)}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-40">
                ← Left
              </button>
              <button type="button"
                aria-label={`Move ${specimenLabel(specimen)} right in the tank`}
                disabled={displayIndex === systems.aquarium.displays.length - 1}
                onClick={() => controller.moveDisplay(specimen.uid, 1)}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-40">
                Right →
              </button>
              <button type="button"
                aria-label={`Move ${specimenLabel(specimen)} to the ${laneLabel(laneNext[layout.lane])} lane`}
                onClick={() => controller.setDisplayLayout(specimen.uid, { lane: laneNext[layout.lane] })}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
                Lane: {laneLabel(layout.lane)}
              </button>
              <button type="button" aria-pressed={layout.flip}
                aria-label={`Flip which way ${specimenLabel(specimen)} faces`}
                onClick={() => controller.setDisplayLayout(specimen.uid, { flip: !layout.flip })}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
                Facing: {layout.flip ? "left" : "right"}
              </button>
            </div>
            </div>
            );
          })}
        </div>
      ))}

      {section === "masak" && (!systemUnlocked(state, "masak") ? lockedPanel("masak") : (
        <div className="flex flex-col gap-3">
          {facilityButton("cooking", "Kitchen",
            systems.cooking.level === 0
              ? "resets on prestige • dishes stay"
              : `base buff +${pct(G8.cooking.buffPerLevel * systems.cooking.level)}`)}
          <p className="text-[12px] font-semibold text-[var(--dim)]">
            max {G8.cooking.maxCookPerDay} cooks/day • max {G8.cooking.maxUsePerDay} uses/day
            {" "}• buffs last up to 4 hours
          </p>
          <p className="text-[12px] font-semibold">
            cooked {systems.cooking.cookedToday}/{G8.cooking.maxCookPerDay}
            {" • "}used {systems.cooking.usedToday}/{G8.cooking.maxUsePerDay}
            {" • "}pantry {Object.values(systems.cooking.dishes).reduce((a, b) => a + b, 0)}/{G8.cooking.dishCap}
          </p>
          {systems.cooking.buffs.filter((b) => b.until > now).map((buff) => (
            <p key={buff.category} className="rounded-2xl bg-emerald-400/15 px-3 py-2 text-sm font-bold text-emerald-200 ring-1 ring-emerald-400/40">
              Buff {categoryLabel(buff.category)} +{pct(buff.magnitude)} • {durationText(buff.until - now)} left
            </p>
          ))}
          {systems.cooking.queue && (
            <div className="ph-panel rounded-3xl p-3 ring-1 ring-[#ffc93c]/60">
              <p className="font-game font-bold">
                {RECIPES.find((r) => r.id === systems.cooking.queue!.recipeId)?.name ?? "Dish"}
                {now >= systems.cooking.queue.readyAt
                  ? " is ready!"
                  : ` ready in ${durationText(systems.cooking.queue.readyAt - now)}`}
              </p>
              <button type="button" aria-label="Collect the finished dish"
                disabled={now < systems.cooking.queue.readyAt}
                onClick={() => controller.claimDish()}
                className="font-game mt-2 rounded-full btn-sambal px-4 py-2 font-bold">
                Collect Dish
              </button>
            </div>
          )}
          <FilterChips label="Filter recipes" value={recipeFilter}
            onPick={setRecipeFilter}
            options={[
              { value: "semua", text: "All recipes" },
              { value: "bisa", text: "Ingredients ready" },
              { value: "punya", text: "Dishes owned" },
            ]} />
          {RECIPES.filter((recipe) => {
            if (recipeFilter === "semua") return true;
            if (recipeFilter === "punya") {
              return (systems.cooking.dishes[recipe.id] ?? 0) > 0;
            }
            return systems.cooking.level >= recipe.unlockKitchenLevel &&
              !!pickIngredients(state, recipe);
          }).map((recipe) => {
            const owned = systems.cooking.dishes[recipe.id] ?? 0;
            const locked = systems.cooking.level < recipe.unlockKitchenLevel;
            const ingredients = locked ? null : pickIngredients(state, recipe);
            const magnitude = G8.cooking.buffPerLevel *
              Math.max(1, systems.cooking.level) * recipe.factor;
            return (
              <div key={recipe.id} className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
                <p className="font-game flex items-center gap-1.5 text-base font-bold leading-tight">
                  {recipe.name}
                  {owned > 0 && <span className="rounded-full bg-[#ffc93c] px-2 py-0.5 text-[11px] text-[#5c3d00]">owned {owned}</span>}
                  <button type="button" aria-label={`Info ${recipe.name}`}
                    aria-expanded={recipeInfo === recipe.id}
                    onClick={() => setRecipeInfo(recipeInfo === recipe.id ? null : recipe.id)}
                    className="ph-panel-soft ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-[var(--border)]">
                    <Info size={17} aria-hidden="true" />
                  </button>
                </p>
                <p className="mt-1 text-[13px] font-bold text-[#1d7a16]">
                  {recipe.category === "pet"
                    ? `+${G8.pet.foodXp} XP pet`
                    : `+${pct(magnitude)} ${categoryLabel(recipe.category)} • ${durationText(G8.cooking.buffSec * recipe.durationFactor * 1000)}`}
                </p>
                <p className="text-[12px] text-[var(--dim)]">
                  {recipe.ingredients.map((i) => i.label).join(" + ")}
                  {" • "}{Math.round(recipe.cookSec / 60 * 10) / 10} min
                </p>
                {recipeInfo === recipe.id && (
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--dim)]">{recipe.desc}</p>
                )}
                {ingredients && (
                  <p className="text-[11px] text-[#7ef0c1]">
                    Uses: {ingredients.map((x) => specimenLabel(x)).join(", ")}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" aria-label={`Cook ${recipe.name}`}
                    disabled={locked || !!systems.cooking.queue || !ingredients}
                    onClick={() => controller.startCooking(recipe.id)}
                    className="font-game btn-sambal rounded-full px-4 py-2 font-bold">
                    {locked
                      ? `Needs Kitchen Lv${recipe.unlockKitchenLevel}`
                      : systems.cooking.queue ? "Kitchen busy"
                      : !ingredients ? "Not enough ingredients" : "Cook"}
                  </button>
                  {owned > 0 && (
                    <button type="button" aria-label={`Use ${recipe.name}`}
                      onClick={() => controller.useDish(recipe.id)}
                      className="font-game rounded-full bg-emerald-400 px-4 py-2 font-bold text-emerald-950">
                      {recipe.category === "pet" ? "Feed to Pet" : "Use Buff"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}

      {section === "pasar" && (!systemUnlocked(state, "pasar") ? lockedPanel("pasar") : (
        <div className="flex flex-col gap-3">
          {facilityButton("market", "Fish Market",
            systems.market.level === 0
              ? "resets on prestige • position stays"
              : `trade cap ${fmt(marketTurnoverRemaining(state, now).cap, notation)} coins/day`)}
          <p className="text-[12px] font-semibold text-[var(--dim)]">
            buy ×1.03 • sell ×0.97 −1% • index {idxText(G8.market.indexMin)}–{idxText(G8.market.indexMax)} / 6 hours
          </p>
          <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
            <p className="font-game text-base font-bold">
              Mixed Index {idxText(quote.index)}
              <span className={quote.direction === "naik" ? "text-emerald-300" : quote.direction === "turun" ? "text-[#ff9d9d]" : "text-[var(--dim)]"}>
                {" "}{quote.direction === "naik" ? "▲ rising" : quote.direction === "turun" ? "▼ falling" : "■ flat"}
              </span>
            </p>
            <p className="text-[12px] text-[var(--dim)]">
              Buy {idxText(quote.ask)} • Sell {idxText(quote.bid)} •
              changes in {durationText(quote.nextSlotAt - now)}
            </p>
            <div className="mt-2 flex h-20 items-end gap-1" aria-label={`48-hour index history: ${quote.history.map(idxText).join(", ")}`}>
              {quote.history.map((value, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-[var(--dim)]">{idxText(value)}</span>
                  <div className={`w-full rounded-t ${i === quote.history.length - 1 ? "bg-[#ffc93c]" : "bg-[#4cc9f0]/70"}`}
                    style={{ height: `${18 + ((value - G8.market.indexMin) / (G8.market.indexMax - G8.market.indexMin)) * 44}px` }} />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[var(--dim)]">48 hours</p>
          </div>
          {systems.market.level > 0 && (() => {
            const turnover = marketTurnoverRemaining(state, now);
            const bidValue = systems.market.units * marketUnitPrice(quote.bid);
            const cost = systems.market.costBasis;
            return (
              <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
                <p className="font-game font-bold">Contract Position</p>
                <p className="text-[12px] text-[var(--dim)]">
                  value {fmt(bidValue, notation)} • cost {fmt(cost, notation)} •
                  {bidValue >= cost
                    ? ` +${fmt(bidValue - cost, notation)}`
                    : ` −${fmt(cost - bidValue, notation)}`} coins
                </p>
                <p className="text-[12px] text-[var(--dim)]">
                  cap {fmt(turnover.used, notation)}/{fmt(turnover.cap, notation)} •
                  max position {fmt(marketPositionCap(state, now), notation)} •
                  {systems.market.totalTrades} trades •
                  profit {fmt(systems.market.totalProfit, notation)} coins
                </p>
                {/* Tombol persen Beli/Jual Pasar (permintaan
                    Andrian): dua baris setara, tiga tombol
                    persen sama lebar, nominal koinnya langsung
                    kelihatan di bawah persen. Beli oranye
                    (btn-sambal), Jual hijau (btn-jual). */}
                <div className="mt-3 flex flex-col gap-3">
                  <div>
                    <p className="flex items-baseline justify-between gap-2 pb-1.5">
                      <span className="font-game text-[13px] font-bold uppercase tracking-wide">Buy contract</span>
                      <span className="text-[11px] font-semibold text-[var(--dim)]">
                        cap left {fmt(turnover.remaining, notation)} coins
                      </span>
                    </p>
                    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Buy contract as a percent of remaining cap">
                      {[0.25, 0.5, 1].map((fraction) => {
                        const amount = turnover.remaining * fraction;
                        return (
                          <button key={`buy-${fraction}`} type="button"
                            aria-label={`Buy contract ${fraction === 1 ? "maximum cap" : `${fraction * 100}% of remaining cap`}, ${fmt(amount, notation)} coins`}
                            onClick={() => controller.buyMarket(amount)}
                            className="font-game btn-sambal flex min-h-12 flex-col items-center justify-center rounded-2xl px-1 py-1.5 font-bold">
                            <span className="text-base leading-none">{fraction * 100}%</span>
                            <span className="pt-1 text-[10px] font-bold leading-none opacity-90">
                              {fraction === 1 ? `Max • ${fmt(amount, notation)}` : `${fmt(amount, notation)} coins`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="flex items-baseline justify-between gap-2 pb-1.5">
                      <span className="font-game text-[13px] font-bold uppercase tracking-wide">Sell contract</span>
                      <span className="text-[11px] font-semibold text-[var(--dim)]">
                        position {fmt(bidValue, notation)} coins
                      </span>
                    </p>
                    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Sell contract as a percent of position">
                      {[0.25, 0.5, 1].map((fraction) => {
                        const amount = bidValue * fraction;
                        return (
                          <button key={`sell-${fraction}`} type="button"
                            aria-label={`Sell contract ${fraction === 1 ? "all, 100% of position" : `${fraction * 100}% of position`}, ${fmt(amount, notation)} coins`}
                            onClick={() => controller.sellMarket(amount)}
                            className="font-game btn-jual flex min-h-12 flex-col items-center justify-center rounded-2xl px-1 py-1.5 font-bold">
                            <span className="text-base leading-none">{fraction * 100}%</span>
                            <span className="pt-1 text-[10px] font-bold leading-none opacity-90">
                              {fraction === 1 ? `All • ${fmt(amount, notation)}` : `${fmt(amount, notation)} coins`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[var(--dim)]">
                  Rarity index: {["Common", "Rare", "Epic", "Legendary", "Mythic", "Divine", "Secret", "Lost"]
                    .map((name, i) => `${name} ${idxText(marketQuote(now, i + 1).index)}`)
                    .join(" • ")}
                </p>
              </div>
            );
          })()}
          <p className="flex items-center gap-1.5 text-[12px] text-[var(--dim)]">
            <Fish size={14} /> golden catch {pct(petGoldenChance(state))}
            <Heart size={14} className="text-[#ff5d8f]" />
            favorites/records ask for confirmation
          </p>
        </div>
      ))}
      </div>
      {/* Detail grup tile backpack: ringkasan stack + tiap
          spesimen dengan aksinya sendiri. Grup dihitung dari
          isi backpack terkini, jadi menjual satu langsung
          mengurangi daftar tanpa menutup detail. */}
      {openGroupKey && (() => {
        const specimens = systems.inventory
          .filter((x) => backpackGroupKey(x) === openGroupKey)
          .sort((a, b) => b.baseValue - a.baseValue);
        if (specimens.length === 0) return null;
        const best = specimens[0]!;
        const rarity = rarityById(best.rarityId);
        const totalValue = specimens.reduce((sum, x) => sum + x.baseValue, 0);
        const weights = specimens.map((x) => x.weightKg);
        const minWeight = Math.min(...weights);
        const maxWeight = Math.max(...weights);
        return (
          <BottomSheet
            title={specimens.length > 1
              ? `${specimenLabel(best)} ×${specimens.length}`
              : specimenLabel(best)}
            onClose={() => setOpenGroupKey(null)}>
            <div className="flex flex-col items-center text-center">
              <SpecimenArt specimen={best}
                size={isForgottenFishId(best.fishId) ? 150 : 110} />
              <p className="font-game pt-1 text-lg font-bold"
                style={{
                  color: isForgottenFishId(best.fishId)
                    ? "#52525b" : rarity.color,
                }}>
                {fishRarityLabel(best.fishId, best.rarityId)}
                {best.mutationId
                  ? ` • ${mutationById(best.mutationId).symbol} ${mutationById(best.mutationId).name} mutation ×${mutationById(best.mutationId).valueMult}`
                  : ""}
              </p>
            </div>
            <div className="grid gap-1.5 pt-3 text-sm">
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">In backpack</span>
                <b>×{specimens.length}</b>
              </p>
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Weight</span>
                <b>{minWeight === maxWeight
                  ? `${maxWeight.toFixed(1)} kg`
                  : `${minWeight.toFixed(1)}–${maxWeight.toFixed(1)} kg`}</b>
              </p>
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Total base value</span>
                <b>{fmt(totalValue, notation)} coins</b>
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-3">
              {specimens.map((specimen) => (
                <div key={specimen.uid}
                  className="ph-panel-soft rounded-2xl px-3 py-2 ring-1 ring-[var(--border)]">
                  <p className="text-sm font-bold leading-tight">
                    {specimen.weightKg.toFixed(1)} kg
                    {specimen.favorite && <span className="text-[#ff5d8f]"> ♥ favorite</span>}
                    {specimen.record && <span className="text-[#ffc93c]"> RECORD</span>}
                  </p>
                  <p className="text-[11px] text-[var(--dim)]">
                    {zoneNameOf(specimen.zoneId)} • {fmt(specimen.baseValue, notation)} coins
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {backpackActions(specimen).map((action) => (
                      <button key={action.label} type="button" aria-label={action.aria}
                        onClick={action.onClick}
                        className={`font-game min-h-11 rounded-full px-3.5 py-2 text-sm font-bold ring-1 ${
                          action.danger
                            ? "bg-[#ff5d5d]/15 text-[#ff9d9d] ring-[#ff5d5d]/50"
                            : "ph-panel-soft ring-[var(--border)]"}`}>
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="pt-3 text-sm text-[var(--dim)]">
              One use only per fish: display, cook, sell, or release.
              Favorites/records always ask for confirmation and are
              never sold by Sell All.
            </p>
          </BottomSheet>
        );
      })()}
      {pendingConfirm && (
        <ConfirmDialog
          title={pendingConfirm.title}
          body={<p>{pendingConfirm.body}</p>}
          confirmLabel={pendingConfirm.label}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => {
            const run = pendingConfirm.run;
            setPendingConfirm(null);
            run();
          }}
        />
      )}
    </div>
  );
}

