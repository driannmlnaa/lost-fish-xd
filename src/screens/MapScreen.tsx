import {
  useEffect, useLayoutEffect, useRef, useState,
} from "react";
import {
  BookOpen, ChevronLeft, ChevronRight, Cloud, CloudFog,
  Coins, Eclipse, Fish, FlipHorizontal2, Gem, Home, Landmark, TowerControl, Lock,
  MapPin, Mountain, Orbit, Shell, Star, Sun, Swords, TreePine,
  Waves,
} from "lucide-react";
import { FishShape } from "../components/FishShape";
import { ZoneMiniScene, hasZoneMini } from "../components/ZoneMiniScene";
import { ZONES, type Zone } from "../data/gameData";
import { bossStatus, effIncomePerSec, nextZone, zoneBonus } from "../engine/economy";
import { durationText, timeToAffordSec } from "../engine/ux";
import { dailyKeyAt } from "../data/world";
import { fmt } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Peta zona: satu card ringkas per zona yang digeser
   kanan-kiri (swipe horizontal, snap per card, card tengah
   = terpilih). Isinya sengaja sedikit — gambar, nama, satu
   baris nilai ikan, ikan khas (+mekanik bila ada), satu
   baris info, tombol aksi — karena versi sebelumnya
   dinilai terlalu penuh: info yang sama (status, nomor
   zona, ikan, bos) tidak diulang dalam pill/box terpisah.
   Ketuk 2x card zona berikutnya = beli, ketuk 2x zona
   terbuka = pindah; tombol utama melakukan hal yang sama
   dengan satu ketukan. Semua 16 card ukuran dan slotnya
   sama persis, jadi tidak ada yang naik-turun antar zona. */

/* Ikon tengara per zona: siluet pembeda selain warna. */
const ZONE_ICONS: Record<string, typeof Home> = {
  "kolam-desa": Home,
  "sungai-jernih": Waves,
  "danau-kabut": CloudFog,
  "rawa-bakau": TreePine,
  "pantai-karang": Shell,
  "laut-dalam": Fish,
  "palung-kristal": Gem,
  "samudra-bintang": Star,
  "sungai-bawah-tanah": Mountain,
  "danau-obsidian": Eclipse,
  "laut-awan": Cloud,
  "kepulauan-kabut-abadi": TowerControl,
  "palung-matahari": Sun,
  "samudra-cermin": FlipHorizontal2,
  "gerbang-akhir-langit": Landmark,
  "inti-samudra-semesta": Orbit,
};

type ZoneStatus = "disini" | "terbuka" | "berikutnya" | "terkunci";

const STATUS_TEXT: Record<ZoneStatus, string> = {
  disini: "YOU ARE HERE",
  terbuka: "UNLOCKED",
  berikutnya: "NEXT",
  terkunci: "LOCKED",
};

/* Ringkasan mekanik khusus buat kotak Peta: singkat dan
   padat, bukan tembok teks. Rincian penuhnya tetap ada di
   chip mekanik layar mancing (ketuk buat rincian). */
const MECHANIC_SHORT: Record<string, string> = {
  gema: "+3% value/stack • max 10",
  pantulan: "every 5th cast ×2.2 value",
  "angin-awan": "+35% luck • 3/8 casts",
  "jejak-kabut": "+10% mutation/stack • max 20",
  surya: "+4% value/stack • +3% tension/stack • max 8",
  cermin: "30% mutation reflection",
  gerbang: "+40% luck → +100% mutation → +35% value/+15% tension • 6-cycle",
  inti: "+8% value/stack • max 5",
};

function useZoneStatus(zone: Zone): ZoneStatus {
  const unlocked = useGameSelector(
    (s) => s.unlockedZoneIds.includes(zone.id), false);
  const isCurrent = useGameSelector((s) => s.zoneId === zone.id, false);
  const isNext = useGameSelector(
    (s) => nextZone(s)?.id === zone.id, false);
  return isCurrent ? "disini"
    : unlocked ? "terbuka" : isNext ? "berikutnya" : "terkunci";
}

/* Ketuk 2x card: sekali = pilih/tengahkan, dua kali cepat =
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
      else onSingle?.();
      return ok;
    }
    lastRef.current = { id: zoneId, at: now };
    onSingle?.();
    return false;
  };
}

function ZoneCard({ zone, index, selected, controller, cardRef, onTap, onAction, onBossStarted }: {
  zone: Zone;
  index: number;
  selected: boolean;
  controller: GameController;
  cardRef: (el: HTMLElement | null) => void;
  onTap: (zoneId: string) => void;
  onAction: (zoneId: string) => void;
  /* Challenge bos berhasil: popup Peta langsung hilang,
     masuk popup minigame. */
  onBossStarted?: () => void;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const status = useZoneStatus(zone);
  const unlocked = status === "disini" || status === "terbuka";
  const isCurrent = status === "disini";
  const isNext = status === "berikutnya";
  const afford = useGameSelector((s) => s.coins >= zone.cost, false);
  const coins = useGameSelector((s) => s.coins, 0);
  const bonusNow = useGameSelector((s) => zoneBonus(s), 1);
  /* Perkiraan mampu hanya dihitung untuk zona berikutnya
     (satu-satunya yang menampilkannya), bukan 16 card. */
  const etaText = useGameSelector((s) => {
    if (nextZone(s)?.id !== zone.id) return "";
    const sec = timeToAffordSec(zone.cost, s.coins, effIncomePerSec(s));
    if (sec === null) return "";
    if (sec === 0) return "can be unlocked";
    return `affordable in ${durationText(Math.round(sec / 5) * 5)}`;
  }, "");
  const storyRead = useGameSelector(
    (s) => s.storyRead.includes(zone.id), false);
  const bossKey = useGameSelector((s) => {
    const st = bossStatus(s, zone.id, dailyKeyAt(s.clockMs));
    return `${st.canFight ? 1 : 0}|${st.wins}|${st.reward}|${st.firstWinGems}|${st.reason}`;
  }, "");
  const [bossCan = "0", bossWins = "0", bossReward = "0", bossGems = "0", bossReason = ""] =
    bossKey.split("|");
  const [storyOpen, setStoryOpen] = useState(false);
  /* Cerita menutup sendiri saat card digeser pergi, jadi
     kembali ke zona ini selalu mulai dari card bersih. */
  useEffect(() => { if (!selected) setStoryOpen(false); }, [selected]);

  const Icon = ZONE_ICONS[zone.id] ?? Waves;
  const sixth = zone.fish.find((f) => f.sixth) ?? zone.fish[3];
  const prevZone = ZONES[index - 1];

  /* Satu baris info di slot yang sama untuk semua zona:
     terbuka = status/hadiah bos, berikutnya = bonus +
     perkiraan mampu, terkunci = syarat buka + harga. */
  const infoText = unlocked
    ? (bossCan === "1"
      ? `${zone.boss.name} • +${fmt(Number(bossReward), notation)} coins${Number(bossGems) > 0 ? ` • +${bossGems} gems` : ""}`
      : bossReason)
    : isNext
      ? `idle ×${bonusNow.toFixed(2)} → ×${(bonusNow * 1.3).toFixed(2)}${afford ? "" : ` • need ${fmt(zone.cost - coins, notation)} more`}${etaText ? ` • ${etaText}` : ""}`
      : `Unlock Zone ${index} first • ${fmt(zone.cost, notation)} coins`;

  const primaryLabel = isCurrent
    ? `You are here, back to fishing in ${zone.name}`
    : unlocked
      ? `Travel to ${zone.name}. Double-tapping the card works too`
      : isNext
        ? `Buy ${zone.name} for ${fmt(zone.cost, notation)} coins${afford ? "" : `, need ${fmt(zone.cost - coins, notation)} more coins`}. Double-tapping the card works too`
        : `${zone.name} is locked, unlock Zone ${index} ${prevZone?.name ?? ""} first`;

  return (
    <article ref={cardRef}
      aria-label={`Zone ${index + 1} ${zone.name}, status ${STATUS_TEXT[status]}${isNext ? `, price ${fmt(zone.cost, notation)} coins` : ""}`}
      onClick={(e) => {
        /* Tombol di dalam card punya aksinya sendiri. */
        if ((e.target as HTMLElement).closest("button")) return;
        onTap(zone.id);
      }}
      className={`relative flex h-[392px] w-[min(100%,352px)] shrink-0 snap-center flex-col overflow-hidden rounded-[26px] bg-[#fffdf4] text-left shadow-[0_14px_34px_rgba(9,11,38,0.4)] transition-all duration-300 ${
        selected ? "scale-100 opacity-100" : "scale-[0.96] opacity-70 saturate-[0.85]"}`}
      style={{
        border: selected ? "3px solid #2f7ee8" : "3px solid #b9c6ee",
      }}>
      {/* Gambar zona: cuma label nomor zona kecil di pojok.
          Status/harga/ikan tidak diulang di atas gambar —
          tombol aksi dan baris info sudah menyatakannya. */}
      <div className="relative h-[148px] shrink-0 overflow-hidden">
        {hasZoneMini(zone.id) && (
          <ZoneMiniScene zoneId={zone.id}
            className="absolute inset-0 h-full w-full" />
        )}
        <span className="absolute left-2.5 top-2.5 flex h-7 items-center gap-1.5 rounded-full bg-white/95 px-2.5 text-[12px] font-black text-[#1b2250] shadow-md ring-1 ring-black/10">
          <Icon size={14} aria-hidden="true" className="text-[#1d6fd1]" />
          Zone {index + 1}
        </span>
      </div>

      {/* Isi card: nama, satu baris nilai, ikan khas,
          satu baris info, tombol. Tanpa pill/box berlapis. */}
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3.5">
        <h3 className="font-game truncate text-[21px] font-bold leading-[26px] text-[#1b2250]">
          {zone.name}
        </h3>
        <p className="flex items-center gap-1.5 pt-1 text-[13px] font-bold leading-[18px] text-[#69739f]">
          <Fish size={15} aria-hidden="true" className="shrink-0 text-[#1d6fd1]" />
          Fish ×{fmt(zone.mult, notation)}
          <span aria-hidden="true" className="text-[#b9c6ee]">•</span>
          <span className="text-[#177245]">
            {index === 0 ? "balanced" : "+30% idle"}
          </span>
        </p>

        <div className="flex min-h-0 flex-1 items-center gap-3">
          <span aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff6e3] ring-1 ring-[#ecd9a8]"
            style={unlocked ? undefined : { filter: "brightness(0.6) saturate(0.4)" }}>
            <FishShape color={sixth?.color ?? "#ffffff"}
              shape={sixth?.shape ?? "standar"}
              speciesId={sixth?.id ?? null} size={44} />
          </span>
          <div className="min-w-0">
            <p className="font-game truncate text-[15px] font-bold leading-[20px] text-[#1b2250]">
              {sixth?.name ?? ""}
            </p>
            <p className={`line-clamp-2 text-[12px] font-semibold leading-[16px] ${
              zone.mechanic ? "text-[#177245]" : "text-[#69739f]"}`}>
              {zone.mechanic
                ? `${zone.mechanic.name} • ${MECHANIC_SHORT[zone.mechanic.id] ?? zone.mechanic.desc}`
                : (sixth?.desc ?? "")}
            </p>
          </div>
        </div>

        <p className="truncate pb-2.5 text-[12px] font-bold leading-[16px] text-[#46538a]">
          {infoText}
        </p>

        {/* Tombol: satu baris, tinggi dan bentuk sama di
            semua zona. Utama selalu ada; ikon buka cerita
            (tanpa tulisan) dan Bos hanya zona terbuka. */}
        <div className="flex h-12 shrink-0 items-stretch gap-2">
          <button type="button" aria-label={primaryLabel}
            onClick={() => {
              if (isCurrent) controller.setTab("mancing");
              else onAction(zone.id);
            }}
            className={`font-game flex min-h-11 min-w-0 flex-[1.5] items-center justify-center gap-1.5 rounded-2xl px-3 text-[14px] font-bold leading-tight ${
              isCurrent || unlocked
                ? "ph-toggle-on"
                : isNext && afford
                  ? "btn-sambal"
                  : "ph-toggle-off"}`}>
            {isCurrent ? <MapPin size={16} aria-hidden="true" className="shrink-0" />
              : unlocked ? <Waves size={16} aria-hidden="true" className="shrink-0" />
              : isNext ? <Coins size={16} aria-hidden="true" className="shrink-0" />
              : <Lock size={16} aria-hidden="true" className="shrink-0" />}
            <span className="min-w-0 text-center leading-[16px]">
              {isCurrent ? "You are here"
                : unlocked ? "Travel"
                : isNext ? `Buy • ${fmt(zone.cost, notation)} coins`
                : "Locked"}
            </span>
          </button>
          {unlocked && (
            <>
              <button type="button" aria-expanded={storyOpen}
                aria-label={`${storyOpen ? "Close" : "Read"} the ${zone.name} story: ${zone.story.title}${storyRead ? "" : " (new)"}`}
                onClick={() => {
                  setStoryOpen((open) => !open);
                  if (!storyOpen) controller.readStory(zone.id);
                }}
                className="ph-panel-soft ph-btn relative flex min-h-11 w-12 shrink-0 items-center justify-center rounded-2xl">
                <BookOpen size={20} aria-hidden="true" className="shrink-0" />
                {!storyRead && (
                  <span aria-hidden="true"
                    className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#f28c04] ring-2 ring-white" />
                )}
              </button>
              <button type="button" disabled={bossCan !== "1"}
                aria-label={bossCan === "1"
                  ? `Challenge boss ${zone.boss.name} in ${zone.name}`
                  : `Boss ${zone.boss.name} cannot be challenged yet: ${bossReason}`}
                onClick={() => {
                  if (controller.startBoss(zone.id)) onBossStarted?.();
                }}
                className={`font-game flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 text-[14px] font-bold leading-tight ${
                  bossCan === "1"
                    ? "border-[3px] border-[#7f1d1d] bg-gradient-to-b from-[#ff8a5c] to-[#e63b2e] text-white shadow-[0_4px_0_#7f1d1d] active:translate-y-[3px] active:shadow-none"
                    : "ph-panel-soft cursor-not-allowed opacity-55"}`}>
                <Swords size={16} aria-hidden="true" className="shrink-0" />
                Boss{Number(bossWins) > 0 ? ` ×${bossWins}` : ""}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Cerita: lapisan krem di atas card, bukan memanjangkan
          card. Teks gelap di atas terang, tombol tutup jelas. */}
      {unlocked && storyOpen && (
        <div className="anim-pop-in absolute inset-0 z-10 flex flex-col overflow-x-hidden overflow-y-auto overscroll-contain break-words bg-[#fffdf4] p-4 pb-6">
          <div className="flex shrink-0 items-start justify-between gap-2">
            <p className="font-game min-w-0 text-[17px] font-bold leading-snug text-[#1b2250]">
              {zone.story.title}
            </p>
            <button type="button" onClick={() => setStoryOpen(false)}
              aria-label={`Close the ${zone.name} story`}
              className="ph-panel-soft ph-btn font-game min-h-11 shrink-0 rounded-full px-4 text-[13px] font-bold">
              Close
            </button>
          </div>
          <p className="pt-1 text-[12px] font-bold text-[#1d6fd1]">{zone.story.npc}</p>
          <p className="pt-2 text-[13.5px] leading-relaxed text-[#333d6e]">
            {zone.story.body}
          </p>
        </div>
      )}
    </article>
  );
}

export function MapScreen({ controller, onClose }: {
  controller: GameController;
  onClose?: () => void;
}) {
  const currentZoneId = useGameSelector((s) => s.zoneId, ZONES[0]!.id);
  const currentIndex = Math.max(
    0, ZONES.findIndex((z) => z.id === currentZoneId));
  const [selectedIndex, setSelectedIndex] = useState(currentIndex);
  const doubleTap = useDoubleTapZone(controller, onClose);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const scrollRafRef = useRef(0);
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);

  const centerCard = (index: number, smooth: boolean) => {
    const scroller = scrollerRef.current;
    const card = cardRefs.current[index];
    if (!scroller || !card) return;
    const left = card.offsetLeft - (scroller.clientWidth - card.clientWidth) / 2;
    scroller.scrollTo({ left, behavior: smooth && !reduced ? "smooth" : "auto" });
  };

  /* Awal: card zona pemain sekarang langsung di tengah. */
  useLayoutEffect(() => {
    centerCard(currentIndex, false);
    // Hanya saat popup peta pertama dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Geseran berhenti di card mana, card itu yang terpilih. */
  const onScroll = () => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const center = scroller.scrollLeft + scroller.clientWidth / 2;
      let nearest = 0;
      let nearestDist = Number.POSITIVE_INFINITY;
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const dist = Math.abs(card.offsetLeft + card.clientWidth / 2 - center);
        if (dist < nearestDist) { nearestDist = dist; nearest = i; }
      });
      setSelectedIndex((prev) => (prev === nearest ? prev : nearest));
    });
  };
  useEffect(() => () => cancelAnimationFrame(scrollRafRef.current), []);

  const tapCard = (index: number) => {
    const zone = ZONES[index];
    if (!zone) return;
    doubleTap(zone.id, () => {
      setSelectedIndex(index);
      centerCard(index, true);
    });
  };

  /* Tombol utama: satu ketukan langsung beli/pindah
     (tapZone memberi tahu bila belum bisa). */
  const actionCard = (zoneId: string) => {
    if (controller.tapZone(zoneId)) onClose?.();
  };

  const stepCard = (dir: -1 | 1) => {
    const next = Math.min(ZONES.length - 1, Math.max(0, selectedIndex + dir));
    setSelectedIndex(next);
    centerCard(next, true);
  };

  return (
    <div className="ph-panel-scroll flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto overscroll-contain pb-4">
      <h2 className="sr-only">Waters Map</h2>
      <div ref={scrollerRef} onScroll={onScroll}
        role="region"
        aria-label="16 zone cards, swipe left or right to see other zones. Double-tap a card to buy or travel"
        className="mx-3 flex snap-x snap-mandatory gap-4 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          paddingInline: "calc((100% - min(100%, 352px)) / 2)",
        }}>
        {ZONES.map((zone, index) => (
          <ZoneCard key={zone.id} zone={zone} index={index}
            selected={selectedIndex === index}
            controller={controller}
            cardRef={(el) => { cardRefs.current[index] = el; }}
            onTap={() => tapCard(index)}
            onAction={actionCard}
            onBossStarted={onClose} />
        ))}
      </div>
      {/* Indikator lega: panah + nomor zona saja, tanpa
          deretan titik dan nama zona yang sudah ada di card. */}
      <div className="flex h-[44px] shrink-0 items-center justify-center gap-3 px-3">
        <button type="button" disabled={selectedIndex <= 0}
          aria-label="Previous zone"
          onClick={() => stepCard(-1)}
          className="ph-panel-soft ph-btn grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-full disabled:opacity-40">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="min-w-[72px] text-center text-[13px] font-black leading-[16px] text-[#46538a]"
          role="status">
          {selectedIndex + 1} / {ZONES.length}
        </p>
        <button type="button" disabled={selectedIndex >= ZONES.length - 1}
          aria-label="Next zone"
          onClick={() => stepCard(1)}
          className="ph-panel-soft ph-btn grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-full disabled:opacity-40">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
