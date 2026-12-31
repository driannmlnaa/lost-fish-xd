import { memo } from "react";
import type { PetRoleId } from "../data/balance";

/* Siluet pet digambar SVG: kucing bertelinga runcing, camar
   bersayap, anjing laut berflipper. Ukuran/aksesori berubah pada
   tonggak level 10/20/30 supaya evolusi terlihat, bukan cuma nama. */
export const PetShape = memo(function PetShape({
  petId, level = 1, size = 56, label,
}: {
  petId: PetRoleId;
  level?: number;
  size?: number;
  label?: string;
}) {
  const scale = level >= 30 ? 1.18 : level >= 20 ? 1.1 : level >= 10 ? 1.04 : 1;
  const crown = level >= 30;
  const scarf = level >= 20;
  const collar = level >= 10;
  return (
    <svg
      width={size} height={size} viewBox="0 0 100 100" role="img"
      aria-label={label ?? petId}
      style={{ transform: `scale(${scale})` }}
    >
      {petId === "kucing" && (
        <g>
          <path d="M28 38 L22 14 L44 28 Z" fill="#e08a3c" />
          <path d="M72 38 L78 14 L56 28 Z" fill="#e08a3c" />
          <ellipse cx="50" cy="56" rx="30" ry="27" fill="#f2a65a" />
          <ellipse cx="50" cy="66" rx="17" ry="14" fill="#ffe5c7" />
          <circle cx="39" cy="52" r="4.5" fill="#263238" />
          <circle cx="61" cy="52" r="4.5" fill="#263238" />
          <path d="M46 62 Q50 66 54 62" stroke="#8a4b16" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M14 58 L30 60 M16 68 L31 65 M86 58 L70 60 M84 68 L69 65" stroke="#fff3e0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M76 78 Q94 72 90 52" stroke="#e08a3c" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      )}
      {petId === "camar" && (
        <g>
          <path d="M18 58 Q4 34 30 26 Q34 48 44 54 Z" fill="#b8d8e8" />
          <path d="M82 58 Q96 34 70 26 Q66 48 56 54 Z" fill="#b8d8e8" />
          <ellipse cx="50" cy="58" rx="24" ry="28" fill="#f4fbff" />
          <circle cx="50" cy="34" r="17" fill="#ffffff" />
          <path d="M50 42 L38 52 L62 52 Z" fill="#ffb703" />
          <circle cx="43" cy="32" r="3.5" fill="#263238" />
          <circle cx="57" cy="32" r="3.5" fill="#263238" />
          <path d="M42 84 L40 94 M58 84 L60 94" stroke="#ffb703" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {petId === "anjing" && (
        <g>
          <ellipse cx="50" cy="58" rx="32" ry="27" fill="#7fb6c9" />
          <ellipse cx="50" cy="66" rx="19" ry="16" fill="#dff4fa" />
          <circle cx="50" cy="38" r="19" fill="#90c6d8" />
          <ellipse cx="50" cy="46" rx="11" ry="8" fill="#e8f7fb" />
          <circle cx="42" cy="35" r="3.8" fill="#263238" />
          <circle cx="58" cy="35" r="3.8" fill="#263238" />
          <ellipse cx="50" cy="43" rx="4" ry="3" fill="#37474f" />
          <path d="M18 66 Q4 74 12 86 Q24 84 28 74 Z" fill="#6aa7bc" />
          <path d="M82 66 Q96 74 88 86 Q76 84 72 74 Z" fill="#6aa7bc" />
          <path d="M38 52 L34 58 M62 52 L66 58" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {collar && !scarf && (
        <path d="M32 76 Q50 86 68 76" stroke="#ff5d8f" strokeWidth="5" fill="none" strokeLinecap="round" />
      )}
      {scarf && (
        <path d="M30 74 Q50 86 70 74 L66 84 Q50 92 34 84 Z" fill="#ff5d8f" />
      )}
      {crown && (
        <path d="M34 18 L42 6 L50 16 L58 6 L66 18 L64 26 L36 26 Z" fill="#ffc93c" stroke="#d99a06" strokeWidth="2" />
      )}
    </svg>
  );
});
