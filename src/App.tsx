import { useEffect, useState } from "react";
import { SafeAreaTopScrim } from "./components/SafeAreaTopScrim";
import { Coins, X } from "lucide-react";
import { QUALITY_BUDGET } from "./data/art";
import { FishShape } from "./components/FishShape";
import { GoalBar, SaveAlert } from "./components/Hud";
import {
  NotationNoticeModal, NoticeStack, OfflineModal, SaveConflictModal,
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
  ItemScreen, KruScreen, TalentaScreen,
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

/* Koin terbang melengkung dari adegan ke HUD (58).
   pointer-events-none: tidak pernah menghalangi tombol. */
function CoinFly({ fxKey }: { fxKey: number }) {
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  if (!fxKey || reduced) return null;
  const count = QUALITY_BUDGET[quality].coinFly;
  return (
    <div key={fxKey} className="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i}
          className="anim-coin-fly absolute grid h-7 w-7 place-items-center rounded-full bg-[#ffc93c] text-[#7a4d00] shadow-lg ring-1 ring-[#ffe082]"
          style={{
            left: `calc(58vw + ${(i % 4) * 14 - 20}px)`,
            top: `calc(46vh + ${Math.floor(i / 4) * 12 - 8}px)`,
            animationDelay: `${i * 55}ms`,
          }}>
          <Coins size={15} />
        </span>
      ))}
    </div>
  );
}

export function App() {
  const controller = useGameController();

  if (controller.corrupt) {
    return (
      <>
        <RecoveryScreen controller={controller} />
        <SaveConflictModal controller={controller} />
      </>
    );
  }

  if (!controller.ready) {
    return (
      <div className="ph-screen flex min-h-dvh flex-col items-center justify-center gap-3 text-[var(--text)]">
        <div className="anim-bob"><FishShape color="#ffc93c" size={72} /></div>
        <p className="font-game text-2xl font-bold">Galatamax Abyss</p>
        <p className="font-game text-lg">Menyiapkan joran…</p>
        {controller.loadError && (
          <button type="button" onClick={controller.retryLoad}
            className="rounded-full bg-[var(--accent)] px-5 py-2 font-semibold text-white">
            Coba lagi
          </button>
        )}
      </div>
    );
  }

  return (
    <FxShell controller={controller} />
  );
}

/* Lima menu bawah — Item, Kru, Talenta, Koleksi, Dermaga —
   membuka panel keluar dari bawah: adegan menyusut jadi
   strip di atas (pemancing, joran, pelampung, air, ikan
   tetap terlihat dan animasi/auto tetap jalan), menu
   setara di tengah, panel daftar bergulir sendiri di bawah
   menu. Ketuk menu aktif lagi atau X menutup panel kembali
   ke home penuh. Menu di luar menu bawah — Misi,
   Pengaturan, Peta, Bos/Hadiah/Event — popup card di tengah
   layar di atas adegan/panel yang digelapkan, bukan panel
   bawah; tab di belakang popup tetap terpasang dan kembali
   persis saat popup ditutup. */
const PANEL_TITLES: Record<string, string> = {
  item: "Item",
  kru: "Kru",
  talenta: "Talenta",
  koleksi: "Koleksi Ikan",
  dermaga: "Dermaga",
};
const BOTTOM_PANELS: readonly string[] = [
  "item", "kru", "talenta", "koleksi", "dermaga",
];

function FxShell({ controller }: { controller: GameController }) {
  const updateCheck = useUpdateCheck(true);
  const quality = useGameSelector((s) => s.fxQuality, "sedang");
  const reduced = useGameSelector((s) => s.fxReducedMotion, false);
  const tab = controller.tab;
  /* Popup (Misi/Pengaturan/Peta): tab di belakangnya (home
     atau panel bawah lima menu) dipertahankan supaya
     menutup popup kembali persis ke sana. */
  const [prevTab, setPrevTab] = useState(tab);
  useEffect(() => {
    if (tab === "mancing" || BOTTOM_PANELS.includes(tab)) setPrevTab(tab);
  }, [tab]);
  const settingsOpen = tab === "pengaturan";
  const mapOpen = tab === "peta";
  const popupTab = tab === "misi" ? tab : null;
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
  const closePanel = () => controller.setTab("mancing");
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
              <div className="relative flex shrink-0 items-center gap-2 px-3 pb-0.5 pt-2">
                <span className="absolute left-1/2 top-1 h-1.5 w-14 -translate-x-1/2 rounded-full bg-[#7ea6e8]/60"
                  aria-hidden="true" />
                <h2 className="font-game min-w-0 flex-1 truncate text-[16px] font-bold leading-tight text-[#1b2250]">
                  {PANEL_TITLES[panelTab]}
                </h2>
                <button type="button" onClick={closePanel}
                  aria-label={`Tutup panel ${PANEL_TITLES[panelTab] ?? ""}, kembali melihat pemancing penuh`}
                  className="ph-panel-soft ph-btn grid h-10 w-10 shrink-0 place-items-center rounded-full">
                  <X size={18} />
                </button>
              </div>
              <div className="shrink-0 px-3">
                <GoalBar controller={controller} compact />
                <SaveAlert controller={controller} />
              </div>
              <div className="min-h-0 flex-1">
                {panelTab === "item" && <ItemScreen controller={controller} />}
                {panelTab === "kru" && <KruScreen controller={controller} />}
                {panelTab === "talenta" && <TalentaScreen controller={controller} />}
                {panelTab === "koleksi" && <CollectionScreen />}
                {panelTab === "dermaga" && <DermagaScreen controller={controller} />}
              </div>
            </>
          )}
        </section>
      </div>
      {popupTab && (
        <PopupCard
          title="Misi & Musim"
          onClose={closePopup}
          headerExtra={(
            <>
              <GoalBar controller={controller} compact />
              <SaveAlert controller={controller} />
            </>
          )}>
          <MissionsScreen controller={controller} />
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
      <NoticeStack controller={controller} />
      <Tutorial controller={controller}
        hidden={settingsOpen || !!popupTab || mapOpen || controller.staleSession || controller.offlineGain > 0 ||
          !!controller.pendingReel ||
          !!controller.pendingBoss || controller.practiceOpen} />
      <CoinFly fxKey={controller.coinFxKey} />
      <ReelOverlays controller={controller} />
      <OfflineModal controller={controller} />
      <SaveConflictModal controller={controller} />
      <NotationNoticeModal controller={controller} />
    </div>
  );
}
