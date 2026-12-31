import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SafeAreaTopScrim } from "./components/SafeAreaTopScrim";
import { Coins, RotateCcw } from "lucide-react";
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
} from "./components/Modals";
import { Tutorial } from "./components/Tutorial";
import { ReelMinigame } from "./components/ReelMinigame";
import { PopupCard } from "./components/PopupCard";
import { TabBar } from "./components/TabBar";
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
import { GAME_VERSION } from "./data/version";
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
          ? `${mutationById(pending.mutationId).symbol} Mutasi ${mutationById(pending.mutationId).name} ×${mutationById(pending.mutationId).valueMult}`
          : null}
        sizeText={`${pending.weightKg.toFixed(1).replace(".", ",")} kg • ${Math.round(pending.lengthCm)} cm`}
        rarity={rarityIndex(pending.rarityId)}
        rarityName={`${rarity.symbol} ${rarity.name}`}
        rarityColor={rarity.color}
        initialPattern={patternForFish(zoneIndexById(pending.zoneId), rarityIndex(pending.rarityId), slotIndex)}
        sky={pendingZone.sky}
        water={pendingZone.water}
        winValueText={fmt(pending.value * winMult, notation)}
        skipValueText={fmt(pending.value * skipMult, notation)}
        failValueText={fmt(pending.value * failMult, notation)}
        beep={controller.beep}
        sfx={controller.sfx}
        onResolve={controller.resolveReel}
        onClose={() => undefined}
        startTension={startTension}
        tensionGainFactor={tensionGainFactor}
        reelRateFactor={reelRate}
        recoverFactor={recover}
        winMultText={`×${winMult.toFixed(2).replace(".", ",")}`}
        skipMultText={`×${skipMult.toFixed(2).replace(".", ",")}`}
        failMultText={`×${failMult.toFixed(2).replace(".", ",")}`}
      />
    );
  }
  if (controller.pendingBoss) {
    const bossZone = zoneById(controller.pendingBoss.zoneId);
    const zoneIdx = zoneIndexById(bossZone.id);
    const patterns: ReelPatternId[] = ["penarik", "pemberontak", "pengecoh"];
    const phaseNames = ["Tenang Mengintai", "Melawan Arus", "Berontak Terakhir"];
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
        sizeText={bossZone.boss.desc}
        rarity={bossPhases[0]!.rarity}
        rarityName="★ BOS ZONA"
        rarityColor="#ff5d5d"
        initialPattern={bossPhases[0]!.pattern}
        bossPhases={bossPhases}
        bossRewardText={`${fmt(controller.pendingBoss.reward, notation)} koin`}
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
        fishName={zone.fish[2]?.name ?? "Ikan Latihan"}
        fishId={zone.fish[2]?.id ?? "latihan"}
        weightKg={6}
        fishColor={zone.fish[2]?.color ?? "#ffc93c"}
        fishShape={zone.fish[2]?.shape ?? "standar"}
        mutationId={null}
        mutationText={null}
        sizeText={null}
        rarity={2}
        rarityName="Latihan"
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
        winMultText={`×${winMult.toFixed(2).replace(".", ",")}`}
        skipMultText={`×${skipMult.toFixed(2).replace(".", ",")}`}
        failMultText={`×${failMult.toFixed(2).replace(".", ",")}`}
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
        <div role="progressbar" aria-label="Memuat game"
          className="h-3.5 w-[min(68vw,300px)] shrink-0 overflow-hidden rounded-full border border-white/80 bg-white/30">
          <div className="h-full rounded-full bg-white"
            style={{ width: `${fill * 100}%` }} />
        </div>
        <div className="flex min-h-[112px] shrink-0 flex-col items-center justify-start gap-4"
          aria-live="polite">
          {slow && (
            <>
              <p className="font-game text-center text-base font-bold leading-snug">
                Koneksi lagi lambat, game nyoba sendiri…
              </p>
              <button type="button" onClick={controller.retryLoad}
                aria-label="Coba lagi memuat game sekarang"
                className="btn-krem-loading font-game flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-7 text-base font-bold">
                <RotateCcw size={18} aria-hidden="true" />
                Coba lagi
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

/* Lima menu bawah — Joran, Item, Kru, Talenta, Dermaga — membuka
   panel keluar dari bawah: adegan menyusut jadi
   strip di atas (pemancing, joran, pelampung, air, ikan
   tetap terlihat dan animasi/auto tetap jalan), menu
   setara di tengah, panel daftar bergulir sendiri di bawah
   menu. Ketuk menu aktif lagi menutup panel kembali ke
   home penuh; di dalam panel tidak ada judul nama menu, tombol X,
   atau banner notifikasi upgrade (badge angka di menu tetap).
   Menu di luar menu bawah — Koleksi (ikon adegan di bawah
   Pasar), Misi, Pengaturan, Peta, Bos/Hadiah/Event — popup
   card di tengah layar di atas adegan/panel yang digelapkan,
   bukan panel bawah; tab di belakang popup tetap terpasang
   dan kembali persis saat popup ditutup. */
const PANEL_TITLES: Record<string, string> = {
  joran: "Joran",
  item: "Item",
  kru: "Kru",
  talenta: "Talenta",
  dermaga: "Dermaga",
};
const BOTTOM_PANELS: readonly string[] = [
  "joran", "item", "kru", "talenta", "dermaga",
];

function FxShell({ controller }: { controller: GameController }) {
  const updateCheck = useUpdateCheck(true);
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const tab = controller.tab;
  /* Popup (Koleksi/Misi/Pengaturan/Peta): tab di belakangnya
     (home atau panel bawah) dipertahankan supaya
     menutup popup kembali persis ke sana. */
  const [prevTab, setPrevTab] = useState(tab);
  useEffect(() => {
    if (tab === "mancing" || BOTTOM_PANELS.includes(tab)) setPrevTab(tab);
  }, [tab]);
  const settingsOpen = tab === "pengaturan";
  const mapOpen = tab === "peta";
  const popupTab = tab === "misi" || tab === "koleksi" ? tab : null;
  const underTab = popupTab || settingsOpen || mapOpen ? prevTab : tab;
  const panelTab = BOTTOM_PANELS.includes(underTab) ? underTab : "mancing";
  const panelOpen = panelTab !== "mancing";
  const sceneRow = panelOpen ? "33dvh" : "1fr";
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
  return (
    <div className={`ph-screen flex h-dvh justify-center text-[var(--text)] fx-${quality} ${reduced ? "fx-reduced" : ""} ${tabHidden ? "ph-tab-hidden" : ""}`}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <div className="grid h-full w-full max-w-[560px]"
        style={{
          gridTemplateRows: `${sceneRow} auto ${panelOpen ? "1fr" : "0fr"}`,
          transition: reduced ? undefined : "grid-template-rows 0.35s ease",
        }}>
        {/* Adegan selalu terpasang: menyusut, tidak unmount,
            jadi animasi/penghasilan/auto tidak terputus. */}
        <main className="min-h-0 overflow-hidden">
          <FishingScreen controller={controller} compact={panelOpen} mapOpen={mapOpen} onCloseMap={() => controller.setTab(prevTab)} />
        </main>
        <TabBar tab={panelTab}
          buyAmt={controller.buyAmt}
          atBottom={!panelOpen}
          onSelect={(id) => controller.setTab(
            id === panelTab && !popupTab ? "mancing" : id)}
          onLocked={controller.showNotice} />
        <section aria-label={panelOpen ? `Panel ${PANEL_TITLES[panelTab] ?? ""}` : undefined}
          aria-hidden={!panelOpen}
          className="flex min-h-0 flex-col overflow-hidden bg-gradient-to-b from-[#fff6e3] to-[#ffefcf]">
          {panelOpen && (
            <>
              <div className="shrink-0 px-3 pt-2">
                <SaveAlert controller={controller} />
              </div>
              <div className="min-h-0 flex-1">
                {panelTab === "joran" && <JoranScreen controller={controller} />}
                {panelTab === "item" && <ItemScreen controller={controller} />}
                {panelTab === "kru" && <KruScreen controller={controller} />}
                {panelTab === "talenta" && <TalentaScreen controller={controller} />}
                {panelTab === "dermaga" && <DermagaScreen controller={controller} />}
              </div>
            </>
          )}
        </section>
      </div>
      {popupTab && (
        <PopupCard
          title={popupTab === "koleksi" ? "Koleksi Ikan" : "Misi & Musim"}
          onClose={closePopup}
          headerExtra={<SaveAlert controller={controller} />}>
          {popupTab === "koleksi"
            ? <CollectionScreen />
            : <MissionsScreen controller={controller} />}
        </PopupCard>
      )}
      {settingsOpen && (
        <SettingsScreen controller={controller} onClose={closeSettings}
          onCheckUpdate={updateCheck.checkManually}
          updateChecking={updateCheck.checking}
          updateMessage={updateCheck.message} />
      )}
      {updateCheck.update && (
        <PopupCard title="Update Tersedia" zClass="z-[65]"
          onClose={updateCheck.dismissUpdate} scroll>
          <p className="font-game text-center text-lg font-bold">
            Versi {updateCheck.update.version} sudah keluar
          </p>
          <p className="pt-1 text-center text-sm text-[var(--dim)]">
            Kamu memakai versi {GAME_VERSION}.
          </p>
          {updateCheck.update.notes && (
            <p className="pt-3 text-sm leading-relaxed">
              {updateCheck.update.notes}
            </p>
          )}
          <div className="flex flex-col gap-2 pt-4">
            <a href={updateCheck.update.downloadUrl}
              target="_blank" rel="noreferrer"
              aria-label={`Download APK versi ${updateCheck.update.version}`}
              className="btn-sambal font-game flex min-h-12 items-center justify-center whitespace-nowrap rounded-full px-6 text-base font-bold">
              Download APK
            </a>
            <button type="button" onClick={updateCheck.dismissUpdate}
              aria-label="Nanti saja, tutup pemberitahuan update"
              className="ph-panel-soft ph-btn font-game min-h-11 whitespace-nowrap rounded-full px-6 text-sm font-bold">
              Nanti
            </button>
          </div>
        </PopupCard>
      )}
      <WhatsNewBanner controller={controller}
        hidden={settingsOpen || !!popupTab || mapOpen || panelOpen ||
          controller.staleSession || !!controller.pendingReel ||
          !!controller.pendingBoss || controller.practiceOpen ||
          !!updateCheck.update} />
      <NoticeStack controller={controller} />
      <Tutorial controller={controller}
        hidden={settingsOpen || !!popupTab || mapOpen || controller.staleSession || controller.offlineGain > 0 ||
          !!controller.pendingReel ||
          !!controller.pendingBoss || controller.practiceOpen} />
      <CoinFly fxKey={controller.coinFxKey} />
      <ReelOverlays controller={controller} />
      {/* Hasil offline bukan popup: box kecil di belakang
          character di sampan (PixelHarborHome). */}
      <SaveConflictModal controller={controller} />
      <NotationNoticeModal controller={controller} />
    </div>
  );
}
