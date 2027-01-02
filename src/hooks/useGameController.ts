import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import {
  CAST_STAGE_LABEL, castPlan, type CastFx, type CastPlan,
  type CastStageId, type CatchInfo, type Floater, type RevealInfo,
} from "../engine/castFeel";
import type { Tab } from "../components/TabBar";
import { rarityIndex, zoneById } from "../data/gameData";
import { REEL_CONFIG } from "../data/reel";
import { hashRedeemCode, normalizeRedeemCode } from "../data/redeem";
import { WHATS_NEW } from "../data/version";
import {
  advanceClock, applyCastSkill, applyOffline, applyTick, awardCatch, buyGear,
  buyGenerator, buySkill, buyUpgrade, catchGolden, catchRecordInfo,
  chooseEvent, claimAchievement, claimAllAchievements, claimAllRewards,
  claimMission, claimOfflineBox,
  declineEvent, doPelayaran, doPrestige, equipGear, isBigFish,
  markNotationNoticeSeen, markStoryRead, markWhatsNewSeen, missionProgress, recordAutoBuy,
  recordCastSkill, setBait,
  recordAutoCast, redeemCode, resolveBoss, respecSkills, resolveReelCatch, rollCatch,
  setAutomation, setFxQuality, setFxReducedMotion, setFxVibrate, setNotation,
  setSound, setTutorialStep, setVolumes, tapZone, type ReelOutcome,
} from "../engine/actions";
import {
  GOLDEN_INTERVAL_MIN_MS, GOLDEN_INTERVAL_SPREAD_MS, LEVEL_CAP,
  autoBuyChoice, autoBuyIntervalMs, autoBuyUnlocked, autoCastIntervalMs,
  autoCastUnlocked, autoClaimUnlocked, autoPrestigeCooldownMs,
  autoPrestigeUnlocked, bossStatus, castMs,
  claimableAchievements, goldenIntervalFactor, goldenVisibleMs,
  prestigeGain,
} from "../engine/economy";
import {
  adoptPet, autoFillAquarium, buyFacilityLevel, buyMarketContract,
  equipBestAquarium,
  claimDish, displaySpecimen, levelUpPet, moveDisplay, petCatch,
  recordPetGoldenHelp, releaseAllSpecimens, releaseSpecimen,
  sellAllSpecimens, sellMarketContract, sellSpecimen,
  setActivePet, setAquariumTheme, setDisplayLayout, toggleAquariumDecor,
  unequipPet,
  setBasketMode, startCooking, toggleFavorite, undisplaySpecimen, useDish,
  type SystemActionResult,
} from "../engine/systemActions";
import { petGoldenChance } from "../engine/systemEconomy";
import { claimForgottenBait } from "../engine/forgotten";
import { forgottenQuestById } from "../data/forgottenQuests";
import { anchoredNow, type ClockAnchor } from "../engine/clock";
import {
  abandonExpedition, chooseExpeditionNode, startExpedition,
} from "../engine/expedition";
import type {
  ExpeditionRouteId, ExpeditionSupplyId,
} from "../data/expedition";
import { dailyKeyAt } from "../data/world";
import type { SkillLayer } from "../data/skills";
import { fmt } from "../engine/format";
import {
  freshState, makeExportText, parseSaveText, serializeSave,
} from "../engine/save";
import { GF, aimCastFactorFor, aimGradeFor, baitGuidedCastFactorFor, biteGradeFor, type AimGrade, type BaitId, type BiteGrade } from "../data/balance";
import { aimMarkerXPct, aimTargetXPct } from "../engine/skillCast";
import type {
  AquariumLayoutEntry, AquariumThemeId,
  AutomationSettings, BasketMode, BuyAmt, FxQuality, GameState, Notation,
  PendingCatch, PetRoleId, SeasonStyleId,
} from "../engine/types";
import { gameStore, getGameState } from "./useGameStore";
import { useSound } from "./useSound";

/* Controller game: efek samping dan state UI sesaat (tab, notifikasi,
   minigame yang sedang jalan, ekspor/impor, cadangan). Logika game
   murni ada di engine/, data di data/, tampilan di screens/ dan
   components/. State game sendiri ada di store (useGameStore.ts)
   supaya tick koin tidak me-render ulang seluruh aplikasi. */

export type BackupKind = "legacy" | "rotating" | "protected" | "quarantine" | "manual";

/* Jenis notifikasi: tampilannya dibedakan di NoticeStack. */
export type NoticeKind = "mancing" | "upgrade" | "sistem";

export type BackupReason =
  | "sebelum-reset" | "sebelum-impor" | "sebelum-pulihkan"
  | "prestige" | "pelayaran" | "auto-prestige" | "berkala"
  | "migrasi" | "save-rusak" | "manual";

export type BackupSlotInfo = {
  slot: number;
  kind: BackupKind;
  reason: string | null;
  revision: number;
  label: string;
  updatedAt: string | null;
  stateText: string | null;
  /* Ringkasan terparse untuk ditampilkan; null bila slot kosong
     atau isinya tidak bisa dibaca. */
  summary: GameState | null;
};

export type PendingImport = { state: GameState; source: string };

const ROTATING_SLOTS = [3, 4, 5] as const;
const PROTECTED_SLOTS = [7, 8, 9] as const;
const ROTATING_BACKUP_INTERVAL_MS = 30 * 60 * 1000;

const backupLabel = (
  slot: number, kind: BackupKind, reason: string | null,
): string => {
  if (kind === "legacy") return "Legacy backup";
  if (kind === "manual") return "Backup Slot";
  if (kind === "quarantine") return "Corrupt save copy";
  if (kind === "protected") {
    const base = reason === "sebelum-impor"
      ? "Protected backup before import"
      : "Protected backup before reset";
    return `${base} ${slot - PROTECTED_SLOTS[0] + 1}`;
  }
  const base =
    reason === "auto-prestige" ? "Auto-prestige backup"
    : reason === "berkala" ? "Periodic backup"
    : reason === "prestige" ? "Backup before Season Shift"
    : reason === "pelayaran" ? "Backup before Voyage"
    : reason === "migrasi" ? "Backup before old-save migration"
    : reason === "sebelum-pulihkan" ? "Safety copy before restore"
    : "Old rotating backup (reason not recorded)";
  return `${base} ${slot - ROTATING_SLOTS[0] + 1}`;
};

export type GameController = ReturnType<typeof useGameController>;

export function useGameController() {
  /* Muat save tidak boleh jadi jalan buntu "Gagal memuat":
     jaringan HP yang putus-nyambung / server yang lambat
     bangun dulu menghabiskan retry bawaan lalu berhenti
     selamanya sampai tombol diketuk. Sekarang tiap percobaan
     dibatasi 8 detik (permintaan menggantung tidak menahan
     loading), kegagalan dicoba lagi sendiri terus dengan
     jeda naik 1-6 detik sampai berhasil, dan sesudah 2x gagal
     loading screen menampilkan catatan + tombol Coba lagi
     (ketukan mempercepat percobaan berikutnya, bukan satu-
     satunya jalan). Save tidak pernah disentuh jalur ini:
     loadGame murni membaca. */
  const [loadFailures, setLoadFailures] = useState(0);
  const load = useQuery({
    queryKey: ["game-save"],
    queryFn: async () => {
      try {
        return await Promise.race([
          api.loadGame({}),
          new Promise<never>((_, reject) =>
            window.setTimeout(
              () => reject(new Error("load-timeout")), 8000)),
        ]);
      } catch (err) {
        setLoadFailures((n) => n + 1);
        throw err;
      }
    },
    retry: true,
    retryDelay: (attempt) => Math.min(6000, 1000 * 2 ** attempt),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const { beep, sfx } = useSound();

  const [ready, setReady] = useState(false);
  /* Progres loading asli per tonggak: aplikasi termuat 10,
     save diterima 55, jam server sinkron 75, save diterapkan
     90, siap 100. Bukan animasi waktu. */
  const [loadProgress, setLoadProgress] = useState(10);
  const [tab, setTabState] = useState<Tab>("mancing");
  /* Tab di belakang popup terakhir (home/panel bawah lima
     menu): tombol Kembali di popup Misi/Pengaturan pulang
     ke sini. Popup Peta/Koleksi tidak dicatat supaya Kembali
     tidak membuka popup lagi. */
  const lastMainTabRef = useRef<Tab>("mancing");
  const setTab = useCallback((next: Tab) => {
    if (next === "mancing" || next === "joran" || next === "item" ||
        next === "kru" || next === "talenta" ||
        next === "dermaga") {
      lastMainTabRef.current = next;
    }
    setTabState(next);
  }, []);
  const goBack = useCallback(() => {
    setTabState(lastMainTabRef.current);
  }, []);
  /* Deep-link subtab Dermaga (ikon Pasar di adegan langsung
     membuka subtab Pasar, bukan Dermaga dari atas). */
  const [dermagaSection, setDermagaSection] = useState<{
    section: "akuarium" | "pet" | "masak" | "pasar"; seq: number;
  }>({ section: "akuarium", seq: 0 });
  const openDermaga = useCallback((
    section: "akuarium" | "pet" | "masak" | "pasar",
  ) => {
    setDermagaSection((prev) => ({ section, seq: prev.seq + 1 }));
    setTab("dermaga");
  }, [setTab]);
  /* Mode beli tiap menu berdiri sendiri (koreksi Andrian
     2 Jan 2027): x100 di Crew hanya x100 di Crew, Talent
     tidak ikut berubah, dan sebaliknya. */
  const [crewBuyAmt, setCrewBuyAmt] = useState<BuyAmt>(1);
  const [talentBuyAmt, setTalentBuyAmt] = useState<BuyAmt>(1);
  const [waiting, setWaiting] = useState(false);
  const [casting, setCasting] = useState(false);
  /* Presentasi satu lemparan (Giliran E): tahap aktif untuk
     adegan + label tombol. Hasil ter-roll di awal lemparan
     supaya bayangan/suara/getar bisa mengisyaratkan rarity;
     hadiah tetap baru masuk engine di akhir jadwal. */
  const [castFx, setCastFx] = useState<CastFx | null>(null);
  const [castStageLabel, setCastStageLabel] = useState<string | null>(null);
  /* Bidik tahan-lepas (Giliran F): mulai tahan = penanda
     menyapu di adegan; lepas sesudah ambang = lemparan dinilai
     dari jarak penanda ke bayangan sasaran. Ketuk cepat =
     lemparan biasa tanpa bonus bidik. */
  const [aiming, setAiming] = useState(false);
  const [aimStartedAt, setAimStartedAt] = useState<number | null>(null);
  const aimStartRef = useRef<number | null>(null);
  const [bitePrompt, setBitePrompt] = useState(false);
  const biteGradeRef = useRef<BiteGrade>("lewat");
  const biteAttemptedRef = useRef(false);
  const castSeqRef = useRef(0);
  const castTimersRef = useRef<number[]>([]);
  const castSkipRef = useRef<(() => void) | null>(null);
  useEffect(() => () => {
    castTimersRef.current.forEach((t) => window.clearTimeout(t));
    castTimersRef.current = [];
  }, []);
  const [lastCatch, setLastCatch] = useState<CatchInfo | null>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [golden, setGolden] = useState(false);
  const [pendingReel, setPendingReel] = useState<PendingCatch | null>(null);
  const [pendingBoss, setPendingBoss] = useState<
    { zoneId: string; reward: number } | null>(null);
  const [practiceOpen, setPracticeOpen] = useState(false);
  /* Notifikasi ditumpuk maks 3 (88): tiap notifikasi punya
     timer + tombol tutup sendiri; hadiah tidak pernah hilang
     hanya karena notifikasinya hilang (hadiah masuk engine
     sebelum notifikasi dibuat). Popupnya transparan dan
     cepat hilang: durasi milidetik saja, muncul sekilas
     (600-900 ms sebanding panjang teks), lalu memudar
     keluar 0,2 detik (leaving) sebelum benar-benar dicabut. */
  const [notices, setNotices] = useState<
    { id: number; text: string; kind: NoticeKind; leaving?: boolean;
      sticky?: boolean }[]>([]);
  const noticeSeqRef = useRef(0);
  /* Indikator simpan (95): membedakan menyimpan / tersimpan /
     gagal + waktu terakhir berhasil. */
  const [saveStatus, setSaveStatus] = useState<
    "belum" | "menyimpan" | "tersimpan" | "gagal" | "konflik">("belum");
  /* Sesi basi (hotfix save): server menolak penulisan karena
     progres lebih baru tersimpan dari sesi lain. Selama true,
     sesi ini berhenti menyimpan dan otomatisasi berhenti; satu-
     satunya jalan keluar tombol "Muat ulang". */
  const [staleSession, setStaleSession] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  /* Presentasi Giliran 9: pengungkapan rarity tertinggi,
     koin terbang ke HUD, denyut ikon koin HUD. */
  const [reveal, setReveal] = useState<RevealInfo | null>(null);
  const [coinFxKey, setCoinFxKey] = useState(0);
  const [hudPulseKey, setHudPulseKey] = useState(0);
  const [offlineGain, setOfflineGain] = useState(0);
  /* Ringkasan offline (94): lama pergi, rincian koin, cap. */
  const [offlineSummary, setOfflineSummary] = useState<{
    gain: number; petGain: number; elapsedSec: number;
    capSec: number; ratePct: number;
  } | null>(null);
  /* Pengaman save: save rusak, ekspor/impor, cadangan server */
  const [corrupt, setCorrupt] = useState<{ raw: string; error: string } | null>(null);
  const [exportText, setExportText] = useState("");
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [backups, setBackups] = useState<BackupSlotInfo[] | undefined>(undefined);
  const [offlinePetGain, setOfflinePetGain] = useState(0);
  /* Jam sistem tersinkron server (Giliran H diperkeras):
     sesudah sinkron, waktu berjalan dari jangkar server +
     elapsed monotonik performance.now(), bukan jam perangkat.
     Memajukan/memundurkan jam perangkat di tengah sesi tidak
     mengubah kontrak mingguan, cap harian, harga pasar, antrean
     masak, atau timer pet. Bila server belum terjangkau,
     fallback jujur jam perangkat dan UI menyatakannya; jam
     efektif di save tetap high-water sehingga tidak mundur. */
  const [clockSynced, setClockSynced] = useState(false);
  const clockAnchorRef = useRef<ClockAnchor | null>(null);
  const systemNow = useCallback(
    () => anchoredNow(
      clockAnchorRef.current, performance.now(), Date.now()), []);
  const syncClock = useCallback(async (): Promise<number> => {
    try {
      const { nowMs } = await Promise.race([
        api.serverNow({}),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error("timeout")), 2500)),
      ]);
      clockAnchorRef.current = {
        serverMs: nowMs, perfMs: performance.now(),
      };
      setClockSynced(true);
    } catch {
      /* Tetap pakai jangkar terakhir / jam perangkat. */
    }
    return systemNow();
  }, [systemNow]);

  const initRef = useRef(false);
  const corruptRef = useRef<{ raw: string; error: string } | null>(null);
  corruptRef.current = corrupt;
  const pendingReelRef = useRef<PendingCatch | null>(null);
  pendingReelRef.current = pendingReel;
  const pendingBossRef = useRef<{ zoneId: string; reward: number } | null>(null);
  pendingBossRef.current = pendingBoss;
  const waitingRef = useRef(false);
  waitingRef.current = waiting;
  const practiceRef = useRef(false);
  practiceRef.current = practiceOpen;
  const timersRef = useRef<number[]>([]);
  /* Giliran 11: satu aksi reset/prestige/impor pada satu waktu,
     supaya klik dobel tidak menerapkan hasil basi dua kali. */
  const resetBusyRef = useRef(false);
  const lastRotatingBackupRef = useRef(Date.now());
  /* Revisi server yang menjadi dasar sesi ini. Naik hanya dari
     respons server sesudah penulisan berhasil. */
  const revisionRef = useRef(0);
  const staleSessionRef = useRef(false);
  /* Semua penulisan server (simpan utama, cadangan, reset) antre
     di satu rantai supaya sesi ini tidak menolak dirinya sendiri
     dan cadangan+penulisan utama satu aksi tidak disela autosave. */
  const writeChainRef = useRef<Promise<void>>(Promise.resolve());
  const savePendingRef = useRef(false);
  const saveDirtyRef = useRef(false);
  const enqueueWrite = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const run = writeChainRef.current.then(fn, fn);
    writeChainRef.current = run.then(
      () => undefined, () => undefined);
    return run;
  }, []);

  const update = useCallback((fn: (s: GameState) => GameState) => {
    gameStore.setState((prev) => (prev ? fn(prev) : prev));
  }, []);

  const dismissNotice = useCallback((id: number) => {
    /* Memudar keluar dulu (anim-notice-out 0,2 detik), baru
       dicabut dari daftar; ketuk tutup berulang tidak apa-apa. */
    setNotices((list) => list.map(
      (n) => (n.id === id ? { ...n, leaving: true } : n)));
    window.setTimeout(() => {
      setNotices((list) => list.filter((n) => n.id !== id));
    }, 200);
  }, []);

  /* Jenis notifikasi dibedakan tampilannya: mancing (teal
     + ikon ikan), upgrade (emas + panah naik), sistem
     (navy, bawaan). */
  const showNotice = useCallback((
    text: string, kind: NoticeKind = "sistem",
    opts?: { sticky?: boolean },
  ) => {
    noticeSeqRef.current += 1;
    const id = noticeSeqRef.current;
    const sticky = opts?.sticky === true;
    setNotices((list) => {
      /* Teks sama persis tidak ditumpuk dobel; yang lama
         diganti yang baru, maks 3 notifikasi sekilas tampil
         sekaligus. Popup sticky (rincian Blessing/mekanik
         zona) tidak pernah tergusur notifikasi lain dan
         tidak hilang otomatis: hanya tombol X yang
         menutupnya. Popup sticky baru menggantikan yang
         lama (satu popup rincian saja). */
      const withoutSame = list.filter((n) => n.text !== text);
      const keptSticky = sticky
        ? []
        : withoutSame.filter((n) => n.sticky);
      const fleeting = withoutSame.filter((n) => !n.sticky);
      return [...keptSticky, ...fleeting.slice(-2),
        { id, text, kind, sticky }];
    });
    if (sticky) return;
    /* Muncul sekilas saja, milidetik (permintaan Andrian:
       sekitar 1 detik pun masih terlalu lama): teks pendek
       600 ms, teks panjang maks 900 ms, lalu fade keluar. */
    const durationMs = Math.min(900, Math.max(600, 450 + text.length * 3));
    window.setTimeout(() => dismissNotice(id), durationMs);
  }, [dismissNotice]);

  const addFloater = useCallback((text: string, color = "#ffc93c") => {
    const id = Date.now() + Math.random();
    setFloaters((f) => [...f.slice(-5), { id, text, x: 58 + Math.random() * 16, color }]);
    window.setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1300);
  }, []);

  /* Koin terbang melengkung ke HUD lalu ikonnya berdenyut
     (58). Murni tampilan; koin asli sudah masuk engine. */
  const flyCoins = useCallback(() => {
    const s = getGameState();
    if (!s || s.fxReducedMotion) {
      setHudPulseKey((k) => k + 1);
      return;
    }
    setCoinFxKey(Date.now());
    window.setTimeout(() => setHudPulseKey((k) => k + 1), 780);
  }, []);

  /* Ambience air baru mulai sesudah interaksi pertama user
     (tidak pernah bunyi sendiri saat halaman dibuka). */
  useEffect(() => {
    const start = () => sfx.startAmbience();
    window.addEventListener("pointerdown", start, { once: true });
    return () => window.removeEventListener("pointerdown", start);
  }, [sfx]);

  /* Sesi basi: berhenti menyimpan, jangan diam-diam menggabungkan
     atau mengulang simpan dengan revisi baru. Modal konflik
     menampilkan tombol "Muat ulang". */
  const markStaleSession = useCallback(() => {
    staleSessionRef.current = true;
    setStaleSession(true);
    setSaveStatus("konflik");
  }, []);

  /* Autosave slot utama berbasis revisi. Save rusak tidak pernah
     ditimpa: selama layar pemulihan tampil, tidak ada penulisan
     ke slot utama. Versi internal hanya dipanggil di dalam
     antrean tulis (enqueueWrite). */
  const saveInternal = useCallback(async (
    stateOverride?: GameState,
  ): Promise<boolean> => {
    const s = stateOverride ?? getGameState();
    if (!s || corruptRef.current || staleSessionRef.current) return false;
    setSaveStatus("menyimpan");
    try {
      const result = await api.saveGame({
        /* Giliran I: lastSeen memakai jam server terjangkar.
           Jam perangkat yang dimajukan setahun dulu menulis
           lastSeen masa depan dan membekukan penghasilan
           offline sampai waktu asli menyusul; jam yang
           dimundurkan memberi offline dobel ber-cap. */
        state: serializeSave(s, systemNow()),
        baseRevision: revisionRef.current,
      });
      if (result.ok) {
        revisionRef.current = result.revision;
        setSaveStatus("tersimpan");
        const at = result.updatedAt ? Date.parse(result.updatedAt) : NaN;
        setLastSavedAt(Number.isFinite(at) ? at : Date.now());
        return true;
      }
      if (result.conflict) markStaleSession();
      else setSaveStatus("gagal");
      return false;
    } catch {
      setSaveStatus("gagal");
      return false;
    }
  }, [markStaleSession, systemNow]);

  const save = useCallback(() => {
    if (corruptRef.current || staleSessionRef.current) return;
    if (savePendingRef.current) {
      /* Sudah ada simpan antre/berjalan: cukup tandai kotor,
         state terbaru disimpan sekali sesudahnya. */
      saveDirtyRef.current = true;
      return;
    }
    savePendingRef.current = true;
    void enqueueWrite(async () => {
      try {
        await saveInternal();
        while (saveDirtyRef.current && !staleSessionRef.current) {
          saveDirtyRef.current = false;
          await saveInternal();
        }
      } finally {
        savePendingRef.current = false;
        saveDirtyRef.current = false;
      }
    });
  }, [enqueueWrite, saveInternal]);

  const scheduleSave = useCallback((delayMs = 50) => {
    window.setTimeout(save, delayMs);
  }, [save]);

  /* ---------- Cadangan per kelas ----------
     Slot 2 cadangan lama, tidak pernah ditimpa. Slot 3-5 bergilir
     (berkala/prestige/Pelayaran/auto-prestige/migrasi/pengaman
     sebelum pulihkan) hanya berputar di kelasnya. Slot 6
     karantina save rusak. Slot 7-9 terlindungi sebelum
     reset/impor: hanya reset/impor berikutnya yang berputar di
     sana, jadi bermain sesudah reset dan auto-prestige berulang
     tidak pernah menggusurnya. Server ikut menolak tulisan
     silang kelas dan tulisan dari sesi basi. */
  const refreshBackups = useCallback(async (): Promise<BackupSlotInfo[]> => {
    try {
      const { slots } = await api.listBackupSlots({});
      const infos = await Promise.all(slots.map(async (info) => {
        let stateText: string | null = null;
        let summary: GameState | null = null;
        if (info.updatedAt) {
          const loaded = await api.loadBackupSlot({ slot: info.slot })
            .catch(() => null);
          stateText = loaded?.state ?? null;
          if (stateText) {
            const parsed = parseSaveText(stateText);
            summary = parsed.ok ? parsed.state : null;
          }
        }
        return {
          slot: info.slot, kind: info.kind, reason: info.reason,
          revision: info.revision,
          /* Slot kosong berlabel kelasnya saja, bukan alasan
             cadangan yang sudah tidak ada. */
          label: info.updatedAt
            ? backupLabel(info.slot, info.kind, info.reason)
            : info.kind === "legacy" ? "Legacy backup"
            : info.kind === "manual" ? "Backup Slot"
            : info.kind === "quarantine" ? "Corrupt save quarantine"
            : info.kind === "protected"
              ? `Protected backup ${info.slot - PROTECTED_SLOTS[0] + 1}`
              : `Rotating backup ${info.slot - ROTATING_SLOTS[0] + 1}`,
          updatedAt: info.updatedAt, stateText, summary,
        };
      }));
      setBackups(infos);
      return infos;
    } catch {
      setBackups([]);
      return [];
    }
  }, []);

  /* Tulis satu cadangan ke kelasnya. Hanya dipanggil di dalam
     antrean tulis. Slot kosong di kelas itu dipakai dulu,
     sesudah itu slot paling lama di kelas yang sama. */
  const writeBackupInternal = useCallback(async (
    kind: BackupKind, reason: BackupReason, text: string,
  ): Promise<boolean> => {
    if (staleSessionRef.current) return false;
    try {
      const { slots } = await api.listBackupSlots({});
      const candidates = slots.filter((x) => x.kind === kind);
      const empty = candidates.find((x) => !x.updatedAt);
      const oldest = [...candidates].sort((a, b) =>
        String(a.updatedAt ?? "").localeCompare(String(b.updatedAt ?? "")))[0];
      const slot = empty?.slot ?? oldest?.slot;
      if (slot === undefined) return false;
      const result = await api.saveBackupSlot({
        slot, state: text, baseRevision: revisionRef.current, kind, reason,
      });
      if (result.ok) {
        revisionRef.current = result.revision;
        if (kind === "rotating") lastRotatingBackupRef.current = Date.now();
        void refreshBackups();
        return true;
      }
      if (result.conflict) markStaleSession();
      return false;
    } catch {
      return false;
    }
  }, [markStaleSession, refreshBackups]);

  /* Cadangkan state berjalan ke kelas yang diminta. Teks ditangkap
     sinkron supaya aksi berikutnya tidak ikut tercadangkan.
     Versi internal hanya di dalam antrean tulis. */
  const backupCurrentInternal = useCallback(async (
    kind: BackupKind, reason: BackupReason,
  ): Promise<boolean> => {
    const s = getGameState();
    if (!s) return false;
    return writeBackupInternal(kind, reason, serializeSave(s, systemNow()));
  }, [writeBackupInternal, systemNow]);

  const backupCurrent = useCallback((
    kind: BackupKind, reason: BackupReason,
  ): Promise<boolean> =>
    enqueueWrite(() => backupCurrentInternal(kind, reason)),
  [backupCurrentInternal, enqueueWrite]);

  /* ---------- Muat save + migrasi + offline ---------- */
  useEffect(() => {
    if (!load.data || initRef.current) return;
    initRef.current = true;
    setLoadProgress(55);
    void (async () => {
    try {
    /* Beri browser satu frame buat menggambar tiap tonggak
       persentase sebelum kerja berikutnya; tanpa jeda ini
       tonggak-tonggak menumpuk dalam satu tugas panjang dan
       loading screen terlihat nge-lag/membeku di HP. Batas
       waktu menjaga tab latar (rAF berhenti) tidak menggantung. */
    const nextFrame = () => new Promise<void>((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      requestAnimationFrame(() => requestAnimationFrame(finish));
      window.setTimeout(finish, 120);
    });
    await nextFrame();
    const nowMs = await syncClock();
    setLoadProgress(75);
    await nextFrame();
    revisionRef.current = load.data.revision;
    lastRotatingBackupRef.current = Date.now();
    /* Save utama kosong/null (mis. setelah reset) = mulai fresh.
       Cadangan server tidak pernah dipulihkan otomatis; pemulihan
       hanya lewat pilihan manual pemain. */
    let s = freshState(nowMs);
    let migratedFromText: string | null = null;
    if (load.data.state) {
      const parsed = parseSaveText(load.data.state);
      if (!parsed.ok) {
        /* Save rusak: jangan diganti state baru dan jangan ditimpa.
           Salinan lokal di browser; slot utama + cadangan lama utuh
           sampai pemain memilih sendiri di layar pemulihan. */
        try {
          window.localStorage.setItem("memancing-save-rusak-cadangan", load.data.state);
        } catch { /* abaikan */ }
        setCorrupt({ raw: load.data.state, error: parsed.error });
        void refreshBackups();
        return;
      }
      s = parsed.state;
      if (parsed.migrated) migratedFromText = load.data.state;
    }
    const offline = applyOffline(s, nowMs);
    s = advanceClock(offline.state, nowMs);
    gameStore.setState(s);
    setLoadProgress(90);
    await nextFrame();
    setLoadProgress(100);
    /* Tahan 100% sebentar supaya garis persentase selesai
       bergerak mulus dan frame terakhir loading tergambar
       sebelum adegan game yang berat dipasang; transisinya
       langsung game tampil, tanpa layar hitam di antaranya. */
    await new Promise<void>((resolve) => window.setTimeout(resolve, 320));
    setReady(true);
    if (load.data.updatedAt) {
      const at = Date.parse(load.data.updatedAt);
      if (Number.isFinite(at)) {
        setLastSavedAt(at);
        setSaveStatus("tersimpan");
      }
    }
    /* Box freezer: ! tampil dari isi box tersimpan (termasuk
       tumpukan login sebelumnya yang belum dibuka), uangnya
       belum masuk dompet sampai box dipencet. */
    if (s.offlineBox) {
      setOfflineGain(s.offlineBox.coins);
      setOfflinePetGain(s.offlineBox.petGain);
      setOfflineSummary({
        gain: s.offlineBox.coins,
        petGain: s.offlineBox.petGain,
        elapsedSec: s.offlineBox.elapsedSec,
        capSec: s.offlineBox.capSec,
        ratePct: s.offlineBox.ratePct,
      });
    }
    if (migratedFromText) {
      /* Simpan save lama apa adanya ke slot bergilir sebelum slot
         utama ditulis ulang format baru, lalu simpan hasil migrasi
         (sekalian mengunci lastSeen supaya offline tidak dobel). */
      const original = migratedFromText;
      void enqueueWrite(async () => {
        await writeBackupInternal("rotating", "migrasi", original);
        await saveInternal();
      });
    } else if (offline.gain > 0) {
      save();
    }
    } catch {
      /* Kejutan saat menerapkan save tidak boleh menggantung
         loading selamanya: save mentah utuh masuk layar
         pemulihan (tidak ditimpa), tanpa save coba muat lagi. */
      if (load.data.state) {
        try {
          window.localStorage.setItem(
            "memancing-save-rusak-cadangan", load.data.state);
        } catch { /* abaikan */ }
        setCorrupt({
          raw: load.data.state,
          error: "The save was read but could not be applied.",
        });
        void refreshBackups();
      } else {
        initRef.current = false;
        setLoadFailures((n) => n + 1);
        window.setTimeout(() => void load.refetch(), 1500);
      }
    }
    })();
  }, [load, load.data, refreshBackups, save, syncClock, enqueueWrite,
    saveInternal, writeBackupInternal]);

  /* Jaringan kembali / aplikasi dibuka lagi saat masih
     loading: langsung coba muat, tidak menunggu jeda retry. */
  useEffect(() => {
    if (ready || load.data) return;
    const retryNow = () => { void load.refetch(); };
    const onVisible = () => {
      if (document.visibilityState === "visible") retryNow();
    };
    window.addEventListener("online", retryNow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", retryNow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready, load]);

  /* Muat ulang sesudah konflik: ambil state + revisi server
     terbaru, buang progres lokal sesi basi, lalu sesi ini boleh
     menyimpan lagi dari revisi terbaru. Tidak ada penggabungan. */
  const reloadLatest = useCallback(async () => {
    try {
      const latest = await api.loadGame({});
      const nowMs = await syncClock();
      revisionRef.current = latest.revision;
      setPendingReel(null);
      pendingReelRef.current = null;
      setPendingBoss(null);
      pendingBossRef.current = null;
      setPracticeOpen(false);
      setGolden(false);
      goldenRef.current = false;
      setLastCatch(null);
      setReveal(null);
      setPendingImport(null);
      if (!latest.state) {
        corruptRef.current = null;
        setCorrupt(null);
        gameStore.setState(freshState(nowMs));
        setReady(true);
        staleSessionRef.current = false;
        setStaleSession(false);
        setSaveStatus("belum");
        showNotice("Latest save loaded. Happy fishing again!");
        return;
      }
      const parsed = parseSaveText(latest.state);
      if (!parsed.ok) {
        try {
          window.localStorage.setItem(
            "memancing-save-rusak-cadangan", latest.state);
        } catch { /* abaikan */ }
        setCorrupt({ raw: latest.state, error: parsed.error });
        staleSessionRef.current = false;
        setStaleSession(false);
        void refreshBackups();
        return;
      }
      corruptRef.current = null;
      setCorrupt(null);
      const offline = applyOffline(parsed.state, nowMs);
      const next = advanceClock(offline.state, nowMs);
      gameStore.setState(next);
      setReady(true);
      staleSessionRef.current = false;
      setStaleSession(false);
      if (latest.updatedAt) {
        const at = Date.parse(latest.updatedAt);
        if (Number.isFinite(at)) setLastSavedAt(at);
      }
      setSaveStatus("tersimpan");
      if (next.offlineBox) {
        setOfflineGain(next.offlineBox.coins);
        setOfflinePetGain(next.offlineBox.petGain);
        setOfflineSummary({
          gain: next.offlineBox.coins,
          petGain: next.offlineBox.petGain,
          elapsedSec: next.offlineBox.elapsedSec,
          capSec: next.offlineBox.capSec,
          ratePct: next.offlineBox.ratePct,
        });
      } else {
        setOfflineGain(0);
        setOfflinePetGain(0);
        setOfflineSummary(null);
      }
      showNotice("Latest progress from another session loaded. Happy fishing again!");
      if (parsed.migrated || offline.gain > 0) save();
      void refreshBackups();
    } catch {
      showNotice("Failed to load the latest progress. Check your connection, then tap Reload again.");
    }
  }, [refreshBackups, save, showNotice, syncClock]);

  /* Ambil daftar cadangan saat popup Pengaturan dibuka. */
  useEffect(() => {
    if (tab !== "pengaturan" || backups !== undefined) return;
    void refreshBackups();
  }, [tab, backups, refreshBackups]);

  /* Tick penghasilan otomatis sesuai waktu nyata (engine/actions
     applyTick). Hanya coins/runEarned/lifetimeEarned yang berubah,
     jadi hanya komponen penampil koin yang render ulang.
     V6: interval 100 -> 200 ms; penghasilan berbasis dt nyata
     (tickGain linear terhadap dt) jadi angka tidak berubah,
     render ulang jam/koin turun dari 10x ke 5x per detik. */
  const lastTickRef = useRef(0);
  useEffect(() => {
    if (!ready) return;
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      /* Elapsed monotonik: lompatan jam perangkat tidak memberi
         tick raksasa; jam efektif memakai jam tersinkron. */
      const perf = performance.now();
      if (staleSessionRef.current) {
        lastTickRef.current = perf;
        return;
      }
      const dt = Math.max(0, (perf - lastTickRef.current) / 1000);
      lastTickRef.current = perf;
      if (dt <= 0) return;
      const now = systemNow();
      update((prev) => advanceClock(applyTick(prev, dt), now));
    }, 200);
    const syncId = window.setInterval(() => void syncClock(), 5 * 60 * 1000);
    return () => {
      window.clearInterval(id);
      window.clearInterval(syncId);
    };
  }, [ready, syncClock, systemNow, update]);

  /* Autosave + cadangan bergilir berkala tiap 30 menit bermain. */
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(save, 4000);
    const backupId = window.setInterval(() => {
      if (Date.now() - lastRotatingBackupRef.current >= ROTATING_BACKUP_INTERVAL_MS) {
        void backupCurrent("rotating", "berkala");
      }
    }, 60000);
    const onVis = () => { if (document.visibilityState === "hidden") save(); };
    document.addEventListener("visibilitychange", onVis);
    /* Giliran I: jaringan putus saat menyimpan tidak menunggu
       interval 4 detik berikutnya sesudah tersambung lagi, dan
       pagehide (tab ditutup/OS membunuh halaman) mencoba simpan
       terakhir. Keduanya lewat antrean tulis + revisi yang sama,
       jadi tidak bisa menggandakan atau menimpa sesi lain. */
    const onOnline = () => save();
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onOnline);
    return () => {
      window.clearInterval(id);
      window.clearInterval(backupId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onOnline);
    };
  }, [ready, save, backupCurrent]);

  /* Ikan emas muncul berkala. Pet aktif berpeluang mengambilkannya
     sesudah 2,5 detik (pemain tetap bisa klik sendiri lebih dulu). */
  const goldenRef = useRef(false);
  goldenRef.current = golden;
  const goldenAppearanceRef = useRef(0);
  /* Giliran 11: penjadwal kemunculan berikutnya harus bisa
     dipanggil dari klik manual juga. Sebelumnya hanya jalur
     pet/hilang-sendiri yang menjadwalkan ulang, jadi sesudah
     pemain mengklik Ikan Emas sendiri ia tidak pernah muncul
     lagi sampai reload. */
  const goldenScheduleRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const schedule = () => {
      const s = getGameState();
      const factor = s ? goldenIntervalFactor(s) : 1;
      const t = window.setTimeout(() => {
        if (!alive || staleSessionRef.current) return;
        const appearance = Date.now() + Math.random();
        goldenAppearanceRef.current = appearance;
        setGolden(true);
        const cur = getGameState();
        const petHelp = window.setTimeout(() => {
          if (!alive || staleSessionRef.current || !goldenRef.current ||
              goldenAppearanceRef.current !== appearance) return;
          const state = getGameState();
          if (!state || Math.random() >= petGoldenChance(state)) return;
          const result = catchGolden(state);
          goldenRef.current = false;
          goldenAppearanceRef.current = 0;
          setGolden(false);
          gameStore.setState(recordPetGoldenHelp(result.state));
          addFloater(`+${fmt(result.bonus, state.notation)}`, "#ffd700");
          showNotice(`Your pet fetched a Golden Fish! Bonus ${fmt(result.bonus, state.notation)} coins.`, "mancing");
          scheduleSave();
          schedule();
        }, 2500);
        timersRef.current.push(petHelp);
        const hide = window.setTimeout(() => {
          if (alive && goldenRef.current &&
              goldenAppearanceRef.current === appearance) {
            setGolden(false); schedule();
          }
        }, cur ? goldenVisibleMs(cur) : 9000);
        timersRef.current.push(hide);
      }, (GOLDEN_INTERVAL_MIN_MS + Math.random() * GOLDEN_INTERVAL_SPREAD_MS) * factor);
      timersRef.current.push(t);
    };
    goldenScheduleRef.current = schedule;
    schedule();
    return () => {
      alive = false;
      goldenScheduleRef.current = null;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [ready, addFloater, scheduleSave, showNotice]);

  /* ---------- Mancing + minigame ---------- */

  const showCatchCard = useCallback((
    data: PendingCatch, value: number, outcomeLabel?: string,
    silent = false, isRecord = false, stored = false,
  ) => {
    const notation = getGameState()?.notation ?? "suffix";
    setLastCatch({
      key: Date.now(), fishId: data.fishId, name: data.name, color: data.color, shape: data.shape,
      rarityId: data.rarityId, value, crit: data.crit, isNew: data.isNew,
      outcomeLabel: stored
        ? `${outcomeLabel ? `${outcomeLabel} • ` : ""}IN BACKPACK`
        : outcomeLabel,
      mutationId: data.mutationId,
      weightKg: data.weightKg, lengthCm: data.lengthCm, isRecord,
      mechanicLabel: data.mechanicLabel, stored,
    });
    addFloater(stored ? "Backpack +1" : `+${fmt(value, notation)}`,
      data.mutationId ? "#ffd700" : data.crit ? "#ff5d8f" : "#ffc93c");
    if (!silent) {
      const idx = rarityIndex(data.rarityId);
      sfx.splash(idx >= 3 || data.weightKg >= 8);
      sfx.catchJingle(idx, data.crit);
      if (!stored && value > 0) flyCoins();
      /* Pengungkapan dramatis hanya rarity tertinggi
         (Secret/Divine/Lost) dan hanya tangkapan manual:
         auto-cast tidak pernah memunculkannya. Bisa diketuk
         tutup, hilang sendiri, tombol lempar tetap bebas.
         Menang minigame Forgotten SELALU memunculkan popup
         ikan Forgotten-nya, apa pun rarity dasar ikannya —
         Chrono Leviathan + Solaris Sovereign rarity-nya
         Mythic (di bawah ambang rarity tertinggi), jadi
         tanpa jalur ini kemenangan Misi II/III tidak ada
         popup besarnya sama sekali. Popup Forgotten tampil
         lebih lama (momen puncak misi) sebelum hilang
         sendiri; ketuk tetap menutupnya kapan pun. */
      if (idx >= 5 || data.forgottenQuestId) {
        const key = Date.now();
        setReveal({
          key, fishId: data.fishId, name: data.name, color: data.color,
          shape: data.shape, rarityId: data.rarityId,
          mutationId: data.mutationId, value,
          weightKg: data.weightKg, lengthCm: data.lengthCm,
          forgottenQuestId: data.forgottenQuestId ?? null,
        });
        sfx.reveal();
        window.setTimeout(
          () => setReveal((r) => (r && r.key === key ? null : r)),
          data.forgottenQuestId ? 4500 : 2800);
      }
    }
    window.setTimeout(
      () => setLastCatch((c) => (c && Date.now() - c.key >= 1300 ? null : c)),
      1300,
    );
  }, [addFloater, flyCoins, sfx]);

  /* Getar hanya bila sakelar Getar nyala (Pengaturan);
     suara punya mute sendiri di useSound. */
  const vibrateCast = useCallback((pattern: number[]) => {
    if (!getGameState()?.fxVibrate) return;
    try { navigator.vibrate?.(pattern); } catch { /* getar opsional */ }
  }, []);

  /* Batalkan urutan lemparan yang sedang berjalan dengan
     aman: timer dibersihkan, nomor urut dinaikkan supaya
     timer lama yang terlanjur jalan tidak memberi hadiah,
     dan lemparan yang batal tidak dihitung (casts baru naik
     saat hadiah masuk). Dipakai pindah zona/prestige/reset/
     impor supaya ikan dari keadaan lama tidak masuk ke
     keadaan baru. */
  const cancelCastSequence = useCallback(() => {
    castSeqRef.current += 1;
    castTimersRef.current.forEach((t) => window.clearTimeout(t));
    castTimersRef.current = [];
    castSkipRef.current = null;
    waitingRef.current = false;
    setWaiting(false);
    setCasting(false);
    setCastFx(null);
    setCastStageLabel(null);
    aimStartRef.current = null;
    setAiming(false);
    setAimStartedAt(null);
    setBitePrompt(false);
  }, []);

  /* Ketukan saat drama ikan besar = lewati langsung ke
     minigame. Ketukan lain saat menunggu diabaikan penjaga
     waiting, jadi ketukan cepat beruntun tidak menggandakan
     hasil dan tidak mempercepat lemparan ikan biasa. */
  const cast = useCallback((aimGrade: AimGrade = "biasa") => {
    if (waitingRef.current) {
      castSkipRef.current?.();
      return;
    }
    const s = getGameState();
    if (!s || pendingReelRef.current ||
        pendingBossRef.current || practiceRef.current) return;
    /* Roll di awal: bayangan/suara/getar mengisyaratkan ikan
       yang sama dengan yang akhirnya diberikan. Nilai memakai
       keadaan saat ketukan, seperti umpan yang sudah terlempar. */
    const armedQuest = s.secret.forgotten.baitQuestId
      ? forgottenQuestById(s.secret.forgotten.baitQuestId) : undefined;
    if (armedQuest && armedQuest.zoneId !== s.zoneId) {
      showNotice(
        `${armedQuest.baitName} is armed but only works in ` +
        `${armedQuest.zoneName}. This cast does not use it.`, "mancing");
    }
    const data = rollCatch(s, Math.random);
    const rarityIdx = rarityIndex(data.rarityId);
    const reduced = s.fxReducedMotion ||
      (typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    /* Siklus lemparan: castMs umpan (ketuk biasa) x faktor bidik
       x luncuran terbimbing umpan (Kilat hanya bila bidik
       dekat/tepat; spam ketuk tidak pernah memicunya). */
    const plan: CastPlan = castPlan(
      castMs(s) * aimCastFactorFor(aimGrade) *
        baitGuidedCastFactorFor(s.baitId, aimGrade), rarityIdx, {
      reducedMotion: reduced, quality: s.fxQuality,
    });
    const seq = castSeqRef.current + 1;
    castSeqRef.current = seq;
    waitingRef.current = true;
    setWaiting(true);
    setCasting(true);
    setLastCatch(null);
    setReveal(null);
    const fxBase: Omit<CastFx, "stage"> = {
      seq, rarityIdx, color: data.color, shape: data.shape,
      mutationId: data.mutationId, shadowScale: plan.shadowScale,
      approachTravel: plan.approachTravel,
      approachMs: Math.max(120, plan.biteAtMs - plan.approachAtMs),
    };
    let finished = false;
    const finish = () => {
      if (finished || castSeqRef.current !== seq) return;
      finished = true;
      castTimersRef.current.forEach((t) => window.clearTimeout(t));
      castTimersRef.current = [];
      castSkipRef.current = null;
      waitingRef.current = false;
      setWaiting(false);
      setCasting(false);
      setCastFx(null);
      setCastStageLabel(null);
      const cur = getGameState();
      if (!cur) return;
      setBitePrompt(false);
      /* Keahlian lemparan ini: bidik dari tahan-lepas, sambaran
         dari ketukan jendela (atau "lewat" bila tidak mengetuk).
         Pengali masuk nilai sebelum minigame/hadiah; rentetan
         dicatat saat hasil akhir diketahui. */
      const skilled = applyCastSkill(
        data, aimGrade, biteGradeRef.current, cur.perfectStreak);
      if (isBigFish(skilled)) {
        /* Ikan besar (Epik ke atas): minigame masuk sesudah
           sambaran+menarik, fisika/pola/reward tidak berubah. */
        pendingReelRef.current = skilled;
        setPendingReel(skilled);
      } else {
        const record = catchRecordInfo(cur, skilled);
        const before = cur.systems.stats.stored;
        const awarded = awardCatch(
          cur, skilled, skilled.value, false, "manual", systemNow());
        const next = recordCastSkill(
          awarded, aimGrade, biteGradeRef.current, true);
        gameStore.setState(next);
        showCatchCard(skilled, skilled.value, skilled.skillLabel ?? undefined,
          false,
          record.isWeightRecord && !record.isFirstRecord,
          next.systems.stats.stored > before);
        if (skilled.skillLabel) scheduleSave(60);
      }
    };
    const startedAt = Date.now();
    biteGradeRef.current = "lewat";
    biteAttemptedRef.current = false;
    /* Ketukan saat menunggu: ketukan pertama sejak tahap
       mendekat adalah percobaan jendela sambaran (dinilai dari
       selisih ke momen menyambar); sesudah itu ketukan hanya
       melewati drama ikan besar seperti sebelumnya. Ketukan
       sebelum mendekat diabaikan, jadi spam ketuk tidak bisa
       memanen sambaran sempurna dan tidak menggandakan hasil. */
    castSkipRef.current = () => {
      const elapsed = Date.now() - startedAt;
      if (!biteAttemptedRef.current && elapsed >= plan.approachAtMs) {
        biteAttemptedRef.current = true;
        biteGradeRef.current = biteGradeFor(
          elapsed - plan.biteAtMs, s.baitId, reduced);
        setBitePrompt(false);
        if (biteGradeRef.current === "sempurna") {
          sfx.bite(3, 1175);
          vibrateCast([30, 40, 60]);
          showNotice("Perfect bite! Your streak rises if the fish lands.", "mancing");
        } else if (biteGradeRef.current === "bagus") {
          showNotice("Good bite. The perfect streak breaks, but you still get the fish.", "mancing");
        } else {
          showNotice("The bite missed the window. You still get the fish as usual, streak broken.", "mancing");
        }
        if (elapsed < plan.biteAtMs) return;
      }
      if (plan.skipFromMs === null) return;
      if (elapsed < plan.skipFromMs) return;
      finish();
    };
    const onStage = (stage: CastStageId) => {
      if (castSeqRef.current !== seq || finished) return;
      setCastFx({ ...fxBase, stage });
      if (stage === "mendekat") setBitePrompt(true);
      setCastStageLabel(
        stage === "mendekat"
          ? "Get ready… tap exactly when the ring fits the bobber!"
          : stage === "menyambar" && rarityIdx >= 2
          ? "A big fish is biting! Tap now for a perfect bite"
          : stage === "menarik" && rarityIdx >= 2
            ? "Reeling in a big fish… tap to reel right away"
            : CAST_STAGE_LABEL[stage]);
      if (stage === "lempar") sfx.cast();
      else if (stage === "mendarat") {
        setCasting(false);
        sfx.splash(false);
      } else if (stage === "mendekat") {
        for (let i = 0; i < plan.nibbleCount; i++) {
          castTimersRef.current.push(window.setTimeout(
            () => { if (castSeqRef.current === seq) sfx.nibble(rarityIdx); },
            i * 170));
        }
        if (rarityIdx >= 1) vibrateCast([12]);
      } else if (stage === "menyambar") {
        sfx.bite(rarityIdx, plan.bitePitchHz);
        vibrateCast(plan.biteVibrate);
      } else if (stage === "menarik" && rarityIdx < 2) {
        sfx.reelIn(rarityIdx);
      } else if (stage === "naik") {
        vibrateCast(rarityIdx >= 1 ? [20, 40, 20] : [14]);
      }
    };
    for (const stage of plan.stages) {
      if (stage.atMs <= 0) onStage(stage.id);
      else {
        castTimersRef.current.push(window.setTimeout(
          () => onStage(stage.id), stage.atMs));
      }
    }
    castTimersRef.current.push(
      window.setTimeout(finish, plan.totalLockMs));
  }, [scheduleSave, sfx, showCatchCard, showNotice, systemNow, vibrateCast]);

  /* Mulai tahan tombol lempar: penanda bidik menyapu. Bila
     sedang menunggu sambaran, tekanan ini adalah ketukan
     jendela sambaran (bukan bidik). */
  const aimStart = useCallback(() => {
    if (waitingRef.current) {
      cast();
      return;
    }
    const s = getGameState();
    if (!s || pendingReelRef.current ||
        pendingBossRef.current || practiceRef.current) return;
    if (aimStartRef.current !== null) return;
    aimStartRef.current = performance.now();
    setAimStartedAt(aimStartRef.current);
    setAiming(true);
  }, [cast]);

  /* Lepas tombol: tahan singkat = ketuk biasa; tahan melewati
     ambang = lemparan terbidik dinilai dari jarak penanda ke
     bayangan sasaran pada momen lepas (fungsi gerak yang sama
     dengan yang digambar adegan). */
  const aimRelease = useCallback(() => {
    const started = aimStartRef.current;
    if (started === null) return;
    aimStartRef.current = null;
    setAiming(false);
    setAimStartedAt(null);
    const s = getGameState();
    if (!s) return;
    const heldMs = performance.now() - started;
    if (heldMs < GF.aim.holdThresholdMs) {
      cast("biasa");
      return;
    }
    const reduced = s.fxReducedMotion ||
      (typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const marker = aimMarkerXPct(heldMs, s.baitId, reduced);
    const target = aimTargetXPct(performance.now(), s.baitId, reduced);
    const grade = aimGradeFor(marker - target, s.baitId, reduced);
    const luncuran = s.baitId === "kilat" && grade !== "meleset"
      ? " Flash Glide active: the cast cycle is far shorter." : "";
    if (grade === "tepat") {
      showNotice(`Perfect aim! The bait landed right in front of the fish shadow.${luncuran}`, "mancing");
      vibrateCast([25, 35, 25]);
    } else if (grade === "dekat") {
      showNotice(`Near aim. A small bonus applies to this cast.${luncuran}`, "mancing");
    } else {
      showNotice("Aim missed the shadow. The cast stays normal, no penalty.", "mancing");
    }
    cast(grade);
  }, [cast, showNotice, vibrateCast]);

  const aimCancel = useCallback(() => {
    aimStartRef.current = null;
    setAiming(false);
    setAimStartedAt(null);
  }, []);

  const setBaitAction = useCallback((baitId: BaitId) => {
    const s = getGameState();
    if (!s || s.baitId === baitId) return;
    gameStore.setState(setBait(s, baitId));
    scheduleSave();
  }, [scheduleSave]);

  const resolveReel = useCallback((
    outcome: ReelOutcome, durationSec: number, perfect = false,
  ) => {
    const data = pendingReelRef.current;
    const s = getGameState();
    if (!data || !s) return;
    pendingReelRef.current = null;
    setPendingReel(null);
    const notation = s.notation;
    const dur = durationSec.toFixed(1);
    const result = resolveReelCatch(s, data, outcome, {
      perfect, source: "manual", nowMs: systemNow(),
    });
    const record = catchRecordInfo(s, result.data);
    gameStore.setState(recordCastSkill(
      result.state, data.aimGrade ?? "biasa",
      data.biteGrade ?? "lewat",
      outcome === "win" || (!data.forgottenQuestId && outcome !== "fail")));
    if (data.forgottenQuestId && outcome !== "win") {
      const quest = forgottenQuestById(data.forgottenQuestId);
      sfx.fail();
      vibrateCast([60, 60, 30]);
      setLastCatch({
        key: Date.now(), fishId: data.fishId, name: data.name, color: data.color, shape: data.shape,
        rarityId: data.rarityId, value: 0, crit: false, isNew: false,
        outcomeLabel: "ESCAPED… bait destroyed", mutationId: null,
        weightKg: data.weightKg, lengthCm: data.lengthCm, isRecord: false,
        mechanicLabel: null, stored: false,
      });
      window.setTimeout(
        () => setLastCatch((c) => (c && Date.now() - c.key >= 1600 ? null : c)),
        1600,
      );
      showNotice(
        `${data.name} escaped. The ${quest?.baitName ?? "special bait"} ` +
        `is destroyed and ${quest?.title ?? "the quest"} resets to zero.`,
        "mancing");
    } else if (outcome === "fail") {
      sfx.fail();
      vibrateCast([60, 60, 30]);
      setLastCatch({
        key: Date.now(), fishId: data.fishId, name: data.name, color: data.color, shape: data.shape,
        rarityId: data.rarityId, value: result.value, crit: false, isNew: false,
        outcomeLabel: "ESCAPED… scales ×0.30", mutationId: null,
        weightKg: data.weightKg, lengthCm: data.lengthCm, isRecord: false,
        mechanicLabel: null, stored: false,
      });
      addFloater(`+${fmt(result.value, notation)}`, "#a8cfd6");
      window.setTimeout(
        () => setLastCatch((c) => (c && Date.now() - c.key >= 1300 ? null : c)),
        1300,
      );
      showNotice(`${data.name} escaped after ${dur} seconds. Its scales sold for ${fmt(result.value, notation)} coins, no worries.`, "mancing");
    } else {
      vibrateCast(outcome === "win" ? [25, 45, 25, 45, 60] : [20]);
      const multText = (result.value / data.value).toFixed(2);
      showCatchCard(
        result.data, result.value,
        [
          result.perfect
            ? `PERFECT ×${multText}`
            : outcome === "win" ? `REEL WIN ×${multText}` : `SKIPPED ×${multText}`,
          data.skillLabel,
        ].filter(Boolean).join(" • "),
        false,
        record.isWeightRecord && !record.isFirstRecord,
        result.stored,
      );
      showNotice(data.forgottenQuestId
        ? `${result.data.name} caught! Forgotten quest complete — ` +
          `the fish is in your backpack, ready to surrender to the next NPC.`
        : result.stored
        ? `${result.data.name} went into the backpack (base value ${fmt(result.value, notation)} coins given up). Display, cook, or sell it at the Dock.`
        : result.perfect
        ? `Perfect catch in ${dur} seconds! ${result.data.name} +${fmt(result.value, notation)} coins (×${multText}).`
        : outcome === "win"
          ? `Reel win in ${dur} seconds! ${data.name} +${fmt(result.value, notation)} coins (×${multText}).`
          : `${data.name} caught without a fight: +${fmt(result.value, notation)} coins (×${multText}).`, "mancing");
    }
    scheduleSave(60);
  }, [addFloater, scheduleSave, sfx, showCatchCard, showNotice, systemNow,
    vibrateCast]);

  const claimForgottenBaitAction = useCallback((questId: string) => {
    const s = getGameState();
    if (!s) return;
    const result = claimForgottenBait(s, questId);
    if (result.ok) {
      gameStore.setState(result.state);
      scheduleSave(60);
    }
    showNotice(result.message, "sistem");
  }, [scheduleSave, showNotice]);

  /* ---------- Aksi ekonomi ---------- */

  const buyGeneratorAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = buyGenerator(s, id, crewBuyAmt);
    if (!result.afford) {
      beep(180, 0.15, 0, "square");
      showNotice((s.generators[id] ?? 0) >= LEVEL_CAP
        ? `${result.name} is already MAX (${LEVEL_CAP}).`
        : `You need ${fmt(result.cost - s.coins, s.notation)} more coins for ${result.name}.`, "upgrade");
      return;
    }
    gameStore.setState(result.state);
    beep(880, 0.1, 0, "triangle");
    beep(1175, 0.14, 0.07, "triangle");
    showNotice(`${result.name} +${result.amount} joined!`, "upgrade");
    scheduleSave();
  }, [beep, crewBuyAmt, scheduleSave, showNotice]);

  const buyUpgradeAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = buyUpgrade(s, id, talentBuyAmt);
    if (!result.afford) {
      beep(180, 0.15, 0, "square");
      showNotice(result.level >= LEVEL_CAP
        ? `${result.name} is already MAX level ${LEVEL_CAP}.`
        : `You need ${fmt(result.cost - s.coins, s.notation)} more coins for ${result.name}.`, "upgrade");
      return;
    }
    gameStore.setState(result.state);
    beep(880, 0.1, 0, "triangle");
    beep(1319, 0.16, 0.07, "triangle");
    showNotice(`${result.name} reached level ${result.level}${result.level >= LEVEL_CAP ? " (MAX)" : ""}!`, "upgrade");
    scheduleSave();
  }, [beep, talentBuyAmt, scheduleSave, showNotice]);

  const tapZoneAction = useCallback((zoneId: string) => {
    const s = getGameState();
    if (!s) return false;
    const result = tapZone(s, zoneId);
    if (result.kind === "travel") {
      /* Lemparan berjalan dibatalkan aman: ikannya dari zona
         lama, tidak dihitung dan tidak masuk zona baru. */
      if (waitingRef.current) {
        cancelCastSequence();
        showNotice("Cast canceled because you changed zones. Cast again in the new zone.");
      }
      gameStore.setState(result.state);
      sfx.travel();
      setTab("mancing");
      showNotice(`Moved to ${result.zoneName}. Fish here are worth ×${fmt(result.mult, s.notation)} more!`);
      return true;
    }
    if (result.kind === "unlock") {
      if (waitingRef.current) cancelCastSequence();
      gameStore.setState(result.state);
      sfx.travel();
      beep(659, 0.15, 0, "triangle");
      beep(880, 0.15, 0.1, "triangle");
      beep(1319, 0.25, 0.2, "triangle");
      showNotice(`New zone unlocked: ${result.zoneName}! Idle bonus increased.`, "upgrade");
      scheduleSave();
      setTab("mancing");
      return true;
    }
    beep(180, 0.15, 0, "square");
    showNotice(result.isNext
      ? `You need ${fmt(result.cost, s.notation)} coins to unlock ${result.zoneName}. ${fmt(result.cost - s.coins, s.notation)} more to go.`
      : `Unlock the previous zone before going to ${result.zoneName}.`);
    return false;
  }, [beep, cancelCastSequence, scheduleSave, sfx, showNotice]);

  const catchGoldenAction = useCallback(() => {
    const s = getGameState();
    /* Penjaga klik dobel + hanya bila memang sedang tampil. */
    if (!s || !goldenRef.current) return;
    goldenRef.current = false;
    goldenAppearanceRef.current = 0;
    const result = catchGolden(s);
    setGolden(false);
    goldenScheduleRef.current?.();
    gameStore.setState(result.state);
    addFloater(`+${fmt(result.bonus, s.notation)}`, "#ffd700");
    sfx.golden();
    flyCoins();
    showNotice(`Golden Fish caught! Bonus ${fmt(result.bonus, s.notation)} coins.`, "mancing");
    scheduleSave();
  }, [addFloater, flyCoins, scheduleSave, sfx, showNotice]);

  /* Prestige manual: cadangan bergilir ditulis dan DITUNGGU dulu
     di dalam antrean tulis; kalau cadangan gagal, prestige
     dibatalkan supaya progres lama selalu bisa dipulihkan. */
  const prestigeAction = useCallback(async (style?: SeasonStyleId) => {
    const s = getGameState();
    if (!s || resetBusyRef.current || staleSessionRef.current) return;
    if (doPrestige(s, style ?? s.seasonStyle).gain < 1) return;
    resetBusyRef.current = true;
    try {
      await enqueueWrite(async () => {
        if (!(await backupCurrentInternal("rotating", "prestige"))) {
          if (!staleSessionRef.current) {
            showNotice("Server backup failed, Season Shift canceled. Try again in a moment.");
          }
          return;
        }
        /* Hitung ulang dari state terkini: tick/auto-cast selama
           menunggu cadangan tidak boleh tertimpa hasil basi. */
        const cur = getGameState();
        if (!cur) return;
        const result = doPrestige(cur, style ?? cur.seasonStyle);
        if (result.gain < 1) return;
        cancelCastSequence();
        gameStore.setState(result.state);
        setLastCatch(null);
        setTab("mancing");
        beep(784, 0.2, 0, "triangle");
        beep(1047, 0.3, 0.12, "triangle");
        showNotice(`New season started with +${result.gain} gems. The old season backup is saved.`, "upgrade");
        await saveInternal();
      });
    } finally { resetBusyRef.current = false; }
  }, [backupCurrentInternal, beep, cancelCastSequence, enqueueWrite,
    saveInternal, showNotice]);

  const pelayaranAction = useCallback(async () => {
    const s = getGameState();
    if (!s || resetBusyRef.current || staleSessionRef.current) return;
    if (doPelayaran(s).gain < 1) return;
    resetBusyRef.current = true;
    try {
      await enqueueWrite(async () => {
        if (!(await backupCurrentInternal("rotating", "pelayaran"))) {
          if (!staleSessionRef.current) {
            showNotice("Server backup failed, Voyage canceled. Try again in a moment.");
          }
          return;
        }
        const cur = getGameState();
        if (!cur) return;
        const result = doPelayaran(cur);
        if (result.gain < 1) return;
        cancelCastSequence();
        gameStore.setState(result.state);
        setLastCatch(null);
        setTab("mancing");
        beep(659, 0.2, 0, "triangle");
        beep(880, 0.25, 0.12, "triangle");
        beep(1319, 0.35, 0.24, "triangle");
        showNotice(`Voyage complete: +${result.gain} pearls. Gems and Season skills reset; the old backup is saved.`, "upgrade");
        await saveInternal();
      });
    } finally { resetBusyRef.current = false; }
  }, [backupCurrentInternal, beep, cancelCastSequence, enqueueWrite,
    saveInternal, showNotice]);

  const buySkillAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = buySkill(s, id);
    if (!result.ok) {
      beep(180, 0.15, 0, "square");
      showNotice("That skill cannot be bought yet: check prerequisites, a locking capstone, or your balance.", "upgrade");
      return;
    }
    gameStore.setState(result.state);
    beep(988, 0.14, 0, "triangle");
    beep(1319, 0.2, 0.08, "triangle");
    showNotice(`Skill "${result.name}" active!`, "upgrade");
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  const respecAction = useCallback((layer: SkillLayer) => {
    const s = getGameState();
    if (!s) return;
    const result = respecSkills(s, layer);
    if (result.spent <= 0) return;
    gameStore.setState(result.state);
    showNotice(layer === "musim"
      ? `Season skills released: ${result.refund} of ${result.spent} gems returned (20% lost).`
      : `Voyage skills released: ${result.refund} of ${result.spent} pearls returned (20% lost).`, "upgrade");
    scheduleSave();
  }, [scheduleSave, showNotice]);

  const setAutomationAction = useCallback((patch: Partial<AutomationSettings>) => {
    update((s) => setAutomation(s, patch));
    scheduleSave();
  }, [scheduleSave, update]);


  /* ---------- Giliran 7: peralatan, event, bos, misi, cerita ---------- */

  const buyGearAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = buyGear(s, id);
    if (!result.ok) {
      beep(180, 0.15, 0, "square");
      showNotice(result.reason === "Not enough coins yet."
        ? `You need ${fmt(result.cost - s.coins, s.notation)} more coins for ${result.name}.`
        : result.reason, "upgrade");
      return;
    }
    gameStore.setState(result.state);
    beep(880, 0.1, 0, "triangle"); beep(1319, 0.16, 0.07, "triangle");
    showNotice(`${result.name} bought and equipped right away. Gear is never lost on prestige.`, "upgrade");
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  const equipGearAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = equipGear(s, id);
    if (!result.ok) return;
    gameStore.setState(result.state);
    showNotice(`${result.name} equipped.`, "upgrade");
    scheduleSave();
  }, [scheduleSave, showNotice]);

  const chooseEventAction = useCallback((choiceId: string) => {
    const s = getGameState();
    if (!s) return;
    const result = chooseEvent(s, choiceId);
    if (!result.ok) {
      showNotice("That event has expired.");
      update((prev) => advanceClock(prev, systemNow()));
      return;
    }
    gameStore.setState(result.state);
    beep(1047, 0.15, 0, "triangle"); beep(1319, 0.2, 0.09, "triangle");
    const travelName = result.travelZoneId
      ? zoneById(result.travelZoneId).name : null;
    showNotice(
      `${result.label} chosen.` +
      (travelName ? ` Moved to ${travelName}.` : "") +
      (result.coins > 0 ? ` +${fmt(result.coins, s.notation)} coins.` : ""));
    scheduleSave();
  }, [beep, scheduleSave, showNotice, update]);

  const declineEventAction = useCallback(() => {
    update(declineEvent);
    showNotice("Event skipped. The next event appears after the cooldown.");
    scheduleSave();
  }, [scheduleSave, showNotice, update]);

  /* Balik true hanya kalau minigame bos benar-benar mulai:
     pemanggil (popup Bos / popup Peta) langsung menutup
     popupnya di klik yang sama, jadi popup itu hilang dan
     yang tampil popup minigame — bukan minigame jalan di
     belakang popup Bos. Gagal mulai: popup tetap terbuka. */
  const startBossAction = useCallback((zoneId: string): boolean => {
    const s = getGameState();
    if (!s || pendingBossRef.current || pendingReelRef.current) return false;
    const status = bossStatus(s, zoneId, dailyKeyAt(s.clockMs));
    if (!status.canFight) {
      beep(180, 0.15, 0, "square");
      showNotice(status.reason);
      return false;
    }
    /* Hadiah dikunci saat tantangan dimulai. Ref diisi
       sinkron juga, jadi klik ganda sebelum render berikut
       tidak memulai bos dua kali. */
    pendingBossRef.current = { zoneId, reward: status.reward };
    setPendingBoss({ zoneId, reward: status.reward });
    beep(392, 0.2, 0, "square"); beep(587, 0.25, 0.15, "square");
    return true;
  }, [beep, showNotice]);

  const resolveBossAction = useCallback((
    outcome: ReelOutcome, durationSec: number, perfect = false,
  ) => {
    const pending = pendingBossRef.current;
    const s = getGameState();
    if (!pending || !s) return;
    pendingBossRef.current = null;
    setPendingBoss(null);
    const zone = zoneById(pending.zoneId);
    const dur = durationSec.toFixed(1);
    if (outcome === "win") {
      const result = resolveBoss(s, pending.zoneId, "win", {
        perfect, reward: pending.reward,
      });
      gameStore.setState(result.state);
      sfx.splash(true);
      sfx.golden();
      flyCoins();
      showNotice(
        `${zone.boss.name} defeated in ${dur} seconds${perfect ? " with no red zone" : ""}! ` +
        `+${fmt(result.coins, s.notation)} coins` +
        (result.gems > 0 ? ` and +${result.gems} first-time gems` : "") +
        ". Come back tomorrow to challenge it again.");
    } else {
      const result = resolveBoss(s, pending.zoneId, "fail");
      gameStore.setState(result.state);
      sfx.fail();
      showNotice(
        `${zone.boss.name} escaped after ${dur} seconds. No coins lost; ` +
        "the boss hides for 1 hour, then can be challenged again.");
    }
    scheduleSave(60);
  }, [scheduleSave, showNotice]);

  const claimMissionAction = useCallback((
    weekly: boolean, templateId: string, periodKey?: string,
  ) => {
    const s = getGameState();
    if (!s) return;
    const result = claimMission(s, weekly, templateId, periodKey);
    if (result.coins <= 0) return;
    gameStore.setState(result.state);
    beep(1175, 0.15, 0, "triangle"); beep(1568, 0.22, 0.09, "triangle");
    showNotice(`Mission "${result.name}" complete: +${fmt(result.coins, s.notation)} coins!`);
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  /* Ekspedisi endgame (Giliran H): keputusan pemain saja,
     tidak pernah berjalan otomatis/offline. */
  const startExpeditionAction = useCallback((
    routeId: ExpeditionRouteId, baitId: BaitId,
    supplies: ExpeditionSupplyId[],
  ) => {
    const s = getGameState();
    if (!s || staleSessionRef.current) return;
    const result = startExpedition(s, routeId, baitId, supplies);
    if (!result.ok) { showNotice(result.message); return; }
    gameStore.setState(result.state);
    beep(392, 0.15, 0, "triangle"); beep(587, 0.2, 0.1, "triangle");
    showNotice(result.message);
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  const chooseExpeditionAction = useCallback((
    optionIndex: number, choiceId: string,
  ) => {
    const s = getGameState();
    if (!s || staleSessionRef.current) return;
    const result = chooseExpeditionNode(s, optionIndex, choiceId);
    if (!result.ok) { showNotice(result.message); return; }
    gameStore.setState(result.state);
    if (result.fishId) sfx.golden();
    else if (result.finished) { sfx.splash(true); flyCoins(); }
    else beep(740, 0.1, 0, "triangle");
    showNotice(result.finished && result.coins > 0
      ? `${result.message} +${fmt(result.coins, s.notation)} coins.`
      : result.message);
    scheduleSave();
  }, [beep, flyCoins, scheduleSave, sfx, showNotice]);

  const abandonExpeditionAction = useCallback(() => {
    const s = getGameState();
    if (!s || staleSessionRef.current) return;
    const result = abandonExpedition(s);
    if (!result.ok) { showNotice(result.message); return; }
    gameStore.setState(result.state);
    showNotice(result.coins > 0
      ? `${result.message} +${fmt(result.coins, s.notation)} coins.`
      : result.message);
    scheduleSave();
  }, [scheduleSave, showNotice]);

  const readStoryAction = useCallback((zoneId: string) => {
    update((s) => markStoryRead(s, zoneId));
    scheduleSave();
  }, [scheduleSave, update]);

  const resetAction = useCallback(async () => {
    if (resetBusyRef.current || staleSessionRef.current) return;
    resetBusyRef.current = true;
    try {
      await enqueueWrite(async () => {
        /* Cadangkan dulu ke kelas TERLINDUNGI supaya reset bisa
           dibatalkan dan tidak digusur cadangan bergilir. Bila
           cadangan gagal, reset DIBATALKAN. */
        if (!(await backupCurrentInternal("protected", "sebelum-reset")) ||
            !(await backupCurrentInternal("manual", "manual"))) {
          if (!staleSessionRef.current) {
            showNotice("Server backup failed, reset canceled so your progress is not lost. Try again in a moment.");
          }
          return;
        }
        const fresh = freshState(systemNow());
        const result = await api.resetGame({
          state: serializeSave(fresh, systemNow()),
          baseRevision: revisionRef.current,
        }).catch(() => null);
        if (!result?.ok) {
          if (result?.conflict) markStaleSession();
          else showNotice("The reset failed to save on the server, your progress is unchanged. Try again in a moment.");
          return;
        }
        revisionRef.current = result.revision;
        cancelCastSequence();
        gameStore.setState(fresh);
        setTab("mancing");
        setSaveStatus("tersimpan");
        setLastSavedAt(Date.now());
        showNotice("Game restarted from scratch. Your old save is in the Backup Slot and can be loaded again from Settings.");
        void refreshBackups();
      });
    } finally { resetBusyRef.current = false; }
  }, [backupCurrentInternal, cancelCastSequence, enqueueWrite,
    markStaleSession, refreshBackups, showNotice]);

  const claimAction = useCallback((id: string) => {
    const s = getGameState();
    if (!s) return;
    const result = claimAchievement(s, id);
    if (result.gems < 1) return;
    gameStore.setState(result.state);
    beep(1175, 0.15, 0, "triangle");
    beep(1568, 0.22, 0.09, "triangle");
    showNotice(`Mission "${result.name}" complete: +${result.gems} gems!`);
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  /* Klaim semua (89): achievement + harian + mingguan yang
     siap; hasilnya dirinci, yang belum siap tidak disentuh. */
  const claimAllAction = useCallback(() => {
    const s = getGameState();
    if (!s) return;
    const result = claimAllRewards(s);
    if (result.count === 0) {
      showNotice("No missions can be claimed yet. Complete one first, then claim it here.");
      return;
    }
    gameStore.setState(result.state);
    beep(1175, 0.15, 0, "triangle");
    beep(1568, 0.22, 0.09, "triangle");
    const parts: string[] = [];
    if (result.gems > 0) parts.push(`+${fmt(result.gems, s.notation)} gems`);
    if (result.coins > 0) parts.push(`+${fmt(result.coins, s.notation)} coins`);
    showNotice(`${result.count} rewards claimed: ${parts.join(" and ")}!`);
    scheduleSave();
  }, [beep, scheduleSave, showNotice]);

  /* Code redeem Pengaturan: teks code langsung di-hash
     (tidak disimpan/ditampilkan), hasil dikembalikan ke UI
     buat pesan rapi di bawah kolom. Semua code sekali
     klaim per save, kecuali code endgame yang berulang. */
  const redeemCodeAction = useCallback(async (input: string):
    Promise<{ ok: boolean; message: string }> => {
    const s = getGameState();
    if (!s) return { ok: false, message: "The game is not ready yet, try again in a moment." };
    if (!normalizeRedeemCode(input)) {
      return { ok: false, message: "Enter a code first, then tap Claim." };
    }
    let hash: string;
    try {
      hash = await hashRedeemCode(input);
    } catch {
      return { ok: false, message: "The code cannot be checked on this device yet. Try again in a moment." };
    }
    const result = redeemCode(s, hash);
    if (!result.ok) {
      beep(220, 0.15, 0, "triangle");
      return {
        ok: false,
        message: result.reason === "sudah"
          ? "That code has already been claimed; it cannot be used twice."
          : "Unknown code. Check the spelling again.",
      };
    }
    gameStore.setState(result.state);
    beep(1175, 0.15, 0, "triangle");
    beep(1568, 0.22, 0.09, "triangle");
    scheduleSave();
    if (result.effect === "index-empty") {
      return {
        ok: true,
        message: `Index emptied: ${result.collectionCount}/${result.collectionTotal} fish.`,
      };
    }
    if (result.effect === "index-full") {
      return {
        ok: true,
        message: `Index filled: ${result.collectionCount}/${result.collectionTotal} fish. All images and previews are open.`,
      };
    }
    if (result.effect === "endgame") {
      return {
        ok: true,
        message: `Endgame save unlocked: all 16 zones open, ${result.collectionCount}/${result.collectionTotal} fish, crew and talents maxed, and every Forgotten requirement is full — claim the special bait from the NPCs in Missions.`,
      };
    }
    if (result.effect === "forgotten-full") {
      return {
        ok: true,
        message: "All 4 Forgotten missions completed: every requirement is full and the Forgotten fish are in your backpack. See them in Missions, Forgotten tab.",
      };
    }
    const parts: string[] = [];
    if (result.coins > 0) parts.push(`+${fmt(result.coins, s.notation)} coins`);
    if (result.gems > 0) parts.push(`+${fmt(result.gems, s.notation)} gems`);
    return { ok: true, message: `Code claimed: ${parts.join(" and ")}!` };
  }, [beep, scheduleSave]);

  /* Tutorial (86): langkah tersimpan di save; lewati/selesai
     = 99 dan tidak muncul lagi. Ulangi dari Pengaturan. */
  const setTutorialAction = useCallback((step: number) => {
    update((s) => setTutorialStep(s, step));
    scheduleSave();
  }, [scheduleSave, update]);

  const replayTutorial = useCallback(() => {
    update((s) => setTutorialStep(s, 0));
    setTab("mancing");
    scheduleSave();
  }, [scheduleSave, update]);

  const toggleSound = useCallback(() => {
    update((s) => setSound(s, !s.sound));
    scheduleSave();
    /* Mute utama juga mematikan ambience; menyalakan lagi
       menghidupkannya (ini dari ketukan user). */
    window.setTimeout(() => sfx.syncAmbience(), 0);
  }, [scheduleSave, sfx, update]);

  /* Pengaturan presentasi Giliran 9: tersimpan di save,
     tidak mereset progres apa pun. */
  const setFxQualityAction = useCallback((quality: FxQuality) => {
    update((s) => setFxQuality(s, quality));
    scheduleSave();
  }, [scheduleSave, update]);

  const setFxReducedMotionAction = useCallback((reduced: boolean) => {
    update((s) => setFxReducedMotion(s, reduced));
    scheduleSave();
  }, [scheduleSave, update]);

  const setFxVibrateAction = useCallback((vibrate: boolean) => {
    update((s) => setFxVibrate(s, vibrate));
    scheduleSave();
  }, [scheduleSave, update]);

  const setVolumesAction = useCallback(
    (patch: { sfxVolume?: number; musicVolume?: number }) => {
      update((s) => setVolumes(s, patch));
      scheduleSave();
      window.setTimeout(() => sfx.syncAmbience(), 0);
    }, [scheduleSave, sfx, update]);

  const setNotationAction = useCallback((notation: Notation) => {
    update((s) => setNotation(s, notation));
    scheduleSave();
  }, [scheduleSave, update]);

  const dismissNotationNotice = useCallback(() => {
    update(markNotationNoticeSeen);
    scheduleSave();
  }, [scheduleSave, update]);

  const dismissWhatsNew = useCallback(() => {
    update((s) => markWhatsNewSeen(s, WHATS_NEW.version));
    scheduleSave();
  }, [scheduleSave, update]);

  /* ---------- Otomatisasi (Giliran 5) ----------
     Semua loop hanya berjalan saat aplikasi terbuka DAN terlihat;
     tab latar belakang/offline tidak ada auto-cast/auto-beli/
     auto-prestige (offline tetap hanya penghasilan pembantu).
     Interval diperiksa tiap 250 ms supaya perubahan skill/pengaturan
     langsung terasa tanpa memasang ulang timer. */
  const lastAutoCastRef = useRef(0);
  const lastAutoBuyRef = useRef(0);
  const autoPrestigeBusyRef = useRef(false);
  /* Auto-beli kru mengikuti mode beli Crew saja. */
  const crewBuyAmtRef = useRef<BuyAmt>(1);
  crewBuyAmtRef.current = crewBuyAmt;

  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const s = getGameState();
      /* Sesi basi: auto-prestige/auto-beli/auto-cast/klaim
         otomatis semuanya berhenti. */
      if (!s || corruptRef.current || staleSessionRef.current) return;
      const now = Date.now();

      /* Klaim otomatis achievement + misi harian/mingguan +
         kontrak tertunda yang sudah selesai. */
      if (autoClaimUnlocked(s)) {
        for (const weekly of [false, true]) {
          const list = weekly ? s.missions.weekly : s.missions.daily;
          const ready = list.find((e) => !e.claimed && missionProgress(s, e).done);
          if (ready) {
            const claimedMission = claimMission(s, weekly, ready.templateId);
            if (claimedMission.coins > 0) {
              gameStore.setState(claimedMission.state);
              showNotice(`${weekly ? "Weekly" : "Daily"} mission auto-claimed: +${fmt(claimedMission.coins, s.notation)} coins.`);
              scheduleSave();
              return;
            }
          }
        }
        const readyCarry = s.missions.carryover.find(
          (e) => !e.claimed && missionProgress(s, e).done);
        if (readyCarry) {
          const claimedMission = claimMission(
            s, readyCarry.period === "weekly",
            readyCarry.templateId, readyCarry.periodKey);
          if (claimedMission.coins > 0) {
            gameStore.setState(claimedMission.state);
            showNotice(`Pending contract auto-claimed: +${fmt(claimedMission.coins, s.notation)} coins.`);
            scheduleSave();
            return;
          }
        }
      }
      if (autoClaimUnlocked(s) && claimableAchievements(s).length > 0) {
        const claimed = claimAllAchievements(s);
        if (claimed.count > 0) {
          gameStore.setState(claimed.state);
          showNotice(`${claimed.count} missions auto-claimed: +${claimed.gems} gems.`);
          scheduleSave();
          return;
        }
      }

      /* Auto-prestige Musim: ambang pemain, tidak saat minigame/
         latihan/lemparan berjalan, cooldown anti-putaran, cadangan
         dulu, pemberitahuan sesudahnya. Default mati. */
      if (
        s.automation.autoPrestige && autoPrestigeUnlocked(s) &&
        !autoPrestigeBusyRef.current &&
        !pendingReelRef.current && !pendingBossRef.current &&
        !practiceRef.current && !waitingRef.current &&
        now - s.automation.lastAutoPrestigeAt >= autoPrestigeCooldownMs(s) &&
        prestigeGain(s) >= s.automation.autoPrestigeMinGems
      ) {
        autoPrestigeBusyRef.current = true;
        void enqueueWrite(async () => {
          try {
            if (staleSessionRef.current) return;
            if (!(await backupCurrentInternal("rotating", "auto-prestige"))) {
              if (!staleSessionRef.current) {
                showNotice("Auto-prestige canceled: server backup failed.");
              }
              return;
            }
            /* Hitung ulang sesudah cadangan: tick selama menunggu
               tidak tertimpa hasil basi. */
            const cur = getGameState();
            if (!cur) return;
            const result = doPrestige(cur, cur.seasonStyle);
            if (result.gain < cur.automation.autoPrestigeMinGems) return;
            cancelCastSequence();
            setLastCatch(null);
            gameStore.setState({
              ...result.state,
              autoPrestiges: result.state.autoPrestiges + 1,
              automation: {
                ...result.state.automation,
                lastAutoPrestigeAt: Date.now(),
              },
            });
            showNotice(`Auto-prestige: new season with +${result.gain} gems (old backup saved).`);
            await saveInternal();
          } finally {
            autoPrestigeBusyRef.current = false;
          }
        });
        return;
      }

      /* Auto-beli: hanya pembantu (upgrade bila Armada Sendiri),
         menghormati mode beli + cadangan koin. */
      if (
        s.automation.autoBuyMode !== "off" && autoBuyUnlocked(s) &&
        now - lastAutoBuyRef.current >= autoBuyIntervalMs(s)
      ) {
        lastAutoBuyRef.current = now;
        const choice = autoBuyChoice(s, crewBuyAmtRef.current);
        if (choice) {
          const bought = choice.kind === "generator"
            ? buyGenerator(s, choice.id, crewBuyAmtRef.current)
            : buyUpgrade(s, choice.id);
          if (bought.afford) {
            const text = choice.kind === "generator"
              ? `${choice.name} +${choice.amount} (${fmt(choice.cost, s.notation)} coins)`
              : `${choice.name} leveled up (${fmt(choice.cost, s.notation)} coins)`;
            gameStore.setState(recordAutoBuy(bought.state, text));
            scheduleSave();
            return;
          }
        }
      }

      /* Auto-cast: 1 lemparan per interval skill; ikan besar selalu
         dilewati dengan hadiah lewati, tidak pernah memenangkan
         minigame diam-diam. Berhenti saat minigame/latihan aktif. */
      if (
        s.automation.autoCast && autoCastUnlocked(s) &&
        !pendingReelRef.current && !pendingBossRef.current &&
        !practiceRef.current && !waitingRef.current &&
        now - lastAutoCastRef.current >= autoCastIntervalMs(s)
      ) {
        lastAutoCastRef.current = now;
        const data = rollCatch(s, Math.random, "auto");
        const record = catchRecordInfo(s, data);
        const isRecord = record.isWeightRecord && !record.isFirstRecord;
        if (isBigFish(data)) {
          const result = resolveReelCatch(s, data, "skip", {
            source: "auto", nowMs: systemNow(),
          });
          gameStore.setState(recordAutoCast(result.state));
          showCatchCard(result.data, result.value, "AUTO-CAST • SKIPPED", true, isRecord, result.stored);
        } else {
          const next = awardCatch(s, data, data.value, false, "auto", systemNow());
          gameStore.setState(recordAutoCast(next));
          showCatchCard(data, data.value, "AUTO-CAST", true, isRecord,
            next.systems.stats.stored > s.systems.stats.stored);
        }
        scheduleSave();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [ready, backupCurrentInternal, cancelCastSequence, enqueueWrite,
    saveInternal, scheduleSave, showCatchCard, showNotice, systemNow]);

  /* ---------- Giliran 8: pet, akuarium, masak, pasar ---------- */

  const runSystemAction = useCallback((
    fn: (s: GameState, nowMs: number) => SystemActionResult,
  ): boolean => {
    const s = getGameState();
    if (!s) return false;
    const result = fn(s, systemNow());
    if (!result.ok) {
      beep(180, 0.15, 0, "square");
      showNotice(result.reason);
      return false;
    }
    gameStore.setState(result.state);
    beep(880, 0.1, 0, "triangle");
    if (result.text) showNotice(result.text, "upgrade");
    scheduleSave();
    return true;
  }, [beep, scheduleSave, showNotice, systemNow]);

  /* Pet menangkap berkala hanya saat aplikasi terbuka dan terlihat.
     Timer memakai jam tersinkron; sesudah prestige timer 0 diisi
     ulang dari sekarang (tidak ada tangkapan susulan). */
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const s = getGameState();
      if (!s || corruptRef.current || staleSessionRef.current ||
          !s.systems.pet.activeId) return;
      const now = systemNow();
      if (s.systems.pet.nextCatchAt <= 0) {
        update((prev) => ({
          ...prev,
          systems: {
            ...prev.systems,
            pet: { ...prev.systems.pet, nextCatchAt: now + 15000 },
          },
        }));
        return;
      }
      if (now < s.systems.pet.nextCatchAt) return;
      const result = petCatch(s, now);
      if (!result.ok) return;
      gameStore.setState(result.state);
      const gained = result.state.coins - s.coins;
      addFloater(
        gained > 0 ? `Pet +${fmt(gained, s.notation)}` : "Pet: backpack +1",
        "#90e0ef");
      scheduleSave();
    }, 1000);
    return () => window.clearInterval(id);
  }, [ready, addFloater, scheduleSave, systemNow, update]);

  const setBasketAction = useCallback((mode: BasketMode, autoStore: boolean) => {
    update((s) => setBasketMode(s, mode, autoStore));
    showNotice(mode === "jual"
      ? "Auto Sell on: every catch is sold right away."
      : "Backpack mode active. Stored catches give no coins until sold/cooked/displayed.");
    scheduleSave();
  }, [scheduleSave, showNotice, update]);

  /* ---------- Ekspor / impor / pulihkan ---------- */

  const doExport = useCallback(() => {
    const s = getGameState();
    if (!s) return;
    setExportText(makeExportText(s, systemNow()));
    showNotice("Export code created. Copy or download it, then keep it somewhere safe.");
  }, [showNotice]);

  const downloadText = useCallback((text: string, filename: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const downloadExport = useCallback(() => {
    const s = getGameState();
    if (!s) return;
    const text = exportText || makeExportText(s, systemNow());
    setExportText(text);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadText(text, `save-memancing-${stamp}.json`);
    showNotice("Save file downloaded. If the download does not appear, copy the code manually.");
  }, [downloadText, exportText, showNotice]);

  const checkImport = useCallback((text: string) => {
    const parsed = parseSaveText(text.trim());
    if (!parsed.ok) {
      setPendingImport(null);
      setImportError(parsed.error);
      return;
    }
    setImportError("");
    setPendingImport({ state: parsed.state, source: "impor" });
  }, []);

  const onImportTextChange = useCallback((text: string) => {
    setImportText(text);
    setImportError("");
    setPendingImport(null);
  }, []);

  const onImportFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    checkImport(text);
  }, [checkImport]);

  /* Terapkan save impor/pulihkan. Impor: save berjalan masuk
     cadangan TERLINDUNGI sebelum impor. Pulihkan: pengaman save
     berjalan masuk cadangan bergilir, tidak menggusur yang
     terlindungi. Dari layar pemulihan, save rusak disalin ke
     karantina dulu. Semua di dalam antrean tulis dan berbasis
     revisi; sesi basi ditolak server. */
  const applyImported = useCallback(async (imported: GameState, source: string) => {
    if (resetBusyRef.current || staleSessionRef.current) return;
    resetBusyRef.current = true;
    try {
      await enqueueWrite(async () => {
        const current = getGameState();
        if (corruptRef.current) {
          if (!(await writeBackupInternal(
            "quarantine", "save-rusak", corruptRef.current.raw))) {
            if (!staleSessionRef.current) {
              showNotice("The corrupt save copy could not be quarantined, import canceled. Try again in a moment.");
            }
            return;
          }
        } else {
          const isImport = source === "impor";
          const backedUp = isImport
            ? (await backupCurrentInternal("protected", "sebelum-impor")) &&
              (await backupCurrentInternal("manual", "manual"))
            : await backupCurrentInternal("rotating", "sebelum-pulihkan");
          if (!backedUp) {
            if (!staleSessionRef.current) {
              showNotice("The current-save backup failed, import canceled so your progress is not lost. Try again in a moment.");
            }
            return;
          }
        }
        const nextState = {
          ...imported,
          lastSeen: systemNow(),
          notationNoticeSeen: imported.notationNoticeSeen ||
            (current?.notationNoticeSeen ?? false),
          whatsNewSeenVersion: imported.whatsNewSeenVersion ||
            (current?.whatsNewSeenVersion ?? ""),
        };
        corruptRef.current = null;
        setCorrupt(null);
        setPendingImport(null);
        setImportText("");
        setImportError("");
        cancelCastSequence();
        gameStore.setState(nextState);
        setReady(true);
        setTab("mancing");
        showNotice(source === "impor"
          ? "Save imported. Your previous save is in the Backup Slot."
          : `${source} loaded. Happy fishing again!`);
        void refreshBackups();
        await saveInternal(nextState);
      });
    } finally { resetBusyRef.current = false; }
  }, [backupCurrentInternal, cancelCastSequence, enqueueWrite,
    refreshBackups, saveInternal, showNotice, writeBackupInternal]);

  /* Simpan/tambah Slot Cadangan manual (satu-satunya slot
     yang ditampilkan di Pengaturan): progres berjalan
     ditulis ke slot manual, menimpa isi slot sebelumnya.
     Antre di rantai tulis yang sama; cadangan otomatis
     kelas lain tidak pernah menimpa slot ini. */
  const saveManualBackup = useCallback(async (): Promise<boolean> => {
    if (staleSessionRef.current) {
      showNotice("Backup not saved because newer progress exists in another session. Reload to continue.");
      return false;
    }
    return enqueueWrite(async () => {
      const ok = await backupCurrentInternal("manual", "manual");
      await refreshBackups().catch(() => undefined);
      showNotice(ok
        ? "Progress saved to the Backup Slot."
        : "Backup failed to save. Try again in a moment.");
      return ok;
    });
  }, [backupCurrentInternal, enqueueWrite, refreshBackups, showNotice]);

  /* Hapus satu cadangan manual. Antre di rantai tulis yang sama
     supaya revisi dasar yang dikirim adalah revisi sesi ini
     yang terkini, dan identitas cadangan yang dikirim persis
     yang dikonfirmasi pemain (slot, waktu, revisi sumber,
     jenis, alasan). Server menolak sesi basi dan isi slot yang
     sudah berganti. Menghapus tidak membuat cadangan baru,
     tidak memicu simpan utama, dan tidak mengubah save utama;
     daftar dimuat ulang apa pun hasilnya. */
  const deleteBackup = useCallback(async (
    info: BackupSlotInfo,
  ): Promise<boolean> => {
    if (!info.updatedAt) return false;
    if (staleSessionRef.current) {
      showNotice("Backup not deleted because newer progress exists in another session. Reload to continue.");
      void refreshBackups();
      return false;
    }
    return enqueueWrite(async () => {
      try {
        const result = await api.deleteBackupSlot({
          slot: info.slot,
          baseRevision: revisionRef.current,
          expectedUpdatedAt: info.updatedAt ?? "",
          expectedRevision: info.revision,
          expectedKind: info.kind,
          expectedReason: info.reason,
        });
        await refreshBackups();
        if (result.ok) {
          showNotice(`${info.label} deleted. Your main save is unchanged.`);
          return true;
        }
        if (result.conflict) markStaleSession();
        showNotice(result.message ??
          "Backup could not be deleted and is still saved. Try again in a moment.");
        return false;
      } catch {
        await refreshBackups().catch(() => undefined);
        showNotice("Backup could not be deleted because the server is unreachable. It is still saved; try again in a moment.");
        return false;
      }
    });
  }, [enqueueWrite, markStaleSession, refreshBackups, showNotice]);

  const restoreBackup = useCallback((info: BackupSlotInfo) => {
    if (!info.stateText) return;
    const parsed = parseSaveText(info.stateText);
    if (!parsed.ok) {
      setImportError(`${info.label} cannot be read, so it was not restored.`);
      return;
    }
    setImportError("");
    setPendingImport({ state: parsed.state, source: info.label });
  }, []);

  const recoveryFresh = useCallback(async () => {
    if (resetBusyRef.current || staleSessionRef.current) return;
    resetBusyRef.current = true;
    try {
      await enqueueWrite(async () => {
        if (corruptRef.current) {
          if (!(await writeBackupInternal(
            "quarantine", "save-rusak", corruptRef.current.raw))) {
            if (!staleSessionRef.current) {
              showNotice("The corrupt save copy could not be quarantined, fresh start canceled. Try again in a moment.");
            }
            return;
          }
        }
        const fresh = freshState(systemNow());
        const result = await api.resetGame({
          state: serializeSave(fresh, systemNow()),
          baseRevision: revisionRef.current,
        }).catch(() => null);
        if (!result?.ok) {
          if (result?.conflict) markStaleSession();
          else showNotice("The fresh start failed to save on the server. Try again in a moment.");
          return;
        }
        revisionRef.current = result.revision;
        corruptRef.current = null;
        setCorrupt(null);
        setPendingImport(null);
        cancelCastSequence();
        gameStore.setState(fresh);
        setReady(true);
        setTab("mancing");
        setSaveStatus("tersimpan");
        setLastSavedAt(Date.now());
        void refreshBackups();
      });
    } finally { resetBusyRef.current = false; }
  }, [cancelCastSequence, enqueueWrite, markStaleSession, refreshBackups,
    showNotice, writeBackupInternal]);

  const copyText = useCallback(async (text: string, okNotice: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showNotice(okNotice);
      return true;
    } catch {
      return false;
    }
  }, [showNotice]);

  return {
    beep,
    ready,
    loadProgress,
    /* Bukan jalan buntu: retry otomatis tetap jalan, ini
       hanya penanda "sudah 2x gagal" buat catatan + tombol. */
    loadSlow: loadFailures >= 2 && !load.data,
    retryLoad: () => void load.refetch(),
    tab, setTab, goBack, dermagaSection, openDermaga, claimForgottenBait: claimForgottenBaitAction,
    crewBuyAmt, setCrewBuyAmt, talentBuyAmt, setTalentBuyAmt,
    waiting, casting, castFx, castStageLabel, aiming, aimStartedAt, bitePrompt,
    lastCatch, floaters, golden,
    pendingReel, pendingBoss, practiceOpen,
    setPracticeOpen,
    notices, dismissNotice, showNotice,
    saveStatus, lastSavedAt, retrySave: save,
    staleSession, reloadLatest,
    setTutorial: setTutorialAction, replayTutorial,
    reveal, dismissReveal: () => setReveal(null),
    coinFxKey, hudPulseKey, sfx,
    offlineGain, offlinePetGain, offlineSummary,
    clockSynced, systemNow,
    /* Pencet box freezer: koin offline baru masuk dompet
       sekarang (bukan saat login), ! hilang, langsung simpan
       supaya reload tidak menghidupkan box yang sama. */
    claimOffline: () => {
      const cur = getGameState();
      if (!cur?.offlineBox) return;
      const { state: next, gain } = claimOfflineBox(cur);
      if (gain <= 0) return;
      update(() => next);
      setOfflineGain(0);
      setOfflinePetGain(0);
      setOfflineSummary(null);
      beep(1047, 0.18, 0, "triangle");
      flyCoins();
      showNotice(`Freezer opened! +${fmt(gain, cur.notation)} coins.`);
      save();
    },
    corrupt,
    exportText, importText, importError, pendingImport, backups,
    refreshBackups,
    cast, aimStart, aimRelease, aimCancel, setBait: setBaitAction, resolveReel,
    buyGear: buyGearAction, equipGear: equipGearAction,
    chooseEvent: chooseEventAction, declineEvent: declineEventAction,
    startBoss: startBossAction, resolveBoss: resolveBossAction,
    claimMission: claimMissionAction, readStory: readStoryAction,
    startExpedition: startExpeditionAction,
    chooseExpedition: chooseExpeditionAction,
    abandonExpedition: abandonExpeditionAction,
    setBasket: setBasketAction,
    adoptPet: (id: PetRoleId) => runSystemAction((s, now) => adoptPet(s, id, now)),
    setActivePet: (id: PetRoleId) => runSystemAction((s, now) => setActivePet(s, id, now)),
    unequipPet: (id: PetRoleId) => runSystemAction((s) => unequipPet(s, id)),
    levelUpPet: (id: PetRoleId) => runSystemAction((s) => levelUpPet(s, id)),
    buyFacility: (kind: "aquarium" | "cooking" | "market") =>
      runSystemAction((s) => buyFacilityLevel(s, kind)),
    displaySpecimen: (uid: string) => runSystemAction((s) => displaySpecimen(s, uid)),
    undisplaySpecimen: (uid: string) => runSystemAction((s) => undisplaySpecimen(s, uid)),
    autoFillAquarium: () => runSystemAction((s) => autoFillAquarium(s)),
    equipBestAquarium: () => runSystemAction((s) => equipBestAquarium(s)),
    moveDisplay: (uid: string, direction: -1 | 1) =>
      runSystemAction((s) => moveDisplay(s, uid, direction)),
    setDisplayLayout: (uid: string, patch: Partial<AquariumLayoutEntry>) =>
      runSystemAction((s) => setDisplayLayout(s, uid, patch)),
    setAquariumTheme: (themeId: AquariumThemeId) =>
      runSystemAction((s) => setAquariumTheme(s, themeId)),
    toggleAquariumDecor: (decorId: string) =>
      runSystemAction((s) => toggleAquariumDecor(s, decorId)),
    toggleFavorite: (uid: string, inAquarium: boolean) =>
      runSystemAction((s) => toggleFavorite(s, uid, inAquarium)),
    releaseSpecimen: (uid: string, confirmed: boolean) =>
      runSystemAction((s) => releaseSpecimen(s, uid, confirmed)),
    startCooking: (recipeId: string) =>
      runSystemAction((s, now) => startCooking(s, recipeId, now)),
    claimDish: () => runSystemAction((s, now) => claimDish(s, now)),
    useDish: (recipeId: string) =>
      runSystemAction((s, now) => useDish(s, recipeId, now)),
    buyMarket: (spendCoins: number) =>
      runSystemAction((s, now) => buyMarketContract(s, spendCoins, now)),
    sellMarket: (targetCoins: number) =>
      runSystemAction((s, now) => sellMarketContract(s, targetCoins, now)),
    sellSpecimen: (uid: string, confirmed: boolean) =>
      runSystemAction((s, now) => sellSpecimen(s, uid, confirmed, now)),
    sellAllBasket: () =>
      runSystemAction((s, now) => sellAllSpecimens(s, now)),
    releaseAllBasket: () =>
      runSystemAction((s) => releaseAllSpecimens(s)),
    buyGenerator: buyGeneratorAction,
    buyUpgrade: buyUpgradeAction,
    tapZone: tapZoneAction,
    catchGolden: catchGoldenAction,
    prestige: prestigeAction,
    pelayaran: pelayaranAction,
    buySkill: buySkillAction,
    respec: respecAction,
    setAutomation: setAutomationAction,
    reset: resetAction,
    claim: claimAction,
    redeemCode: redeemCodeAction,
    claimAll: claimAllAction,
    toggleSound, setNotation: setNotationAction, dismissNotationNotice,
    dismissWhatsNew,
    setFxQuality: setFxQualityAction,
    setFxReducedMotion: setFxReducedMotionAction,
    setFxVibrate: setFxVibrateAction,
    setVolumes: setVolumesAction,
    doExport, downloadExport, downloadText, copyText,
    checkImport, onImportTextChange, onImportFile,
    setPendingImport, applyImported, restoreBackup, deleteBackup,
    saveManualBackup,
    recoveryFresh,
    reelReward: REEL_CONFIG,
  };
}
