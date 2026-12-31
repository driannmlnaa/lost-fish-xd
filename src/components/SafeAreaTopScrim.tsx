/* Penutup area aman atas (notch/status bar) versi publik:
   strip tetap setinggi safe-area-inset-top dengan warna latar
   game, supaya konten tidak tertutup status bar Android/iOS. */
export function SafeAreaTopScrim({
  backgroundColor,
}: {
  backgroundColor: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
      style={{
        height: "env(safe-area-inset-top, 0px)",
        backgroundColor,
      }}
    />
  );
}
