import { useCallback, useEffect, useRef, useState } from "react";
import { GAME_VERSION, fetchUpdate, type UpdateInfo } from "../data/version";

/* Cek update sekali saat game dibuka + manual dari
   Pengaturan. Otomatis: diam saja bila sudah terbaru,
   offline, atau gagal. Manual: hasil selalu dilaporkan
   lewat pesan status. Tidak pernah cek berulang tiap
   render — penjaga ref sekali per sesi buka. */
export function useUpdateCheck(enabled: boolean) {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const checkedRef = useRef(false);

  const check = useCallback(async (manual: boolean) => {
    setChecking(true);
    if (manual) setMessage(null);
    try {
      const info = await fetchUpdate();
      if (info) {
        setUpdate(info);
        if (manual) setMessage(`Version ${info.version} is available.`);
      } else if (manual) {
        setMessage(`Already on the latest version (${GAME_VERSION}).`);
      }
    } catch {
      if (manual) {
        setMessage("Update check failed. Check your connection, then try again.");
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled || checkedRef.current) return;
    checkedRef.current = true;
    /* Tunda cek otomatis sampai adegan pertama selesai
       tergambar: fetch update tidak berebut frame/jaringan
       dengan render awal game di HP. */
    const timer = window.setTimeout(() => void check(false), 2500);
    return () => window.clearTimeout(timer);
  }, [enabled, check]);

  return {
    update,
    dismissUpdate: () => setUpdate(null),
    checking,
    message,
    checkManually: () => void check(true),
  };
}
