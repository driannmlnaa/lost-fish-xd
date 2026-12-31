/* Panduan kemunculan + petunjuk siluet (Giliran G).
   Semua kalimat di sini diturunkan dari mesin yang benar-benar
   jalan: ikan normal hanya hidup di zonanya, bobot Epik ke atas
   dikali faktor rarity (umpan Aroma, cuaca, fase jam, mekanik
   Angin Awan/Gerbang), Biasa/Langka tidak ikut dikali, ikan
   khas mengambil 35% roll rarity-nya (G6.sixthFishShare),
   cuaca/fase baru berpengaruh mulai zona 2 (G7.weather),
   aurora hanya berpengaruh di zona 13 ke atas. Tidak ada
   syarat karangan: tidak ada ikan yang "hanya muncul malam"
   atau "hanya dengan umpan tertentu" di mesin ini. */

import { G6, G7, GF } from "../data/balance";
import {
  ZONES, rarityById, rarityIndex,
  type FishSpecies, type Zone,
} from "../data/gameData";

export function zoneOfFish(fish: FishSpecies): Zone | null {
  return ZONES.find((z) => z.fish.some((f) => f.id === fish.id)) ?? null;
}

const fmtFactor = (x: number): string => String(x).replace(".", ",");
const pctShare = (share: number): string =>
  `${Math.round(share * 100)}%`;

/* Baris "di mana / kapan / dengan apa" untuk halaman detail
   ikan yang sudah tertangkap. Ikan rahasia memakai petunjuk
   syarat resminya (lemparan penjamin), bukan bobot biasa. */
export function appearanceLines(fish: FishSpecies): string[] {
  if (fish.secret) {
    return [
      "Tidak masuk peluang tangkapan biasa di zona mana pun.",
      `Syarat penjaminnya: ${fish.secret.clue}`,
      "Minigame tarik ikan tetap dimainkan; kalau lepas, kesempatannya tidak hangus.",
    ];
  }
  const zone = zoneOfFish(fish);
  if (!zone) return [];
  const zoneNumber = ZONES.findIndex((z) => z.id === zone.id) + 1;
  const rarity = rarityById(fish.rarityId);
  const lines: string[] = [
    `Habitat satu-satunya: zona ${zoneNumber} ${zone.name}. Di zona lain peluangnya nol.`,
  ];
  const sameRarity = zone.fish.filter((f) => f.rarityId === fish.rarityId);
  if (fish.sixth) {
    lines.push(
      `Ikan khas zona: saat roll rarity ${rarity.symbol} ${rarity.name} keluar di zona ini, ${pctShare(G6.sixthFishShare)}-nya adalah dia.`,
    );
  } else if (sameRarity.some((f) => f.sixth)) {
    lines.push(
      `Berbagi rarity ${rarity.symbol} ${rarity.name} dengan ikan khas zona ini: ${pctShare(1 - G6.sixthFishShare)} roll rarity itu jatuh ke dia, sisanya ke ikan khasnya.`,
    );
  }
  const epikUp = rarityIndex(fish.rarityId) >= 2;
  if (epikUp) {
    lines.push(
      `Umpan terbaik buat berburu dia: Umpan Aroma (bobot Epik ke atas ×${String(GF.baits.aroma.rareWeight).replace(".", ",")}), dibayar lemparan yang lebih lambat. Umpan Kilat justru menurunkannya.`,
    );
    if (zoneNumber >= G7.weather.unlockZone) {
      const w = G7.weather.effects;
      const weatherLine = zoneNumber >= 13
        ? `Cuaca terbaik: Aurora (bobot Epik ke atas ×${fmtFactor(w.aurora.rareWeight)} di zona 13 ke atas), lalu Kabut Tebal ×${fmtFactor(w.kabut.rareWeight)} dan Hujan ×${fmtFactor(w.hujan.rareWeight)}.`
        : `Cuaca terbaik: Kabut Tebal (bobot Epik ke atas ×${fmtFactor(w.kabut.rareWeight)}), lalu Hujan ×${fmtFactor(w.hujan.rareWeight)} dan Badai ×${fmtFactor(w.badai.rareWeight)}. Aurora tidak berpengaruh di zona ini.`;
      lines.push(weatherLine);
      lines.push(
        `Fase jam terbaik: Malam (bobot Epik ke atas ×${fmtFactor(G7.weather.phases.malam.rareWeight)}), lalu Senja ×${fmtFactor(G7.weather.phases.senja.rareWeight)}. Pagi sedikit menurunkannya (×${fmtFactor(G7.weather.phases.pagi.rareWeight)}) karena Ikan Emas yang lebih sering lewat.`,
      );
    } else {
      lines.push(
        "Cuaca dan fase jam belum berpengaruh di zona 1, jadi dia bisa muncul kapan pun kamu melempar di sini.",
      );
    }
    if (zone.mechanic?.id === "angin-awan") {
      lines.push(
        `Mekanik zona ini ikut membantu: saat jendela Angin Naik (${G6.zoneMechanics.anginAwan.window} lemparan pertama siklus ${G6.zoneMechanics.anginAwan.cycle}), bobot Epik ke atas naik lagi ×${fmtFactor(G6.zoneMechanics.anginAwan.rareWeight)}.` ,
      );
    }
    if (zone.mechanic?.id === "gerbang") {
      lines.push(
        `Mekanik zona ini ikut membantu: pada 2 lemparan Rarity Naik di siklus Gerbang Bergilir, bobot Epik ke atas naik ×${fmtFactor(G7.zoneMechanics.gerbang.rareWeight)}.` ,
      );
    }
  } else {
    lines.push(
      "Umpan paling efisien buat dia: Umpan Dasar atau Kilat. Umpan Aroma justru menggeser peluang ke Epik ke atas, jadi spesies ini makin jarang keluar.",
    );
    if (zoneNumber >= G7.weather.unlockZone) {
      lines.push(
        "Cuaca Kabut/Hujan dan fase Malam menaikkan bobot Epik ke atas, yang berarti porsi rarity ini menyusut. Dia paling sering keluar saat Cerah di siang hari.",
      );
    } else {
      lines.push(
        "Cuaca dan fase jam belum berpengaruh di zona 1, jadi dia bisa muncul kapan pun kamu melempar di sini.",
      );
    }
  }
  lines.push(
    "Tidak ada syarat jam/cuaca/umpan yang mengunci dia sepenuhnya — semua di atas hanya menggeser peluang, bukan gerbang.",
  );
  return lines;
}

/* ---------- Petunjuk siluet ikan belum tertangkap ---------- */

export type SilhouetteHint = {
  /* 0 = habitat belum terbuka, 1 = zona terbuka,
     2 = separuh zona terkumpul, 3 = tinggal dia (atau hampir). */
  level: 0 | 1 | 2 | 3;
  lines: string[];
};

const SHAPE_HINT: Record<FishSpecies["shape"], string> = {
  standar: "badannya bentuk ikan biasa, tidak ada yang aneh dari siluetnya",
  panjang: "badannya memanjang seperti penggaris yang berenang",
  bulat: "badannya bulat gemuk, siluetnya hampir lingkaran",
  "sirip-besar": "siripnya besar dan mengembang seperti kipas",
  "ekor-panjang": "ekornya panjang menjuntai jauh di belakang badannya",
  bertanduk: "ada tanduk atau tonjolan keras di kepalanya",
  pipih: "badannya pipih tipis seperti piring yang berenang tegak",
  segitiga: "badannya bersudut tajam seperti segitiga",
  berduri: "punggungnya berduri-duri mencuat",
  bercahaya: "tubuhnya bercahaya sendiri di air gelap",
  berkumis: "kumis panjang menjuntai dari mulutnya",
  belut: "badannya panjang meliuk seperti belut",
  pari: "sayapnya lebar membentang seperti pari",
  hiu: "sirip punggungnya tegak seperti hiu",
  torpedo: "badannya ramping seperti torpedo, dibangun untuk kecepatan",
  "kuda-laut": "posturnya tegak seperti kuda laut",
  tentakel: "tentakel menjuntai dari badannya",
  kapak: "badannya dalam dan pipih seperti mata kapak",
  layar: "sirip punggungnya tegak seperti layar perahu",
  mahkota: "kepalanya berduri tegak seperti memakai mahkota",
};

export function silhouetteHint(
  fish: FishSpecies,
  opts: {
    zoneUnlocked: boolean;
    zoneSpeciesCaught: number;
    zoneSpeciesTotal: number;
  },
): SilhouetteHint {
  const rarity = rarityById(fish.rarityId);
  if (fish.secret) {
    /* Ikan rahasia tetap rahasia: hanya petunjuk syarat resmi
       + progresnya yang tampil, tanpa nama/cerita/bentuk rinci
       di luar siluetnya sendiri. */
    return { level: 1, lines: [`Petunjuk: ${fish.secret.clue}`] };
  }
  const zone = zoneOfFish(fish);
  const zoneNumber = zone
    ? ZONES.findIndex((z) => z.id === zone.id) + 1 : 0;
  if (!opts.zoneUnlocked || !zone) {
    return {
      level: 0,
      lines: [
        `Habitatnya zona ${zoneNumber} ${zone?.name ?? ""}, yang belum kamu buka. Siluet dan rarity ${rarity.symbol} ${rarity.name} ini saja petunjuknya untuk sekarang.`,
      ],
    };
  }
  const lines: string[] = [
    `Hidup di zona ${zoneNumber} ${zone.name} sebagai ikan ${rarity.symbol} ${rarity.name}${fish.sixth ? " khas zona ini" : ""}.`,
  ];
  const epikUp = rarityIndex(fish.rarityId) >= 2;
  lines.push(epikUp
    ? "Peluangnya naik dengan Umpan Aroma, cuaca Kabut/Hujan, dan fase Malam — tidak ada yang menguncinya sepenuhnya."
    : "Paling sering keluar dengan Umpan Dasar/Kilat saat Cerah; Umpan Aroma justru menggeser peluang ke rarity atas.");
  const half = Math.ceil(opts.zoneSpeciesTotal / 2);
  if (opts.zoneSpeciesCaught >= opts.zoneSpeciesTotal - 1) {
    lines.push(
      `Hampir lengkap: ${SHAPE_HINT[fish.shape]}, dan ukurannya ${fish.sizeFactor >= 1.25 ? "jauh di atas rata-rata rarity-nya" : fish.sizeFactor <= 0.8 ? "kecil untuk rarity-nya" : "seukuran rarity-nya"}. Tinggal dia yang belum ada di koleksi zona ini.`,
    );
    return { level: 3, lines };
  }
  if (opts.zoneSpeciesCaught >= half) {
    lines.push(
      `Kamu sudah mengumpulkan ${opts.zoneSpeciesCaught} dari ${opts.zoneSpeciesTotal} ikan zona ini, jadi petunjuknya dibuka sedikit: ${SHAPE_HINT[fish.shape]}.`,
    );
    return { level: 2, lines };
  }
  lines.push(
    `Kumpulkan ${half} ikan zona ini untuk membuka petunjuk bentuknya; ${opts.zoneSpeciesTotal - 1} ikan untuk petunjuk terakhir.`,
  );
  return { level: 1, lines };
}
