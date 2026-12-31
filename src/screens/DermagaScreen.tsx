import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ChefHat, Fish, Flower2, Gem, Heart, Landmark, TowerControl, Orbit,
  PawPrint, Shell, ShoppingBasket, Star, Store, TreePine, Waves,
} from "lucide-react";
import { FishShape } from "../components/FishShape";
import { PetShape } from "../components/PetShape";
import {
  BottomSheet, ConfirmDialog, EmptyState, FilterChips,
} from "../components/Ui";
import { rarityFrameClass } from "../data/art";
import { effIncomePerSec } from "../engine/economy";
import { etaText } from "../engine/ux";
import { G8, aquariumSlotsFor } from "../data/balance";
import { fishById, mutationById, rarityById, rarityIndex } from "../data/gameData";
import {
  AQUARIUM_DECOR, AQUARIUM_DECOR_MAX, AQUARIUM_THEMES, PETS, RECIPES,
  SYSTEM_UNLOCKS, aquariumThemeById, petEvolutionName,
  petRoleParams, type SystemId,
} from "../data/systems";
import { fmt } from "../engine/format";
import {
  facilityCost, marketPositionCap, marketQuote,
  marketTurnoverRemaining, marketUnitPrice, pickIngredients,
  specimenLabel, specimenMarketValue, zoneNameOf,
} from "../engine/systemActions";
import {
  aquariumBonus, aquariumSetStatuses, nextSystemObjective,
  petAdoptCost, petGoldenChance, petLevelUpCost, specimenProtected,
  systemUnlocked,
} from "../engine/systemEconomy";
import type {
  AquariumLane, BasketMode, Specimen,
} from "../engine/types";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Tab Dermaga (Giliran 8): pet, akuarium, masak, pasar, dan
   keranjang spesimen yang menghubungkan keempatnya. Satu ikan
   fisik hanya bisa dipakai satu kali: dijual, dipajang, dimasak,
   atau dijual di pasar — itu keputusan intinya. */

const pct = (x: number): string =>
  `${(x * 100).toFixed(x * 100 % 1 === 0 ? 0 : 1).replace(".", ",")}%`;
const idxText = (x: number): string => x.toFixed(2).replace(".", ",");

function durationText(ms: number): string {
  if (ms <= 0) return "sekarang";
  const sec = Math.ceil(ms / 1000);
  if (sec < 60) return `${sec} dtk`;
  const mins = Math.ceil(sec / 60);
  if (mins < 60) return `${mins} mnt`;
  const hours = Math.floor(mins / 60);
  return `${hours} jam ${mins % 60} mnt`;
}

const SECTION_ICONS: Record<SystemId, typeof PawPrint> = {
  akuarium: Waves, pet: PawPrint, masak: ChefHat, pasar: Store,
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
  const fish = fishById(specimen.fishId);
  const rarity = rarityById(specimen.rarityId);
  return (
    <div className={`${rarityFrameClass(specimen.rarityId)} ph-panel-soft rounded-2xl px-2.5 py-2`}
      style={{ "--rarity-color": rarity.color } as CSSProperties}>
      <button type="button" onClick={() => setDetail(true)}
        aria-label={`Detail spesimen ${specimenLabel(specimen)}, ${rarity.symbol} ${rarity.name}`}
        className="flex w-full items-center gap-2 text-left">
        <FishShape color={fish?.color ?? "#ffc93c"} size={44}
          shape={fish?.shape ?? "standar"} mutation={specimen.mutationId}
          speciesId={specimen.fishId} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold leading-tight">
            {specimenLabel(specimen)}
            {specimen.favorite && <span className="text-[#ff5d8f]"> ♥ favorit</span>}
            {specimen.record && <span className="text-[#ffc93c]"> REKOR</span>}
          </span>
          <span className="block text-[11px] leading-snug text-[var(--dim)]">
            <span style={{ color: rarity.color }}>{rarity.symbol} {rarity.name}</span>
            {specimen.mutationId &&
              ` • ${mutationById(specimen.mutationId).symbol} ${mutationById(specimen.mutationId).name}`}
            {` • ${zoneNameOf(specimen.zoneId)} • ${specimen.weightKg.toFixed(1).replace(".", ",")} kg`}
          </span>
          <span className="block text-[11px] text-[var(--dim)]">
            Nilai dasar {fmt(specimen.baseValue, notation)} koin • ketuk buat detail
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
            <FishShape color={fish?.color ?? "#ffc93c"} size={110}
              shape={fish?.shape ?? "standar"} mutation={specimen.mutationId}
              speciesId={specimen.fishId} />
            <p className="font-game pt-1 text-lg font-bold" style={{ color: rarity.color }}>
              {rarity.symbol} {rarity.name}
              {specimen.mutationId
                ? ` • ${mutationById(specimen.mutationId).symbol} Mutasi ${mutationById(specimen.mutationId).name} ×${mutationById(specimen.mutationId).valueMult}`
                : ""}
            </p>
          </div>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Berat</span>
              <b>{specimen.weightKg.toFixed(1).replace(".", ",")} kg{specimen.record ? " • REKOR spesies" : ""}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Asal zona</span>
              <b>{zoneNameOf(specimen.zoneId)}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Nilai dasar</span>
              <b>{fmt(specimen.baseValue, notation)} koin</b>
            </p>
            <p className="text-sm text-[var(--dim)]">
              Satu spesimen hanya bisa dipakai sekali: dipajang di
              akuarium, dimasak, dijual di pasar, atau dilepas.
              {specimen.favorite || specimen.record
                ? " Spesimen favorit/rekor selalu minta konfirmasi sebelum dijual atau dilepas, dan tidak pernah dipakai bahan masak otomatis."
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

export function DermagaScreen({ controller }: { controller: GameController }) {
  const [section, setSection] = useState<SystemId>("akuarium");
  /* Deep-link dari ikon Pasar di adegan (Giliran B). */
  const dermagaSeq = controller.dermagaSection.seq;
  const dermagaTarget = controller.dermagaSection.section;
  useEffect(() => {
    if (dermagaSeq > 0) setSection(dermagaTarget);
  }, [dermagaSeq, dermagaTarget]);
  const [basketFilter, setBasketFilter] = useState<
    "semua" | "favorit" | "rekor" | "mutasi" | "epik">("semua");
  const [basketSort, setBasketSort] = useState<
    "urutan" | "nilai" | "rarity" | "berat">("urutan");
  const [recipeFilter, setRecipeFilter] = useState<
    "semua" | "bisa" | "punya">("semua");
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string; body: string; label: string; run: () => void;
  } | null>(null);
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

  if (!systems || !state) return null;

  /* Konfirmasi (93) buat spesimen favorit/rekor/langka yang
     dijual atau dilepas: akibatnya ditulis sebelum menyetujui. */
  const confirmProtected = (
    specimen: Specimen, verb: "jual" | "lepas", run: () => void,
  ) => {
    const rarity = rarityById(specimen.rarityId);
    setPendingConfirm({
      title: `${verb === "jual" ? "Jual" : "Lepas"} ${specimenLabel(specimen)}?`,
      body: `Ini spesimen ${rarity.symbol} ${rarity.name}` +
        `${specimen.favorite ? " favoritmu" : ""}` +
        `${specimen.record ? " dan rekor spesiesnya" : ""} ` +
        `(${specimen.weightKg.toFixed(1).replace(".", ",")} kg). ` +
        (verb === "jual"
          ? "Sesudah dijual spesimen ini hilang dari keranjang dan tidak bisa diambil lagi. Koleksi dan rekor tetap tercatat."
          : "Sesudah dilepas spesimen ini kembali ke air dan hilang dari keranjang. Koleksi dan rekor tetap tercatat."),
      label: verb === "jual" ? "Ya, jual spesimen ini" : "Ya, lepas spesimen ini",
      run,
    });
  };

  const basketModes: { id: BasketMode; label: string; desc: string }[] = [
    { id: "jual", label: "Jual semua", desc: "Perilaku lama: semua tangkapan langsung jadi koin." },
    { id: "umum", label: "Simpan umum", desc: "Biasa/Langka masuk keranjang buat bahan masak; sisanya dijual." },
    { id: "pilihan", label: "Simpan pilihan", desc: "Epik ke atas, bermutasi, dan rekor masuk keranjang; sisanya dijual." },
    { id: "semua", label: "Simpan semua", desc: "Semua tangkapan masuk keranjang sampai penuh, lalu dijual." },
  ];

  const facilityButton = (
    kind: "aquarium" | "cooking" | "market", name: string, extra: string,
  ) => {
    const level = systems[kind].level;
    const max = G8[kind].maxLevel;
    if (level >= max) {
      return <p className="text-sm font-semibold text-[#7ef0c1]">{name} level {level} (maksimum). {extra}</p>;
    }
    const cost = facilityCost(kind, level);
    return (
      <button type="button"
        aria-label={level === 0 ? `Bangun ${name}` : `Naikkan ${name} ke level ${level + 1}`}
        onClick={() => controller.buyFacility(kind)}
        className={`font-game min-h-11 w-full rounded-full px-4 py-2.5 font-bold ring-1 ${
          coins >= cost
            ? "ph-nav-active ring-[#ffc93c]"
            : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
        {level === 0 ? `Bangun ${name}` : `${name} Lv${level} → Lv${level + 1}`}
        {` • ${fmt(cost, notation)} koin`}
        <span className="block text-[11px] font-semibold opacity-80">{extra}</span>
        {coins < cost && (
          <span className="block text-[11px] font-bold">
            {etaText(cost, coins, effIncomePerSec(state))} bila terus mancing
          </span>
        )}
      </button>
    );
  };

  const lockedPanel = (id: SystemId) => {
    const def = SYSTEM_UNLOCKS.find((x) => x.id === id)!;
    return (
      <div className="ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]">
        <p className="font-game text-lg font-bold">{def.name} belum terbuka</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Buka zona {def.zone} dulu (sekarang {zones} zona terbuka).
          Sistem terbuka bertahap supaya pemain baru tidak dibanjiri
          empat sistem sekaligus; kalau zonamu sudah melewati syaratnya,
          sistem langsung bisa dipakai.
        </p>
        <button type="button" onClick={() => controller.setTab("peta")}
          aria-label="Buka peta zona"
          className="font-game mt-3 btn-sambal rounded-full px-4 py-2 font-bold">
          Lihat Peta Zona
        </button>
      </div>
    );
  };

  return (
    <div className="ph-panel-scroll mx-auto h-full max-w-3xl overflow-y-auto px-3 pb-4">
      <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
        <p className="font-game text-base font-bold leading-tight">
          Dermaga: pet, akuarium, masak, pasar
        </p>
        <p className="mt-0.5 text-[12px] text-[var(--dim)]">{objective}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SYSTEM_UNLOCKS.map((def) => {
            const open = systemUnlocked(state, def.id);
            return (
              <span key={def.id}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                  open
                    ? "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40"
                    : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                {def.name} {open ? "terbuka" : `zona ${def.zone}`}
              </span>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-[var(--dim)]">
          {controller.clockSynced
            ? "Jam pasar tersinkron server: memajukan jam perangkat tidak mengubah harga atau cap harian."
            : "Server waktu belum terjangkau: jam perangkat dipakai sementara. Harga tetap deterministik per slot 6 jam."}
        </p>
      </div>

      {/* Keranjang spesimen */}
      <div className="mt-3 ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
        <p className="font-game flex items-center gap-2 text-base font-bold">
          <ShoppingBasket size={18} className="text-[#ffc93c]" />
          Keranjang Spesimen {systems.inventory.length}/{G8.basketCap}
        </p>
        <p className="mt-0.5 text-[12px] text-[var(--dim)]">
          Tangkapan yang disimpan tidak memberi koin. Satu spesimen
          hanya bisa dipakai sekali: dipajang, dimasak, dijual di
          pasar, atau dilepas. Koleksi dan rekor tetap tercatat apa
          pun pilihanmu.
        </p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {basketModes.map((mode) => (
            <button key={mode.id} type="button" aria-pressed={systems.basketMode === mode.id}
              aria-label={`Mode keranjang ${mode.label}`}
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
          aria-label="Auto-cast ikut menyimpan tangkapan ke keranjang"
          onClick={() => controller.setBasket(systems.basketMode, !systems.basketAutoStore)}
          className={`font-game mt-2 w-full rounded-full px-3 py-2 text-sm font-bold ring-1 ${
            systems.basketAutoStore
              ? "bg-emerald-400 text-emerald-950 ring-emerald-400"
              : "ph-panel-soft ring-[var(--border)]"}`}>
          Auto-cast ikut menyimpan: {systems.basketAutoStore ? "NYALA" : "MATI"}
          <span className="block text-[11px] font-semibold opacity-80">
            Default mati, supaya otomatisasi tidak diam-diam menahan ikan langka/rekor.
          </span>
        </button>
        {systems.inventory.length === 0 ? (
          <div className="pt-2">
            <EmptyState title="Keranjang masih kosong"
              body="Pilih mode simpan di atas, lalu mancing seperti biasa. Tangkapan yang disimpan bisa dipajang, dimasak, atau dijual di pasar."
              actionLabel="Mancing sekarang"
              onAction={() => controller.setTab("mancing")} />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 pt-3">
              <FilterChips label="Saring keranjang" value={basketFilter}
                onPick={setBasketFilter}
                options={[
                  { value: "semua", text: "Semua" },
                  { value: "favorit", text: "♥ Favorit" },
                  { value: "rekor", text: "Rekor" },
                  { value: "mutasi", text: "Bermutasi" },
                  { value: "epik", text: "✦ Epik ke atas" },
                ]} />
              <FilterChips label="Urutkan keranjang" value={basketSort}
                onPick={setBasketSort}
                options={[
                  { value: "urutan", text: "Urutan masuk" },
                  { value: "nilai", text: "Nilai tertinggi" },
                  { value: "rarity", text: "Rarity tertinggi" },
                  { value: "berat", text: "Terberat" },
                ]} />
            </div>
            {(() => {
              const visible = systems.inventory
                .map((specimen, index) => ({ specimen, index }))
                .filter(({ specimen }) =>
                  basketFilter === "semua" ? true
                  : basketFilter === "favorit" ? specimen.favorite
                  : basketFilter === "rekor" ? specimen.record
                  : basketFilter === "mutasi" ? !!specimen.mutationId
                  : rarityIndex(specimen.rarityId) >= 2)
                .sort((a, b) =>
                  basketSort === "nilai"
                    ? b.specimen.baseValue - a.specimen.baseValue
                    : basketSort === "rarity"
                      ? rarityIndex(b.specimen.rarityId) -
                        rarityIndex(a.specimen.rarityId)
                      : basketSort === "berat"
                        ? b.specimen.weightKg - a.specimen.weightKg
                        : a.index - b.index);
              if (visible.length === 0) {
                return (
                  <div className="pt-2">
                    <EmptyState title="Tidak ada spesimen di saringan ini"
                      body="Keranjangmu berisi spesimen lain. Tampilkan semua, atau mancing lagi buat mencari yang kamu saring."
                      actionLabel="Tampilkan semua spesimen"
                      onAction={() => setBasketFilter("semua")} />
                  </div>
                );
              }
              return (
                <div className="mt-2 flex flex-col gap-1.5">
                  {visible.map(({ specimen }) => {
                    const protectedSpecimen = specimenProtected(specimen);
                    const actions: { label: string; aria: string; onClick: () => void; danger?: boolean }[] = [
                      {
                        label: specimen.favorite ? "♥ Favorit" : "Favorit",
                        aria: `${specimen.favorite ? "Hapus favorit" : "Tandai favorit"} ${specimenLabel(specimen)}`,
                        onClick: () => controller.toggleFavorite(specimen.uid, false),
                      },
                    ];
                    if (systems.aquarium.level > 0) {
                      actions.push({
                        label: "Pajang",
                        aria: `Pajang ${specimenLabel(specimen)} di akuarium`,
                        onClick: () => controller.displaySpecimen(specimen.uid),
                      });
                    }
                    if (systems.market.level > 0) {
                      actions.push({
                        label: `Jual ${fmt(specimenMarketValue(specimen, now), notation)}`,
                        aria: `Jual ${specimenLabel(specimen)} di pasar`,
                        danger: protectedSpecimen,
                        onClick: () => protectedSpecimen
                          ? confirmProtected(specimen, "jual",
                              () => controller.sellSpecimen(specimen.uid, true))
                          : controller.sellSpecimen(specimen.uid, false),
                      });
                    }
                    actions.push({
                      label: "Lepas",
                      aria: `Lepas ${specimenLabel(specimen)} kembali ke air`,
                      danger: true,
                      onClick: () => protectedSpecimen
                        ? confirmProtected(specimen, "lepas",
                            () => controller.releaseSpecimen(specimen.uid, true))
                        : controller.releaseSpecimen(specimen.uid, false),
                    });
                    return (
                      <SpecimenRow key={specimen.uid} specimen={specimen}
                        notation={notation} actions={actions} />
                    );
                  })}
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* Segmentasi empat sistem */}
      <div className="sticky top-0 z-10 mt-3 grid grid-cols-4 gap-1.5 bg-[var(--bg)]/95 py-2 backdrop-blur">
        {SYSTEM_UNLOCKS.map((def) => {
          const Icon = SECTION_ICONS[def.id];
          const open = systemUnlocked(state, def.id);
          return (
            <button key={def.id} type="button" aria-pressed={section === def.id}
              aria-label={`Buka bagian ${def.name}${open ? "" : `, terkunci sampai zona ${def.zone}`}`}
              onClick={() => setSection(def.id)}
              className={`font-game flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[12px] font-bold ring-1 ${
                section === def.id
                  ? "ph-nav-active ring-[#ffc93c]"
                  : "ph-panel-soft ring-[var(--border)]"}`}>
              <Icon size={19} />
              {def.name.replace("Dapur Masak", "Masak").replace("Pasar Ikan", "Pasar")}
              {!open && <span className="text-[10px] opacity-75">zona {def.zone}</span>}
            </button>
          );
        })}
      </div>

      {section === "pet" && (!systemUnlocked(state, "pet") ? lockedPanel("pet") : (
        <div className="flex flex-col gap-3">
          <p className="text-[12px] text-[var(--dim)]">
            Satu pet aktif menemanimu di adegan mancing, menangkap ikan
            berkala saat aplikasi terbuka, dan berpeluang mengambilkan
            Ikan Emas. Ganti pet mereset timer tangkapannya. Pet dan
            levelnya tetap saat Pindah Musim; saat Pelayaran level tiap
            pet turun separuh. XP ikatan dari tangkapan pet, menang
            minigame, dan makanan pet memberi diskon naik level sampai 50%.
          </p>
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
                <div className="flex items-start gap-3">
                  <div className="anim-bob shrink-0">
                    <PetShape petId={def.id} level={progress?.level ?? 1}
                      size={72} label={`${def.name} si ${def.species}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-game text-lg font-bold leading-tight">
                      {def.name} <span className="text-sm text-[var(--dim)]">
                        {petEvolutionName(def.id, progress?.level ?? 1)}
                      </span>
                      {active && <span className="ml-1 rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] text-emerald-950">AKTIF</span>}
                    </p>
                    <p className="text-[12px] font-bold text-[#90e0ef]">{def.role}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--dim)]">{def.desc}</p>
                    <p className="mt-1 text-[12px]">
                      Idle +{pct(params.idlePerLevel)}/level • tangkapan tiap {params.intervalSec} dtk
                      • Ikan Emas {pct(params.goldenChancePerLevel)}/level (maks {pct(def.id === "camar" && (progress?.level ?? 0) >= 30 ? 0.75 : params.goldenChanceCap)})
                      • offline {pct(params.offlineFactor)} laju
                    </p>
                    {progress && progress.level < G8.pet.maxLevel && (
                      <p className="text-[12px] font-semibold">
                        Naik level: bonus idle pet +{pct(params.idlePerLevel * progress.level)}
                        {" → "}+{pct(params.idlePerLevel * (progress.level + 1))}
                      </p>
                    )}
                    {progress && (
                      <p className="text-[12px] text-[var(--dim)]">
                        Level {progress.level}/{G8.pet.maxLevel} • XP ikatan {progress.xp}
                        • tangkapan pet {progress.catches} • Ikan Emas diambilkan {progress.goldenHelps}
                        {active && systems.pet.nextCatchAt > now &&
                          ` • tangkapan berikutnya ±${durationText(systems.pet.nextCatchAt - now)}`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex flex-col gap-1">
                  {def.milestones.map((milestone) => (
                    <p key={milestone.level}
                      className={`text-[12px] ${
                        (progress?.level ?? 0) >= milestone.level
                          ? "font-semibold text-[#7ef0c1]" : "text-[var(--dim)]"}`}>
                      Lv{milestone.level}: {milestone.text}
                    </p>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!progress ? (
                    <button type="button" aria-label={`Adopsi ${def.name}`}
                      onClick={() => controller.adoptPet(def.id)}
                      className={`font-game rounded-full px-4 py-2 font-bold ring-1 ${
                        coins >= adoptCost
                          ? "ph-nav-active ring-[#ffc93c]"
                          : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                      Adopsi • {fmt(adoptCost, notation)} koin
                      {coins < adoptCost && (
                        <span className="block text-[11px] font-semibold">
                          {etaText(adoptCost, coins, effIncomePerSec(state))}
                        </span>
                      )}
                    </button>
                  ) : (
                    <>
                      {!active && (
                        <button type="button" aria-label={`Jadikan ${def.name} pet aktif`}
                          onClick={() => controller.setActivePet(def.id)}
                          className="font-game btn-sambal rounded-full px-4 py-2 font-bold">
                          Jadikan Aktif
                        </button>
                      )}
                      {progress.level < G8.pet.maxLevel ? (
                        <button type="button" aria-label={`Naikkan level ${def.name}`}
                          onClick={() => controller.levelUpPet(def.id)}
                          className={`font-game rounded-full px-4 py-2 font-bold ring-1 ${
                            coins >= levelCost
                              ? "ph-nav-active ring-[#ffc93c]"
                              : "ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                          Naik Level {progress.level + 1} • {fmt(levelCost, notation)} koin
                          {coins < levelCost && (
                            <span className="block text-[11px] font-semibold">
                              {etaText(levelCost, coins, effIncomePerSec(state))}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="font-game rounded-full bg-emerald-400/15 px-4 py-2 font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                          Level maksimum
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
      ))}

      {section === "akuarium" && (!systemUnlocked(state, "akuarium") ? lockedPanel("akuarium") : (
        <div className="flex flex-col gap-3">
          {facilityButton("aquarium", "Akuarium",
            systems.aquarium.level === 0
              ? `${aquariumSlotsFor(1)} slot pajangan, permanen melewati prestige`
              : `${aquariumSlotsFor(systems.aquarium.level)} slot sekarang → ${aquariumSlotsFor(systems.aquarium.level + 1)} slot`)}
          <p className="text-[12px] text-[var(--dim)]">
            Pajangan memberi +{pct(G8.aquarium.perSlot)} penghasilan otomatis
            per slot terisi (maks {pct(G8.aquarium.slotBonusCap)}) plus bonus
            set (maks {pct(G8.aquarium.setBonusCap)}), total maks
            +{pct(G8.aquarium.totalCap)}. Bonus sekarang
            +{pct(aquariumBonus(state))}. Akuarium dan pajangan permanen
            melewati Musim dan Pelayaran. Spesimen pajangan tidak bisa
            dimasak/dijual sampai dikembalikan ke keranjang.
          </p>
          {/* Tank visual (Giliran G): tema + dekorasi + tata
              tersimpan pemain. Ikan berenang pelan di posisi
              urutan/lajurnya; Kurangi gerak membuatnya diam. */}
          {(() => {
            const theme = aquariumThemeById(systems.aquarium.theme);
            const laneTop: Record<AquariumLane, string> = {
              atas: "6%", tengah: "36%", bawah: "62%",
            };
            const count = systems.aquarium.displays.length;
            return (
          <div className="relative h-52 overflow-hidden rounded-3xl ring-1 ring-[#4cc9f0]/50"
            style={{ background: `linear-gradient(180deg, ${theme.water[0]}, ${theme.water[1]})` }}
            aria-label={`Akuarium tema ${theme.name} berisi ${count} ikan pajangan${(systems.aquarium.decor ?? []).length ? `, dekorasi ${(systems.aquarium.decor ?? []).join(", ")}` : ""}`}>
            <span className="font-game absolute left-3 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold text-white">
              {theme.name}
            </span>
            {(systems.aquarium.decor ?? []).map((decorId, i) => {
              const Icon = DECOR_ICONS[decorId] ?? Shell;
              const spots = [
                "left-[4%] bottom-6", "right-[5%] bottom-6",
                "left-[42%] bottom-5", "right-[38%] top-8",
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
                Tank masih kosong. Simpan tangkapan ke keranjang, lalu pajang di sini.
              </p>
            ) : systems.aquarium.displays.map((specimen, i) => {
              const fish = fishById(specimen.fishId);
              const layout = systems.aquarium.layout?.[specimen.uid] ?? {
                lane: (["atas", "tengah", "bawah"] as const)[i % 3] ?? "tengah",
                size: 2 as const, flip: false,
              };
              /* Posisi x dihitung per lajur supaya pajangan
                 banyak tidak bertumpuk di satu garis. */
              const laneOf = (d: Specimen, idx: number) =>
                systems.aquarium.layout?.[d.uid]?.lane ??
                ((["atas", "tengah", "bawah"] as const)[idx % 3] ?? "tengah");
              const lanePeers = systems.aquarium.displays
                .map((d, idx) => ({ d, idx }))
                .filter(({ d, idx }) => laneOf(d, idx) === layout.lane);
              const laneIndex = Math.max(0,
                lanePeers.findIndex(({ d }) => d.uid === specimen.uid));
              const leftPct = lanePeers.length <= 1 ? 42
                : 3 + (laneIndex / (lanePeers.length - 1)) * 80;
              return (
                <div key={specimen.uid} className="absolute"
                  style={{ top: laneTop[layout.lane], left: `${leftPct}%` }}>
                  <div className="anim-bob"
                    style={{
                      animationDelay: `${-i * 0.7}s`,
                      transform: layout.flip ? "scaleX(-1)" : undefined,
                    }}>
                    <FishShape color={fish?.color ?? "#ffc93c"}
                      size={layout.size === 1 ? 36 : layout.size === 3 ? 64 : 50}
                      shape={fish?.shape ?? "standar"}
                      mutation={specimen.mutationId} speciesId={specimen.fishId}
                      animated />
                  </div>
                  <span className="block w-fit rounded-full bg-black/50 px-1.5 py-px text-[9px] font-bold text-white">
                    {i + 1}. {rarityById(specimen.rarityId).symbol} {rarityById(specimen.rarityId).name}
                    {specimen.mutationId ? ` ${mutationById(specimen.mutationId).symbol}` : ""}
                    {specimen.favorite ? " ♥" : ""}{specimen.record ? " REKOR" : ""}
                  </span>
                </div>
              );
            })}
            {[12, 34, 58, 82].map((left, i) => (
              <span key={left} className="anim-bubble absolute bottom-2 block h-2 w-2 rounded-full bg-white/50"
                style={{ left: `${left}%`, animationDelay: `${i * 0.9}s` }} />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-4 opacity-70"
              style={{ background: theme.floor }} aria-hidden="true" />
            <span className="font-game absolute bottom-5 right-3 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white">
              {count}/{aquariumSlotsFor(systems.aquarium.level)} slot
            </span>
          </div>
            );
          })()}
          {/* Tema + dekorasi: kosmetik, tanpa biaya/bonus */}
          <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
            <p className="font-game font-bold">Tata Tank</p>
            <p className="mt-0.5 text-[12px] text-[var(--dim)]">
              Tema, dekorasi, urutan, lajur, ukuran, dan arah hadap
              ikan tersimpan di save dan permanen melewati prestige.
              Semua murni hiasan: tidak ada biaya koin dan bonus set
              di bawah tidak berubah karena tata tank.
            </p>
            <p className="pt-2 text-xs font-bold text-[var(--dim)]">Tema air</p>
            <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Tema akuarium">
              {AQUARIUM_THEMES.map((theme) => {
                const open = state.highestZoneEver >= theme.unlockZone;
                const active = systems.aquarium.theme === theme.id;
                return (
                  <button key={theme.id} type="button" aria-pressed={active}
                    aria-label={open
                      ? `Pakai tema akuarium ${theme.name}`
                      : `Tema ${theme.name} terkunci sampai zona ${theme.unlockZone}`}
                    onClick={() => controller.setAquariumTheme(theme.id)}
                    className={`font-game min-h-11 rounded-full px-3.5 py-2 text-sm font-bold ring-1 ${
                      active
                        ? "ph-nav-active ring-[#ffc93c]"
                        : "ph-panel-soft ring-[var(--border)]"}`}>
                    {theme.name}{open ? "" : ` • zona ${theme.unlockZone}`}
                  </button>
                );
              })}
            </div>
            <p className="pt-2 text-xs font-bold text-[var(--dim)]">
              Dekorasi terpasang {(systems.aquarium.decor ?? []).length}/{AQUARIUM_DECOR_MAX}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Dekorasi akuarium">
              {AQUARIUM_DECOR.map((decor) => {
                const Icon = DECOR_ICONS[decor.id] ?? Shell;
                const open = state.highestZoneEver >= decor.unlockZone;
                const installed = (systems.aquarium.decor ?? []).includes(decor.id);
                return (
                  <button key={decor.id} type="button" aria-pressed={installed}
                    aria-label={open
                      ? `${installed ? "Lepas" : "Pasang"} dekorasi ${decor.name}`
                      : `Dekorasi ${decor.name} terkunci sampai zona ${decor.unlockZone}`}
                    title={decor.desc}
                    onClick={() => controller.toggleAquariumDecor(decor.id)}
                    className={`font-game flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold ring-1 ${
                      installed
                        ? "bg-emerald-400 text-emerald-950 ring-emerald-400"
                        : "ph-panel-soft ring-[var(--border)]"}`}>
                    <Icon size={16} />
                    {decor.name}{open ? (installed ? " ✓" : "") : ` • zona ${decor.unlockZone}`}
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
                  <span className="float-right">{set.current}/{set.target}{set.active ? " AKTIF" : ""}</span>
                </p>
                <p className="text-[11px] text-[var(--dim)]">{set.desc}</p>
              </div>
            ))}
          </div>
          {systems.aquarium.level > 0 && (
            <button type="button" aria-label="Isi slot akuarium kosong dari keranjang"
              onClick={() => controller.autoFillAquarium()}
              className="font-game ph-panel-soft ph-btn rounded-full px-4 py-2.5 font-bold ring-1 ring-[#4cc9f0]/60">
              Isi Slot Kosong dari Keranjang
              <span className="block text-[11px] font-semibold text-[var(--dim)]">
                Pilihan diversitas terbaik; favorit/rekor tidak dipilih.
              </span>
            </button>
          )}
          {systems.aquarium.displays.map((specimen, displayIndex) => {
            const layout = systems.aquarium.layout?.[specimen.uid] ?? {
              lane: (["atas", "tengah", "bawah"] as const)[displayIndex % 3] ?? "tengah",
              size: 2 as const, flip: false,
            };
            const laneNext: Record<AquariumLane, AquariumLane> = {
              atas: "tengah", tengah: "bawah", bawah: "atas",
            };
            return (
            <div key={specimen.uid} className="flex flex-col gap-1.5">
            <SpecimenRow specimen={specimen} notation={notation}
              actions={[
                {
                  label: specimen.favorite ? "♥ Favorit" : "Favorit",
                  aria: `${specimen.favorite ? "Hapus favorit" : "Tandai favorit"} ${specimenLabel(specimen)}`,
                  onClick: () => controller.toggleFavorite(specimen.uid, true),
                },
                {
                  label: "Kembalikan",
                  aria: `Kembalikan ${specimenLabel(specimen)} ke keranjang`,
                  onClick: () => controller.undisplaySpecimen(specimen.uid),
                },
              ]} />
            <div className="flex flex-wrap items-center gap-1.5 px-1"
              role="group" aria-label={`Tata posisi ${specimenLabel(specimen)} di tank`}>
              <span className="text-[11px] font-bold text-[var(--dim)]">
                Posisi {displayIndex + 1}/{systems.aquarium.displays.length} • lajur {layout.lane}
              </span>
              <button type="button"
                aria-label={`Geser ${specimenLabel(specimen)} ke kiri di tank`}
                disabled={displayIndex === 0}
                onClick={() => controller.moveDisplay(specimen.uid, -1)}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-40">
                ← Kiri
              </button>
              <button type="button"
                aria-label={`Geser ${specimenLabel(specimen)} ke kanan di tank`}
                disabled={displayIndex === systems.aquarium.displays.length - 1}
                onClick={() => controller.moveDisplay(specimen.uid, 1)}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)] disabled:opacity-40">
                Kanan →
              </button>
              <button type="button"
                aria-label={`Pindah lajur ${specimenLabel(specimen)} ke ${laneNext[layout.lane]}`}
                onClick={() => controller.setDisplayLayout(specimen.uid, { lane: laneNext[layout.lane] })}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
                Lajur: {layout.lane}
              </button>
              <button type="button"
                aria-label={`Ubah ukuran tampil ${specimenLabel(specimen)}`}
                onClick={() => controller.setDisplayLayout(specimen.uid, {
                  size: layout.size === 1 ? 2 : layout.size === 2 ? 3 : 1,
                })}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
                Ukuran: {layout.size === 1 ? "kecil" : layout.size === 3 ? "besar" : "sedang"}
              </button>
              <button type="button" aria-pressed={layout.flip}
                aria-label={`Balik arah hadap ${specimenLabel(specimen)}`}
                onClick={() => controller.setDisplayLayout(specimen.uid, { flip: !layout.flip })}
                className="font-game min-h-11 ph-panel-soft ph-btn rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
                Hadap: {layout.flip ? "kiri" : "kanan"}
              </button>
            </div>
            </div>
            );
          })}
        </div>
      ))}

      {section === "masak" && (!systemUnlocked(state, "masak") ? lockedPanel("masak") : (
        <div className="flex flex-col gap-3">
          {facilityButton("cooking", "Dapur Masak",
            systems.cooking.level === 0
              ? "lisensi musiman: level tereset saat prestige, hidangan tetap"
              : `buff dasar +${pct(G8.cooking.buffPerLevel * systems.cooking.level)}`)}
          <p className="text-[12px] text-[var(--dim)]">
            Bahan diambil dari keranjang (yang termurah dulu; favorit/rekor
            tidak pernah dipakai). Maks {G8.cooking.maxCookPerDay} masak dan
            {` ${G8.cooking.maxUsePerDay} pakai hidangan per hari. `}
            Satu buff per kategori: memakai lagi memperpanjang durasi
            (maks 4 jam), tidak menumpuk besarnya. Buff aktif tampil di
            layar mancing dengan sisa waktunya. Level dapur tereset saat
            prestige; antrean, hidangan, dan bahan tetap.
          </p>
          <p className="text-[12px] font-semibold">
            Hari ini: masak {systems.cooking.cookedToday}/{G8.cooking.maxCookPerDay}
            {" • "}pakai {systems.cooking.usedToday}/{G8.cooking.maxUsePerDay}
            {" • "}lemari {Object.values(systems.cooking.dishes).reduce((a, b) => a + b, 0)}/{G8.cooking.dishCap}
          </p>
          {systems.cooking.buffs.filter((b) => b.until > now).map((buff) => (
            <p key={buff.category} className="rounded-2xl bg-emerald-400/15 px-3 py-2 text-sm font-bold text-emerald-200 ring-1 ring-emerald-400/40">
              Buff {buff.category} +{pct(buff.magnitude)} • sisa {durationText(buff.until - now)}
            </p>
          ))}
          {systems.cooking.queue && (
            <div className="ph-panel rounded-3xl p-3 ring-1 ring-[#ffc93c]/60">
              <p className="font-game font-bold">
                {RECIPES.find((r) => r.id === systems.cooking.queue!.recipeId)?.name ?? "Hidangan"}
                {now >= systems.cooking.queue.readyAt
                  ? " sudah matang!"
                  : ` matang dalam ${durationText(systems.cooking.queue.readyAt - now)}`}
              </p>
              <button type="button" aria-label="Ambil hidangan selesai"
                disabled={now < systems.cooking.queue.readyAt}
                onClick={() => controller.claimDish()}
                className="font-game mt-2 rounded-full btn-sambal px-4 py-2 font-bold disabled:opacity-50">
                Ambil Hidangan
              </button>
            </div>
          )}
          <FilterChips label="Saring resep" value={recipeFilter}
            onPick={setRecipeFilter}
            options={[
              { value: "semua", text: "Semua resep" },
              { value: "bisa", text: "Bahan cukup" },
              { value: "punya", text: "Punya hidangan" },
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
                <p className="font-game text-base font-bold leading-tight">
                  {recipe.name}
                  {owned > 0 && <span className="ml-1 rounded-full bg-[#ffc93c] px-2 py-0.5 text-[11px] text-[#5c3d00]">punya {owned}</span>}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--dim)]">{recipe.desc}</p>
                <p className="mt-1 text-[12px]">
                  Bahan: {recipe.ingredients.map((i) => i.label).join(" + ")}
                  {" • "}masak {Math.round(recipe.cookSec / 60 * 10) / 10} mnt
                  {recipe.category === "pet"
                    ? ` • +${G8.pet.foodXp} XP pet aktif`
                    : ` • buff ${recipe.category} +${pct(magnitude)} selama ${durationText(G8.cooking.buffSec * recipe.durationFactor * 1000)}`}
                </p>
                {ingredients && (
                  <p className="text-[11px] text-[#7ef0c1]">
                    Akan memakai: {ingredients.map((x) => specimenLabel(x)).join(", ")}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" aria-label={`Masak ${recipe.name}`}
                    disabled={locked || !!systems.cooking.queue || !ingredients}
                    onClick={() => controller.startCooking(recipe.id)}
                    className="font-game btn-sambal rounded-full px-4 py-2 font-bold disabled:opacity-50">
                    {locked
                      ? `Butuh Dapur Lv${recipe.unlockKitchenLevel}`
                      : systems.cooking.queue ? "Dapur sibuk"
                      : !ingredients ? "Bahan belum cukup" : "Masak"}
                  </button>
                  {owned > 0 && (
                    <button type="button" aria-label={`Pakai ${recipe.name}`}
                      onClick={() => controller.useDish(recipe.id)}
                      className="font-game rounded-full bg-emerald-400 px-4 py-2 font-bold text-emerald-950">
                      {recipe.category === "pet" ? "Beri ke Pet" : "Pakai Buff"}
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
          {facilityButton("market", "Pasar Ikan",
            systems.market.level === 0
              ? "lisensi musiman: level tereset saat prestige, posisi tetap"
              : `cap transaksi ${fmt(marketTurnoverRemaining(state, now).cap, notation)} koin/hari`)}
          <p className="text-[12px] text-[var(--dim)]">
            Yang diperdagangkan: Kontrak Kotak Ikan Campuran (beli/jual
            dengan koin) dan spesimen keranjangmu. Indeks harga berubah
            tiap 6 jam ({idxText(G8.market.indexMin)}–{idxText(G8.market.indexMax)}).
            Harga beli = indeks ×1,03; harga jual = indeks ×0,97 lalu
            biaya 1%, jadi beli-jual seketika selalu rugi ±7%. Cap
            transaksi harian dan cap posisi mengikuti penghasilan
            otomatis musim berjalan, jadi pasar tidak menggantikan
            ekonomi ikan biasa dan posisi lama tidak bisa dicairkan
            sekaligus sesudah prestige.
          </p>
          <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
            <p className="font-game text-base font-bold">
              Indeks Campuran {idxText(quote.index)}
              <span className={quote.direction === "naik" ? "text-emerald-300" : quote.direction === "turun" ? "text-[#ff9d9d]" : "text-[var(--dim)]"}>
                {" "}{quote.direction === "naik" ? "▲ naik" : quote.direction === "turun" ? "▼ turun" : "■ tetap"}
              </span>
            </p>
            <p className="text-[12px] text-[var(--dim)]">
              Beli {idxText(quote.ask)} • Jual {idxText(quote.bid)} •
              harga berganti dalam {durationText(quote.nextSlotAt - now)}
            </p>
            <div className="mt-2 flex h-20 items-end gap-1" aria-label={`Riwayat indeks 48 jam: ${quote.history.map(idxText).join(", ")}`}>
              {quote.history.map((value, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-[var(--dim)]">{idxText(value)}</span>
                  <div className={`w-full rounded-t ${i === quote.history.length - 1 ? "bg-[#ffc93c]" : "bg-[#4cc9f0]/70"}`}
                    style={{ height: `${18 + ((value - G8.market.indexMin) / (G8.market.indexMax - G8.market.indexMin)) * 44}px` }} />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[var(--dim)]">Riwayat 8 slot (48 jam), batang terakhir = harga sekarang.</p>
          </div>
          {systems.market.level > 0 && (() => {
            const turnover = marketTurnoverRemaining(state, now);
            const bidValue = systems.market.units * marketUnitPrice(quote.bid);
            const cost = systems.market.costBasis;
            return (
              <div className="ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]">
                <p className="font-game font-bold">Posisi Kontrak</p>
                <p className="text-[12px] text-[var(--dim)]">
                  Nilai jual sekarang {fmt(bidValue, notation)} koin •
                  modal {fmt(cost, notation)} koin •
                  {bidValue >= cost
                    ? ` untung belum terealisasi ${fmt(bidValue - cost, notation)}`
                    : ` rugi belum terealisasi ${fmt(cost - bidValue, notation)}`}
                </p>
                <p className="text-[12px] text-[var(--dim)]">
                  Cap hari ini terpakai {fmt(turnover.used, notation)} / {fmt(turnover.cap, notation)} koin •
                  cap posisi {fmt(marketPositionCap(state, now), notation)} koin •
                  total transaksi {systems.market.totalTrades} •
                  untung terealisasi {fmt(systems.market.totalProfit, notation)} koin
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[0.25, 0.5, 1].map((fraction) => (
                    <button key={`buy-${fraction}`} type="button"
                      aria-label={`Beli kontrak ${fraction === 1 ? "maksimum cap" : `${fraction * 100}% sisa cap`}`}
                      onClick={() => controller.buyMarket(turnover.remaining * fraction)}
                      className="font-game rounded-full btn-sambal px-3.5 py-2 text-sm font-bold">
                      Beli {fraction === 1 ? "Maks" : `${fraction * 100}%`}
                    </button>
                  ))}
                  {[0.25, 0.5, 1].map((fraction) => (
                    <button key={`sell-${fraction}`} type="button"
                      aria-label={`Jual kontrak ${fraction === 1 ? "semua" : `${fraction * 100}% posisi`}`}
                      onClick={() => controller.sellMarket(bidValue * fraction)}
                      className="font-game rounded-full bg-emerald-400 px-3.5 py-2 text-sm font-bold text-emerald-950">
                      Jual {fraction === 1 ? "Semua" : `${fraction * 100}%`}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[var(--dim)]">
                  Jual spesimen keranjang dari daftar Keranjang di atas:
                  harganya memakai indeks rarity ikan itu. Indeks rarity
                  sekarang: {["Biasa", "Langka", "Epik", "Legendaris", "Mitos", "Ilahi", "Kosmik"]
                    .map((name, i) => `${name} ${idxText(marketQuote(now, i + 1).index)}`)
                    .join(" • ")}
                </p>
              </div>
            );
          })()}
          <p className="flex items-center gap-1.5 text-[12px] text-[var(--dim)]">
            <Fish size={14} /> Pet aktif saat ini berpeluang mengambilkan
            Ikan Emas {pct(petGoldenChance(state))}.
            <Heart size={14} className="text-[#ff5d8f]" />
            Spesimen favorit/rekor selalu minta konfirmasi sebelum dijual/dilepas.
          </p>
        </div>
      ))}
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

