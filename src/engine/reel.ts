/* Mesin murni minigame tarik ikan: pola perlawanan, kekuatan ikan,
   dan satu langkah simulasi. Dipakai komponen ReelMinigame dan
   sim/reel-test.ts persis sama. Angka rasa ada di data/reel.ts dan
   tidak diubah di Giliran 3. */
import { REEL_CONFIG, type ReelPatternId } from "../data/reel";

/* Pola melekat pada spesies (zona + rarity), jadi ikan yang sama
   selalu melawan dengan cara yang sama dan bisa dipelajari.
   Kolam Desa: Gurame Sultan = Pengecoh, Koi Emas = Penarik Sabar,
   Naga Kolam = Pemberontak. */
export function patternForFish(
  zoneIndex: number, rarity: number, slotIndex: number = rarity,
): ReelPatternId {
  const ids: ReelPatternId[] = ["penarik", "pemberontak", "pengecoh"];
  /* slotIndex = posisi spesies di zonanya; ikan lama slotnya sama
     dengan indeks rarity-nya jadi polanya tidak berubah, ikan
     keenam zona 9-12 (slot 5) polanya beda dari slot 4. */
  return ids[(zoneIndex * 5 + slotIndex) % ids.length] ?? "penarik";
}

/* Generator acak kecil ber-seed supaya pola Pengecoh bisa
   disimulasikan persis sama di tes dan di game. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type ForcePhase = "tenang" | "melawan" | "berontak";

/* Kekuatan perlawanan ikan pada detik t (0 = lemas, ~1 = berontak
   penuh, bisa >1 untuk rarity tinggi setelah forceScale). */
export function forceAt(
  pattern: ReelPatternId,
  t: number,
  seed: number,
  rarity: number,
): { force: number; phase: ForcePhase } {
  const scale = REEL_CONFIG.forceScaleByRarity[rarity] ?? 1;
  let raw: number;
  if (pattern === "penarik") {
    /* Gelombang sinus lambat ±0,19 di sekitar 0,52, periode ±7 detik,
       plus gelombang kecil kedua supaya tidak monoton. */
    const phase = (seed % 628) / 100;
    raw = 0.52 + 0.19 * Math.sin(t * 0.9 + phase) + 0.05 * Math.sin(t * 2.3 + phase * 2);
  } else if (pattern === "pemberontak") {
    /* Siklus 2,6 detik: tenang 1,4 dtk (0,25), ancang-ancang
       0,35 dtk (naik ke 0,6), berontak 0,85 dtk (1,05). */
    const cycle = (t + (seed % 26) / 10) % 2.6;
    if (cycle < 1.4) raw = 0.25 + 0.04 * Math.sin(t * 3);
    else if (cycle < 1.75) raw = 0.25 + ((cycle - 1.4) / 0.35) * 0.4;
    else raw = 1.05;
  } else {
    /* Pengecoh: nilai baru tiap 0,55-0,9 detik dari urutan acak
       ber-seed. 30% tenang (0,15-0,35), 40% melawan (0,45-0,7),
       30% menyentak (0,85-1,05). Transisi dihaluskan 0,12 detik
       supaya tetap terbaca mata, bukan teleport. */
    const rand = mulberry32(seed);
    let segStart = 0;
    let prev = 0.4;
    let cur = 0.4;
    let segLen = 0.7;
    while (segStart + segLen <= t) {
      prev = cur;
      segStart += segLen;
      const roll = rand();
      cur = roll < 0.3 ? 0.15 + rand() * 0.2 : roll < 0.7 ? 0.45 + rand() * 0.25 : 0.85 + rand() * 0.2;
      segLen = 0.55 + rand() * 0.35;
    }
    const into = t - segStart;
    raw = into < 0.12 ? prev + (cur - prev) * (into / 0.12) : cur;
  }
  const force = Math.max(0.05, raw * scale);
  const phase: ForcePhase = force >= 0.82 ? "berontak" : force >= 0.45 ? "melawan" : "tenang";
  return { force, phase };
}

export type ReelState = {
  progress: number; // 0 = ikan kabur, 1 = ikan tertangkap
  tension: number; // 0 = kendur, 1 = senar putus
  elapsed: number;
  force: number;
  phase: ForcePhase;
  outcome: "playing" | "win" | "fail";
  failReason: "putus" | "kabur" | "waktu" | null;
};

/* Opsi skill Senar Lentur (Giliran 5): tegangan awal lebih rendah
   dan kenaikan tegangan lebih lambat. Default = rasa Giliran 2. */
export type ReelOptions = {
  startTension?: number;
  tensionGainFactor?: number;
  /* Peralatan Giliran 7: reel torsi menarik lebih cepat,
     tegangan turun lebih lambat/cepat saat melepas. */
  reelRateFactor?: number;
  recoverFactor?: number;
  /* Bos: fase berikutnya mulai dari progress/tegangan ini. */
  startProgress?: number;
  maxDurationSec?: number;
};

export function initialReelState(opts: ReelOptions = {}): ReelState {
  return {
    progress: opts.startProgress ?? REEL_CONFIG.startProgress,
    tension: opts.startTension ?? REEL_CONFIG.startTension,
    elapsed: 0,
    force: 0.4,
    phase: "tenang",
    outcome: "playing",
    failReason: null,
  };
}

/* Satu langkah simulasi. dt dalam detik (di-clamp pemanggil). */
export function stepReel(
  state: ReelState,
  holding: boolean,
  dt: number,
  pattern: ReelPatternId,
  seed: number,
  rarity: number,
  opts: ReelOptions = {},
): ReelState {
  if (state.outcome !== "playing") return state;
  const cfg = REEL_CONFIG;
  const elapsed = state.elapsed + dt;
  const { force, phase } = forceAt(pattern, elapsed, seed, rarity);
  let { progress, tension } = state;
  if (holding) {
    const reelScale = cfg.reelScaleByRarity[rarity] ?? 1;
    progress += cfg.reelRate * reelScale * (opts.reelRateFactor ?? 1) *
      (1 - cfg.reelForcePenalty * Math.min(force, 1.2)) * dt;
    tension += (cfg.tensionGainBase + cfg.tensionGainForce * Math.pow(force, 1.6)) *
      (opts.tensionGainFactor ?? 1) * dt;
  } else {
    tension -= cfg.tensionRecover * (opts.recoverFactor ?? 1) * dt;
    progress -= (cfg.slipBase + cfg.slipForce * force) * dt;
  }
  tension = Math.max(0, tension);
  progress = Math.min(1, progress);
  let outcome: ReelState["outcome"] = "playing";
  let failReason: ReelState["failReason"] = null;
  if (progress >= 1) outcome = "win";
  else if (tension >= 1) { outcome = "fail"; failReason = "putus"; }
  else if (progress <= 0) { outcome = "fail"; failReason = "kabur"; }
  else if (elapsed >= (opts.maxDurationSec ?? cfg.maxDurationSec)) {
    outcome = "fail"; failReason = "waktu";
  }
  return { progress: Math.max(0, progress), tension: Math.min(1, tension), elapsed, force, phase, outcome, failReason };
}
