import { memo } from "react";
import type { PetRoleId } from "../data/balance";
import petSeagull from "../assets/pixel-fisher/pet-seagull-epic.png";
import petCat from "../assets/pixel-fisher/pet-cat-16bit.png";
import petWalrus from "../assets/pixel-fisher/pet-walrus-legendary.png";

/* Pet dari code kiriman Andrian (2 Jan 2027,
   fishing-boy-16bit): kucing oranye, camar EPIC (aura
   ungu + sparkle), walrus bayi LEGENDARY (mahkota emas
   + taring + sparkle) — sprite 36x36 satu kanvas
   bersama di assets/pixel-fisher/
   (tools/draw-fishing-boy.py), ukuran relatif persis
   gambar kiriman: kucing lebih kecil, epic/legendary
   lebih besar. Satu-satunya gambar pet: kartu Pet di
   Dermaga dan pet di boat adegan memakai komponen ini
   persis. Ukuran membesar sedikit pada tonggak level
   10/20/30 supaya evolusi terlihat. Pet diam, tidak
   goyang. */
const PET_SPRITES: Record<PetRoleId, string> = {
  camar: petSeagull,
  kucing: petCat,
  anjing: petWalrus,
};

/* Pusat kotak gambar asli tiap sprite di kanvas 36x36
   (alpha bbox: kucing x9..27 y14..33, camar x2..31
   y4..34, walrus x2..29 y5..36) — sprite-nya sendiri
   tidak di tengah kanvas, jadi mode centered menggeser
   gambar supaya pet-nya yang tepat di tengah, bukan
   kotak transparannya. Dipakai ikon Pet tepi kiri
   (permintaan Andrian 2 Jan 2027: logo pet center);
   pemakaian lain (boat, kartu Pet) tetap apa adanya. */
const PET_BBOX_CENTER: Record<PetRoleId, { x: number; y: number }> = {
  kucing: { x: 18, y: 23.5 },
  camar: { x: 16.5, y: 19 },
  anjing: { x: 15.5, y: 20.5 },
};

export const PetShape = memo(function PetShape({
  petId, level = 1, size = 56, label, centered = false,
}: {
  petId: PetRoleId;
  level?: number;
  size?: number;
  label?: string;
  /* true: gambar pet tepat di tengah kotak size x size
     (geser melawan offset bbox sprite di kanvasnya). */
  centered?: boolean;
}) {
  const scale = level >= 30 ? 1.18 : level >= 20 ? 1.1 : level >= 10 ? 1.04 : 1;
  const c = PET_BBOX_CENTER[petId];
  const dx = centered ? ((18 - c.x) / 36) * size * scale : 0;
  const dy = centered ? ((18 - c.y) / 36) * size * scale : 0;
  return (
    <img
      src={PET_SPRITES[petId]}
      alt={label ?? petId}
      width={size} height={size}
      draggable={false}
      style={{
        width: size, height: size, objectFit: "contain",
        imageRendering: "pixelated",
        transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      }}
    />
  );
});
