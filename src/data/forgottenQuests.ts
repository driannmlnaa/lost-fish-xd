/* 4 Misi Ikan Forgotten (rancangan Andrian, 1 Jan 2027):
   rantai berurutan Misi 1 → 2 → 3 → 4. Semua syarat satu
   misi wajib terpenuhi (DAN), lalu bicara ke NPC buat klaim
   Umpan Khusus: ikan serahan dikonsumsi saat klaim, lemparan
   manual berikutnya di zona quest pasti mengait ikan
   Forgotten-nya (Guaranteed Hook) dengan minigame reel
   ekstrem. Menang = ikan tertangkap + misi selesai. Gagal/
   lepas/mundur = umpan hancur dan seluruh progres misi itu
   reset ke 0. Misi yang sudah selesai bisa diulang buat
   dapat salinan lagi (salinan itu yang diserahkan ke misi
   berikutnya). Angka syarat persis rancangan; yang
   disesuaikan hanya nama yang tidak ada di game ini
   (joran tingkat akhir = Mirror Ocean/Sky Gate/Universe
   Core Rod, Kabut Tebal = cuaca Thick Fog, total luck dan
   Pity Meter didefinisikan di engine/forgotten.ts). */

export type ForgottenQuestId =
  | "forgotten-1" | "forgotten-2" | "forgotten-3" | "forgotten-4";

export type ForgottenQuest = {
  id: ForgottenQuestId;
  /** Nomor misi 1..4 (urutan rantai). */
  order: number;
  title: string;
  fishId: string;
  fishName: string;
  zoneId: string;
  zoneNumber: number;
  zoneName: string;
  npcName: string;
  npcDesc: string;
  greeting: string;
  baitName: string;
  /** Ikan yang diserahkan ke NPC dan dikonsumsi saat klaim. */
  surrenderFishIds: readonly string[];
};

export const FORGOTTEN_QUESTS: readonly ForgottenQuest[] = [
  {
    id: "forgotten-1", order: 1,
    title: "Forgotten I: Aetherial Relic",
    fishId: "saksi-aurora-terakhir", fishName: "Aetherial Relic",
    zoneId: "danau-obsidian", zoneNumber: 10, zoneName: "Obsidian Lake",
    npcName: "Vespera Crane",
    npcDesc: "A mystical crane with dark-violet feathers, perched on a basalt pillar.",
    greeting: "You return. The wind at the lake's edge seems calm, but do not let your guard down on this cold obsidian-glass surface.",
    baitName: "Relic Attuned Bait",
    surrenderFishIds: ["kosmik-danau-obsidian", "forgotten-danau-obsidian"],
  },
  {
    id: "forgotten-2", order: 2,
    title: "Forgotten II: Chrono Leviathan",
    fishId: "penjaga-empat-gerbang", fishName: "Chrono Leviathan",
    zoneId: "kepulauan-kabut-abadi", zoneNumber: 12,
    zoneName: "Eternal Mist Archipelago",
    npcName: "Elder Manta",
    npcDesc: "An ancient giant manta ray drifting slowly through mist-shrouded shallows.",
    greeting: "The mist in this archipelago is thick enough. If you get lost, it is usually because you forgot to check your notes and the time that has passed.",
    baitName: "Chronometer Clockwork Bait",
    surrenderFishIds: ["saksi-aurora-terakhir"],
  },
  {
    id: "forgotten-3", order: 3,
    title: "Forgotten III: Solaris Sovereign",
    fishId: "ratu-empat-mutasi", fishName: "Solaris Sovereign",
    zoneId: "samudra-cermin", zoneNumber: 14, zoneName: "Mirror Ocean",
    npcName: "Archivist Solis",
    npcDesc: "An old angler in a golden robe, keeper of the glass lighthouse at the pier's end.",
    greeting: "Be careful when you gaze at the water's reflection. Sometimes what stares back from the mirror's depths is not yourself.",
    baitName: "Sol-Refractor Bait",
    surrenderFishIds: ["penjaga-empat-gerbang", "saksi-aurora-terakhir"],
  },
  {
    id: "forgotten-4", order: 4,
    title: "Forgotten IV: Singularity Remnant",
    fishId: "anak-pelayaran-kedua", fishName: "Singularity Remnant",
    zoneId: "inti-samudra-semesta", zoneNumber: 16,
    zoneName: "Universal Ocean Core",
    npcName: "Nulla Wyrm",
    npcDesc: "A cosmic water dragon glowing with starlight, orbiting above the ocean core's vortex.",
    greeting: "You have reached the far limit of the ocean's core. What lies beyond no longer needs luck, but absolute resolve.",
    baitName: "Event Horizon Singularity Bait",
    surrenderFishIds: [
      "ratu-empat-mutasi", "penjaga-empat-gerbang",
      "saksi-aurora-terakhir",
    ],
  },
];

export const forgottenQuestById = (
  id: string,
): ForgottenQuest | undefined =>
  FORGOTTEN_QUESTS.find((q) => q.id === id);

export const forgottenQuestForFish = (
  fishId: string,
): ForgottenQuest | undefined =>
  FORGOTTEN_QUESTS.find((q) => q.fishId === fishId);
