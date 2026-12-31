import {
  useEffect, useLayoutEffect, useRef, useState,
} from "react";
import {
  Anchor, BookOpen, Check, ChevronLeft, ChevronRight, Cloud, CloudFog,
  Coins, Eclipse, Fish, Gem, Home, Landmark, Layers, TowerControl, Lock,
  MapPin, Mountain, Orbit, Shell, Sparkles, Star, Sun, Swords, TreePine,
  Waves,
} from "lucide-react";
import { FishShape } from "../components/FishShape";
import { ZoneMiniScene, hasZoneMini } from "../components/ZoneMiniScene";
import { ZONES, type Zone } from "../data/gameData";
import { bossStatus, effIncomePerSec, nextZone, zoneBonus } from "../engine/economy";
import { durationText, timeToAffordSec } from "../engine/ux";
import { zoneArtOf } from "../data/zoneArt";
import { dailyKeyAt } from "../data/world";
import { fmt } from "../engine/format";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Peta zona: satu card utuh per zona yang digeser kanan-kiri
   (swipe horizontal, snap per card, card tengah = terpilih),
   tema krem seperti Pengaturan. Gambar zona besar di atas,
   isi card terang di bawahnya: nama, deskripsi singkat,
   chip ikan/bos, kotak mekanik atau tengara, satu baris
   info, dan tombol aksi yang sama tingginya di semua zona.
   Tidak ada panel detail gelap terpisah dan tidak ada tembok
   teks. Ketuk 2x card zona berikutnya = beli, ketuk 2x zona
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

/* Pill status game di atas gambar: ukuran sama persis di
   semua status, gradien terang ke gelap, border gelap
   sewarna, highlight atas, bayangan bawah tebal — seperti
   tombol game, bukan label datar. Terkunci abu-biru
   gembok, Berikutnya kuning harga, Terbuka hijau centang,
   Di Sini navy pin. Teks kontras penuh, tidak pucat. */
const STATUS_PILL: Record<ZoneStatus, string> = {
  disini:
    "border-[#0d1233] bg-gradient-to-b from-[#3d4a8f] to-[#1b2250] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.45),0_3px_0_#0d1233,0_6px_12px_rgba(9,11,38,0.45)] [text-shadow:0_1px_0_rgba(9,11,38,0.8)]",
  terbuka:
    "border-[#14532d] bg-gradient-to-b from-[#63d94f] to-[#24961c] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.55),0_3px_0_#14532d,0_6px_12px_rgba(20,83,45,0.45)] [text-shadow:0_1px_0_rgba(20,83,45,0.8)]",
  berikutnya:
    "border-[#8a4d00] bg-gradient-to-b from-[#ffe27a] to-[#fec52b] text-[#5c3d00] shadow-[inset_0_2px_0_rgba(255,255,255,0.7),0_3px_0_#8a4d00,0_6px_12px_rgba(138,77,0,0.45)]",
  terkunci:
    "border-[#333d6e] bg-gradient-to-b from-[#9db1d9] to-[#5b6f9e] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.55),0_3px_0_#333d6e,0_6px_12px_rgba(51,61,110,0.45)] [text-shadow:0_1px_0_rgba(51,61,110,0.85)]",
};

/* Ringkasan mekanik khusus buat kotak Peta: singkat dan
   padat, bukan tembok teks. Rincian penuhnya tetap ada di
   chip mekanik layar mancing (ketuk buat rincian). */
const MECHANIC_SHORT: Record<string, string> = {
  gema: "Tangkapan beruntun menumpuk Gema (maks 10), tiap tumpukan +3% nilai tangkapan berikutnya. Pindah zona atau ikan lepas mengosongkannya.",
  pantulan: "Tiap lemparan ke-5 nilainya ×2,2. Matikan auto-cast menjelang lemparan ke-5 supaya pantulannya tidak terbuang.",
  "angin-awan": "Siklus 8 lemparan: 3 pertama Angin Naik, peluang Epik ke atas naik (bobot ×1,35). Mancing manual saat Angin Naik.",
  "jejak-kabut": "Tangkapan tanpa mutasi menumpuk Jejak (maks 20), tiap jejak +10% peluang mutasi berikutnya. Dapat mutasi mengosongkannya.",
  surya: "Tangkapan menumpuk Panas (maks 8): +4% nilai per tumpukan, tapi tegangan minigame +3%. Ikan lepas atau pindah zona mengosongkannya.",
  cermin: "Sesudah tangkapan bermutasi, lemparan berikutnya berpeluang 30% memantulkan mutasi yang sama. Pantulan hanya sekali.",
  gerbang: "Siklus 6 lemparan bergilir: Rarity Naik, Mutasi Naik, lalu Nilai Naik. Rencanakan lemparan manualmu mengikuti jendelanya.",
  inti: "Menang minigame ikan besar menumpuk Denyut (maks 5): tiap tumpukan +8% nilai semua tangkapan. Auto-cast tidak menumpuknya.",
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

function ZoneCard({ zone, index, selected, controller, cardRef, onTap, onAction }: {
  zone: Zone;
  index: number;
  selected: boolean;
  controller: GameController;
  cardRef: (el: HTMLElement | null) => void;
  onTap: (zoneId: string) => void;
  onAction: (zoneId: string) => void;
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
    if (sec === null) return "waktu mampu belum terperkirakan";
    if (sec === 0) return "bisa dibuka sekarang";
    return `mampu dalam ${durationText(Math.round(sec / 5) * 5)} lagi`;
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
  const art = zoneArtOf(zone.id);
  const prevZone = ZONES[index - 1];

  /* Satu baris info di slot yang sama untuk semua zona:
     terbuka = status/hadiah bos, berikutnya = bonus +
     perkiraan mampu, terkunci = syarat buka + harga. */
  const infoText = unlocked
    ? (bossCan === "1"
      ? `Bos siap ditantang • hadiah ${fmt(Number(bossReward), notation)} koin${Number(bossGems) > 0 ? ` + ${bossGems} permata` : ""}`
      : bossReason)
    : isNext
      ? `Bonus otomatis ×${bonusNow.toFixed(2).replace(".", ",")} → ×${(bonusNow * 1.3).toFixed(2).replace(".", ",")}${afford ? "" : ` • kurang ${fmt(zone.cost - coins, notation)} koin`}${etaText ? ` • ${etaText}` : ""}`
      : `Buka zona ${index} ${prevZone?.name ?? ""} dulu • harga zona ini ${fmt(zone.cost, notation)} koin`;

  const primaryLabel = isCurrent
    ? `Kamu di sini, kembali mancing di ${zone.name}`
    : unlocked
      ? `Pindah ke ${zone.name}. Ketuk 2x card juga bisa`
      : isNext
        ? `Beli ${zone.name} seharga ${fmt(zone.cost, notation)} koin${afford ? "" : `, kurang ${fmt(zone.cost - coins, notation)} koin`}. Ketuk 2x card juga bisa`
        : `${zone.name} terkunci, buka zona ${index} ${prevZone?.name ?? ""} dulu`;

  return (
    <article ref={cardRef}
      aria-label={`Zona ${index + 1} ${zone.name}, status ${STATUS_TEXT[status]}${isNext ? `, harga ${fmt(zone.cost, notation)} koin` : ""}`}
      onClick={(e) => {
        /* Tombol di dalam card punya aksinya sendiri. */
        if ((e.target as HTMLElement).closest("button")) return;
        onTap(zone.id);
      }}
      className={`relative flex h-[508px] w-[min(100%,352px)] shrink-0 snap-center flex-col overflow-hidden rounded-[22px] bg-[#fffdf4] text-left shadow-[0_10px_28px_rgba(9,11,38,0.35)] transition-transform ${
        selected ? "scale-100" : "scale-[0.97]"}`}
      style={{
        border: selected ? "3px solid #2f7ee8" : "3px solid #b9c6ee",
      }}>
      {/* Gambar zona besar: tengara + ikan khas zona. */}
      <div className="relative h-[148px] shrink-0 overflow-hidden">
        {hasZoneMini(zone.id) && (
          <ZoneMiniScene zoneId={zone.id}
            className="absolute inset-0 h-full w-full" />
        )}
        <span className="absolute left-2.5 top-2.5 flex h-7 items-center gap-1.5 rounded-full bg-white/90 px-2.5 text-[12px] font-black text-[#1b2250] shadow ring-1 ring-black/10">
          <Icon size={14} aria-hidden="true" className="text-[#1d6fd1]" />
          Zona {index + 1}
        </span>
        <span className={`absolute bottom-2.5 left-2.5 flex h-8 w-[136px] items-center justify-center gap-1.5 rounded-full border-[2.5px] px-2 text-[12.5px] font-black tracking-wide ${STATUS_PILL[status]}`}>
          <span aria-hidden="true"
            className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
              isNext
                ? "bg-[#8a4d00]/15 ring-1 ring-[#8a4d00]/35"
                : "bg-white/25 ring-1 ring-white/60"}`}>
            {isCurrent ? <MapPin size={12} strokeWidth={3} />
              : status === "terbuka" ? <Check size={12} strokeWidth={3.5} />
              : isNext ? <Coins size={12} strokeWidth={3} />
              : <Lock size={12} strokeWidth={3} />}
          </span>
          {isNext ? `${fmt(zone.cost, notation)} koin` : STATUS_TEXT[status]}
        </span>
        <span className="absolute bottom-1 right-2"
          style={unlocked ? undefined : { filter: "brightness(0) opacity(0.5)" }}>
          <FishShape color={sixth?.color ?? "#ffffff"}
            shape={sixth?.shape ?? "standar"}
            speciesId={sixth?.id ?? null} size={52} />
        </span>
      </div>

      {/* Isi card krem: semua slot tinggi tetap. */}
      <div className="flex min-h-0 flex-1 flex-col px-3 pb-3.5 pt-2.5">
        <h3 className="font-game h-[26px] truncate text-[20px] font-bold leading-[26px] text-[#1b2250]">
          {zone.name}
        </h3>
        <p className="mt-0.5 line-clamp-2 h-[36px] text-[13px] font-medium leading-[18px] text-[#46538a]">
          {zone.desc}
        </p>
        <div className="mt-2 flex h-9 items-stretch gap-2">
          <span className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#eef2ff] px-2.5 text-[12.5px] font-bold text-[#1b2250] ring-1 ring-[#b9c6ee]">
            <Fish size={15} aria-hidden="true" className="text-[#1d6fd1]" />
            Ikan ×{fmt(zone.mult, notation)}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl bg-[#eef2ff] px-2.5 text-[12.5px] font-bold text-[#1b2250] ring-1 ring-[#b9c6ee]">
            <Swords size={15} aria-hidden="true" className="shrink-0 text-[#c2410c]" />
            <span className="truncate">{zone.boss.name}</span>
          </span>
        </div>

        {/* Kotak mekanik (zona 9-16) atau tengara (zona 1-8):
            label + teks singkat, tinggi sama di semua zona. */}
        <div className="mt-2 h-[104px] shrink-0 rounded-2xl bg-[#fff6e3] px-2.5 py-2 ring-1 ring-[#ecd9a8]">
          <p className={`font-game flex h-[18px] items-center gap-1.5 truncate text-[13px] font-bold leading-[18px] ${
            zone.mechanic ? "text-[#177245]" : "text-[#1d6fd1]"}`}>
            <Sparkles size={14} aria-hidden="true" className="shrink-0" />
            {zone.mechanic ? zone.mechanic.name : "Tengara zona"}
          </p>
          {zone.mechanic ? (
            <p className="line-clamp-4 h-[64px] text-[12px] leading-[16px] text-[#333d6e]">
              {MECHANIC_SHORT[zone.mechanic.id] ?? zone.mechanic.desc}
            </p>
          ) : (
            <p className="line-clamp-4 h-[64px] text-[12px] leading-[16px] text-[#333d6e]">
              <b className="font-bold text-[#1b2250]">Tengara:</b> {art.silhouette}.{" "}
              • {art.life.label}.{" "}
              <b className="font-bold text-[#1b2250]">Ikan khas:</b> {sixth?.name ?? ""}.
            </p>
          )}
        </div>

        <p className="mt-2 line-clamp-2 h-[32px] text-[12px] font-semibold leading-[16px] text-[#46538a]">
          {infoText}
        </p>

        {/* Tombol: satu baris, tinggi dan bentuk sama di
            semua zona. Utama selalu ada; Cerita/Bos hanya
            zona terbuka, mengisi sisa lebar yang sama. */}
        <div className="mt-auto flex h-12 items-stretch gap-2">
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
            <span className="truncate">
              {isCurrent ? "Di sini"
                : unlocked ? "Pindah"
                : isNext ? `Beli • ${fmt(zone.cost, notation)} koin`
                : "Terkunci"}
            </span>
          </button>
          {unlocked && (
            <>
              <button type="button" aria-expanded={storyOpen}
                aria-label={`${storyOpen ? "Tutup" : "Baca"} cerita ${zone.name}: ${zone.story.title}${storyRead ? "" : " (baru)"}`}
                onClick={() => {
                  setStoryOpen((open) => !open);
                  if (!storyOpen) controller.readStory(zone.id);
                }}
                className="ph-panel-soft ph-btn font-game relative flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 text-[14px] font-bold leading-tight">
                <BookOpen size={16} aria-hidden="true" className="shrink-0" />
                Cerita
                {!storyRead && (
                  <span aria-hidden="true"
                    className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#f28c04] ring-2 ring-white" />
                )}
              </button>
              <button type="button" disabled={bossCan !== "1"}
                aria-label={bossCan === "1"
                  ? `Tantang bos ${zone.boss.name} di ${zone.name}`
                  : `Bos ${zone.boss.name} belum bisa ditantang: ${bossReason}`}
                onClick={() => controller.startBoss(zone.id)}
                className={`font-game flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 text-[14px] font-bold leading-tight ${
                  bossCan === "1"
                    ? "border-[3px] border-[#7f1d1d] bg-gradient-to-b from-[#ff8a5c] to-[#e63b2e] text-white shadow-[0_4px_0_#7f1d1d] active:translate-y-[3px] active:shadow-none"
                    : "ph-panel-soft cursor-not-allowed opacity-55"}`}>
                <Swords size={16} aria-hidden="true" className="shrink-0" />
                Bos{Number(bossWins) > 0 ? ` ×${bossWins}` : ""}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Cerita: lapisan krem di atas card, bukan memanjangkan
          card. Teks gelap di atas terang, tombol tutup jelas. */}
      {unlocked && storyOpen && (
        <div className="anim-pop-in absolute inset-0 z-10 flex flex-col overflow-y-auto bg-[#fffdf4] p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="font-game min-w-0 text-[17px] font-bold leading-snug text-[#1b2250]">
              {zone.story.title}
            </p>
            <button type="button" onClick={() => setStoryOpen(false)}
              aria-label={`Tutup cerita ${zone.name}`}
              className="ph-panel-soft ph-btn font-game min-h-11 shrink-0 rounded-full px-4 text-[13px] font-bold">
              Tutup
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
    <div className="ph-panel-scroll flex h-full flex-col overflow-y-auto pb-3">
      <h2 className="sr-only">Peta Perairan</h2>
      <div ref={scrollerRef} onScroll={onScroll}
        role="region"
        aria-label="Card 16 zona, geser kanan-kiri buat melihat zona lain. Ketuk 2x card buat beli atau pindah"
        className="mx-3 flex snap-x snap-mandatory gap-6 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          paddingInline: "calc((100% - min(100%, 352px)) / 2)",
        }}>
        {ZONES.map((zone, index) => (
          <ZoneCard key={zone.id} zone={zone} index={index}
            selected={selectedIndex === index}
            controller={controller}
            cardRef={(el) => { cardRefs.current[index] = el; }}
            onTap={() => tapCard(index)}
            onAction={actionCard} />
        ))}
      </div>
      {/* Indikator: panah kiri/kanan + titik di slot selebar
          sama (titik aktif memanjang di slotnya, titik lain
          tidak bergeser) + label zona terpilih. */}
      <div className="flex h-[44px] shrink-0 items-center justify-center gap-1 px-3">
        <button type="button" disabled={selectedIndex <= 0}
          aria-label="Zona sebelumnya"
          onClick={() => stepCard(-1)}
          className="ph-panel-soft ph-btn grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-full disabled:opacity-40">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-1">
          <div aria-hidden="true" className="flex items-center">
            {ZONES.map((zone, index) => (
              <span key={zone.id}
                className="grid h-1.5 w-[13px] place-items-center">
                <span className={`h-1.5 rounded-full transition-all ${
                  selectedIndex === index
                    ? "w-3.5 bg-[#1d6fd1]" : "w-1.5 bg-[#b9c6ee]"}`} />
              </span>
            ))}
          </div>
          <p className="text-[11.5px] font-bold leading-[14px] text-[#46538a]"
            role="status">
            Zona {selectedIndex + 1} dari {ZONES.length} • {ZONES[selectedIndex]?.name ?? ""}
          </p>
        </div>
        <button type="button" disabled={selectedIndex >= ZONES.length - 1}
          aria-label="Zona berikutnya"
          onClick={() => stepCard(1)}
          className="ph-panel-soft ph-btn grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-full disabled:opacity-40">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
