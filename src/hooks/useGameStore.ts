import { useRef, useSyncExternalStore } from "react";
import { createGameStore, shallowEqual } from "../engine/store";
import type { GameState } from "../engine/types";

/* Satu store untuk seluruh game. Komponen membaca lewat
   useGameSelector dengan selector sempit (nilai primitif atau
   referensi yang stabil), jadi tick koin hanya me-render ulang
   komponen yang memang menampilkan koin/affordability. */
export const gameStore = createGameStore();

export function useGameSelector<T>(
  selector: (s: GameState) => T,
  fallback: T,
): T {
  const cacheRef = useRef<{ state: GameState | null; value: T } | null>(null);
  const getSnapshot = (): T => {
    const state = gameStore.getState();
    const cache = cacheRef.current;
    if (cache && cache.state === state) return cache.value;
    const value = state ? selector(state) : fallback;
    if (cache && shallowEqual(cache.value, value)) {
      cacheRef.current = { state, value: cache.value };
      return cache.value;
    }
    cacheRef.current = { state, value };
    return value;
  };
  return useSyncExternalStore(gameStore.subscribe, getSnapshot, getSnapshot);
}

/* Untuk komponen yang butuh state utuh sesekali (bukan tiap tick):
   baca langsung dari store di handler, jangan berlangganan. */
export const getGameState = (): GameState | null => gameStore.getState();
