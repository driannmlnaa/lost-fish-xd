import {
  useCallback, useEffect, useRef, useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Anchor, BookOpen, Check, Cloud, CloudFog, Coins, Eclipse, Gem, Home,
  Landmark, Layers, TowerControl, List, Lock, Map as MapIcon, MapPin,
  Maximize, Minus, Mountain, Orbit, Plus, Shell, Star, Sun, Swords,
  TreePine, Waves,
} from "lucide-react";
import { FishShape } from "../components/FishShape";
import { ZoneMiniScene, hasZoneMini } from "../components/ZoneMiniScene";
import { ZONES, type Zone } from "../data/gameData";
import { bossStatus, effIncomePerSec, nextZone, zoneBonus } from "../engine/economy";
import { durationText, timeToAffordSec } from "../engine/ux";
import { EmptyState, FilterChips } from "../components/Ui";
import {
  WORLD_MAP, WORLD_NODES, WORLD_REGIONS, centerWorldOn, clampWorldPan,
  clampWorldScale, worldFitScale, type WorldView,
} from "../data/worldMap";
import { zoneArtOf } from "../data/zoneArt";
import { dailyKeyAt } from "../data/world";
import { fmt } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Peta zona (Giliran G): dua cara melihat dunia yang sama.
   1. Peta Dunia: 16 zona dalam 4 wilayah, bisa digeser satu
      jari (pan) + zoom tombol/cubit, simpul berikon siluet +
      nomor + nama + label status teks (bukan warna saja).
      Ketuk simpul membuka detail di bawah peta; pindah/buka
      zona butuh ketukan tombol konfirmasi di detail itu,
      jadi geseran tidak pernah memindahkan pemain diam-diam.
   2. Daftar Zona: kartu lama + saringan, jalan pintas yang
      tetap ada buat yang tidak mau menggeser peta.
   Tiap kartu/simpul berlangganan statusnya sendiri, jadi tick
   koin hanya me-render ulang yang statusnya berubah. */

function ZoneCard({ zone, index, controller, onDoubleTap, storyOpen, onToggleStory }: {
  zone: Zone;
  index: number;
  controller: GameController;
  onShake: (zoneId: string) => void;
  onDoubleTap: (zoneId: string, onSingle?: () => void) => boolean;
  storyOpen: boolean;
  onToggleStory: (zoneId: string) => void;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const unlockedZone = useGameSelector((s) => s.unlockedZoneIds.includes(zone.id), false);
  const isCurrent = useGameSelector((s) => s.zoneId === zone.id, false);
  const isNext = useGameSelector((s) => nextZone(s)?.id === zone.id, false);
  const afford = useGameSelector((s) => s.coins >= zone.cost, false);
  const etaText = useGameSelector((s) => {
    if (s.unlockedZoneIds.includes(zone.id)) return "";
    const sec = timeToAffordSec(zone.cost, s.coins, effIncomePerSec(s));
    if (sec === null) return "waktu belum bisa diperkirakan";
    if (sec === 0) return "bisa dibuka sekarang";
    return `mampu dalam ${durationText(Math.round(sec / 5) * 5)} bila terus mancing`;
  }, "");
  const bonusNow = useGameSelector((s) => zoneBonus(s), 1);
  const storyRead = useGameSelector((s) => s.storyRead.includes(zone.id), false);
  const bossKey = useGameSelector((s) => {
    const st = bossStatus(s, zone.id, dailyKeyAt(s.clockMs));
    return `${st.canFight ? 1 : 0}|${st.wins}|${st.reward}|${st.firstWinGems}|${st.reason}`;
  }, "");
  const [bossCan = "0", bossWins = "0", bossReward = "0", bossGems = "0", bossReason = ""] =
    bossKey.split("|");
  const left = index % 2 === 0;
  return (
    <div className={`flex ${left ? "justify-start pr-[12%]" : "justify-end pl-[12%]"}`}>
      <div
        className={`w-full max-w-sm rounded-3xl p-3 text-left ring-2 ${isCurrent ? "ring-[#ffc93c]" : "ring-[var(--border)]"}`}
        style={{ background: `linear-gradient(135deg, ${zone.water[0]}, ${zone.water[1]})` }}>
        <button type="button"
          onClick={() => { onDoubleTap(zone.id, () => undefined); }}
          aria-label={unlockedZone ? `Mancing di ${zone.name}` : `Buka ${zone.name} seharga ${fmt(zone.cost, notation)} koin`}
          className="block w-full text-left transition active:scale-[0.98]">
        <div className="flex items-start gap-3">
          <span className={`relative grid h-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-black/25 ring-1 ring-white/25 ${hasZoneMini(zone.id) ? "w-[92px]" : "w-14"}`}>
            {hasZoneMini(zone.id) && (
              <ZoneMiniScene zoneId={zone.id}
                className="absolute inset-0 h-full w-full" />
            )}
            <span className="relative grid place-items-center rounded-full bg-black/35 p-1">
              {unlockedZone
                ? <FishShape color={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.color ?? "#fff"}
                    shape={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.shape ?? "standar"}
                    speciesId={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.id ?? null} size={hasZoneMini(zone.id) ? 34 : 44} />
                : <Lock size={22} className="text-white drop-shadow-[0_2px_0_rgba(18,22,61,0.9)]" />}
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-game flex items-center gap-2 text-lg font-bold leading-tight text-white">
              {index + 1}. {zone.name}
              {isCurrent && <span className="rounded-full bg-[#ffc93c] px-2 py-0.5 text-[11px] font-bold text-[#5c3d00]">DI SINI</span>}
            </span>
            <span className="block text-xs text-white/75">{zone.desc}</span>
            {zone.mechanic && (
              <span className="block pt-1 text-xs leading-snug text-white/85">
                <b className="text-[#7ef0c1]">{zone.mechanic.name}:</b> {zone.mechanic.desc}
              </span>
            )}
            <span className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-black/30 px-2 py-0.5 text-[#ffc93c]">ikan ×{fmt(zone.mult, notation)}</span>
              {unlockedZone
                ? <span className="rounded-full bg-black/30 px-2 py-0.5 text-emerald-300">{isCurrent ? "Sedang dimancing" : "Ketuk untuk pindah"}</span>
                : isNext
                  ? <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${afford ? "ph-nav-active" : "bg-black/30 text-white/85"}`}><Coins size={13} /> Buka: {fmt(zone.cost, notation)}</span>
                  : <span className="rounded-full bg-black/30 px-2 py-0.5 text-white/60">Terkunci • buka zona {index} dulu • {fmt(zone.cost, notation)} koin</span>}
            </span>
            {!unlockedZone && isNext && (
              <span className="block pt-1.5 text-xs font-semibold text-white/90">
                Bonus zona penghasilan otomatis ×{bonusNow.toFixed(2).replace(".", ",")}
                {" → "}×{(bonusNow * 1.3).toFixed(2).replace(".", ",")}
                {etaText ? ` • ${etaText}` : ""}
              </span>
            )}
          </span>
        </div>
        </button>
        {unlockedZone && (
          <div className="flex flex-wrap gap-2 pt-2.5">
            <button type="button"
              onClick={() => onToggleStory(zone.id)}
              aria-expanded={storyOpen}
              aria-label={`${storyOpen ? "Tutup" : "Baca"} cerita ${zone.name}: ${zone.story.title}`}
              className="font-game flex items-center gap-1.5 rounded-full bg-black/35 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/30">
              <BookOpen size={14} /> Cerita{storyRead ? "" : " • baru"}
            </button>
            <button type="button" disabled={bossCan !== "1"}
              onClick={() => controller.startBoss(zone.id)}
              aria-label={bossCan === "1"
                ? `Tantang bos ${zone.boss.name} di ${zone.name}`
                : `Bos ${zone.boss.name} belum bisa ditantang: ${bossReason}`}
              className={`font-game flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                bossCan === "1"
                  ? "bg-red-500 text-white"
                  : "cursor-not-allowed bg-black/35 text-white/60 ring-1 ring-white/20"}`}>
              <Swords size={14} /> Bos{Number(bossWins) > 0 ? ` • menang ${bossWins}×` : ""}
            </button>
            <span className="self-center text-[11px] font-semibold text-white/75">
              {bossCan === "1"
                ? `hadiah ${fmt(Number(bossReward), notation)} koin${Number(bossGems) > 0 ? ` + ${bossGems} permata` : ""}`
                : bossReason}
            </span>
          </div>
        )}
        {unlockedZone && storyOpen && (
          <div className="anim-pop-in mt-2.5 rounded-2xl bg-black/40 p-3 ring-1 ring-white/25">
            <p className="font-game text-sm font-bold text-[#ffc93c]">{zone.story.title}</p>
            <p className="text-[11px] font-semibold text-white/70">{zone.story.npc}</p>
            <p className="pt-1 text-xs leading-relaxed text-white/90">{zone.story.body}</p>
          </div>
        )}
      </div>
    </div>
  );
}


/* Ikon tengara per zona: siluet pembeda selain warna. */
const ZONE_ICONS: Record<string, typeof Home> = {
  "kolam-desa": Home,
  "sungai-jernih": Waves,
  "danau-kabut": CloudFog,
  "rawa-bakau": TreePine,
  "pantai-karang": Shell,
  "laut-dalam": Anchor,
  "palung-kristal": Gem,
  "samudra-bintang": Star,
  "sungai-bawah-tanah": Mountain,
  "danau-obsidian": Eclipse,
  "laut-awan": Cloud,
  "kepulauan-kabut-abadi": TowerControl,
  "palung-matahari": Sun,
  "samudra-cermin": Layers,
  "gerbang-akhir-langit": Landmark,
  "inti-samudra-semesta": Orbit,
};

type ZoneStatus = "disini" | "terbuka" | "berikutnya" | "terkunci";

const STATUS_TEXT: Record<ZoneStatus, string> = {
  disini: "DI SINI",
  terbuka: "TERBUKA",
  berikutnya: "BERIKUTNYA",
  terkunci: "TERKUNCI",
};


/* Ketuk 2x zona: sekali = detail/pilih, dua kali cepat =
   beli zona berikutnya / pindah zona terbuka langsung
   (tapZone menolak + memberi tahu bila koin kurang atau
   zona sebelumnya belum terbuka). Sesudah berhasil popup
   menutup, jadi tidak ada beli dua zona berurutan tak sengaja. */
function useDoubleTapZone(controller: GameController, onClose?: () => void) {
  const lastRef = useRef<{ id: string; at: number }>({ id: "", at: 0 });
  return (zoneId: string, onSingle?: () => void): boolean => {
    const now = performance.now();
    const last = lastRef.current;
    if (last.id === zoneId && now - last.at < 500) {
      lastRef.current = { id: "", at: 0 };
      const ok = controller.tapZone(zoneId);
      if (ok) onClose?.();
      return ok;
    }
    lastRef.current = { id: zoneId, at: now };
    onSingle?.();
    return false;
  };
}

function WorldNode({ zone, index, x, y, selected, onSelect }: {
  zone: Zone;
  index: number;
  x: number;
  y: number;
  selected: boolean;
  onSelect: (zoneId: string) => void;
}) {
  const unlocked = useGameSelector(
    (s) => s.unlockedZoneIds.includes(zone.id), false);
  const isCurrent = useGameSelector((s) => s.zoneId === zone.id, false);
  const isNext = useGameSelector(
    (s) => nextZone(s)?.id === zone.id, false);
  const status: ZoneStatus = isCurrent ? "disini"
    : unlocked ? "terbuka" : isNext ? "berikutnya" : "terkunci";
  const Icon = ZONE_ICONS[zone.id] ?? Waves;
  const sixth = zone.fish.find((f) => f.sixth) ?? zone.fish[3];
  return (
    <button type="button"
      onClick={() => onSelect(zone.id)}
      aria-pressed={selected}
      aria-label={`Zona ${index + 1} ${zone.name}, status ${STATUS_TEXT[status]}. Ketuk buat detail.`}
      className="absolute flex min-h-11 w-[150px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 overflow-hidden rounded-3xl px-2 py-2 text-center text-white shadow-lg"
      style={{
        left: x, top: y,
        background: `linear-gradient(150deg, ${zone.water[0]}, ${zone.water[1]})`,
        outline: selected ? "4px solid #ffffff" : undefined,
        outlineOffset: 2,
        border: status === "disini" ? "4px solid #ffc93c"
          : status === "terbuka" ? "3px solid #7ef0c1"
          : status === "berikutnya" ? "3px dashed #ffc93c"
          : "3px dotted rgba(255,255,255,0.55)",
        opacity: status === "terkunci" ? 0.82 : 1,
      }}>
      {hasZoneMini(zone.id) && (
        <>
          <ZoneMiniScene zoneId={zone.id}
            className="absolute inset-0 h-full w-full" />
          <span aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#12163d]/25 via-transparent to-[#12163d]/70" />
        </>
      )}
      <span className="relative flex items-center gap-1.5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-black/35 ring-1 ring-white/40">
          <Icon size={19} aria-hidden="true" />
        </span>
        <span style={unlocked ? undefined : { filter: "brightness(0) opacity(0.55)" }}>
          <FishShape color={sixth?.color ?? "#ffffff"}
            shape={sixth?.shape ?? "standar"}
            speciesId={sixth?.id ?? null} size={38} />
        </span>
      </span>
      <span className="font-game relative text-[13px] font-bold leading-tight drop-shadow">
        {index + 1}. {zone.name}
      </span>
      <span className={`relative flex items-center gap-1 rounded-full px-2 py-px text-[10px] font-black tracking-wide ${
        status === "disini" ? "ph-nav-active"
        : status === "terbuka" ? "bg-emerald-400 text-emerald-950"
        : status === "berikutnya" ? "bg-white text-[#5c3d00]"
        : "bg-black/55 text-white/85"}`}>
        {status === "disini" ? <MapPin size={11} aria-hidden="true" />
          : status === "terbuka" ? <Check size={11} aria-hidden="true" />
          : status === "berikutnya" ? <Coins size={11} aria-hidden="true" />
          : <Lock size={11} aria-hidden="true" />}
        {STATUS_TEXT[status]}
      </span>
    </button>
  );
}

function ZoneDetail({ zone, index, controller, onShowList }: {
  zone: Zone;
  index: number;
  controller: GameController;
  onShowList: () => void;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const unlocked = useGameSelector(
    (s) => s.unlockedZoneIds.includes(zone.id), false);
  const isCurrent = useGameSelector((s) => s.zoneId === zone.id, false);
  const isNext = useGameSelector(
    (s) => nextZone(s)?.id === zone.id, false);
  const afford = useGameSelector((s) => s.coins >= zone.cost, false);
  const coins = useGameSelector((s) => s.coins, 0);
  const storyRead = useGameSelector(
    (s) => s.storyRead.includes(zone.id), false);
  const bossKey = useGameSelector((s) => {
    const st = bossStatus(s, zone.id, dailyKeyAt(s.clockMs));
    return `${st.canFight ? 1 : 0}|${st.wins}|${st.reward}|${st.firstWinGems}|${st.reason}`;
  }, "");
  const [bossCan = "0", bossWins = "0", bossReward = "0", bossGems = "0", bossReason = ""] =
    bossKey.split("|");
  const [storyOpen, setStoryOpen] = useState(false);
  const art = zoneArtOf(zone.id);
  const prevZone = ZONES[index - 1];
  return (
    <section aria-label={`Detail zona ${zone.name}`}
      className="mt-3 rounded-3xl p-3 text-white ring-2 ring-white/25"
      style={{ background: `linear-gradient(150deg, ${zone.water[0]}, ${zone.water[1]})` }}>
      <div className="flex items-start gap-3">
        <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/25 ${hasZoneMini(zone.id) ? "h-16 w-[104px]" : "h-14 w-14"}`}>
          {hasZoneMini(zone.id) && (
            <ZoneMiniScene zoneId={zone.id}
              className="absolute inset-0 h-full w-full" />
          )}
          <span className="relative grid place-items-center rounded-full bg-black/35 p-1">
            {unlocked
              ? <FishShape color={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.color ?? "#fff"}
                  shape={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.shape ?? "standar"}
                  speciesId={(zone.fish.find((f) => f.sixth) ?? zone.fish[3])?.id ?? null} size={hasZoneMini(zone.id) ? 36 : 46} />
              : <Lock size={24} className="text-white drop-shadow-[0_2px_0_rgba(18,22,61,0.9)]" aria-hidden="true" />}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-game text-lg font-bold leading-tight">
            {index + 1}. {zone.name}
            {isCurrent && (
              <span className="ml-2 rounded-full bg-[#ffc93c] px-2 py-0.5 text-[11px] font-black text-[#5c3d00]">
                DI SINI
              </span>
            )}
          </h3>
          <p className="text-xs text-white/80">{zone.desc}</p>
          <p className="pt-1 text-xs text-white/75">
            Tengara: {art.silhouette}. Kejadian hidup: {art.life.label}.
          </p>
          {zone.mechanic && (
            <p className="pt-1 text-xs leading-snug text-white/90">
              <b className="text-[#7ef0c1]">{zone.mechanic.name}:</b> {zone.mechanic.desc}
            </p>
          )}
          <p className="pt-1 text-xs font-bold">
            Ikan ×{fmt(zone.mult, notation)} • Bos: {zone.boss.name}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-3">
        {isCurrent ? (
          <button type="button" onClick={() => controller.setTab("mancing")}
            aria-label={`Kembali mancing di ${zone.name}`}
            className="font-game min-h-11 rounded-full btn-sambal px-4 py-2 font-bold">
            Kamu di sini — mancing
          </button>
        ) : unlocked ? (
          <p className="font-game flex min-h-11 items-center rounded-full bg-[#24961c] px-4 py-2 font-bold text-white">
            Ketuk 2x zona ini buat pindah
          </p>
        ) : isNext ? (
          <p className={`font-game flex min-h-11 items-center rounded-full px-4 py-2 font-bold ${
            afford ? "bg-[#24961c] text-white" : "bg-black/40 text-white ring-1 ring-white/40"}`}>
            Ketuk 2x buat beli • {fmt(zone.cost, notation)} koin
            {!afford && ` (kurang ${fmt(zone.cost - coins, notation)})`}
          </p>
        ) : (
          <p className="flex min-h-11 items-center gap-1.5 rounded-full bg-black/40 px-4 py-2 text-sm font-bold ring-1 ring-white/30">
            <Lock size={15} aria-hidden="true" />
            Terkunci — buka zona {index} {prevZone?.name ?? ""} dulu
            ({fmt(zone.cost, notation)} koin)
          </p>
        )}
        {unlocked && (
          <>
            <button type="button" aria-expanded={storyOpen}
              aria-label={`${storyOpen ? "Tutup" : "Baca"} cerita ${zone.name}: ${zone.story.title}`}
              onClick={() => {
                setStoryOpen((open) => !open);
                if (!storyOpen) controller.readStory(zone.id);
              }}
              className="font-game flex min-h-11 items-center gap-1.5 rounded-full bg-black/35 px-4 py-2 text-sm font-bold ring-1 ring-white/30">
              <BookOpen size={15} aria-hidden="true" />
              Cerita{storyRead ? "" : " • baru"}
            </button>
            <button type="button" disabled={bossCan !== "1"}
              aria-label={bossCan === "1"
                ? `Tantang bos ${zone.boss.name} di ${zone.name}`
                : `Bos ${zone.boss.name} belum bisa ditantang: ${bossReason}`}
              onClick={() => controller.startBoss(zone.id)}
              className={`font-game flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ${
                bossCan === "1"
                  ? "bg-red-500 text-white"
                  : "cursor-not-allowed bg-black/35 text-white/60 ring-1 ring-white/20"}`}>
              <Swords size={15} aria-hidden="true" />
              Bos{Number(bossWins) > 0 ? ` • menang ${bossWins}×` : ""}
            </button>
            <span className="self-center text-[11px] font-semibold text-white/80">
              {bossCan === "1"
                ? `hadiah ${fmt(Number(bossReward), notation)} koin${Number(bossGems) > 0 ? ` + ${bossGems} permata` : ""}`
                : bossReason}
            </span>
          </>
        )}
        <button type="button" onClick={onShowList}
          aria-label="Lihat daftar zona"
          className="font-game flex min-h-11 items-center gap-1.5 rounded-full bg-black/35 px-4 py-2 text-sm font-bold ring-1 ring-white/30">
          <List size={15} aria-hidden="true" /> Daftar zona
        </button>
      </div>
      {unlocked && storyOpen && (
        <div className="anim-pop-in mt-3 rounded-2xl bg-black/40 p-3 ring-1 ring-white/25">
          <p className="font-game text-sm font-bold text-[#ffc93c]">{zone.story.title}</p>
          <p className="text-[11px] font-semibold text-white/70">{zone.story.npc}</p>
          <p className="pt-1 text-xs leading-relaxed text-white/90">{zone.story.body}</p>
        </div>
      )}
    </section>
  );
}

function WorldMap({ controller, onShowList, onClose }: {
  controller: GameController;
  onShowList: () => void;
  onClose?: () => void;
}) {
  const currentZoneId = useGameSelector((s) => s.zoneId, ZONES[0]!.id);
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<WorldView>({ tx: 0, ty: 0, scale: 0.9 });
  const [selectedId, setSelectedId] = useState(currentZoneId);
  const doubleTap = useDoubleTapZone(controller, onClose);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef({ moved: 0, pinchDist: 0 });
  const suppressClickRef = useRef(0);

  const applyView = useCallback((next: WorldView) => {
    const el = viewportRef.current;
    const scale = clampWorldScale(next.scale);
    if (!el) { setView({ ...next, scale }); return; }
    const clamped = clampWorldPan(
      next.tx, next.ty, scale, el.clientWidth, el.clientHeight);
    setView({ ...clamped, scale });
  }, []);

  const centerOn = useCallback((zoneId: string, scale: number) => {
    const el = viewportRef.current;
    if (!el) return;
    setView(centerWorldOn(zoneId, scale, el.clientWidth, el.clientHeight));
  }, []);

  /* Awal: tengahkan posisi pemain sekarang pada skala terbaca. */
  useEffect(() => {
    centerOn(currentZoneId, 0.9);
    setSelectedId(currentZoneId);
    // Hanya saat peta dunia pertama dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const el = viewportRef.current;
    setView((prev) => {
      const scale = clampWorldScale(prev.scale * factor);
      const cx = el ? el.clientWidth / 2 : 0;
      const cy = el ? el.clientHeight / 2 : 0;
      const ratio = scale / prev.scale;
      const tx = cx - (cx - prev.tx) * ratio;
      const ty = cy - (cy - prev.ty) * ratio;
      if (!el) return { tx, ty, scale };
      return {
        ...clampWorldPan(tx, ty, scale, el.clientWidth, el.clientHeight),
        scale,
      };
    });
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragRef.current.moved = 0;
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      dragRef.current.pinchDist = a && b
        ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragRef.current.moved += Math.abs(dx) + Math.abs(dy);
      if (dragRef.current.moved > 4) {
        applyView({ ...view, tx: view.tx + dx, ty: view.ty + dy });
      }
    } else if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      if (!a || !b) return;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dragRef.current.pinchDist > 0) {
        zoomBy(dist / dragRef.current.pinchDist);
      }
      dragRef.current.pinchDist = dist;
      dragRef.current.moved += 10;
    }
  };
  const endPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current.moved > 8) suppressClickRef.current = Date.now();
    pointersRef.current.delete(e.pointerId);
    dragRef.current.pinchDist = 0;
  };
  const selectZone = (zoneId: string) => {
    if (Date.now() - suppressClickRef.current < 250) return;
    setSelectedId(zoneId);
  };

  const selectedIndex = Math.max(
    0, ZONES.findIndex((z) => z.id === selectedId));
  const selectedZone = ZONES[selectedIndex] ?? ZONES[0]!;
  const pathPoints = WORLD_NODES.map((n) => `${n.x},${n.y}`).join(" ");

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 pb-2">
        <button type="button" aria-label="Perkecil peta dunia"
          onClick={() => zoomBy(0.8)}
          className="font-game grid min-h-11 min-w-11 place-items-center ph-panel-soft ph-btn rounded-full ring-1 ring-[var(--border)]">
          <Minus size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Perbesar peta dunia"
          onClick={() => zoomBy(1.25)}
          className="font-game grid min-h-11 min-w-11 place-items-center ph-panel-soft ph-btn rounded-full ring-1 ring-[var(--border)]">
          <Plus size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Tengahkan peta ke posisiku sekarang"
          onClick={() => { centerOn(currentZoneId, 0.9); setSelectedId(currentZoneId); }}
          className="font-game flex min-h-11 items-center gap-1.5 rounded-full btn-sambal px-3.5 py-2 text-sm font-bold">
          <MapPin size={16} aria-hidden="true" /> Posisiku
        </button>
        <button type="button" aria-label="Lihat semua 16 zona di peta"
          onClick={() => {
            const el = viewportRef.current;
            if (!el) return;
            const scale = worldFitScale(el.clientWidth);
            applyView({ tx: 0, ty: 0, scale });
          }}
          className="font-game flex min-h-11 items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-3.5 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
          <Maximize size={16} aria-hidden="true" /> Lihat semua
        </button>
      </div>
      <p className="truncate pb-2 text-xs text-[var(--dim)]">
        Geser di dalam bingkai, cubit/+− buat zoom, ketuk zona buat detail.
      </p>
      <div ref={viewportRef}
        role="region"
        aria-label="Peta dunia 16 zona, bisa digeser"
        className="relative h-[36dvh] max-h-[440px] min-h-[264px] touch-none select-none overflow-hidden rounded-3xl ring-2 ring-[var(--border)]"
        style={{ background: "linear-gradient(180deg,#0d3b4c,#07222e 55%,#04141c)" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}>
        <div className="absolute left-0 top-0 origin-top-left"
          style={{
            width: WORLD_MAP.width, height: WORLD_MAP.height,
            transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
          }}>
          {/* Pita wilayah + label (bentuk/label, bukan warna saja) */}
          {WORLD_REGIONS.map((region, i) => (
            <div key={region.id} aria-hidden="true">
              <div className="absolute top-0 h-full rounded-[40px]"
                style={{
                  left: region.x - 118, width: 236,
                  background: i % 2 === 0
                    ? "rgba(76,201,240,0.10)" : "rgba(255,201,60,0.07)",
                  border: "2px dashed rgba(255,255,255,0.18)",
                }} />
              <p className="font-game absolute -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1 text-center text-sm font-black text-white"
                style={{ left: region.x, top: 14 }}>
                {region.name}
                <span className="block text-[10px] font-bold text-white/75">
                  {region.zoneRange}
                </span>
              </p>
            </div>
          ))}
          {quality !== "rendah" && (
            <div aria-hidden="true">
              {Array.from({ length: 36 }, (_, i) => (
                <span key={i} className="absolute rounded-full bg-white/35"
                  style={{
                    left: (i * 173) % WORLD_MAP.width,
                    top: (i * 97) % WORLD_MAP.height,
                    width: i % 3 === 0 ? 4 : 2,
                    height: i % 3 === 0 ? 4 : 2,
                  }} />
              ))}
            </div>
          )}
          <svg className="absolute left-0 top-0" width={WORLD_MAP.width}
            height={WORLD_MAP.height} aria-hidden="true">
            <polyline points={pathPoints} fill="none"
              stroke="#ffc93c" strokeWidth="5" strokeLinecap="round"
              strokeLinejoin="round" strokeDasharray="2 14" opacity="0.85" />
            <polyline points={pathPoints} fill="none"
              stroke="rgba(255,255,255,0.35)" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {WORLD_NODES.map((node, index) => {
            const zone = ZONES[index];
            if (!zone) return null;
            return (
              <WorldNode key={zone.id} zone={zone} index={index}
                x={node.x} y={node.y}
                selected={selectedId === zone.id}
                onSelect={(id) => doubleTap(id, () => selectZone(id))} />
            );
          })}
        </div>
        <span className="font-game pointer-events-none absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white">
          Skala {Math.round(view.scale * 100)}%
        </span>
        <span className="font-game pointer-events-none absolute bottom-2 right-2 max-w-[62%] truncate rounded-full bg-[#ffc93c] px-2.5 py-1 text-[11px] font-black text-[#5c3d00]">
          Terpilih: {selectedIndex + 1}. {selectedZone.name} ↓ detail
        </span>
      </div>
      <ZoneDetail zone={selectedZone} index={selectedIndex}
        controller={controller} onShowList={onShowList} />
    </div>
  );
}

type ZoneFilter = "semua" | "terbuka" | "terkunci" | "berikutnya";

export function MapScreen({ controller, onClose }: { controller: GameController; onClose?: () => void }) {
  const [shakeZoneId, setShakeZoneId] = useState("");
  const [openStoryId, setOpenStoryId] = useState("");
  const [filter, setFilter] = useState<ZoneFilter>("semua");
  const [mode, setMode] = useState<"dunia" | "daftar">("dunia");
  const doubleTap = useDoubleTapZone(controller, onClose);
  const zoneKey = useGameSelector((s) =>
    `${s.unlockedZoneIds.join(",")}|${nextZone(s)?.id ?? ""}`, "");
  const [unlockedIds = "", nextId = ""] = zoneKey.split("|");
  const unlockedSet = new Set(unlockedIds.split(",").filter(Boolean));
  const visibleZones = ZONES.map((zone, index) => ({ zone, index })).filter(({ zone }) =>
    filter === "semua" ? true
    : filter === "terbuka" ? unlockedSet.has(zone.id)
    : filter === "terkunci" ? !unlockedSet.has(zone.id)
    : zone.id === nextId);
  const toggleStory = (zoneId: string) => {
    if (openStoryId === zoneId) {
      setOpenStoryId("");
    } else {
      setOpenStoryId(zoneId);
      controller.readStory(zoneId);
    }
  };
  const shake = (zoneId: string) => {
    setShakeZoneId(zoneId);
    window.setTimeout(() => setShakeZoneId(""), 650);
  };
  return (
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <h2 className="sr-only">Peta Perairan</h2>
        <p className="pb-3 text-sm text-[var(--dim)]">{mode === "dunia"
          ? "16 zona dalam 4 wilayah. Geser peta, ketuk simpul zona buat detailnya."
          : "16 zona dibuka berurutan dengan koin; tiap zona mengalikan penghasilan otomatis ×1,30. Zona 9-16 punya mekanik khusus, tiap zona punya cerita pendek dan bos 3 fase yang bisa ditantang sekali menang per hari (hadiah bos berikutnya di hari yang sama menyusut)."}</p>
        <div className="flex flex-wrap gap-1.5 pb-3" role="group" aria-label="Cara melihat peta">
          <button type="button" aria-pressed={mode === "dunia"}
            aria-label="Lihat peta dunia yang bisa digeser"
            onClick={() => setMode("dunia")}
            className={`font-game flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 font-bold ring-1 ${
              mode === "dunia"
                ? "ph-nav-active ring-[#ffc93c]"
                : "ph-panel-soft ring-[var(--border)]"}`}>
            <MapIcon size={17} aria-hidden="true" /> Peta Dunia
          </button>
          <button type="button" aria-pressed={mode === "daftar"}
            aria-label="Lihat daftar zona"
            onClick={() => setMode("daftar")}
            className={`font-game flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 font-bold ring-1 ${
              mode === "daftar"
                ? "ph-nav-active ring-[#ffc93c]"
                : "ph-panel-soft ring-[var(--border)]"}`}>
            <List size={17} aria-hidden="true" /> Daftar Zona
          </button>
        </div>
        {mode === "dunia" ? (
          <WorldMap controller={controller} onClose={onClose}
            onShowList={() => setMode("daftar")} />
        ) : (
        <>
        <div className="pb-3">
          <FilterChips label="Saring zona" value={filter} onPick={setFilter}
            options={[
              { value: "semua", text: "Semua zona" },
              { value: "terbuka", text: "Terbuka" },
              { value: "berikutnya", text: "Berikutnya" },
              { value: "terkunci", text: "Terkunci" },
            ]} />
        </div>
        {visibleZones.length === 0 && (
          <EmptyState title="Tidak ada zona di saringan ini"
            body={filter === "berikutnya"
              ? "Semua 16 zona sudah terbuka. Kamu sudah mencapai Inti Samudra Semesta!"
              : "Belum ada zona yang cocok dengan saringan ini."}
            actionLabel="Tampilkan semua zona"
            onAction={() => setFilter("semua")} />
        )}
        <div className="relative">
          <div className="absolute bottom-6 left-1/2 top-6 w-1 -translate-x-1/2 rounded bg-[repeating-linear-gradient(180deg,#4cc9f0_0_8px,transparent_8px_16px)] opacity-50" />
          <div className="relative flex flex-col gap-4">
            {visibleZones.map(({ zone, index }) => (
              <div key={zone.id} className={shakeZoneId === zone.id ? "anim-shake" : ""}>
                <ZoneCard zone={zone} index={index} controller={controller} onShake={shake}
                  onDoubleTap={(id, single) => { const ok = doubleTap(id, single); if (!ok) shake(id); return ok; }}
                  storyOpen={openStoryId === zone.id} onToggleStory={toggleStory} />
              </div>
            ))}
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
