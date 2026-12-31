/* Jam tersinkron server (Giliran H diperkeras).
   Sesudah sinkron, waktu berjalan dari jangkar server +
   elapsed monotonik (performance.now), BUKAN jam perangkat +
   offset. Memajukan/memundurkan jam perangkat di tengah sesi
   tidak mengubah waktu game sama sekali, jadi kontrak
   mingguan, cap harian, dan harga pasar tidak bisa difarm
   dengan ganti jam. Sebelum sinkron pertama berhasil (server
   belum terjangkau) fallback jujur jam perangkat; UI
   menyatakannya, dan jam efektif di save (clockMs) tetap
   high-water sehingga tidak pernah mundur. */

export type ClockAnchor = {
  /* Waktu server saat sinkron (ms epoch). */
  serverMs: number;
  /* performance.now() saat sinkron yang sama. */
  perfMs: number;
};

export function anchoredNow(
  anchor: ClockAnchor | null,
  perfNowMs: number,
  deviceNowMs: number,
): number {
  if (!anchor) return deviceNowMs;
  return anchor.serverMs + Math.max(0, perfNowMs - anchor.perfMs);
}
