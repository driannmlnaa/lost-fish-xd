import { zoneById } from "../data/gameData";
import { PixelHarborHome } from "../components/PixelHarborHome";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Adegan Beranda/Mancing yang selalu terpasang (panel bawah
   persisten): selalu utuh sepenuh layar; saat panel menu
   terbuka (compact) adegan hanya bergeser naik sedikit di
   atas sheet panel supaya pemancing tetap terlihat selagi
   upgrade, tanpa menyusut/gepeng. Ke-16 zona memakai
   Beranda voxel Pixel Harbor; mekanik lempar/bidik/umpan
   yang sama persis di semua zona ada di PixelHarborHome. */

export function FishingScreen({ controller, compact = false, expanded = false, mapOpen = false, onCloseMap, onOpenGuides }: {
  controller: GameController;
  compact?: boolean;
  expanded?: boolean;
  mapOpen?: boolean;
  onCloseMap?: () => void;
  onOpenGuides?: () => void;
}) {
  const zone = useGameSelector((s) => zoneById(s.zoneId), zoneById("kolam-desa"));
  return <PixelHarborHome controller={controller} zone={zone} compact={compact} expanded={expanded} mapOpen={mapOpen} onCloseMap={onCloseMap} onOpenGuides={onOpenGuides} />;
}
