import {
  G5, G6, G7, G8, GF, GH, LIVE, V1, aimMultFor, biteMultFor,
  contractWeeklyScaleFor, mutationChancesFor, streakAfterBite,
  type AimGrade, type BaitId, type BiteGrade,
} from "../data/balance";
import { petRoleParams } from "../data/systems";
import { systemsAfterPrestige } from "./systemEconomy";
import { SKILLS, skillById, type SkillLayer } from "../data/skills";
import { ACHIEVEMENTS } from "../data/achievements";
import { EXPEDITION_FISH } from "../data/expedition";
import { REEL_CONFIG } from "../data/reel";
import { redeemCodeByHash, type RedeemEffect } from "../data/redeem";
import {
  BASE_MUTATIONS, GENERATORS, MUTATIONS, QUEST_MUTATIONS, RARITIES,
  SECRET_FISH, UPGRADES, ZONES,
  fishById, mutationById, rarityIndex, zoneById, type MutationId,
} from "../data/gameData";
import { GEAR_OPTIONS, gearById, gearCost } from "../data/gear";
import { ALL_FISH } from "../data/gameData";
import {
  MISSION_TEMPLATES, dailyKeyAt, eventById, eventOfferForSlot,
  eventSlotAt, missionTemplateById, slotHash, weeklyKeyAt,
} from "../data/world";
import {
  activeMods, baitOf, bossReward, claimableAchievements,
  cpsOf, critChance, critMult, generatorPurchase, generatorUnlocked,
  goldenBonus, hasPelayaranSkill, manualCatchBonus, manualCommonMult,
  mechanicValueMult, petCatchValue,
  missionMetricValue, mutationExternalFactor,
  fishWeights, offlineCapSec, offlineGain, offlineRate, pelayaranGain, prestigeGain, reelFailMult,
  reelSkipMult, reelWinMult, respecRefund, skillSpent, skillStatus,
  tickGain, unlockedCount, up, upgradePurchase,
} from "./economy";
import {
  FORGOTTEN_QUESTS, forgottenQuestById,
} from "../data/forgottenQuests";
import {
  completeForgottenQuest, forgottenAfterTravel, resetForgottenQuest,
  trackForgottenCatch, trackPerfectReel,
} from "./forgotten";
import {
  defaultMechanic,
  type AutomationSettings, type BuyAmt, type FishRecord, type GameState,
  type CarryoverEntry, type MechanicState, type MissionEntry,
  type MissionsState, type Notation,
  type PendingCatch, type SeasonStyleId, type Specimen,
} from "./types";

/* Transisi state murni: state lama + aksi -> state baru. Tidak ada
   React/DOM/timer/suara di sini; hooks/useGameController.ts yang
   menjalankan efek samping (suara, notifikasi, save). Angka dan
   perilaku sama persis dengan akhir Giliran 2. */

const earn = (s: GameState, value: number): GameState => ({
  ...s,
  coins: s.coins + value,
  runEarned: s.runEarned + value,
  lifetimeEarned: s.lifetimeEarned + value,
});

/* Roll mutasi satu tangkapan: satu roll kumulatif, jadi mutasi
   tidak pernah menumpuk. Faktor eksternal (Kolektor/Jejak Kabut)
   dibatasi x4 dan pity terpisah di balance.ts. */
export function rollMutation(
  externalFactor: number, pity: number, rng: () => number,
): MutationId | null {
  const chances = mutationChancesFor(externalFactor, pity);
  let roll = rng();
  for (let i = 0; i < chances.length; i++) {
    roll -= chances[i] ?? 0;
    if (roll < 0) return BASE_MUTATIONS[i]?.id ?? null;
  }
  return null;
}

/* Mutasi quest Forgotten zona ini (Abyssal Quartz dll):
   roll terpisah sebelum mutasi umum, satu mutasi per ikan.
   Faktor eksternal mengali peluang, dibatasi x4. */
export function rollQuestMutation(
  s: GameState, rng: () => number,
): MutationId | null {
  const factor = Math.min(4, Math.max(0, mutationExternalFactor(s)));
  let roll = rng();
  for (const m of QUEST_MUTATIONS) {
    if (m.zoneId !== s.zoneId) continue;
    roll -= m.chance * factor;
    if (roll < 0) return m.id;
  }
  return null;
}

/* Berat + panjang satu tangkapan dari basis rarity-nya. Satu roll
   normal (Box-Muller) menggerakkan keduanya searah: ikan berat
   cenderung panjang. Mutasi menaikkan berat sesuai pengalinya
   dan panjang sebesar akar pengali itu. */
export function rollSize(
  rarityIdx: number, sizeFactor: number, mutationId: MutationId | null,
  rng: () => number,
): { weightKg: number; lengthCm: number } {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const z = Math.max(-3, Math.min(3,
    Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)));
  const weightMult = mutationId ? mutationById(mutationId).weightMult : 1;
  const baseKg = V1.weightBaseKg[rarityIdx] ?? 0.4;
  const weightKg = Math.min(
    baseKg * weightMult * G6.weightCapFactor,
    baseKg * Math.exp(V1.weightSigma * z) * weightMult,
  );
  const baseCm = G6.lengthBaseCm[rarityIdx] ?? 25;
  const lengthCm = baseCm * sizeFactor *
    Math.exp(G6.lengthSigma * z) * Math.sqrt(weightMult);
  return { weightKg, lengthCm };
}

/* Roll satu lemparan. rng disuntik supaya bisa dites deterministik;
   di game memakai Math.random seperti sebelumnya. Urutan roll:
   ikan (langsung dari bobot base chance per ikan zona ini,
   fishWeights), kritis, variasi nilai, mutasi, ukuran. */
/* Umpan Khusus Forgotten yang terpasang: lemparan MANUAL
   berikutnya di zona quest pasti mengait ikan Forgotten
   misi itu (Guaranteed Hook). Auto-cast tidak pernah
   memicu/mengonsumsi umpan, lemparan di zona lain juga
   tidak membuangnya. */
export function armedForgottenQuest(s: GameState) {
  const quest = s.secret.forgotten.baitQuestId
    ? forgottenQuestById(s.secret.forgotten.baitQuestId)
    : undefined;
  return quest && quest.zoneId === s.zoneId ? quest : null;
}

export function rollCatch(
  s: GameState, rng: () => number, source: "manual" | "auto" = "manual",
): PendingCatch {
  const zone = zoneById(s.zoneId);
  const quest = source === "manual" ? armedForgottenQuest(s) : null;
  if (quest) {
    const secretId = quest.fishId;
    const fish = SECRET_FISH.find((f) => f.id === secretId) ?? SECRET_FISH[0]!;
    const rarity = RARITIES[rarityIndex(fish.rarityId)] ?? RARITIES[0]!;
    const crit = rng() < critChance(s);
    const variance = LIVE.catchVarianceMin + rng() * LIVE.catchVarianceSpread;
    const mutationId = rollMutation(mutationExternalFactor(s), s.mutationPity, rng);
    const { weightKg, lengthCm } = rollSize(
      rarityIndex(fish.rarityId), fish.sizeFactor, mutationId, rng);
    const mechanic = mechanicValueMult(s);
    const fishValue = rarity.base * zone.mult * variance * manualCommonMult(s) *
      (crit ? critMult(s) : 1) *
      (mutationId ? mutationById(mutationId).valueMult : 1) *
      mechanic.mult * activeMods(s).bigValue * baitOf(s).value;
    const manualBonus = manualCatchBonus(s, source);
    const value = fishValue + manualBonus;
    return {
      fishId: fish.id, name: fish.name, color: fish.color, shape: fish.shape,
      rarityId: fish.rarityId, value, fishValue, manualBonus,
      crit, isNew: !(s.collection[fish.id]),
      zoneId: zone.id, mutationId, weightKg, lengthCm,
      mechanicMult: mechanic.mult,
      mechanicLabel: "Forgotten fish!",
      secretId,
      forgottenQuestId: quest.id,
    };
  }
  const w = fishWeights(s);
  const total = w.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  let fishIdx = 0;
  for (let i = 0; i < w.length; i++) {
    roll -= w[i] ?? 0;
    if (roll <= 0) { fishIdx = i; break; }
    fishIdx = i;
  }
  const fish = zone.fish[fishIdx] ?? zone.fish[0]!;
  const rarityIdx = rarityIndex(fish.rarityId);
  const rarity = RARITIES[rarityIdx] ?? RARITIES[0]!;
  const crit = rng() < critChance(s);
  const variance = LIVE.catchVarianceMin + rng() * LIVE.catchVarianceSpread;
  /* Pantulan Mutasi zona 14: mutasi tangkapan sebelumnya bisa
     terpantul persis ke lemparan ini. */
  let mutationId: MutationId | null = null;
  const mirror = zone.mechanic?.id === "cermin" ? s.mechanic.cermin : "";
  if (mirror && MUTATIONS.some((m) => m.id === mirror) &&
      rng() < G7.zoneMechanics.cermin.reflectChance) {
    mutationId = mirror as MutationId;
  } else {
    mutationId = rollQuestMutation(s, rng) ??
      rollMutation(mutationExternalFactor(s), s.mutationPity, rng);
  }
  const { weightKg, lengthCm } = rollSize(
    rarityIndex(fish.rarityId), fish.sizeFactor, mutationId, rng);
  const mechanic = mechanicValueMult(s);
  const sizeFactorValue = rarityIdx >= 2
    ? activeMods(s).bigValue : activeMods(s).smallValue;
  const fishValue =
    rarity.base * zone.mult * variance * manualCommonMult(s) *
    (crit ? critMult(s) : 1) *
    (mutationId ? mutationById(mutationId).valueMult : 1) *
    mechanic.mult * sizeFactorValue * baitOf(s).value;
  const manualBonus = manualCatchBonus(s, source);
  const value = fishValue + manualBonus;
  return {
    fishId: fish.id,
    name: fish.name,
    color: fish.color,
    shape: fish.shape,
    rarityId: fish.rarityId,
    value,
    fishValue,
    manualBonus,
    crit,
    isNew: !(s.collection[fish.id]),
    zoneId: zone.id,
    mutationId,
    weightKg,
    lengthCm,
    mechanicMult: mechanic.mult,
    mechanicLabel: mechanic.label,
    secretId: null,
    forgottenQuestId: null,
  };
}

export const isBigFish = (data: PendingCatch): boolean =>
  rarityIndex(data.rarityId) >= REEL_CONFIG.bigFishMinRarity;

/* Apakah tangkapan ini memecahkan rekor spesiesnya (dihitung dari
   state sebelum tangkapan diberikan, untuk kartu hasil). */
export function catchRecordInfo(
  s: GameState, data: PendingCatch,
): { isFirstRecord: boolean; isWeightRecord: boolean; isLengthRecord: boolean } {
  const record = s.records[data.fishId];
  if (!record) {
    return { isFirstRecord: true, isWeightRecord: true, isLengthRecord: true };
  }
  return {
    isFirstRecord: false,
    isWeightRecord: data.weightKg > record.bestWeightKg,
    isLengthRecord: data.lengthCm > record.bestLengthCm,
  };
}

function updatedRecord(
  prev: FishRecord | undefined, data: PendingCatch,
): FishRecord {
  const mutations = { ...(prev?.mutations ?? {}) };
  if (data.mutationId) {
    mutations[data.mutationId] = (mutations[data.mutationId] ?? 0) + 1;
  }
  const bestMutationId = data.mutationId &&
    (!prev?.bestMutationId ||
      mutationById(data.mutationId).valueMult >
        mutationById(prev.bestMutationId).valueMult)
    ? data.mutationId
    : (prev?.bestMutationId ?? null);
  return {
    bestWeightKg: Math.max(prev?.bestWeightKg ?? 0, data.weightKg),
    bestLengthCm: Math.max(prev?.bestLengthCm ?? 0, data.lengthCm),
    bestMutationId,
    mutations,
  };
}

/* Penghitung mekanik zona sesudah satu lemparan selesai.
   landed = ikan mendarat (biasa/menang/dilewati/auto-cast);
   gagal = ikan besar lepas. */
function mechanicAfterCatch(
  s: GameState, data: PendingCatch, landed: boolean,
  wonMinigame = false,
): MechanicState {
  const mechanic = { ...s.mechanic };
  const zone = zoneById(data.zoneId);
  switch (zone.mechanic?.id) {
    case "gema":
      mechanic.gema = landed
        ? Math.min(G6.zoneMechanics.gema.maxStacks, mechanic.gema + 1)
        : 0;
      break;
    case "pantulan":
      mechanic.pantulan = (mechanic.pantulan + 1) % G6.zoneMechanics.pantulan.every;
      break;
    case "angin-awan":
      mechanic.awan = (mechanic.awan + 1) % G6.zoneMechanics.anginAwan.cycle;
      break;
    case "jejak-kabut":
      if (landed) {
        mechanic.jejak = data.mutationId
          ? 0
          : Math.min(G6.zoneMechanics.jejakKabut.max, mechanic.jejak + 1);
      }
      break;
    case "surya":
      mechanic.surya = landed
        ? Math.min(G7.zoneMechanics.surya.maxStacks, mechanic.surya + 1)
        : 0;
      break;
    case "cermin":
      mechanic.cermin = landed && data.mutationId ? data.mutationId : "";
      break;
    case "gerbang":
      mechanic.gerbang = (mechanic.gerbang + 1) % G7.zoneMechanics.gerbang.cycle;
      break;
    case "inti":
      if (!landed) mechanic.inti = 0;
      else if (wonMinigame) {
        mechanic.inti = Math.min(
          G7.zoneMechanics.inti.maxStacks, mechanic.inti + 1);
      }
      break;
    default:
      break;
  }
  return mechanic;
}

/* ---------- Keranjang spesimen (Giliran 8) ---------- */

export type CatchSource = "manual" | "auto" | "pet";

/* Apakah tangkapan ini disimpan sebagai spesimen fisik menurut
   mode keranjang pemain. Default "jual" = perilaku lama.
   Auto-cast hanya menyimpan bila pemain menyalakan basketAutoStore
   sendiri; keranjang penuh = tangkapan dijual seperti biasa. */
export function shouldStoreCatch(
  s: GameState, data: PendingCatch, source: CatchSource,
): boolean {
  if (s.systems.inventory.length >= G8.basketCap) return false;
  if (source === "auto" && !s.systems.basketAutoStore) return false;
  const rarityIdx = rarityIndex(data.rarityId);
  switch (s.systems.basketMode) {
    case "jual": return false;
    case "umum": return rarityIdx <= 1;
    case "pilihan":
      return rarityIdx >= 2 || data.mutationId !== null ||
        catchRecordInfo(s, data).isWeightRecord;
    case "semua": return true;
  }
}

export function specimenFromCatch(
  s: GameState, data: PendingCatch, value: number,
  source: CatchSource, nowMs: number,
): Specimen {
  const record = catchRecordInfo(s, data);
  const taken = new Set([
    ...s.systems.inventory.map((x) => x.uid),
    ...s.systems.aquarium.displays.map((x) => x.uid),
  ]);
  let uid = `sp-${nowMs}-${s.catches + s.casts}-${data.fishId}`;
  let suffix = 1;
  while (taken.has(uid)) uid = `sp-${nowMs}-${s.catches + s.casts}-${data.fishId}-${suffix++}`;
  return {
    uid,
    fishId: data.fishId,
    rarityId: data.rarityId,
    mutationId: data.mutationId,
    zoneId: data.zoneId,
    weightKg: data.weightKg,
    lengthCm: data.lengthCm,
    baseValue: value,
    caughtAt: nowMs,
    favorite: record.isWeightRecord && !record.isFirstRecord,
    record: record.isWeightRecord,
    source,
  };
}

/* Beri hadiah tangkapan yang sudah pasti (ikan biasa, atau ikan
   besar yang menang/dilewati). Koleksi, rekor, mutasi, pity, dan
   penghitung mekanik zona diperbarui di sini — satu jalur untuk
   manual, minigame, dan auto-cast. Bila disimpan ke keranjang,
   koin TIDAK diberikan: spesimennya adalah hasilnya, dan nilai
   koin yang dilepas tercatat sebagai baseValue spesimen. */
export function awardCatch(
  s: GameState, data: PendingCatch, value: number, wonMinigame = false,
  source: CatchSource = "manual", nowMs: number = s.clockMs,
): GameState {
  /* Counter misi Forgotten bergerak dari tangkapan mendarat
     ini (state sebelum koleksi bertambah, supaya Pity Meter
     membaca Singularity Whale yang sudah di backpack).
     Menang minigame Forgotten menyelesaikan misinya dan
     mengosongkan counter buat pengulangan. */
  let secret = trackForgottenCatch(s, data, {
    source: source === "manual" ? "manual" : "auto",
    biteGrade: data.biteGrade ?? null,
  }).secret;
  if (data.forgottenQuestId) {
    secret = completeForgottenQuest(
      { ...s, secret }, data.forgottenQuestId).secret;
  }
  /* Ikan Forgotten hasil quest selalu masuk backpack (bisa
     diserahkan ke NPC berikutnya), apa pun mode keranjang
     dan walau keranjang penuh. */
  const stored = data.forgottenQuestId
    ? true : shouldStoreCatch(s, data, source);
  /* Spesimen hanya menyimpan nilai ikan (termasuk premium hasil
     minigame pada komponen ikan), bukan bonus manual: menyimpan
     ikan berarti melepas bonus tangan lemparan itu, dan pasar
     tidak bisa mengalikan bonus tersebut. */
  const fishShare = data.fishValue != null && data.value > 0
    ? data.fishValue / data.value : 1;
  const specimen = stored
    ? specimenFromCatch(s, data, value * fishShare, source, nowMs) : null;
  const base = stored ? s : earn(s, value);
  return {
    ...base,
    systems: specimen
      ? {
          ...s.systems,
          inventory: [...s.systems.inventory, specimen],
          stats: { ...s.systems.stats, stored: s.systems.stats.stored + 1 },
        }
      : s.systems,
    secret,
    catches: s.catches + 1,
    casts: s.casts + 1,
    crits: s.crits + (data.crit ? 1 : 0),
    collection: {
      ...s.collection,
      [data.fishId]: (s.collection[data.fishId] ?? 0) + 1,
    },
    records: {
      ...s.records,
      [data.fishId]: updatedRecord(s.records[data.fishId], data),
    },
    mutationPity: data.mutationId ? 0 : s.mutationPity + 1,
    mutationsCaught: s.mutationsCaught + (data.mutationId ? 1 : 0),
    ilahiCaught: s.ilahiCaught + (data.rarityId === "ilahi" ? 1 : 0),
    kosmikCaught: s.kosmikCaught + (data.rarityId === "kosmik" ? 1 : 0),
    mechanic: mechanicAfterCatch(s, data, true, wonMinigame),
  };
}

export type ReelOutcome = "win" | "fail" | "skip";

/* Hasil minigame: menang x1,90, lewati x0,35, gagal x0,30 sisik
   saja (tidak masuk koleksi/rekor, mutasi dan pity tidak berubah,
   tanpa hukuman lain). Skill Raja Tarik menaikkan menang jadi
   x2,30 dan lewati x0,55. Menang sempurna (tegangan tidak pernah
   menyentuh zona merah) memberi faktor nilai x1,25 tambahan dan
   roll mutasi kedua x2 bila ikan belum bermutasi; pengali mutasi
   sempurna hanya berlaku pada komponen ikan, bukan bonus manual.
   Auto-cast selalu memakai "skip", jadi tidak pernah sempurna. */
export function resolveReelCatch(
  s: GameState, data: PendingCatch, outcome: ReelOutcome,
  opts: {
    perfect?: boolean; rng?: () => number;
    source?: CatchSource; nowMs?: number;
  } = {},
): {
  state: GameState; value: number; data: PendingCatch;
  perfect: boolean; stored: boolean;
} {
  if (outcome !== "win" && data.forgottenQuestId) {
    /* Gagal/mundur di minigame Forgotten: umpan khusus
       hancur, ikan lepas tanpa hadiah, seluruh progres misi
       reset ke 0 (ikan serahan yang sudah dikonsumsi
       hilang). Skip tidak pernah menangkap ikan Forgotten. */
    const quest = forgottenQuestById(data.forgottenQuestId);
    return {
      value: 0,
      data,
      perfect: false,
      stored: false,
      state: {
        ...resetForgottenQuest(s, data.forgottenQuestId),
        casts: s.casts + 1,
        reelFails: s.reelFails + 1,
        mechanic: mechanicAfterCatch(s, data, false),
        secret: {
          ...resetForgottenQuest(s, data.forgottenQuestId).secret,
          ready: s.secret.ready.filter((id) => id !== quest?.fishId),
        },
      },
    };
  }
  if (outcome === "fail") {
    const value = data.value * reelFailMult(s);
    /* Ikan lepas memutus rentetan luck Misi 1 dan rentetan
       Perfect Reel Misi 3. */
    const broken = trackPerfectReel(s, false);
    return {
      value,
      data,
      perfect: false,
      stored: false,
      state: {
        ...earn(broken, value),
        casts: s.casts + 1,
        reelFails: s.reelFails + 1,
        mechanic: mechanicAfterCatch(s, data, false),
        secret: {
          ...broken.secret,
          forgotten: {
            ...broken.secret.forgotten,
            counters: {
              ...broken.secret.forgotten.counters,
              "forgotten-1:luckStreak": 0,
            },
          },
        },
      },
    };
  }
  const perfect = outcome === "win" && opts.perfect === true;
  let finalData = data;
  let value = data.value * (outcome === "win" ? reelWinMult(s) : reelSkipMult(s));
  if (perfect) {
    value *= G6.perfectMultFactor;
    if (!data.mutationId) {
      const mutationId = rollMutation(
        mutationExternalFactor(s) * G6.perfectMutationFactor,
        s.mutationPity,
        opts.rng ?? Math.random,
      );
      if (mutationId) {
        const size = rollSize(
          rarityIndex(data.rarityId),
          fishById(data.fishId)?.sizeFactor ?? 1,
          mutationId,
          opts.rng ?? Math.random,
        );
        /* Berat/panjang naik mengikuti mutasi barunya, tidak turun
           dari roll awal. */
        const fishValue = (data.fishValue ?? data.value) *
          mutationById(mutationId).valueMult;
        finalData = {
          ...data,
          mutationId,
          fishValue,
          value: fishValue + (data.manualBonus ?? 0),
          weightKg: Math.max(data.weightKg, size.weightKg),
          lengthCm: Math.max(data.lengthCm, size.lengthCm),
        };
        value = finalData.value * reelWinMult(s) * G6.perfectMultFactor;
      }
    }
  }
  const counted: GameState = {
    ...trackPerfectReel(s, perfect),
    reelWins: s.reelWins + (outcome === "win" ? 1 : 0),
    reelSkips: s.reelSkips + (outcome === "skip" ? 1 : 0),
    perfectReels: s.perfectReels + (perfect ? 1 : 0),
    systems: outcome === "win" && s.systems.pet.activeId
      ? {
          ...s.systems,
          pet: {
            ...s.systems.pet,
            owned: {
              ...s.systems.pet.owned,
              [s.systems.pet.activeId]: {
                ...s.systems.pet.owned[s.systems.pet.activeId]!,
                xp: (s.systems.pet.owned[s.systems.pet.activeId]?.xp ?? 0) + 2,
              },
            },
          },
        }
      : s.systems,
  };
  const source = opts.source ?? "manual";
  return {
    value, data: finalData, perfect,
    stored: finalData.forgottenQuestId
      ? true : shouldStoreCatch(counted, finalData, source),
    state: awardCatch(
      counted, finalData, value, outcome === "win", source, opts.nowMs),
  };
}

/* ---------- Giliran F: bidik, sambaran, umpan ---------- */

/* Terapkan pengali keahlian satu lemparan manual ke ikan yang
   sudah ter-roll: bidik tepat/dekat dan sambaran
   sempurna/bagus mengalikan seluruh nilai (ikan + bonus
   manual); biasa/meleset/lewat = pengali 1 persis perilaku
   lama. Rentetan yang dipakai adalah rentetan sebelum
   lemparan ini. */
export function applyCastSkill(
  data: PendingCatch, aimGrade: AimGrade, biteGrade: BiteGrade,
  streakBefore: number,
): PendingCatch {
  const mult = aimMultFor(aimGrade) * biteMultFor(biteGrade, streakBefore);
  const parts: string[] = [];
  if (aimGrade === "tepat") {
    parts.push(`PERFECT AIM ×${GF.aim.tepatMult.toFixed(2)}`);
  } else if (aimGrade === "dekat") {
    parts.push(`NEAR AIM ×${GF.aim.dekatMult.toFixed(2)}`);
  }
  if (biteGrade === "sempurna") {
    const streakAfter = streakAfterBite(streakBefore, biteGrade);
    parts.push(
      `PERFECT BITE ×${biteMultFor(biteGrade, streakBefore).toFixed(2)}` +
      ` (streak ${streakAfter}/${GF.bite.streakCap})`);
  } else if (biteGrade === "bagus") {
    parts.push(`GOOD BITE ×${GF.bite.goodMult.toFixed(2)}`);
  }
  return {
    ...data,
    value: data.value * mult,
    fishValue: data.fishValue != null ? data.fishValue * mult : data.fishValue,
    manualBonus: data.manualBonus != null ? data.manualBonus * mult : data.manualBonus,
    aimGrade, biteGrade, skillMult: mult,
    skillLabel: parts.length ? parts.join(" • ") : null,
  };
}

/* Catat hasil keahlian satu lemparan manual selesai ke state:
   rentetan baru + statistik. Ikan besar lepas tetap memutus
   rentetan walau sambarannya sempurna (parameter landed). */
export function recordCastSkill(
  s: GameState, aimGrade: AimGrade, biteGrade: BiteGrade,
  landed: boolean,
): GameState {
  const streak = landed ? streakAfterBite(s.perfectStreak, biteGrade) : 0;
  const stats = { ...s.skillStats };
  if (aimGrade === "tepat") stats.aimTepat += 1;
  else if (aimGrade === "dekat") stats.aimDekat += 1;
  else if (aimGrade === "meleset") stats.aimMeleset += 1;
  if (biteGrade === "sempurna") stats.bitePerfect += 1;
  else if (biteGrade === "bagus") stats.biteGood += 1;
  else if (biteGrade === "meleset") stats.biteMiss += 1;
  stats.bestStreak = Math.max(stats.bestStreak, streak);
  return { ...s, perfectStreak: streak, skillStats: stats };
}

/* Ganti umpan pilihan: gratis, tanpa stok, tersimpan di save.
   Mengganti umpan tidak memutus rentetan. */
export const setBait = (s: GameState, baitId: BaitId): GameState => ({
  ...s, baitId,
});

export function buyGenerator(
  s: GameState, id: string, amt: BuyAmt,
): { state: GameState; amount: number; cost: number; afford: boolean; name: string } {
  const g = GENERATORS.find((x) => x.id === id);
  if (!g || !generatorUnlocked(s, g)) {
    return { state: s, amount: 0, cost: g?.cost ?? 0, afford: false, name: g?.name ?? "" };
  }
  const owned = s.generators[id] ?? 0;
  const purchase = generatorPurchase(g, owned, s.coins, amt);
  if (!purchase.afford) return { state: s, ...purchase, name: g.name };
  return {
    amount: purchase.amount,
    cost: purchase.cost,
    afford: true,
    name: g.name,
    state: {
      ...s,
      coins: s.coins - purchase.cost,
      generatorsBought: s.generatorsBought + purchase.amount,
      generators: { ...s.generators, [id]: owned + purchase.amount },
    },
  };
}

export function buyUpgrade(
  s: GameState, id: string, amt: BuyAmt = 1,
): { state: GameState; level: number; amount: number; cost: number; afford: boolean; name: string } {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return { state: s, level: 0, amount: 0, cost: 0, afford: false, name: "" };
  const level = up(s, id);
  const purchase = upgradePurchase(u, level, s.coins, amt);
  if (!purchase.afford) {
    return { state: s, level, amount: 0, cost: purchase.cost, afford: false, name: u.name };
  }
  return {
    level: level + purchase.amount,
    amount: purchase.amount,
    cost: purchase.cost,
    afford: true,
    name: u.name,
    state: {
      ...s,
      coins: s.coins - purchase.cost,
      upgrades: { ...s.upgrades, [id]: level + purchase.amount },
    },
  };
}

export type ZoneTapResult =
  | { kind: "travel"; state: GameState; zoneName: string; mult: number }
  | { kind: "unlock"; state: GameState; zoneName: string }
  | { kind: "locked"; state: GameState; zoneName: string; cost: number; isNext: boolean };

export function tapZone(s: GameState, zoneId: string): ZoneTapResult {
  const zone = ZONES.find((z) => z.id === zoneId) ?? ZONES[0]!;
  if (s.unlockedZoneIds.includes(zone.id)) {
    /* Meninggalkan zona berkemah mengosongkan Gema/Panas. */
    const mechanic = zone.id !== s.zoneId
      ? { ...s.mechanic, gema: 0, surya: 0 }
      : s.mechanic;
    return {
      kind: "travel",
      state: {
        ...forgottenAfterTravel(s, s.zoneId, zone.id),
        zoneId: zone.id, mechanic,
      },
      zoneName: zone.name, mult: zone.mult,
    };
  }
  const firstLocked = ZONES.find((z) => !s.unlockedZoneIds.includes(z.id));
  const isNext = firstLocked?.id === zone.id;
  if (isNext && s.coins >= zone.cost) {
    return {
      kind: "unlock",
      zoneName: zone.name,
      state: {
        ...forgottenAfterTravel(s, s.zoneId, zone.id),
        coins: s.coins - zone.cost,
        unlockedZoneIds: [...s.unlockedZoneIds, zone.id],
        zoneId: zone.id,
        highestZoneEver: Math.max(
          s.highestZoneEver, s.unlockedZoneIds.length + 1),
        mechanic: { ...s.mechanic, gema: 0, surya: 0 },
      },
    };
  }
  return { kind: "locked", state: s, zoneName: zone.name, cost: zone.cost, isNext };
}

export function catchGolden(s: GameState): { state: GameState; bonus: number } {
  const bonus = goldenBonus(s);
  return { bonus, state: { ...earn(s, bonus), goldenCaught: s.goldenCaught + 1 } };
}

/* Awal run baru setelah reset lapis mana pun: zona awal dari skill
   Peta Lama / Pelayaran Cepat, pembantu awal dari Dermaga Siap. */
function startRun(s: GameState): Pick<GameState, "coins" | "runEarned" | "zoneId" | "unlockedZoneIds" | "generators" | "upgrades" | "mechanic" | "offlineBox"> {
  const startZones = hasPelayaranSkill(s, "pelayaran-cepat")
    ? ZONES.slice(0, 3)
    : hasPelayaranSkill(s, "peta-lama")
      ? ZONES.slice(0, 2)
      : ZONES.slice(0, 1);
  return {
    coins: 0,
    /* Box freezer belum dibuka ikut reset run: koin offline
       run lama tidak jadi bekal run baru. */
    offlineBox: null,
    runEarned: 0,
    zoneId: startZones[startZones.length - 1]?.id ?? ZONES[0]!.id,
    unlockedZoneIds: startZones.map((z) => z.id),
    generators: hasPelayaranSkill(s, "dermaga-siap")
      ? { ...G5.effects.dermagaSiapGenerators }
      : {},
    upgrades: {},
    mechanic: defaultMechanic(),
  };
}

const bekalGems = (s: GameState): number =>
  hasPelayaranSkill(s, "bekal-musim") ? G5.effects.bekalMusimGems : 0;

/* Pindah Musim (prestige lapis 1): reset koin/run/zona/pembantu/
   upgrade dan memilih gaya musim run berikutnya. Tetap: permata
   lama + hadiah, mutiara, kedua pohon skill, koleksi, misi
   terklaim, statistik, pengaturan otomatisasi & tampilan. */
export function doPrestige(
  s: GameState, style: SeasonStyleId = s.seasonStyle,
): { state: GameState; gain: number } {
  const gain = prestigeGain(s);
  if (gain < 1) return { state: s, gain };
  return {
    gain,
    state: {
      ...s,
      ...startRun(s),
      gems: s.gems + gain + bekalGems(s),
      systems: systemsAfterPrestige(s.systems, "musim"),
      event: { ...s.event, activeId: "", activeChoiceId: "", activeUntil: 0 },
      seasonStyle: style,
      perfectStreak: 0,
      prestigeCount: s.prestigeCount + 1,
    },
  };
}

/* Pelayaran (prestige lapis 2): mereset lapis Musim (permata,
   pohon skill Musim, gaya musim) plus koin/run/zona/pembantu/
   upgrade. Tetap: mutiara + hadiah, pohon skill Pelayaran,
   koleksi, misi terklaim, statistik (termasuk prestigeCount),
   pengaturan otomatisasi & tampilan. */
export function doPelayaran(s: GameState): { state: GameState; gain: number } {
  const gain = pelayaranGain(s);
  if (gain < 1) return { state: s, gain };
  return {
    gain,
    state: {
      ...s,
      ...startRun(s),
      gems: bekalGems(s),
      systems: systemsAfterPrestige(s.systems, "pelayaran"),
      event: { ...s.event, activeId: "", activeChoiceId: "", activeUntil: 0 },
      musimSkills: [],
      seasonStyle: "seimbang",
      pearls: s.pearls + gain,
      pearlsTotal: s.pearlsTotal + gain,
      perfectStreak: 0,
      pelayaranCount: s.pelayaranCount + 1,
    },
  };
}

/* Beli satu node skill. Permata terbelanja mengurangi saldo (dan
   pengali pasifnya); mutiara terbelanja mengurangi saldo saja
   (pengali dari total seumur hidup tetap). */
export function buySkill(
  s: GameState, id: string,
): { state: GameState; ok: boolean; name: string; cost: number } {
  const def = skillById(id);
  if (!def || skillStatus(s, def) !== "available") {
    return { state: s, ok: false, name: def?.name ?? "", cost: def?.cost ?? 0 };
  }
  if (def.layer === "musim") {
    return {
      ok: true, name: def.name, cost: def.cost,
      state: { ...s, gems: s.gems - def.cost, musimSkills: [...s.musimSkills, def.id] },
    };
  }
  return {
    ok: true, name: def.name, cost: def.cost,
    state: { ...s, pearls: s.pearls - def.cost, pelayaranSkills: [...s.pelayaranSkills, def.id] },
  };
}

/* Respec satu lapis: semua skill dilepas, 80% biaya kembali. */
export function respecSkills(
  s: GameState, layer: SkillLayer,
): { state: GameState; refund: number; spent: number } {
  const spent = skillSpent(s, layer);
  if (spent <= 0) return { state: s, refund: 0, spent: 0 };
  const refund = respecRefund(spent);
  return {
    refund, spent,
    state: layer === "musim"
      ? { ...s, gems: s.gems + refund, musimSkills: [] }
      : { ...s, pearls: s.pearls + refund, pelayaranSkills: [] },
  };
}

export const setAutomation = (
  s: GameState, patch: Partial<AutomationSettings>,
): GameState => ({ ...s, automation: { ...s.automation, ...patch } });

/* Auto-cast tidak pernah mendapat bonus bidik/sempurna dan
   memutus rentetan sempurna (ditulis di UI supaya jelas). */
export const recordAutoCast = (s: GameState): GameState => ({
  ...s, autoCasts: s.autoCasts + 1, perfectStreak: 0,
});

export const recordAutoBuy = (s: GameState, text: string): GameState => ({
  ...s, autoBuys: s.autoBuys + 1, lastAutoBuy: text.slice(0, 200),
});

export function claimAchievement(
  s: GameState, id: string,
): { state: GameState; gems: number; name: string } {
  const target = claimableAchievements(s).find((a) => a.id === id);
  if (!target) return { state: s, gems: 0, name: "" };
  return {
    gems: target.gems,
    name: target.name,
    state: { ...s, gems: s.gems + target.gems, claimed: [...s.claimed, target.id] },
  };
}

export function claimAllAchievements(
  s: GameState,
): { state: GameState; count: number; gems: number } {
  const claimable = claimableAchievements(s);
  if (claimable.length === 0) return { state: s, count: 0, gems: 0 };
  const gems = claimable.reduce((sum, a) => sum + a.gems, 0);
  return {
    count: claimable.length,
    gems,
    state: {
      ...s,
      gems: s.gems + gems,
      claimed: [...s.claimed, ...claimable.map((a) => a.id)],
    },
  };
}

/* Code redeem dari Pengaturan: menerima HASH code (teks
   code tidak pernah disimpan/ditampilkan). Code salah
   ditolak tanpa mengubah state. Semua code hanya bisa
   diklaim sekali per save (jejak hash di redeemedCodes
   save), kecuali code endgame pemilik yang berulang;
   hadiah koin = maks(lantai, menit cps penghasilan
   otomatis sekarang).
   - index-empty mengosongkan collection jadi 0 spesies,
     tetapi menggabungkan jumlah tangkapan sekarang ke
     indexTesterBackup (nilai terbesar menang) supaya tidak
     ada jumlah lama yang hilang saat memeriksa preview.
   - index-full membuka semua ALL_FISH (zona + rahasia +
     Lost) minimal ×1, memulihkan jumlah terbesar dari
     collection sekarang/cadangan tester, lalu menghapus
     cadangan. Rekor berat/panjang/mutasi tidak dihapus
     dan tidak dikarang untuk ikan yang baru dibuka tester.
   - endgame (pemilik, satu-satunya yang berulang): save
     tamat — semua zona, index penuh, Forgotten selesai +
     semua syarat klaim umpan khususnya terisi penuh
     (tinggal klaim ke NPC, dan klaim ulang code mengisi
     lagi syarat/ikan serahan yang terkonsumsi atau
     ter-reset gagal minigame), crew/talent mentok, joran
     akhir, mata uang besar (endgameState di bawah).
   - forgotten-full (pemilik, sekali per save): keempat
     misi Forgotten langsung selesai penuh saja — status
     selesai, semua baris syarat penuh, ikan Forgotten di
     index + backpack — tanpa menyentuh progres lain
     (forgottenFullState di bawah). */
export type RedeemResult = {
  state: GameState;
  ok: boolean;
  reason: "ok" | "salah" | "sudah";
  effect: RedeemEffect | null;
  coins: number;
  gems: number;
  collectionCount: number;
  collectionTotal: number;
};

/* Save tamat/endgame dari code redeem pemilik: merge-max
   di semua bidang progres, jadi tidak pernah menurunkan
   save yang sudah lebih tinggi, dan pengaturan pemain
   (suara, efek, notasi, umpan, gaya musim, pilihan gear
   selain joran, capstone yang sudah dipilih) dipertahankan.
   Isinya: 16 zona terbuka + zona aktif 16, index 130/130
   (jumlah lama/cadangan tester dipertahankan), 4 misi
   Forgotten selesai DAN semua syarat klaim umpan khusus
   keempat misi terisi penuh (counter syarat di targetnya,
   ikan serahan + ikan pegangan ada di backpack dalam
   jumlah cukup buat klaim keempatnya berurutan, umpan
   yang sedang terpasang dilepas) — pemain tinggal klaim
   ke NPC di tab Forgotten menu Misi, lalu lemparan manual
   penentu di zona misi; gagal/reset atau ikan serahan
   terkonsumsi tinggal klaim code ini lagi buat mengisi
   ulang semuanya. Semua crew + talenta mentok 500,
   semua gear dimiliki + joran tingkat akhir terpasang,
   skill kedua lapis tingkat 1-3 penuh + satu capstone
   (capstone lama dipertahankan; belum ada = Koleksi Hidup
   / Inti Samudra), pet mentok 30, akuarium/masak/pasar
   mentok, bos 16 zona menang, cerita + achievement semua
   terklaim, jurnal ekspedisi penuh, statistik pencapaian
   dinaikkan ke target achievement tertinggi, dan lantai
   mata uang koin/permata dari def + 100 mutiara (pengali
   mutiara 1,25^100 tetap jauh dari overflow bersama
   pengali permata 1e12) — uangnya jauh di atas harga semua
   item yang masih bisa dibeli. Ikan Lost ke atas (rarity
   Lost zona 10-16 + 4 Forgotten) juga masuk backpack
   sebagai spesimen fisik favorit, ditambah ikan syarat
   Forgotten lain (Void Eel serahan Misi 1, Reflection
   Goddess pegangan Misi 3) dan salinan ikan serahan
   secukupnya buat klaim 4 misi berurutan (Aetherial
   Relic x3, Chrono Leviathan x2, Solaris Sovereign x1).
   Isi backpack lama tidak dihapus; klaim ulang hanya
   menambah salinan yang kurang dari jumlah itu (yang
   sudah ada di backpack/akuarium dihitung), lengkap
   dengan rekor ukuran spesimennya. */
const ENDGAME_PEARLS = 100;

/* Target counter syarat klaim umpan khusus 4 misi
   Forgotten (persis target questRequirements di
   engine/forgotten.ts; syarat codex/ikan Lost/ikan
   serahan-pegangannya dipenuhi index + backpack di
   endgameState/forgottenFullState). Kedua code itu
   mengisi counter ke target ini (merge-max, tidak
   menurunkan yang sudah lebih tinggi), jadi keempat
   misi langsung siap klaim ke NPC.
   Galaxy + Prismatic Mirror masing-masing 500 supaya
   jumlahnya persis total mutasi Misi 3 (1.000). */
const FORGOTTEN_FULL_COUNTERS: Record<string, number> = {
  "forgotten-1:zoneStreak": 500,
  "forgotten-1:abyssalQuartz": 1,
  "forgotten-1:luckStreak": 10,
  "forgotten-2:mist": 250,
  "forgotten-2:temporalBrass": 1,
  "forgotten-2:finalRodStreak": 100,
  "forgotten-3:mutatedTotal": 1000,
  "forgotten-3:galaxy": 500,
  "forgotten-3:prismaticMirror": 500,
  "forgotten-3:perfectStreak": 3,
  "forgotten-4:luckCatches": 2500,
  "forgotten-4:eventHorizon": 1,
  "forgotten-4:pity": 100,
};

/* Spesimen backpack yang dijamin code redeem: jumlah
   salinan per spesies di backpack (spesimen akuarium
   tidak dihitung, karena klaim umpan mengonsumsi dari
   backpack). Hanya salinan yang kurang yang ditambah;
   isi lama tidak pernah dihapus dan tidak diduplikat
   melebihi jumlah itu. Ukuran deterministik dari
   rollSize (roll besar tetap), nilai dasar = basis
   rarity x pengali zona asalnya, rekor ukuran spesimen
   ikut dicatat. */
type BackpackWant = {
  fish: (typeof ALL_FISH)[number];
  zoneId: string;
  zoneMult: number;
  copies: number;
};

function withBackpackSpecimens(
  s: GameState, wants: readonly BackpackWant[], uidPrefix: string,
): { inventory: Specimen[]; records: Record<string, FishRecord> } {
  const inventory: Specimen[] = [...s.systems.inventory];
  const records: Record<string, FishRecord> = { ...s.records };
  const usedUids = new Set(inventory.map((x) => x.uid));
  for (const { fish, zoneId, zoneMult, copies } of wants) {
    const held = inventory.filter((x) => x.fishId === fish.id).length;
    for (let copy = held; copy < copies; copy++) {
      let roll = 0;
      const size = rollSize(
        rarityIndex(fish.rarityId), fish.sizeFactor, null,
        () => (roll++ === 0 ? 0.5 : 0));
      let uid = `${uidPrefix}-${fish.id}`;
      for (let n = 2; usedUids.has(uid); n++) {
        uid = `${uidPrefix}-${fish.id}-${n}`;
      }
      usedUids.add(uid);
      inventory.push({
        uid,
        fishId: fish.id,
        rarityId: fish.rarityId,
        mutationId: null,
        zoneId,
        weightKg: size.weightKg,
        lengthCm: size.lengthCm,
        baseValue: (V1.rarities[rarityIndex(fish.rarityId)]?.base ?? 0) * zoneMult,
        caughtAt: s.clockMs || s.lastSeen,
        favorite: true,
        record: false,
        source: "redeem",
      });
    }
    const specimen = inventory.find((x) => x.fishId === fish.id)
      ?? s.systems.aquarium.displays.find((x) => x.fishId === fish.id);
    if (specimen) {
      const prev = records[fish.id];
      records[fish.id] = {
        bestWeightKg: Math.max(prev?.bestWeightKg ?? 0, specimen.weightKg),
        bestLengthCm: Math.max(prev?.bestLengthCm ?? 0, specimen.lengthCm),
        bestMutationId: prev?.bestMutationId ?? null,
        mutations: prev?.mutations ?? {},
      };
    }
  }
  return { inventory, records };
}

/* Salinan ikan serahan sebanyak kemunculannya di rantai
   misi (Aetherial Relic x3 buat Misi 2+3+4, Chrono
   Leviathan x2 buat Misi 3+4, sisanya x1) supaya keempat
   klaim NPC bisa berurutan tanpa menangkap ulang. */
function surrenderCopies(): Map<string, number> {
  const copies = new Map<string, number>();
  for (const quest of FORGOTTEN_QUESTS) {
    for (const fishId of quest.surrenderFishIds) {
      copies.set(fishId, (copies.get(fishId) ?? 0) + 1);
    }
  }
  return copies;
}

/* Ikan backpack syarat Forgotten di luar ikan Forgotten
   itu sendiri: Void Eel + Obsidian Leviathan serahan
   Misi 1, Reflection Goddess + Prism Leviathan pegangan
   Misi 3, Singularity Whale pegangan Misi 4. */
const FORGOTTEN_REQUIREMENT_FISH: readonly string[] = [
  "kosmik-danau-obsidian", "forgotten-danau-obsidian",
  "reflection-goddess", "forgotten-samudra-cermin",
  "forgotten-inti-samudra-semesta",
];

function forgottenBackpackWants(): BackpackWant[] {
  const surrender = surrenderCopies();
  const copiesFor = (fishId: string): number =>
    Math.max(1, surrender.get(fishId) ?? 0);
  return [
    ...SECRET_FISH.map((fish) => {
      const quest = FORGOTTEN_QUESTS.find((q) => q.fishId === fish.id);
      const zone = quest ? zoneById(quest.zoneId) : ZONES[ZONES.length - 1]!;
      return {
        fish, zoneId: zone.id, zoneMult: zone.mult,
        copies: copiesFor(fish.id),
      };
    }),
    ...FORGOTTEN_REQUIREMENT_FISH.flatMap((fishId) => {
      const fish = ALL_FISH.find((f) => f.id === fishId);
      const zone = ZONES.find((z) => z.fish.some((f) => f.id === fishId));
      return fish && zone
        ? [{
          fish, zoneId: zone.id, zoneMult: zone.mult,
          copies: copiesFor(fish.id),
        }]
        : [];
    }),
  ];
}

/* Counter syarat Forgotten diisi penuh ke targetnya
   (merge-max); counter lain yang sudah ada dipertahankan. */
function fullForgottenCounters(s: GameState): Record<string, number> {
  const counters: Record<string, number> = {
    ...s.secret.forgotten.counters,
  };
  for (const [key, target] of Object.entries(FORGOTTEN_FULL_COUNTERS)) {
    counters[key] = Math.max(target, counters[key] ?? 0);
  }
  return counters;
}

function endgameSkills(
  existing: string[], layer: SkillLayer, capstoneId: string,
): string[] {
  const owned = new Set(existing);
  for (const skill of SKILLS) {
    if (skill.layer === layer && skill.tier < 4) owned.add(skill.id);
  }
  const hasCapstone = SKILLS.some(
    (skill) => skill.layer === layer && skill.tier === 4 && owned.has(skill.id));
  if (!hasCapstone) owned.add(capstoneId);
  return [...owned];
}

function endgameState(
  s: GameState, coinFloor: number, gemFloor: number,
): GameState {
  const collection: Record<string, number> = {};
  for (const fish of ALL_FISH) {
    collection[fish.id] = Math.max(
      1,
      Math.floor(s.collection[fish.id] ?? 0),
      Math.floor(s.indexTesterBackup?.[fish.id] ?? 0),
    );
  }
  const generators: Record<string, number> = { ...s.generators };
  for (const gen of GENERATORS) {
    generators[gen.id] = Math.max(LIVE.levelCap, generators[gen.id] ?? 0);
  }
  const upgrades: Record<string, number> = { ...s.upgrades };
  for (const upg of UPGRADES) {
    upgrades[upg.id] = Math.max(LIVE.levelCap, upgrades[upg.id] ?? 0);
  }
  const finalRod = GEAR_OPTIONS
    .filter((g) => g.slot === "joran")
    .reduce((best, g) => (g.tier > best.tier ? g : best));
  const bossWins: Record<string, number> = { ...s.boss.wins };
  for (const zone of ZONES) {
    bossWins[zone.id] = Math.max(1, bossWins[zone.id] ?? 0);
  }
  const perfectWins = Math.max(16, s.boss.perfectWins);
  const petOwned = { ...s.systems.pet.owned };
  for (const roleId of Object.keys(G8.pet.roles) as (keyof typeof G8.pet.roles)[]) {
    const prev = petOwned[roleId];
    petOwned[roleId] = {
      level: Math.max(G8.pet.maxLevel, prev?.level ?? 0),
      xp: Math.max(G8.pet.xpPerLevel * G8.pet.maxLevel, prev?.xp ?? 0),
      catches: prev?.catches ?? 0,
      goldenHelps: prev?.goldenHelps ?? 0,
    };
  }
  const expeditionFish = { ...s.expedition.fish };
  for (const fish of EXPEDITION_FISH) {
    const prev = expeditionFish[fish.id];
    expeditionFish[fish.id] = {
      count: Math.max(1, prev?.count ?? 0),
      bestWeightKg: prev?.bestWeightKg ?? 0,
    };
  }
  const completedRuns = Math.max(10, s.expedition.completedRuns);
  const pearls = Math.max(ENDGAME_PEARLS, s.pearls);
  /* Backpack: spesimen fisik tiap ikan Lost (rarity
     tertinggi, zona 10-16) + tiap ikan Forgotten + ikan
     syarat Forgotten lain (forgottenBackpackWants;
     sebagian sudah termasuk ikan Lost, jadi digabung per
     spesies dengan salinan terbanyak). Ikan serahan
     disediakan sebanyak kemunculannya di rantai misi
     supaya keempat klaim NPC bisa berurutan tanpa
     menangkap ulang. Klaim ulang code hanya menambah
     salinan yang kurang (mis. sesudah terkonsumsi
     klaim/gagal minigame). */
  const lostIdx = rarityIndex("iconic");
  const wantByFish = new Map<string, BackpackWant>();
  for (const want of [
    ...ZONES.flatMap((zone) => zone.fish
      .filter((fish) => rarityIndex(fish.rarityId) >= lostIdx)
      .map((fish) => ({
        fish, zoneId: zone.id, zoneMult: zone.mult, copies: 1,
      }))),
    ...forgottenBackpackWants(),
  ]) {
    const prev = wantByFish.get(want.fish.id);
    if (!prev || want.copies > prev.copies) {
      wantByFish.set(want.fish.id, want);
    }
  }
  const { inventory, records } = withBackpackSpecimens(
    s, [...wantByFish.values()], "endgame");
  /* Umpan khusus yang sedang terpasang dilepas di secret
     di bawah, jadi sesudah klaim code ini pemain selalu
     bisa langsung klaim umpan berikutnya ke NPC. */
  const forgottenCounters = fullForgottenCounters(s);
  return {
    ...s,
    coins: Math.max(coinFloor, s.coins),
    gems: Math.max(gemFloor, s.gems),
    runEarned: Math.max(coinFloor, s.runEarned),
    lifetimeEarned: Math.max(coinFloor, s.lifetimeEarned),
    catches: Math.max(50_000, s.catches),
    casts: Math.max(60_000, s.casts),
    crits: Math.max(1_000, s.crits),
    goldenCaught: Math.max(50, s.goldenCaught),
    reelWins: Math.max(100, s.reelWins),
    perfectReels: Math.max(25, s.perfectReels),
    mutationsCaught: Math.max(100, s.mutationsCaught),
    ilahiCaught: Math.max(10, s.ilahiCaught),
    kosmikCaught: Math.max(10, s.kosmikCaught),
    zoneId: ZONES[ZONES.length - 1]!.id,
    unlockedZoneIds: ZONES.map((z) => z.id),
    highestZoneEver: Math.max(ZONES.length, s.highestZoneEver),
    prestigeCount: Math.max(10, s.prestigeCount),
    pelayaranCount: Math.max(2, s.pelayaranCount),
    generators,
    generatorsBought: Math.max(
      GENERATORS.length * LIVE.levelCap, s.generatorsBought),
    upgrades,
    collection,
    records,
    indexTesterBackup: null,
    claimed: [...new Set([...s.claimed, ...ACHIEVEMENTS.map((a) => a.id)])],
    tutorialStep: 99,
    pearls,
    pearlsTotal: Math.max(pearls, s.pearlsTotal),
    musimSkills: endgameSkills(s.musimSkills, "musim", "koleksi-hidup"),
    pelayaranSkills: endgameSkills(
      s.pelayaranSkills, "pelayaran", "inti-samudra"),
    gear: {
      owned: [...new Set([
        ...s.gear.owned, ...GEAR_OPTIONS.map((g) => g.id),
      ])],
      equipped: { ...s.gear.equipped, joran: finalRod.id },
    },
    boss: {
      ...s.boss,
      wins: bossWins,
      attempts: Math.max(16, perfectWins, s.boss.attempts),
      perfectWins,
    },
    expedition: {
      ...s.expedition,
      totalRuns: Math.max(completedRuns, s.expedition.totalRuns),
      completedRuns,
      fish: expeditionFish,
      active: null,
    },
    secret: {
      auroraEpic: s.secret.auroraEpic,
      ready: [],
      forgotten: {
        completed: FORGOTTEN_QUESTS.map((q) => q.id),
        baitQuestId: null,
        counters: forgottenCounters,
      },
    },
    storyRead: ZONES.map((z) => z.id),
    eventChoices: Math.max(5, s.eventChoices),
    dailyMissionsClaimed: Math.max(20, s.dailyMissionsClaimed),
    systems: {
      ...s.systems,
      inventory,
      pet: {
        ...s.systems.pet,
        owned: petOwned,
        activeId: s.systems.pet.activeId ?? "kucing",
      },
      aquarium: {
        ...s.systems.aquarium,
        level: Math.max(G8.aquarium.maxLevel, s.systems.aquarium.level),
      },
      cooking: {
        ...s.systems.cooking,
        level: Math.max(G8.cooking.maxLevel, s.systems.cooking.level),
      },
      market: {
        ...s.systems.market,
        level: Math.max(G8.market.maxLevel, s.systems.market.level),
      },
    },
  };
}

/* 4 misi Forgotten langsung selesai penuh dari code
   redeem pemilik (sekali per save): merge-max hanya di
   bidang misi itu, progres lain (zona, mata uang,
   crew/talent, gear, pengaturan) tidak disentuh.
   Keempat misi berstatus selesai DAN semua baris
   syaratnya penuh: counter syarat di targetnya, codex
   syaratnya terbuka di index (Zona 12 buat Misi 2 dan
   Zona 1-15 buat Misi 4, termasuk ikan Lost Zona 10-15),
   ikan serahan + pegangan ada di backpack dalam jumlah
   cukup buat klaim keempatnya berurutan, umpan yang
   sedang terpasang dilepas. Keempat ikan Forgotten
   masuk index + backpack sebagai spesimen favorit,
   lengkap dengan rekor ukurannya. Ikan Zona 16 di luar
   syarat misi tidak dibuka. Jumlah tangkapan lama/
   cadangan tester yang lebih besar dipertahankan dan
   cadangan tester tidak dihapus. */
function forgottenFullState(s: GameState): GameState {
  const collection: Record<string, number> = { ...s.collection };
  const codexFish = [
    ...ZONES.slice(0, 15).flatMap((zone) => zone.fish),
    ...SECRET_FISH,
  ];
  for (const fish of codexFish) {
    collection[fish.id] = Math.max(
      1,
      Math.floor(collection[fish.id] ?? 0),
      Math.floor(s.indexTesterBackup?.[fish.id] ?? 0),
    );
  }
  const { inventory, records } = withBackpackSpecimens(
    s, forgottenBackpackWants(), "forgotten-full");
  return {
    ...s,
    collection,
    records,
    secret: {
      auroraEpic: s.secret.auroraEpic,
      ready: [],
      forgotten: {
        completed: FORGOTTEN_QUESTS.map((q) => q.id),
        baitQuestId: null,
        counters: fullForgottenCounters(s),
      },
    },
    systems: { ...s.systems, inventory },
  };
}

export function redeemCode(s: GameState, hash: string): RedeemResult {
  const def = redeemCodeByHash(hash);
  const currentCount = ALL_FISH
    .filter((fish) => (s.collection[fish.id] ?? 0) > 0).length;
  if (!def) {
    return {
      state: s, ok: false, reason: "salah", effect: null,
      coins: 0, gems: 0,
      collectionCount: currentCount, collectionTotal: ALL_FISH.length,
    };
  }
  if (!def.repeatable && s.redeemedCodes.includes(def.hash)) {
    return {
      state: s, ok: false, reason: "sudah", effect: def.effect,
      coins: 0, gems: 0,
      collectionCount: currentCount, collectionTotal: ALL_FISH.length,
    };
  }

  if (def.effect === "index-empty") {
    const backup: Record<string, number> = { ...(s.indexTesterBackup ?? {}) };
    for (const fish of ALL_FISH) {
      const count = Math.floor(s.collection[fish.id] ?? 0);
      if (count > 0) backup[fish.id] = Math.max(backup[fish.id] ?? 0, count);
    }
    return {
      ok: true, reason: "ok", effect: def.effect, coins: 0, gems: 0,
      collectionCount: 0, collectionTotal: ALL_FISH.length,
      state: {
        ...s,
        collection: {},
        indexTesterBackup: backup,
        redeemedCodes: [...s.redeemedCodes, def.hash],
      },
    };
  }

  if (def.effect === "index-full") {
    const collection: Record<string, number> = {};
    for (const fish of ALL_FISH) {
      collection[fish.id] = Math.max(
        1,
        Math.floor(s.collection[fish.id] ?? 0),
        Math.floor(s.indexTesterBackup?.[fish.id] ?? 0),
      );
    }
    return {
      ok: true, reason: "ok", effect: def.effect, coins: 0, gems: 0,
      collectionCount: ALL_FISH.length, collectionTotal: ALL_FISH.length,
      state: {
        ...s,
        collection,
        indexTesterBackup: null,
        /* Ikan Forgotten yang tadinya siap ditangkap sekarang
           sudah terbuka di index, jadi penjaminnya tidak
           perlu memaksa tangkapan duplikat berikutnya. */
        secret: { ...s.secret, ready: [] },
        redeemedCodes: [...s.redeemedCodes, def.hash],
      },
    };
  }

  if (def.effect === "endgame") {
    const state = endgameState(s, def.minCoins, def.gems);
    return {
      ok: true, reason: "ok", effect: def.effect,
      coins: Math.max(0, state.coins - s.coins),
      gems: Math.max(0, state.gems - s.gems),
      collectionCount: ALL_FISH.length,
      collectionTotal: ALL_FISH.length,
      state,
    };
  }

  if (def.effect === "forgotten-full") {
    const state = forgottenFullState(s);
    return {
      ok: true, reason: "ok", effect: def.effect, coins: 0, gems: 0,
      collectionCount: ALL_FISH
        .filter((fish) => (state.collection[fish.id] ?? 0) > 0).length,
      collectionTotal: ALL_FISH.length,
      state: {
        ...state,
        redeemedCodes: [...s.redeemedCodes, def.hash],
      },
    };
  }

  const coins = Math.max(def.minCoins, def.cpsMinutes * 60 * cpsOf(s));
  return {
    ok: true, reason: "ok", effect: def.effect, coins, gems: def.gems,
    collectionCount: currentCount, collectionTotal: ALL_FISH.length,
    state: {
      ...earn(s, coins),
      gems: s.gems + def.gems,
      redeemedCodes: [...s.redeemedCodes, def.hash],
    },
  };
}

/* Penghasilan offline masuk box freezer di belakang
   character, BUKAN langsung dompet: tanpa tanda apa pun,
   uang baru nambah saat box dipencet
   (claimOfflineBox). Box tersimpan di save dan menumpuk
   antar login bila belum dibuka; lastSeen dimajukan supaya
   reload tidak dobel. Semua penghasilan offline masuk box,
   tanpa pengecualian jeda sebentar. */
export function applyOffline(
  s: GameState, nowMs: number,
): { state: GameState; gain: number; elapsedSec: number; petGain: number } {
  const elapsedSec = Math.max(0, (nowMs - s.lastSeen) / 1000);
  const gain = offlineGain(s, elapsedSec);
  /* Pet berburu offline diagregasi pada faktor peran (Bimo 45%,
     pet lain 20%), dibatasi cap offline yang sama. Tanpa
     spesimen, mutasi, atau Ikan Emas offline. */
  let petGain = 0;
  const petId = s.systems.pet.activeId;
  if (petId && elapsedSec > 0) {
    const params = petRoleParams(petId);
    const credited = Math.min(offlineCapSec(s), elapsedSec);
    const catches = credited / params.intervalSec * params.offlineFactor;
    petGain = catches * petCatchValue(s);
  }
  const total = gain + petGain;
  if (total <= 0) return { state: s, gain: 0, elapsedSec, petGain: 0 };
  const prev = s.offlineBox;
  return {
    gain: total, elapsedSec, petGain,
    state: {
      ...s,
      lastSeen: nowMs,
      offlineBox: {
        coins: (prev?.coins ?? 0) + total,
        petGain: (prev?.petGain ?? 0) + petGain,
        elapsedSec: (prev?.elapsedSec ?? 0) + elapsedSec,
        capSec: offlineCapSec(s),
        ratePct: Math.round(offlineRate(s) * 100),
      },
    },
  };
}

/* Buka box freezer: koin offline baru masuk dompet di sini,
   sekali saja — box kosong sesudahnya, pencet lagi nol. */
export function claimOfflineBox(
  s: GameState,
): { state: GameState; gain: number } {
  const box = s.offlineBox;
  if (!box || box.coins <= 0) return { state: s, gain: 0 };
  return {
    gain: box.coins,
    state: { ...earn(s, box.coins), offlineBox: null },
  };
}

export function applyTick(s: GameState, dtSec: number): GameState {
  const gain = tickGain(s, dtSec);
  if (gain <= 0) return s;
  return earn(s, gain);
}


/* ---------- Peralatan (Giliran 7) ---------- */

export function buyGear(
  s: GameState, id: string,
): { state: GameState; ok: boolean; name: string; cost: number; reason: string } {
  const option = gearById(id);
  if (!option) return { state: s, ok: false, name: "", cost: 0, reason: "Unknown gear." };
  const cost = gearCost(option);
  if (s.gear.owned.includes(id)) {
    return { state: s, ok: false, name: option.name, cost, reason: "Already owned." };
  }
  if (unlockedCount(s) < option.unlockZone) {
    return {
      state: s, ok: false, name: option.name, cost,
      reason: `Unlock Zone ${option.unlockZone} first.`,
    };
  }
  if (s.coins < cost) {
    return { state: s, ok: false, name: option.name, cost, reason: "Not enough coins yet." };
  }
  return {
    ok: true, name: option.name, cost, reason: "",
    state: {
      ...s,
      coins: s.coins - cost,
      gear: {
        owned: [...s.gear.owned, id],
        equipped: { ...s.gear.equipped, [option.slot]: id },
      },
    },
  };
}

export function equipGear(
  s: GameState, id: string,
): { state: GameState; ok: boolean; name: string } {
  const option = gearById(id);
  if (!option || !s.gear.owned.includes(id)) {
    return { state: s, ok: false, name: option?.name ?? "" };
  }
  return {
    ok: true, name: option.name,
    state: {
      ...s,
      gear: {
        ...s.gear,
        equipped: { ...s.gear.equipped, [option.slot]: id },
      },
    },
  };
}

/* ---------- Jam efektif, event, misi (Giliran 7) ---------- */

/* Majukan jam efektif (high-water). Jam perangkat yang mundur
   tidak menggerakkan apa pun; jam yang maju jauh hanya membuka
   periode saat ini (tidak ada hadiah periode yang terlewat). */
export function advanceClock(s: GameState, nowMs: number): GameState {
  const clockMs = Math.max(s.clockMs, nowMs);
  let next: GameState = clockMs === s.clockMs ? s : { ...s, clockMs };
  const buffs = next.systems.cooking.buffs.filter((b) => b.until > clockMs);
  if (buffs.length !== next.systems.cooking.buffs.length) {
    next = {
      ...next,
      systems: {
        ...next.systems,
        cooking: { ...next.systems.cooking, buffs },
      },
    };
  }
  next = ensureMissions(next);
  next = maybeOfferEvent(next);
  return next;
}

export function maybeOfferEvent(s: GameState): GameState {
  const now = s.clockMs;
  let event = { ...s.event };
  if (event.offerId && now >= event.offerExpiresAt) {
    event = {
      ...event, offerId: "",
      cooldownUntil: Math.max(event.cooldownUntil, now + G7.event.cooldownSec * 1000),
    };
  }
  if (event.activeId && now >= event.activeUntil) {
    event = { ...event, activeId: "", activeChoiceId: "", activeUntil: 0 };
  }
  const slot = eventSlotAt(now);
  if (!event.offerId && !event.activeId &&
      now >= event.cooldownUntil &&
      unlockedCount(s) >= G7.event.unlockZone &&
      slot !== event.lastOfferSlot) {
    const offer = eventOfferForSlot(slot);
    event = {
      ...event,
      lastOfferSlot: slot,
      offerId: offer?.id ?? "",
      offerExpiresAt: offer ? now + G7.event.offerWindowSec * 1000 : 0,
    };
  }
  return JSON.stringify(event) === JSON.stringify(s.event)
    ? s : { ...s, event };
}

export function chooseEvent(
  s: GameState, choiceId: string, rng: () => number = Math.random,
): { state: GameState; ok: boolean; label: string; coins: number; travelZoneId: string | null } {
  const def = eventById(s.event.offerId);
  const choice = def?.choices.find((c) => c.id === choiceId);
  if (!def || !choice || s.clockMs >= s.event.offerExpiresAt) {
    return { state: s, ok: false, label: "", coins: 0, travelZoneId: null };
  }
  let coins = 0;
  if (choice.coinHoursCps) {
    const raw = choice.coinHoursCps * 3600 * cpsOf(s);
    const cap = G7.event.coinCapFracLifetime * Math.max(s.lifetimeEarned, 1);
    coins = Math.min(raw, Math.max(cap, 100 * zoneById(s.zoneId).mult));
  }
  let travelZoneId: string | null = null;
  let zoneId = s.zoneId;
  if (choice.travelRandom) {
    const others = s.unlockedZoneIds.filter((id) => id !== s.zoneId);
    if (others.length > 0) {
      travelZoneId = others[Math.floor(rng() * others.length)] ?? null;
      if (travelZoneId) zoneId = travelZoneId;
    }
  }
  const hasBuff = Object.keys(choice.mods).length > 0;
  return {
    ok: true, label: choice.label, coins, travelZoneId,
    state: {
      ...earn(s, coins),
      zoneId,
      mechanic: travelZoneId
        ? { ...s.mechanic, gema: 0, surya: 0 } : s.mechanic,
      eventChoices: s.eventChoices + 1,
      event: {
        ...s.event,
        offerId: "", offerExpiresAt: 0,
        activeId: hasBuff ? def.id : "",
        activeChoiceId: hasBuff ? choice.id : "",
        activeUntil: hasBuff ? s.clockMs + G7.event.buffSec * 1000 : 0,
        cooldownUntil: s.clockMs +
          (hasBuff ? G7.event.buffSec : 0) * 1000 +
          G7.event.cooldownSec * 1000,
      },
    },
  };
}

export function declineEvent(s: GameState): GameState {
  if (!s.event.offerId) return s;
  return {
    ...s,
    event: {
      ...s.event, offerId: "", offerExpiresAt: 0,
      cooldownUntil: s.clockMs + G7.event.cooldownSec * 1000,
    },
  };
}

/* ---------- Misi harian/mingguan ---------- */

function pickMissions(
  s: GameState, periodKey: string, weekly: boolean,
): MissionEntry[] {
  const count = weekly ? G7.missions.weeklyCount : G7.missions.dailyCount;
  const zones = unlockedCount(s);
  /* Target cocok tahap pemain dan tidak memaksa sistem yang
     belum terbuka: syarat zona template adalah gerbang sistemnya
     (pet zona 4, masak zona 6, pasar zona 7, dst). Metrik
     keadaan yang sudah mentok (koleksi/peralatan lengkap) tidak
     dipilih karena target tambahannya mustahil. */
  const eligible = MISSION_TEMPLATES.filter((m) => {
    if (zones < m.minZone) return false;
    if (m.metric === "species" &&
        missionMetricValue(s, "species") >= ALL_FISH.length) return false;
    if (m.metric === "gearOwned" &&
        missionMetricValue(s, "gearOwned") >= GEAR_OPTIONS.length) {
      return false;
    }
    return true;
  });
  const seedBase = [...periodKey].reduce(
    (acc, ch) => acc * 31 + ch.charCodeAt(0), weekly ? 17 : 7);
  const ranked = eligible
    .map((m, i) => ({ m, rank: slotHash(seedBase + i * 101, weekly ? 53 : 41) }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count);
  const hours = weekly
    ? G7.missions.weeklyHoursCpsEach : G7.missions.dailyHoursCpsEach;
  const rawReward = hours * 3600 * cpsOf(s);
  const cap = G7.missions.coinCapFracLifetime * Math.max(s.lifetimeEarned, 1);
  const reward = Math.max(
    50 * zoneById(s.zoneId).mult,
    Math.min(rawReward, Math.max(cap, 50 * zoneById(s.zoneId).mult)),
  );
  const stageScale = weekly ? contractWeeklyScaleFor(zones) : 1;
  return ranked.map(({ m }) => {
    /* Metrik keadaan (peralatan/spesies): target adalah nilai
       sekarang + tambahan, jadi tidak pernah sudah terpenuhi
       gratis dan tidak mustahil selama belum mentok. Metrik
       penghitung: baseline saat periode dibuat, target mingguan
       diskalakan tahap pemain. */
    if (m.metric === "species" || m.metric === "gearOwned") {
      const inc = GH.contracts.absoluteIncrement[m.metric];
      const current = missionMetricValue(s, m.metric);
      const max = m.metric === "species"
        ? ALL_FISH.length : GEAR_OPTIONS.length;
      return {
        templateId: m.id,
        target: Math.min(max, current + (weekly ? inc.weekly : inc.daily)),
        baseline: 0,
        rewardCoins: reward,
        claimed: false,
      };
    }
    const baseTarget = weekly ? m.weeklyTarget : m.dailyTarget;
    return {
      templateId: m.id,
      target: Math.max(1, Math.round(baseTarget * stageScale)),
      baseline: missionMetricValue(s, m.metric),
      rewardCoins: reward,
      claimed: false,
    };
  });
}

/* Pangkas daftar tertunda ke cap: yang sudah selesai tidak
   pernah dibuang (hadiah yang sudah earned), yang belum
   selesai tertua dibuang lebih dulu. Aturan ini tertulis di
   UI supaya tidak ada yang hilang diam-diam. */
function trimCarryover(
  s: GameState, carryover: CarryoverEntry[],
): CarryoverEntry[] {
  const cap = GH.contracts.carryoverCap;
  if (carryover.length <= cap) return carryover;
  const done = carryover.filter((e) => missionProgress(s, e).done);
  const pending = carryover.filter((e) => !missionProgress(s, e).done);
  const keepPending = Math.max(0, cap - done.length);
  return [...done, ...pending.slice(pending.length - keepPending)]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey));
}

/* Buat/ganti periode misi bila kunci berubah. Kunci dari jam
   efektif tersinkron server (clockMs), bukan jam perangkat
   mentah. Progres tidak hilang karena prestige: metriknya
   penghitung seumur hidup / keadaan yang tetap. */
export function ensureMissions(s: GameState): GameState {
  if (unlockedCount(s) < G7.missions.unlockZone) return s;
  const dailyKey = dailyKeyAt(s.clockMs);
  const weeklyKey = weeklyKeyAt(s.clockMs);
  let missions: MissionsState = s.missions;
  let changed = false;
  /* Periode berganti: yang belum terklaim tidak hilang, tetapi
     pindah ke daftar tertunda dengan progres + hadiah yang sama
     dan tetap bisa diselesaikan/diklaim kapan pun. Kontrak
     baru hanya dibuat saat pemain membuka game, jadi absen
     berminggu-minggu tidak menumpuk kontrak dan tidak ada
     hukuman bolos. Jam mundur tidak mengganti periode. */
  const rollover = (
    entries: MissionEntry[], period: "daily" | "weekly",
    periodKey: string,
  ): CarryoverEntry[] => entries
    .filter((e) => !e.claimed)
    .map((e) => ({ ...e, period, periodKey }));
  if (!missions.dailyKey || dailyKey > missions.dailyKey) {
    const carryover = missions.dailyKey
      ? [...missions.carryover,
          ...rollover(missions.daily, "daily", missions.dailyKey)]
      : missions.carryover;
    missions = {
      ...missions, dailyKey,
      daily: pickMissions(s, dailyKey, false), carryover,
    };
    changed = true;
  }
  if (!missions.weeklyKey || weeklyKey > missions.weeklyKey) {
    const carryover = missions.weeklyKey
      ? [...missions.carryover,
          ...rollover(missions.weekly, "weekly", missions.weeklyKey)]
      : missions.carryover;
    missions = {
      ...missions, weeklyKey,
      weekly: pickMissions(s, weeklyKey, true), carryover,
    };
    changed = true;
  }
  if (changed) {
    missions = {
      ...missions,
      carryover: trimCarryover(s, missions.carryover),
    };
    return { ...s, missions };
  }
  return s;
}

export function missionProgress(
  s: GameState, entry: MissionEntry,
): { current: number; target: number; done: boolean } {
  const template = missionTemplateById(entry.templateId);
  if (!template) return { current: 0, target: entry.target, done: false };
  const current = Math.max(
    0, missionMetricValue(s, template.metric) - entry.baseline);
  return { current, target: entry.target, done: current >= entry.target };
}

export function claimMission(
  s: GameState, weekly: boolean, templateId: string,
  periodKey?: string,
): { state: GameState; coins: number; name: string } {
  const template = missionTemplateById(templateId);
  if (!template) return { state: s, coins: 0, name: "" };
  const period = weekly ? "weekly" : "daily";
  /* Kontrak tertunda diklaim dengan kunci periodenya supaya
     template yang sama dari minggu berbeda tidak tertukar;
     tanpa kunci, periode berjalan dicoba dulu lalu tertunda
     tertua yang cocok. */
  const carryIndex = s.missions.carryover.findIndex((e) =>
    e.period === period && e.templateId === templateId &&
    (periodKey === undefined || e.periodKey === periodKey));
  const list = weekly ? s.missions.weekly : s.missions.daily;
  const current = periodKey === undefined
    ? list.find((e) => e.templateId === templateId) : undefined;
  const entry = current ??
    (carryIndex >= 0 ? s.missions.carryover[carryIndex] : undefined);
  if (!entry || entry.claimed || !missionProgress(s, entry).done) {
    return { state: s, coins: 0, name: "" };
  }
  const fromCarryover = !current;
  const mark = (entries: MissionEntry[]) => entries.map((e) =>
    e.templateId === templateId ? { ...e, claimed: true } : e);
  return {
    coins: entry.rewardCoins,
    name: template.name.replace("{n}", String(entry.target)),
    state: {
      ...earn(s, entry.rewardCoins),
      dailyMissionsClaimed: s.dailyMissionsClaimed + (weekly ? 0 : 1),
      weeklyMissionsClaimed: s.weeklyMissionsClaimed + (weekly ? 1 : 0),
      missions: {
        ...s.missions,
        daily: !weekly && !fromCarryover ? mark(s.missions.daily)
          : s.missions.daily,
        weekly: weekly && !fromCarryover ? mark(s.missions.weekly)
          : s.missions.weekly,
        carryover: fromCarryover
          ? s.missions.carryover.filter((_, i) => i !== carryIndex)
          : s.missions.carryover,
      },
    },
  };
}

/* Klaim semua (nomor 89): achievement + misi harian + mingguan
   yang memang sudah selesai dan belum diklaim. Yang belum
   selesai tidak disentuh; hasil menunjukkan jumlah + hadiah. */
export function claimAllRewards(s: GameState): {
  state: GameState; count: number; gems: number; coins: number;
} {
  let state = s;
  let count = 0;
  let coins = 0;
  for (const weekly of [false, true]) {
    const list = weekly ? state.missions.weekly : state.missions.daily;
    for (const entry of list) {
      if (entry.claimed || !missionProgress(state, entry).done) continue;
      const result = claimMission(state, weekly, entry.templateId);
      if (result.coins > 0) {
        state = result.state;
        count += 1;
        coins += result.coins;
      }
    }
  }
  /* Kontrak tertunda yang sudah selesai ikut terklaim semua. */
  for (const entry of [...state.missions.carryover]) {
    if (entry.claimed || !missionProgress(state, entry).done) continue;
    const result = claimMission(
      state, entry.period === "weekly", entry.templateId, entry.periodKey);
    if (result.coins > 0) {
      state = result.state;
      count += 1;
      coins += result.coins;
    }
  }
  const achievements = claimAllAchievements(state);
  state = achievements.state;
  count += achievements.count;
  return { state, count, gems: achievements.gems, coins };
}

/* ---------- Bos per zona ---------- */

export function resolveBoss(
  s: GameState, zoneId: string, outcome: "win" | "fail",
  opts: { perfect?: boolean; reward?: number } = {},
): { state: GameState; coins: number; gems: number } {
  const todayKey = dailyKeyAt(s.clockMs);
  if (outcome === "fail") {
    return {
      coins: 0, gems: 0,
      state: {
        ...s,
        boss: {
          ...s.boss,
          attempts: s.boss.attempts + 1,
          cooldownUntil: {
            ...s.boss.cooldownUntil,
            [zoneId]: s.clockMs + G7.boss.failCooldownSec * 1000,
          },
        },
      },
    };
  }
  const winsBefore = s.boss.wins[zoneId] ?? 0;
  const zoneIndex = ZONES.findIndex((z) => z.id === zoneId);
  const group = Math.min(3, Math.max(0, Math.floor(zoneIndex / 4)));
  const gems = winsBefore === 0
    ? (G7.boss.firstWinGemsByGroup[group] ?? 0) : 0;
  const coins = opts.reward ?? bossReward({ ...s, zoneId });
  /* Kemenangan bos tidak lagi syarat Forgotten: misi NPC
     di engine/forgotten.ts yang menentukan. */
  const wins = { ...s.boss.wins, [zoneId]: winsBefore + 1 };
  return {
    coins, gems,
    state: {
      ...earn(s, coins),
      gems: s.gems + gems,
      boss: {
        ...s.boss,
        wins,
        attempts: s.boss.attempts + 1,
        perfectWins: s.boss.perfectWins + (opts.perfect ? 1 : 0),
        lastWinDay: { ...s.boss.lastWinDay, [zoneId]: todayKey },
        cooldownUntil: { ...s.boss.cooldownUntil, [zoneId]: 0 },
      },
    },
  };
}

/* ---------- Cerita zona ---------- */

export function markStoryRead(s: GameState, zoneId: string): GameState {
  if (!s.unlockedZoneIds.includes(zoneId) || s.storyRead.includes(zoneId)) {
    return s;
  }
  return { ...s, storyRead: [...s.storyRead, zoneId] };
}

export const setSound = (s: GameState, sound: boolean): GameState => ({ ...s, sound });

/* Pengaturan presentasi Giliran 9: murni tampilan/suara, tidak
   menyentuh koin/progres/peluang apa pun. */
export const setFxQuality = (s: GameState, fxQuality: GameState["fxQuality"]): GameState =>
  ({ ...s, fxQuality });
export const setFxReducedMotion = (s: GameState, fxReducedMotion: boolean): GameState =>
  ({ ...s, fxReducedMotion });
export const setFxVibrate = (s: GameState, fxVibrate: boolean): GameState =>
  ({ ...s, fxVibrate });
/* Mute utama tidak lagi ada di Pengaturan (dihapus atas
   permintaan Andrian): tingkat volume 0 = mati. Menaikkan
   volume di atas 0 menyalakan lagi flag sound, supaya save
   lama yang sempat ter-mute utama tidak terkunci bisu. */
export const setVolumes = (
  s: GameState, patch: { sfxVolume?: number; musicVolume?: number },
): GameState => ({
  ...s,
  sound: (patch.sfxVolume ?? 0) > 0 || (patch.musicVolume ?? 0) > 0
    ? true
    : s.sound,
  sfxVolume: patch.sfxVolume === undefined ? s.sfxVolume
    : Math.min(1, Math.max(0, patch.sfxVolume)),
  musicVolume: patch.musicVolume === undefined ? s.musicVolume
    : Math.min(1, Math.max(0, patch.musicVolume)),
});
export const setNotation = (s: GameState, notation: Notation): GameState => ({ ...s, notation });
export const markNotationNoticeSeen = (s: GameState): GameState =>
  s.notationNoticeSeen ? s : { ...s, notationNoticeSeen: true };

/* Banner pembaruan ditutup: catat versinya supaya banner
   yang sama tidak tampil lagi; versi catatan berikutnya
   tampil sekali lagi. Murni penanda tampilan. */
export const markWhatsNewSeen = (s: GameState, version: string): GameState =>
  s.whatsNewSeenVersion === version
    ? s
    : { ...s, whatsNewSeenVersion: version };

/* Onboarding Giliran 10: langkah 0..4, 99 = selesai/dilewati.
   Murni penanda tampilan, tidak menyentuh progres. */
export const setTutorialStep = (s: GameState, step: number): GameState => {
  const next = step >= 99 ? 99 : Math.min(4, Math.max(0, Math.floor(step)));
  return s.tutorialStep === next ? s : { ...s, tutorialStep: next };
};
