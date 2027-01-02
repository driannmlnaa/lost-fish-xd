import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SafeAreaTopScrim } from "./components/SafeAreaTopScrim";
import {
  Coins, Copy, Download, RotateCcw, TriangleAlert, Upload,
} from "lucide-react";
import { QUALITY_BUDGET } from "./data/art";
import logoLostFish from "./assets/logo-lost-fish-loading.webp";

/* Logo loading screen memakai ulang gambar tertanam splash
   statis di index.html (data URI, sudah tampil sejak frame
   pertama): satu desain loading saja, tidak ada kedipan
   splash lama/teks dan tidak ada frame tanpa logo saat
   React mengambil alih. Aset impor hanya cadangan bila
   splash tidak ada di DOM. */
const BOOT_LOGO_SRC =
  (typeof document !== "undefined"
    ? document.querySelector<HTMLImageElement>(".boot-logo")?.src
    : undefined) || logoLostFish;
import { SaveAlert } from "./components/Hud";
import {
  NotationNoticeModal, NoticeStack, SaveConflictModal, WhatsNewBanner,
  WhatsNewPopup,
} from "./components/Modals";
import {
  GuideRunner, GuidesMenu, guideTopicById,
} from "./components/Guides";
import { ReelMinigame } from "./components/ReelMinigame";
import { PopupCard } from "./components/PopupCard";
import { TabBar } from "./components/TabBar";
import { SkillTrees } from "./components/SkillTreeMap";
import { PetPanel } from "./components/PetPanel";
import { forgottenQuestById } from "./data/forgottenQuests";
import {
  mutationById, rarityById, rarityIndex, zoneById, zoneIndexById,
} from "./data/gameData";
import { REEL_CONFIG } from "./data/reel";
import {
  reelFailMult, reelRateFactor, reelRecoverFactor,
  reelSkipMult, reelStartTension, reelTensionGainFactor, reelWinMult,
} from "./engine/economy";
import type { ReelPatternId } from "./data/reel";
import { patternForFish } from "./engine/reel";
import { fmt } from "./engine/format";
import { useGameController, type GameController } from "./hooks/useGameController";
import { useGameSelector } from "./hooks/useGameStore";
import { useUpdateCheck } from "./hooks/useUpdateCheck";
import { GAME_VERSION, type UpdateInfo } from "./data/version";
import { CollectionScreen } from "./screens/CollectionScreen";
import { FishingScreen } from "./screens/FishingScreen";
import { DermagaScreen } from "./screens/DermagaScreen";
import { MissionsScreen } from "./screens/MissionsScreen";
import { RecoveryScreen } from "./screens/RecoveryScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import {
  ItemScreen, JoranScreen, KruScreen, TalentaScreen,
} from "./screens/UpgradeScreen";

/* Kerangka aplikasi (Giliran 3): data di data/, logika murni di
   engine/, efek samping + state UI di hooks/, tampilan di
   components/ dan screens/. File ini hanya menyusun semuanya.

   Giliran I mengukur pemuatan malas per layar: bundler platform
   (SDK) tidak memecah chunk — build tetap satu file JS dan
   malah +6.499 byte, jadi layar tetap dimuat langsung supaya
   pindah tab tidak berkilas "Memuat layar". Angka lengkap di
   PROGRESS.md bagian Giliran I. */

function ReelOverlays({ controller }: { controller: GameController }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const winMult = useGameSelector((s) => reelWinMult(s), REEL_CONFIG.rewardWin);
  const skipMult = useGameSelector((s) => reelSkipMult(s), REEL_CONFIG.rewardSkip);
  const startTension = useGameSelector((s) => reelStartTension(s), 0.3);
  const tensionGainFactor = useGameSelector((s) => reelTensionGainFactor(s), 1);
  const reelRate = useGameSelector((s) => reelRateFactor(s), 1);
  const recover = useGameSelector((s) => reelRecoverFactor(s), 1);
  const failMult = useGameSelector((s) => reelFailMult(s), REEL_CONFIG.rewardFail);
  const zone = useGameSelector((s) => zoneById(s.zoneId), zoneById("kolam-desa"));
  const pending = controller.pendingReel;
  if (pending) {
    const pendingZone = zoneById(pending.zoneId);
    const rarity = rarityById(pending.rarityId);
    const slotIndex = Math.max(0, pendingZone.fish.findIndex((f) => f.id === pending.fishId));
    /* Cast penentu Forgotten: kesulitan ekstrem indeks
       8-11 per nomor misi, pola Trickster tidak stabil. */
    const quest = pending.forgottenQuestId
      ? forgottenQuestById(pending.forgottenQuestId) : undefined;
    return (
      <ReelMinigame
        mode="real"
        fishName={pending.name}
        fishId={pending.fishId}
        weightKg={pending.weightKg}
        fishColor={pending.color}
        fishShape={pending.shape}
        mutationId={pending.mutationId}
        mutationText={pending.mutationId
          ? `${mutationById(pending.mutationId).symbol} ${mutationById(pending.mutationId).name} mutation ×${mutationById(pending.mutationId).valueMult}`
          : null}
        sizeText={`${pending.weightKg.toFixed(1)} kg • ${Math.round(pending.lengthCm)} cm`}
        rarity={quest ? 7 + quest.order : rarityIndex(pending.rarityId)}
        rarityName={quest
          ? `◆ FORGOTTEN ${quest.order}`
          : `${rarity.symbol} ${rarity.name}`}
        rarityColor={quest ? "#e4e4e7" : rarity.color}
        forgotten={!!quest}
        initialPattern={quest ? "pengecoh"
          : patternForFish(zoneIndexById(pending.zoneId), rarityIndex(pending.rarityId), slotIndex)}
        sky={pendingZone.sky}
        water={pendingZone.water}
        winValueText={fmt(pending.value * winMult, notation)}
        skipValueText={quest ? "0" : fmt(pending.value * skipMult, notation)}
        failValueText={quest ? "0" : fmt(pending.value * failMult, notation)}
        beep={controller.beep}
        sfx={controller.sfx}
        onResolve={controller.resolveReel}
        onClose={() => undefined}
        startTension={startTension}
        tensionGainFactor={tensionGainFactor}
        reelRateFactor={reelRate}
        recoverFactor={recover}
        winMultText={`×${winMult.toFixed(2)}`}
        skipMultText={`×${skipMult.toFixed(2)}`}
        failMultText={`×${failMult.toFixed(2)}`}
      />
    );
  }
  if (controller.pendingBoss) {
    const bossZone = zoneById(controller.pendingBoss.zoneId);
    const zoneIdx = zoneIndexById(bossZone.id);
    const patterns: ReelPatternId[] = ["penarik", "pemberontak", "pengecoh"];
    const phaseNames = ["Quiet Stalking", "Against the Current", "Final Rebellion"];
    /* Kesulitan fase naik tetapi dibatasi: rarity efektif maks
       Kosmik, pola berganti tiap fase. Dites sim/g7-test.ts
       supaya tiap bos bisa dikalahkan peralatan wajar. */
    const bossPhases = phaseNames.map((name, i) => ({
      name,
      pattern: patterns[(zoneIdx + i) % patterns.length]!,
      rarity: Math.min(6, 2 + Math.floor(zoneIdx / 4) + i),
    }));
    return (
      <ReelMinigame
        mode="boss"
        fishName={bossZone.boss.name}
        fishId={`bos-${bossZone.id}`}
        weightKg={18 + zoneIdx * 4}
        fishColor={bossZone.boss.color}
        fishShape={bossZone.boss.shape}
        mutationId={null}
        mutationText={null}
        sizeText={null}
        rarity={bossPhases[0]!.rarity}
        rarityName="★ ZONE BOSS"
        rarityColor="#ff5d5d"
        initialPattern={bossPhases[0]!.pattern}
        bossPhases={bossPhases}
        bossRewardText={`${fmt(controller.pendingBoss.reward, notation)} coins`}
        sky={bossZone.sky}
        water={bossZone.water}
        winValueText={fmt(controller.pendingBoss.reward, notation)}
        skipValueText="0"
        failValueText="0"
        beep={controller.beep}
        sfx={controller.sfx}
        onResolve={controller.resolveBoss}
        onClose={() => undefined}
        startTension={startTension}
        tensionGainFactor={tensionGainFactor}
        reelRateFactor={reelRate}
        recoverFactor={recover}
      />
    );
  }
  if (controller.practiceOpen) {
    return (
      <ReelMinigame
        mode="practice"
        fishName={zone.fish[2]?.name ?? "Practice Fish"}
        fishId={zone.fish[2]?.id ?? "latihan"}
        weightKg={6}
        fishColor={zone.fish[2]?.color ?? "#ffc93c"}
        fishShape={zone.fish[2]?.shape ?? "standar"}
        mutationId={null}
        mutationText={null}
        sizeText={null}
        rarity={2}
        rarityName="Practice"
        rarityColor="#ffc93c"
        initialPattern="pemberontak"
        sky={zone.sky}
        water={zone.water}
        winValueText="0"
        skipValueText="0"
        failValueText="0"
        beep={controller.beep}
        sfx={controller.sfx}
        onResolve={() => undefined}
        onClose={() => controller.setPracticeOpen(false)}
        startTension={startTension}
        tensionGainFactor={tensionGainFactor}
        reelRateFactor={reelRate}
        recoverFactor={recover}
        winMultText={`×${winMult.toFixed(2)}`}
        skipMultText={`×${skipMult.toFixed(2)}`}
        failMultText={`×${failMult.toFixed(2)}`}
      />
    );
  }
  return null;
}

/* Koin terbang melengkung dari adegan ke bar koin di
   tengah atas HUD (58), bukan ke profil di kiri atas:
   tujuan diukur langsung dari elemen bar koin
   (data-coin-target di CoinPill) tiap animasi mulai,
   jadi tetap pas di lebar layar/panel mana pun.
   pointer-events-none: tidak pernah menghalangi tombol. */
function CoinFly({ fxKey }: { fxKey: number }) {
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const [target, setTarget] = useState<{ x: number; y: number } | null>(null);
  const [doneKey, setDoneKey] = useState(0);
  const count = QUALITY_BUDGET[quality].coinFly;
  useLayoutEffect(() => {
    if (!fxKey) return;
    const el = document.querySelector("[data-coin-target]");
    if (!el) { setTarget(null); return; }
    const r = el.getBoundingClientRect();
    /* Mendarat di ikon koin di ujung kiri bar koin. */
    setTarget({ x: r.left + 19, y: r.top + r.height / 2 });
  }, [fxKey]);
  /* Koin terakhir selesai (0,92 dtk + jeda antar koin):
     cabut elemennya, jadi tidak ada koin freeze nempel
     di bar koin sesudah sampai. */
  useEffect(() => {
    if (!fxKey || reduced) return;
    const totalMs = 920 + Math.max(0, count - 1) * 55 + 40;
    const id = window.setTimeout(() => setDoneKey(fxKey), totalMs);
    return () => window.clearTimeout(id);
  }, [fxKey, count, reduced]);
  if (!fxKey || reduced || doneKey === fxKey) return null;
  return (
    <div key={fxKey} className="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const offX = (i % 4) * 14 - 20;
        const offY = Math.floor(i / 4) * 12 - 8;
        const style = {
          left: `calc(58vw + ${offX}px)`,
          top: `calc(46vh + ${offY}px)`,
          animationDelay: `${i * 55}ms`,
          ...(target ? {
            "--coin-dx": `${target.x - 14 - (window.innerWidth * 0.58 + offX)}px`,
            "--coin-dy": `${target.y - 14 - (window.innerHeight * 0.46 + offY)}px`,
          } : {}),
        } as CSSProperties;
        return (
          <span key={i}
            className="anim-coin-fly absolute grid h-7 w-7 place-items-center rounded-full bg-[#ffc93c] text-[#7a4d00] shadow-lg ring-1 ring-[#ffe082]"
            style={style}>
            <Coins size={15} />
          </span>
        );
      })}
    </div>
  );
}

/* Loading screen logo Lost Fish Andrian: latar biru pastel
   menyatu dengan latar gambar, logo sedang di tengah, di
   bawahnya satu bar putih
   lurus mulus — tanpa angka, tanpa teks, tanpa ruas
   patah-patah. Bar mengisi sampai penuh selama minimal
   2 detik dihitung sejak
   halaman mulai dimuat (performance.now, jadi splash statis
   di index.html ikut terhitung dan total masuk game sekitar
   2 detik); game baru masuk sesudah bar benar-benar penuh.
   Bila save/server lebih lambat dari itu, bar merayap pelan
   dekat penuh sampai game benar-benar siap, lalu mengisi
   sisanya sampai penuh; game tidak pernah tampil sebelum
   save diterapkan dan bar penuh. Muat
   save yang gagal dicoba lagi sendiri terus (controller),
   jadi tidak ada jalan buntu "Gagal memuat": sesudah 2x
   gagal muncul catatan + tombol krem Coba lagi buat
   mempercepat, bar tetap bergerak. */
const LOADING_MS = 2000;

function LoadingScreen({ controller, onFull }: {
  controller: GameController; onFull: () => void;
}) {
  const slow = controller.loadSlow;
  const done = controller.ready || !!controller.corrupt;
  const doneRef = useRef(done);
  doneRef.current = done;
  const [fill, setFill] = useState(
    () => Math.min(0.92, performance.now() / LOADING_MS));
  const onFullRef = useRef(onFull);
  onFullRef.current = onFull;
  const fullSentRef = useRef(false);
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const t = performance.now();
      const timed = t / LOADING_MS;
      const goal = doneRef.current
        ? Math.min(1, timed)
        : timed < 0.92
          ? timed
          : Math.min(0.97, 0.92 + (t - LOADING_MS * 0.92) / 20000);
      setFill((prev) => {
        const next = prev >= goal
          ? prev
          : Math.min(goal, prev + Math.max(0.01, (goal - prev) * 0.5));
        /* Penuh berarti 100% persis: rapatkan sisa <0,5%
           jadi penuh, lalu kabari App sekali supaya game
           baru masuk sesudah bar penuh terlihat. */
        return goal >= 1 && next > 0.995 ? 1 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (fill >= 1 && !fullSentRef.current) {
      fullSentRef.current = true;
      /* Satu frame penuh terlihat dulu, baru masuk game. */
      const id = window.setTimeout(() => onFullRef.current(), 90);
      return () => window.clearTimeout(id);
    }
  }, [fill]);
  /* Susunan bertumpuk vertikal satu kolom: logo, bar,
     lalu slot teks+tombol. Slot bawah tingginya dicadangkan
     selalu, jadi teks koneksi + tombol Coba lagi yang
     muncul belakangan tidak menggeser/menabrak logo dan
     bar. Pembungkus m-auto: di tengah saat muat, bisa
     digulir saat layar pendek — tidak ada elemen yang
     terpotong atau tumpang tindih di ukuran layar mana pun. */
  return (
    <div className="flex h-dvh overflow-y-auto bg-[#8cd4f2] text-[#1b2250]">
      <div className="m-auto flex w-full max-w-[440px] flex-col items-center gap-7 px-6 py-10">
        <img src={BOOT_LOGO_SRC} alt="Lost Fish"
          width={941} height={823} fetchPriority="high" decoding="async"
          className="h-auto max-h-[24dvh] w-[min(62vw,290px)] shrink-0 select-none object-contain"
          draggable={false} />
        <div role="progressbar" aria-label="Loading game"
          className="h-3.5 w-[min(68vw,300px)] shrink-0 overflow-hidden rounded-full border border-white/80 bg-white/30">
          <div className="h-full rounded-full bg-white"
            style={{ width: `${fill * 100}%` }} />
        </div>
        <div className="flex min-h-[112px] shrink-0 flex-col items-center justify-start gap-4"
          aria-live="polite">
          {slow && (
            <>
              <p className="font-game text-center text-base font-bold leading-snug">
                Connection is slow, the game is retrying on its own…
              </p>
              <button type="button" onClick={controller.retryLoad}
                aria-label="Try loading the game again now"
                className="btn-krem-loading font-game flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-7 text-base font-bold">
                <RotateCcw size={18} aria-hidden="true" />
                Try again
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function App() {
  const controller = useGameController();
  /* Tahan loading screen sampai bar putih penuh (minimal
     2 detik sejak halaman mulai dimuat), walau save sudah
     siap lebih cepat. */
  const [minElapsed, setMinElapsed] = useState(
    () => performance.now() >= LOADING_MS);
  useEffect(() => {
    if (minElapsed) return;
    const id = window.setTimeout(
      () => setMinElapsed(true),
      Math.max(0, LOADING_MS - performance.now()));
    return () => window.clearTimeout(id);
  }, [minElapsed]);

  const [barFull, setBarFull] = useState(false);

  if (controller.corrupt && minElapsed && barFull) {
    return (
      <>
        <RecoveryScreen controller={controller} />
        <SaveConflictModal controller={controller} />
      </>
    );
  }

  if (!controller.ready || !minElapsed || !barFull) {
    return <LoadingScreen controller={controller}
      onFull={() => setBarFull(true)} />;
  }

  return (
    <FxShell controller={controller} />
  );
}

/* Menu seperti semula (permintaan Andrian 2 Jan 2027:
   "buat menunya seperti semula ... menunya naik diatas
   tab card isi menu pokoknya kayak yang awal"): susunan
   vertikal adegan -> menu lima tab (Joran, Item, Kru,
   Talenta, Dermaga) -> isi panel di bawah menu. Panel
   tertutup: menu menempel di dasar layar, adegan penuh.
   Ketuk tab: menu + isi panel meluncur naik sebagai satu
   sheet overlay di atas adegan (pemancing tetap terlihat
   di atasnya), isi panel scroll sendiri sampai item
   terakhir. Ketuk tab aktif lagi menutup panel, sheet
   turun kembali ke dasar. Menu di
   luar menu bawah — Koleksi, Misi, Pengaturan, Peta,
   Bos/Event — tetap popup card di tengah layar. */
const PANEL_TITLES: Record<string, string> = {
  joran: "Rod",
  item: "Item",
  kru: "Crew",
  talenta: "Talent",
  dermaga: "Dock",
};
const BOTTOM_PANELS: readonly string[] = [
  "joran", "item", "kru", "talenta", "dermaga",
];
/* Sheet menu bawah meluncur 300ms transform-only (GPU):
   tinggi sheet tetap, adegan di belakangnya tidak pernah
   resize/layout ulang, jadi tidak ada lag/lompatan layout
   di Android (video lag 2 Jan 2027). */
const SHEET_MS = 300;
const SHEET_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/* Popup Update Available: peringatan export save SEBELUM
   update selalu tampil di atas tombol Download APK, dan
   Export Save bisa langsung dari popup ini (kode ekspor +
   salin + unduh file, sama seperti Pengaturan) — pemain
   yang update-nya bentrok dan harus uninstall APK lama
   tidak kehilangan progress: uninstall menghapus save
   lokal di HP (kasus tester 2 Jan 2027). */
function UpdateAvailablePopup({ controller, update, onClose }: {
  controller: GameController;
  update: UpdateInfo;
  onClose: () => void;
}) {
  const [exported, setExported] = useState(false);
  const [copied, setCopied] = useState(false);
  const exportRef = useRef<HTMLTextAreaElement>(null);
  return (
    <PopupCard title="Update Available" zClass="z-[65]"
      onClose={onClose} scroll>
      <p className="font-game text-center text-lg font-bold">
        {`Version ${update.version} is out`}
      </p>
      <p className="pt-1 text-center text-sm text-[var(--dim)]">
        {`You are on version ${GAME_VERSION}.`}
      </p>
      {update.notes && (
        <p className="pt-3 text-sm leading-relaxed">
          {update.notes}
        </p>
      )}
      <div role="alert"
        className="mt-4 rounded-2xl bg-[#fff1c2] px-4 py-3 text-[#5c3d00] ring-2 ring-[#e0a100]">
        <p className="font-game flex items-center gap-2 text-base font-bold">
          <TriangleAlert size={20} aria-hidden="true"
            className="shrink-0 text-[#b45309]" />
          Export your save before updating!
        </p>
        <p className="pt-1.5 text-sm font-semibold leading-relaxed">
          If installing the update asks you to uninstall the old
          app first, uninstalling deletes your local save and
          progress. Export your save now and keep the code or
          file somewhere safe, then import it in Settings after
          updating if your progress is gone.
        </p>
      </div>
      <div className="flex flex-col gap-2 pt-4">
        <button type="button"
          onClick={() => {
            controller.doExport();
            setExported(true);
            setCopied(false);
          }}
          aria-label="Export save now before updating"
          className="btn-sambal font-game flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-base font-bold">
          <Upload size={18} aria-hidden="true" />
          Export Save First
        </button>
        {exported && controller.exportText && (
          <div className="pt-1">
            <label htmlFor="update-export-save-text"
              className="text-sm font-semibold">
              Save export code — copy it or download the file,
              and keep it somewhere safe.
            </label>
            <textarea id="update-export-save-text" ref={exportRef}
              value={controller.exportText} readOnly rows={3}
              autoComplete="off" autoCorrect="off"
              autoCapitalize="off" spellCheck={false}
              onFocus={(e) => e.target.select()}
              className="mt-1 w-full break-all rounded-2xl bg-black/25 px-3 py-2 text-xs text-[var(--text)] ring-1 ring-[var(--border)]" />
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button"
                onClick={() => {
                  void controller.copyText(
                    controller.exportText, "Export code copied.",
                  ).then((ok) => {
                    setCopied(ok);
                    if (!ok) {
                      exportRef.current?.focus();
                      exportRef.current?.select();
                    }
                  });
                }}
                aria-label="Copy export code"
                className="btn-sambal font-game flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 font-bold">
                <Copy size={16} aria-hidden="true" />
                {copied ? "Copied!" : "Copy Export Code"}
              </button>
              <button type="button" onClick={controller.downloadExport}
                aria-label="Download save file"
                className="ph-panel-soft ph-btn font-game flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 font-bold ring-1 ring-[var(--border)]">
                <Download size={16} aria-hidden="true" />
                Download Save File
              </button>
            </div>
          </div>
        )}
        <a href={update.downloadUrl}
          target="_blank" rel="noreferrer"
          aria-label={`Download APK version ${update.version}`}
          className="btn-jual font-game flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-base font-bold">
          <Download size={18} aria-hidden="true" />
          Download APK
        </a>
        <button type="button" onClick={onClose}
          aria-label="Later, close the update notice"
          className="ph-panel-soft ph-btn font-game min-h-11 whitespace-nowrap rounded-full px-6 text-sm font-bold">
          Later
        </button>
      </div>
    </PopupCard>
  );
}

function FxShell({ controller }: { controller: GameController }) {
  const updateCheck = useUpdateCheck(true);
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  /* The game is English-only. */
  useEffect(() => {
    document.documentElement.lang = "en";
  }, []);
  const tab = controller.tab;
  /* Popup (Koleksi/Misi/Pet/Pengaturan/Peta): tab di belakangnya
     (home atau panel bawah) dipertahankan supaya
     menutup popup kembali persis ke sana. */
  const [prevTab, setPrevTab] = useState(tab);
  useEffect(() => {
    if (tab === "mancing" || BOTTOM_PANELS.includes(tab)) setPrevTab(tab);
  }, [tab]);
  const settingsOpen = tab === "pengaturan";
  const mapOpen = tab === "peta";
  const popupTab = tab === "misi" || tab === "koleksi" || tab === "skill" || tab === "pet" ? tab : null;
  const underTab = popupTab || settingsOpen || mapOpen ? prevTab : tab;
  const panelTab = BOTTOM_PANELS.includes(underTab) ? underTab : "mancing";
  const panelOpen = panelTab !== "mancing";
  /* Isi panel tetap terpasang selama panel menutup,
     baru dilepas sesudah animasi selesai — menutup
     panel tidak mengosongkan isinya di tengah jalan. */
  const [renderedPanel, setRenderedPanel] = useState<string | null>(null);
  useEffect(() => {
    if (panelOpen) {
      setRenderedPanel(panelTab);
      return;
    }
    const id = window.setTimeout(
      () => setRenderedPanel(null), reduced ? 0 : SHEET_MS + 40);
    return () => window.clearTimeout(id);
  }, [panelOpen, panelTab, reduced]);
  /* V6: tab tersembunyi menghentikan animasi dekoratif
     (kelas ph-tab-hidden di theme.css). */
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  const closePopup = () => controller.setTab(prevTab);
  const closeSettings = closePopup;
  /* Guides: menu topik tersendiri (ikon tanda tanya tepi
     kiri / Settings) + runner interaktif yang
     meng-highlight tombol asli. Pemain baru otomatis
     masuk topik Getting Started pada langkah
     tutorialStep tersimpan; selesai/ditutup = 99. */
  const tutorialStep = useGameSelector((s) => s.tutorialStep, 99);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [guide, setGuide] = useState<
    { topic: string; step: number; auto: boolean } | null>(null);
  useEffect(() => {
    if (tutorialStep < 5 && !guide && !guidesOpen) {
      setGuide({ topic: "getting-started", step: tutorialStep, auto: true });
    }
  }, [tutorialStep, guide, guidesOpen]);
  const openGuides = () => {
    if (guide?.auto) controller.setTutorial(99);
    setGuide(null);
    setGuidesOpen(true);
  };
  const pickGuideTopic = (topic: string) => {
    setGuidesOpen(false);
    /* Mulai dari Beranda penuh supaya tombol asli yang
       di-highlight tidak tertutup popup/panel lain. */
    controller.setTab("mancing");
    setGuide({ topic, step: 0, auto: false });
  };
  const guideStep = (step: number) => {
    setGuide((g) => {
      if (!g) return g;
      if (g.auto) {
        controller.setTutorial(
          step >= guideTopicById(g.topic).steps.length ? 99 : step);
      }
      return { ...g, step };
    });
  };
  const closeGuide = () => {
    if (guide?.auto) controller.setTutorial(99);
    setGuide(null);
  };
  const sheetTransition = reduced
    ? undefined
    : `transform ${SHEET_MS}ms ${SHEET_EASE}`;
  return (
    <div className={`ph-screen fixed inset-0 flex justify-center overflow-hidden overscroll-none text-[var(--text)] fx-${quality} ${reduced ? "fx-reduced" : ""} ${tabHidden ? "ph-tab-hidden" : ""} ${panelOpen ? "ph-panel-open" : ""}`}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {/* Adegan gameplay FIXED sepenuh layar: tidak pernah
          resize/menyusut/lompat saat menu bawah dipencet.
          Menu + isi panel adalah satu sheet overlay tinggi
          tetap di dasar layar yang meluncur naik/turun
          dengan transform saja (compositor GPU, 60fps di
          Android) — bukan animasi height yang memaksa
          layout ulang adegan SVG + panel tiap frame.
          Tertutup: sheet turun sejauh tinggi panel, menu
          persis di dasar layar, panel di luar layar bawah.
          Terbuka: menu naik di atas isi panel, pemancing
          tetap terlihat di atas sheet. */}
      <div className="relative h-full w-full min-w-0 max-w-[min(560px,100vw)]">
        <main className="absolute inset-0 min-h-0 w-full min-w-0 overflow-hidden">
          <FishingScreen controller={controller} compact={panelOpen} mapOpen={mapOpen} onCloseMap={() => controller.setTab(prevTab)} onOpenGuides={openGuides} />
        </main>
        <div className="ph-bottom-sheet absolute inset-x-0 bottom-0 z-40 flex flex-col"
          style={{
            transform: panelOpen
              ? "translate3d(0, 0, 0)"
              : "translate3d(0, var(--ph-panel-h), 0)",
            transition: sheetTransition,
          }}>
          {/* Button menu solid biru glossy, card background di
              belakangnya dihapus: menu melayang di atas adegan
              (adegan memanjang sampai belakang menu, tanpa
              background ungu/biru/krem apa pun di belakang
              tombol; pasir tepi atasnya sedikit lebih tinggi
              dari dasar button dan menyambung tanpa celah ke
              panel isi menu di bawahnya). Ikon menu
              tanpa shadow, tab aktif kuning outline hitam, ketuk
              tab aktif lagi menutup panel. Tinggi menu tetap
              (termasuk safe-area) terbuka/tertutup, jadi
              sheet tidak pernah berubah tinggi. */}
          <TabBar tab={panelTab}
            crewBuyAmt={controller.crewBuyAmt}
            talentBuyAmt={controller.talentBuyAmt}
            onSelect={(id) => controller.setTab(
              id === panelTab && !popupTab ? "mancing" : id)}
            onLocked={controller.showNotice} />
          {/* Isi panel (tab card) di bawah menu, tinggi tetap
              --ph-panel-h, scroll sendiri sampai item
              terakhir. Isi langsung tampil tanpa animasi
              fade/naik tambahan: yang bergerak hanya sheet. */}
          <section aria-label={panelOpen ? `${PANEL_TITLES[panelTab] ?? ""} panel` : undefined}
            aria-hidden={!panelOpen}
            inert={!panelOpen}
            className="relative z-10 flex w-full min-w-0 max-w-full shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#fff6e3] to-[#ffefcf]"
            style={{
              height: "var(--ph-panel-h)",
              pointerEvents: panelOpen ? undefined : "none",
              visibility: panelOpen || renderedPanel ? undefined : "hidden",
            }}>
            {renderedPanel && (
              <div key={renderedPanel}
                className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col pb-safe">
                <div className="shrink-0 px-3 empty:hidden">
                  <SaveAlert controller={controller} />
                </div>
                <div className="min-h-0 w-full min-w-0 max-w-full flex-1">
                  {renderedPanel === "joran" && <JoranScreen controller={controller} />}
                  {renderedPanel === "item" && <ItemScreen controller={controller} />}
                  {renderedPanel === "kru" && <KruScreen controller={controller} />}
                  {renderedPanel === "talenta" && <TalentaScreen controller={controller} />}
                  {renderedPanel === "dermaga" && <DermagaScreen controller={controller} />}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
      {popupTab && (
        <PopupCard
          title={popupTab === "koleksi"
            ? "Fish Collection"
            : popupTab === "skill"
              ? "Skill"
              : popupTab === "pet"
                ? "Pet"
                : "Missions & Season"}
          onClose={closePopup}
          blueGlass={popupTab === "koleksi"}
          headerExtra={<SaveAlert controller={controller} />}>
          {popupTab === "koleksi"
            ? <CollectionScreen />
            : popupTab === "skill"
              ? (
                <div className="min-h-0 w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-4 pt-1">
                  <SkillTrees controller={controller} topPad={false} />
                </div>
              )
              : popupTab === "pet"
                ? (
                  <div className="min-h-0 w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-4 pt-1">
                    <PetPanel controller={controller} />
                  </div>
                )
                : <MissionsScreen controller={controller} />}
        </PopupCard>
      )}
      {settingsOpen && (
        <SettingsScreen controller={controller} onClose={closeSettings}
          onOpenGuides={() => { closeSettings(); setGuidesOpen(true); }}
          onOpenWhatsNew={() => { closeSettings(); setWhatsNewOpen(true); }}
          onCheckUpdate={updateCheck.checkManually}
          updateChecking={updateCheck.checking}
          updateMessage={updateCheck.message} />
      )}
      {updateCheck.update && (
        <UpdateAvailablePopup controller={controller}
          update={updateCheck.update}
          onClose={updateCheck.dismissUpdate} />
      )}
      {whatsNewOpen && (
        <WhatsNewPopup onClose={() => setWhatsNewOpen(false)} />
      )}
      <WhatsNewBanner controller={controller}
        hidden={settingsOpen || whatsNewOpen || !!popupTab || mapOpen || panelOpen ||
          controller.staleSession || !!controller.pendingReel ||
          !!controller.pendingBoss || controller.practiceOpen ||
          !!updateCheck.update || guidesOpen || !!guide} />
      <NoticeStack controller={controller} />
      {guidesOpen && (
        <GuidesMenu onPick={pickGuideTopic}
          onClose={() => setGuidesOpen(false)} />
      )}
      {guide && (
        <GuideRunner controller={controller}
          topic={guideTopicById(guide.topic)} step={guide.step}
          hidden={guidesOpen || controller.staleSession ||
            !!controller.pendingReel ||
            !!controller.pendingBoss || controller.practiceOpen ||
            !!updateCheck.update}
          onStep={guideStep} onClose={closeGuide}
          onTopics={openGuides} />
      )}
      <CoinFly fxKey={controller.coinFxKey} />
      <ReelOverlays controller={controller} />
      {/* Penghasilan offline bukan popup: box freezer
          di belakang character di sampan (PixelHarborHome),
          koin masuk saat dipencet. */}
      <SaveConflictModal controller={controller} />
      <NotationNoticeModal controller={controller} />
    </div>
  );
}
