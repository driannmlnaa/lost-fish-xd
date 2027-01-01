import { memo } from "react";
import type { PetRoleId } from "../data/balance";
import petSeagull from "../assets/pixel-fisher/pet-seagull.png";
import petCat from "../assets/pixel-fisher/pet-cat.png";
import petSeal from "../assets/pixel-fisher/pet-seal.png";

/* Pet pixel 16-bit terpisah buatan builder (1 Jan 2027,
   rebuild aset: "boat rod cooler pets terpisah"):
   camar Sinta, kucing berjubah merah Milo, anjing laut
   bermahkota+jubah biru Bimo — masing-masing berkas
   96x96 siluet membulat di assets/pixel-fisher/
   (tools/draw-pixel-sprites.py). Satu-satunya gambar
   pet: kartu Pet di Dermaga
   dan pet di boat adegan memakai komponen ini persis.
   Ukuran membesar sedikit pada tonggak level 10/20/30
   supaya evolusi terlihat. Pet diam, tidak goyang. */
const PET_SPRITES: Record<PetRoleId, string> = {
  camar: petSeagull,
  kucing: petCat,
  anjing: petSeal,
};

export const PetShape = memo(function PetShape({
  petId, level = 1, size = 56, label,
}: {
  petId: PetRoleId;
  level?: number;
  size?: number;
  label?: string;
}) {
  const scale = level >= 30 ? 1.18 : level >= 20 ? 1.1 : level >= 10 ? 1.04 : 1;
  return (
    <img
      src={PET_SPRITES[petId]}
      alt={label ?? petId}
      width={size} height={size}
      draggable={false}
      style={{
        width: size, height: size, objectFit: "contain",
        imageRendering: "pixelated",
        transform: `scale(${scale})`,
      }}
    />
  );
});
