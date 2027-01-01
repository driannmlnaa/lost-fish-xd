import { GF, type BaitId } from "./balance";
import { multBuff } from "./shortBuff";

/* Nama + penjelasan umpan pilihan (Giliran F). Angka ekonominya
   hanya di balance.ts (GF.baits); teks di sini menyebut angka
   yang sama supaya pemain bisa memutuskan tanpa menebak. */

export type BaitDef = {
  id: BaitId;
  name: string;
  short: string;
  /* Buff singkat buat daftar; desc panjang hanya di info. */
  buff: string;
  desc: string;
};

const pct = (factor: number): string => {
  const v = Math.round((factor - 1) * 100);
  return v === 0 ? "unchanged" : v > 0 ? `+${v}%` : `${v}%`;
};

export const BAITS: BaitDef[] = [
  {
    id: "dasar",
    name: "Basic Bait",
    short: "Basic",
    buff: "balanced",
    desc: "Free earthworms, always available. Balanced: no bonus, no drawback.",
  },
  {
    id: "kilat",
    name: "Flash Bait",
    short: "Flash",
    buff: [multBuff(GF.baits.kilat.castFactor * GF.baits.kilat.guidedCastFactor, "aim delay"), multBuff(GF.baits.kilat.rareWeight, "luck"), multBuff(GF.baits.kilat.mutation, "mutation"), multBuff(GF.baits.kilat.value, "value"), multBuff(GF.baits.kilat.aimZoneFactor, "aim zone")].join(" • "),
    desc: `Lively crickets: a plain tap is only ${Math.round((1 - GF.baits.kilat.castFactor) * 100)}% shorter, but a near/perfect aim triggers Flash Glide, making its bait cycle ${Math.round((1 - GF.baits.kilat.castFactor * GF.baits.kilat.guidedCastFactor) * 100)}% shorter than Basic Bait, before the near/perfect aim cycle bonus itself. The price of speed: Epic-and-above odds ${pct(GF.baits.kilat.rareWeight)}, mutation ${pct(GF.baits.kilat.mutation)}, and fish value ${pct(GF.baits.kilat.value)}. Fast coin harvest for aimers, bad for rare hunting and tap spam.`,
  },
  {
    id: "aroma",
    name: "Aroma Bait",
    short: "Aroma",
    buff: [multBuff(GF.baits.aroma.rareWeight, "luck"), multBuff(GF.baits.aroma.mutation, "mutation"), multBuff(GF.baits.aroma.castFactor, "delay")].join(" • "),
    desc: `Rich scented bait: Epic-and-above odds ${pct(GF.baits.aroma.rareWeight)} and mutation ${pct(GF.baits.aroma.mutation)}, but casts are ${Math.round((GF.baits.aroma.castFactor - 1) * 100)}% slower. Great for hunting rare fish, slow for harvesting coins.`,
  },
  {
    id: "tenang",
    name: "Calm Bait",
    short: "Calm",
    buff: [multBuff(GF.baits.tenang.aimZoneFactor, "aim zone"), multBuff(GF.baits.tenang.biteWindowFactor, "bite window"), multBuff(GF.baits.tenang.castFactor, "delay"), multBuff(GF.baits.tenang.value, "value"), multBuff(GF.baits.tenang.rareWeight, "luck")].join(" • "),
    desc: `Slow-sinking pellets: the perfect aim zone and perfect bite window are far wider, but fish value ${pct(GF.baits.tenang.value)} and Epic-and-above odds ${pct(GF.baits.tenang.rareWeight)}. For relaxed play with no hurry.`,
  },
];

export const baitById = (id: BaitId): BaitDef =>
  BAITS.find((b) => b.id === id) ?? BAITS[0]!;
