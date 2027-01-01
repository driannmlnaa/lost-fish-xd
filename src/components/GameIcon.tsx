import type { ReactNode } from "react";

/* Ikon buatan sendiri (nomor 72): satu gaya garis membulat
   24x24, ketebalan sama, ujung membulat — dipakai pembantu,
   upgrade, peralatan, dan node pohon skill. Data konten
   menyimpan nama ikon sebagai string supaya data/ bebas React;
   pemetaan nama -> gambar ada di sini. Ikan/pet/properti tetap
   gambar SVG sendiri di FishShape/PetShape/Scene. */

const PATHS: Record<string, ReactNode> = {
  cat: (<>
    <path d="M5 10 4 4l5 3h6l5-3-1 6" />
    <circle cx="12" cy="14" r="7" />
    <path d="M9.5 13.5h.01M14.5 13.5h.01M10 17c1.2.8 2.8.8 4 0" />
  </>),
  users: (<>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M3 20c.8-3.2 3-5 6-5s5.2 1.8 6 5M16 5.5a3.5 3.5 0 0 1 0 5.6M18.5 15.4c1.4.8 2.3 2.3 2.7 4.6" />
  </>),
  sailboat: (<>
    <path d="M12 3v13M12 4l6 9h-6M12 7 6.5 13H12" />
    <path d="M4 17h16l-2 3.5H6.5L4 17Z" />
  </>),
  "layout-grid": (<>
    <path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16" />
  </>),
  send: (<>
    <path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z" />
  </>),
  ship: (<>
    <path d="M4 16h16l-1.8 4H6L4 16ZM7 16v-4h10v4M10 12V8h4v4M12 8V5" />
    <path d="M2.5 21.5c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0" />
  </>),
  anchor: (<>
    <circle cx="12" cy="5" r="2.4" />
    <path d="M12 7.4V21M5 13H2.8a9.2 9.2 0 0 0 18.4 0H19M5 13l-1.6-2.6M5 13l2.8-.8M19 13l1.6-2.6M19 13l-2.8-.8M8.5 10.5h7" />
  </>),
  satellite: (<>
    <rect x="9" y="9" width="6" height="6" rx="1.5" transform="rotate(45 12 12)" />
    <path d="M6.5 6.5 3 3M17.5 6.5 21 3M6.5 17.5 3 21M17.5 17.5 21 21" />
    <path d="M4.5 9 9 4.5M15 4.5 19.5 9M4.5 15 9 19.5M15 19.5 19.5 15" />
  </>),
  rocket: (<>
    <path d="M12 3c3.2 2.2 5 6 5 10l-5 3-5-3c0-4 1.8-7.8 5-10Z" />
    <circle cx="12" cy="9.5" r="2" />
    <path d="M7 13l-2.5 4L8 16M17 13l2.5 4L16 16M10 19c.6 1.4 3.4 1.4 4 0" />
  </>),
  waves: (<>
    <path d="M2.5 8c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.4-1.7 4.7-.6M2.5 13.5c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.4-1.7 4.7-.6M2.5 19c2.4-2 4.8-2 7.2 0s4.8 2 7.1 0 3.4-1.7 4.7-.6" />
  </>),
  "radio-tower": (<>
    <path d="M12 21 8.5 10M12 21l3.5-11M9.8 15.5h4.4M8.5 10h7" />
    <circle cx="12" cy="7.5" r="1.6" />
    <path d="M7.5 4.5a6.4 6.4 0 0 0 0 6M16.5 4.5a6.4 6.4 0 0 1 0 6M5 2a10 10 0 0 0 0 11M19 2a10 10 0 0 1 0 11" />
  </>),
  building: (<>
    <path d="M5 21V5.5A1.5 1.5 0 0 1 6.5 4h7A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5A1.5 1.5 0 0 1 20 11.5V21M3 21h18" />
    <path d="M8 8h.01M11 8h.01M8 12h.01M11 12h.01M8 16h.01M11 16h.01" />
  </>),
  cloud: (<>
    <path d="M7 18.5a4.5 4.5 0 0 1-.6-8.95A6 6 0 0 1 18 8.2a4.8 4.8 0 0 1-.5 9.55L7 18.5Z" />
    <path d="M8.5 21h.01M12.5 21h.01M16.5 21h.01" />
  </>),
  sun: (<>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" />
  </>),
  layers: (<>
    <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
    <path d="m3.5 12.5 8.5 4.2 8.5-4.2M3.5 17l8.5 4.2L20.5 17" />
  </>),
  "heart-pulse": (<>
    <path d="M12 20.5S4 15.6 4 9.9A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 5.7-8 10.6-8 10.6Z" />
    <path d="M6.5 12h3l1.5-3 2 5 1.5-2h3" />
  </>),
  zap: (<path d="M13 2.5 4.5 13.5H11L9.8 21.5 18.5 10H12L13 2.5Z" />),
  bug: (<>
    <ellipse cx="12" cy="14" rx="5" ry="6" />
    <path d="M12 8V5M8.5 4.5 12 7l3.5-2.5M7.5 11 3.5 8.5M7 15H3M7.8 18.5 4 21M16.5 11l4-2.5M17 15h4M16.2 18.5 20 21M12 9v10" />
  </>),
  timer: (<>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 9.5v4l2.8 1.8M9.5 2.8h5M12 2.8V6" />
  </>),
  backpack: (<>
    <path d="M6 21v-9a6 6 0 0 1 12 0v9M6 21h12M9 21v-5.5h6V21M9.5 6.5A2.5 2.5 0 0 1 12 4a2.5 2.5 0 0 1 2.5 2.5" />
  </>),
  magnet: (<>
    <path d="M6 3.5v8a6 6 0 0 0 12 0v-8M6 3.5h4.5v5H6zM13.5 3.5H18v5h-4.5z" />
  </>),
  lightbulb: (<>
    <path d="M9.5 18.5h5M10.5 21.5h3M12 3a6.5 6.5 0 0 1 3.8 11.8c-.6.5-.8 1-.8 1.7h-6c0-.7-.2-1.2-.8-1.7A6.5 6.5 0 0 1 12 3Z" />
  </>),
  rod: (<>
    <path d="M4 20 18.5 5.5M18.5 5.5c1.8 3 .8 6.5-1.5 8.5" />
    <circle cx="8.5" cy="15.5" r="2.6" />
    <circle cx="17" cy="17.5" r="2.2" />
    <path d="M15.2 16.2h3.6" />
  </>),
  reel: (<>
    <circle cx="10" cy="14" r="6" />
    <circle cx="10" cy="14" r="2" />
    <path d="M14.5 10.5 19 6M17 4.5h3.5M6 20.5h8" />
  </>),
  hook: (<>
    <path d="M13 3v10.5a5 5 0 1 1-10 0" />
    <path d="m3 13.5-1.8-2.8M3 13.5l3.2-.8M10.5 3h5" />
  </>),
  drone: (<>
    <rect x="9" y="10" width="6" height="5" rx="1.5" />
    <path d="M9 11 5 7.5M15 11l4-3.5M9 14l-3 3M15 14l3 3" />
    <path d="M2.5 7.5h5M16.5 7.5h5M3.5 17.5h4M16.5 17.5h4" />
    <circle cx="12" cy="17.5" r="1.6" />
  </>),
  mirror: (<>
    <ellipse cx="12" cy="10" rx="6.5" ry="7.5" />
    <path d="M9.5 6.5 14 12M12 17.5V21M8.5 21h7" />
  </>),
  station: (<>
    <path d="M5 19a7 7 0 0 1 14 0M3.5 19h17M12 12V6" />
    <circle cx="12" cy="4.5" r="1.5" />
    <path d="M8.5 21h7" />
  </>),
  fish: (<>
    <path d="M3 12c3-4.5 7-7 11-7 3 0 5.5 1.8 7 3.5L19 12l2 3.5C19.5 17.2 17 19 14 19c-4 0-8-2.5-11-7Z" />
    <path d="M16.5 10.5h.01" />
  </>),
  hand: (<>
    <path d="M8 12V6a1.6 1.6 0 0 1 3.2 0V5a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v6.5c0 4.5-3 8.5-7.6 8.5-3.4 0-5.2-1.6-7-4.8L4.6 13c-.5-1.2.9-2.3 1.9-1.4L8 13V12Z" />
  </>),
  line: (<>
    <path d="M4 20C4 10 9 4 20 4M20 4v7a3.5 3.5 0 0 1-7 0" />
    <circle cx="13" cy="16.5" r="1.4" />
  </>),
  crown: (<>
    <path d="m3.5 8 4.5 3.5L12 5l4 6.5L20.5 8 19 18H5L3.5 8Z" />
    <path d="M5.5 21h13" />
  </>),
  calendar: (<>
    <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4M7.5 14.5h.01M12 14.5h.01M16.5 14.5h.01" />
  </>),
  bot: (<>
    <rect x="4.5" y="9" width="15" height="10" rx="3" />
    <path d="M12 9V5M12 5h.01M9 14h.01M15 14h.01M9.5 17h5M2.8 13.5v3M21.2 13.5v3" />
  </>),
  gauge: (<>
    <path d="M4 19a9 9 0 1 1 16 0" />
    <path d="M12 15 16.5 8.5M8.5 19h7" />
    <circle cx="12" cy="15" r="1.4" />
  </>),
  sparkles: (<>
    <path d="M11 4l1.4 4.6L17 10l-4.6 1.4L11 16l-1.4-4.6L5 10l4.6-1.4L11 4ZM18.5 14.5l.8 2.7 2.7.8-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8.8-2.7Z" />
  </>),
  eye: (<>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3.2" />
  </>),
  nose: (<>
    <path d="M14 3c.5 5-1 8-3.5 11-1.2 1.5-.4 3.5 1.8 3.8 2 .3 3.7-.8 4.7-2.3" />
    <path d="M5 8.5c1.5-1 3-1 4.5 0M4 13c1.2-.8 2.5-.8 3.7 0" />
  </>),
  snow: (<>
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 3l-2.2 2.6M12 3l2.2 2.6M12 21l-2.2-2.6M12 21l2.2-2.6" />
  </>),
  home: (<>
    <path d="m4 11 8-7 8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5" />
  </>),
  map: (<>
    <path d="m3.5 6 5.5-2 6 2 5.5-2v14l-5.5 2-6-2-5.5 2V6Z" />
    <path d="M9 4v14M15 6v14" />
  </>),
  gift: (<>
    <rect x="4" y="10" width="16" height="4" />
    <path d="M6 14v7h12v-7M12 10v11M12 10s-4.5.2-4.5-2.2C7.5 5.6 11 5.4 12 10ZM12 10s4.5.2 4.5-2.2C16.5 5.6 13 5.4 12 10Z" />
  </>),
  dock: (<>
    <path d="M3 9h18M6 9v8M12 9v8M18 9v8M3 20.5c2.4-1.6 4.8-1.6 7.2 0s4.8 1.6 7.1 0 2.6-1.3 3.7-.7" />
  </>),
  compass: (<>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </>),
  check: (<path d="m4.5 12.5 5 5 10-11" />),
  shield: (<>
    <path d="M12 3 5 5.5v5.7c0 4.6 3 7.9 7 9.8 4-1.9 7-5.2 7-9.8V5.5L12 3Z" />
    <path d="m9 11.5 2.2 2.2L15.5 9.5" />
  </>),
  moon: (<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />),
  pearl: (<>
    <circle cx="12" cy="13" r="6.5" />
    <path d="M8.5 10.5a4.5 4.5 0 0 1 3-2.4M4 20.5c2.6 1.4 13.4 1.4 16 0" />
  </>),
  hourglass: (<>
    <path d="M6.5 3h11M6.5 21h11M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9" />
  </>),
  flame: (<>
    <path d="M12 3s6 5.2 6 10a6 6 0 0 1-12 0c0-2 1-3.8 2.2-5.2.4 1.4 1.2 2.3 2.3 2.7C10.2 7.8 11 5.2 12 3Z" />
  </>),
  atom: (<>
    <circle cx="12" cy="12" r="1.6" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
  </>),
  fleet: (<>
    <path d="M3 15h13l-1.6 3.5H5L3 15ZM6.5 15V9.5h6V15M9.5 9.5V6h3v3.5" />
    <path d="M17.5 18.5h3.5l-.8 2h-2l-.7-2ZM19 18.5v-3" />
  </>),
  lock: (<>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2" />
  </>),
  /* Skill Musim: permata di atas, cabang ke tiga node di
     bawah (Pemburu/Nelayan/Kolektor). Sengaja sangat
     sederhana supaya terbaca di ukuran kecil. */
  "skill-tree": (<>
    <path d="M8.6 2.8h6.8L18 6.2 12 11.4 6 6.2l2.6-3.4Z" />
    <path d="M6 6.2h12" />
    <path d="M12 11.4v2.8M4.8 14.2h14.4M4.8 14.2v2.5M12 14.2v2.5M19.2 14.2v2.5" />
    <circle cx="4.8" cy="19.2" r="2.4" />
    <circle cx="12" cy="19.2" r="2.4" />
    <circle cx="19.2" cy="19.2" r="2.4" />
  </>),
};

export function GameIcon({ name, size = 28, strokeWidth = 1.9 }: {
  name: string; size?: number; strokeWidth?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name] ?? PATHS.fish}
    </svg>
  );
}

export const hasGameIcon = (name: string): boolean => name in PATHS;
