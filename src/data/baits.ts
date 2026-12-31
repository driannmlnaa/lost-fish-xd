import { GF, type BaitId } from "./balance";

/* Nama + penjelasan umpan pilihan (Giliran F). Angka ekonominya
   hanya di balance.ts (GF.baits); teks di sini menyebut angka
   yang sama supaya pemain bisa memutuskan tanpa menebak. */

export type BaitDef = {
  id: BaitId;
  name: string;
  short: string;
  desc: string;
};

const pct = (factor: number): string => {
  const v = Math.round((factor - 1) * 100);
  return v === 0 ? "tetap" : v > 0 ? `+${v}%` : `${v}%`;
};

export const BAITS: BaitDef[] = [
  {
    id: "dasar",
    name: "Umpan Dasar",
    short: "Dasar",
    desc: "Cacing tanah gratis, selalu tersedia. Seimbang: tidak ada bonus, tidak ada kekurangan.",
  },
  {
    id: "kilat",
    name: "Umpan Kilat",
    short: "Kilat",
    desc: `Jangkrik lincah: ketuk biasa hanya ${Math.round((1 - GF.baits.kilat.castFactor) * 100)}% lebih singkat, tetapi bidik dekat/tepat memicu Luncuran Kilat — siklus umpannya ${Math.round((1 - GF.baits.kilat.castFactor * GF.baits.kilat.guidedCastFactor) * 100)}% lebih singkat dari umpan dasar, sebelum bonus siklus bidik tepat/dekat itu sendiri. Harga kecepatannya: peluang Epik ke atas ${pct(GF.baits.kilat.rareWeight)}, mutasi ${pct(GF.baits.kilat.mutation)}, dan nilai ikan ${pct(GF.baits.kilat.value)}. Panen koin cepat buat yang membidik, buruk buat berburu langka dan buat spam ketuk.`,
  },
  {
    id: "aroma",
    name: "Umpan Aroma",
    short: "Aroma",
    desc: `Umpan wangi pekat: peluang Epik ke atas ${pct(GF.baits.aroma.rareWeight)} dan mutasi ${pct(GF.baits.aroma.mutation)}, tetapi lemparan ${Math.round((GF.baits.aroma.castFactor - 1) * 100)}% lebih lambat. Enak berburu ikan langka, lambat buat panen koin.`,
  },
  {
    id: "tenang",
    name: "Umpan Tenang",
    short: "Tenang",
    desc: `Pelet tenggelam pelan: zona bidik tepat dan jendela sambaran sempurna jauh lebih lebar, tetapi nilai ikan ${pct(GF.baits.tenang.value)} dan peluang Epik ke atas ${pct(GF.baits.tenang.rareWeight)}. Buat main santai tanpa buru-buru.`,
  },
];

export const baitById = (id: BaitId): BaitDef =>
  BAITS.find((b) => b.id === id) ?? BAITS[0]!;
