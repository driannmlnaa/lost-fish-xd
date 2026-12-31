import { GF, type BaitId } from "../data/balance";

/* Gerak bidik murni (Giliran F): posisi bayangan sasaran dan
   penanda sapuan sebagai fungsi waktu, dipakai bersama oleh
   tampilan (FishingScreen) dan penilaian lepas (controller)
   supaya yang terlihat persis yang dinilai. Tanpa DOM/timer.
   Posisi dalam persen lebar adegan air. */

export function aimTargetXPct(
  nowMs: number, baitId: BaitId, reducedMotion: boolean,
): number {
  const period = GF.aim.targetPeriodMs *
    (reducedMotion ? GF.aim.reducedTargetPeriodFactor : 1);
  void baitId; // bayangan sama untuk semua umpan; umpan mengubah penanda/zona
  return GF.aim.targetCenterPct +
    GF.aim.targetAmplitudePct * Math.sin((2 * Math.PI * nowMs) / period);
}

export function aimSweepMs(baitId: BaitId, reducedMotion: boolean): number {
  return GF.aim.sweepMs * GF.baits[baitId].aimSweepFactor *
    (reducedMotion ? GF.aim.reducedSweepFactor : 1);
}

/* Penanda menyapu kiri->kanan lalu berbalik (ping-pong), jadi
   menahan terlalu lama tidak mengunci pemain: kesempatan tepat
   datang lagi tiap sapuan. */
export function aimMarkerXPct(
  heldMs: number, baitId: BaitId, reducedMotion: boolean,
): number {
  const sweep = aimSweepMs(baitId, reducedMotion);
  const phase = Math.max(0, heldMs) / sweep;
  const tri = phase % 2 <= 1 ? phase % 2 : 2 - (phase % 2);
  return GF.aim.markerMinPct +
    (GF.aim.markerMaxPct - GF.aim.markerMinPct) * tri;
}
