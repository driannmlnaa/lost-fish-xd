import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/* Base path:
   - GitHub Pages proyek: /galatamax-abyss/ (bawaan).
   - APK Android (Capacitor): VITE_BASE=./ supaya aset
     relatif terhadap WebView lokal.
   - Domain sendiri/root: VITE_BASE=/ */
export default defineConfig({
  base: process.env.VITE_BASE ?? "/galatamax-abyss/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 4096,
  },
});
