import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource-variable/fredoka";
import "./theme.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("missing root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/* PWA: service worker hanya untuk versi web (GitHub Pages).
   Di APK Android aset sudah lokal di dalam aplikasi, jadi
   service worker tidak didaftarkan supaya update APK tidak
   tertahan cache lama. */
const capacitor = (window as unknown as {
  Capacitor?: { isNativePlatform?: () => boolean };
}).Capacitor;
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  !capacitor?.isNativePlatform?.()
) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
      })
      .catch(() => {
        /* Offline PWA opsional: game tetap jalan tanpa SW. */
      });
  });
}
