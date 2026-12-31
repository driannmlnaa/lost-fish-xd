import type { GameState } from "./types";

/* Store game kecil tanpa library tambahan. State disimpan di luar
   React; komponen berlangganan hanya potongan data yang mereka
   tampilkan lewat selector (hooks/useGameStore.ts). Tick
   penghasilan mengganti coins/runEarned/lifetimeEarned saja, jadi
   selector komponen lain menghasilkan nilai yang sama persis dan
   React tidak me-render ulang komponen itu. */

export type GameStore = {
  getState: () => GameState | null;
  setState: (next: GameState | null | ((prev: GameState | null) => GameState | null)) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createGameStore(initial: GameState | null = null): GameStore {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    setState: (next) => {
      const value = typeof next === "function"
        ? (next as (prev: GameState | null) => GameState | null)(state)
        : next;
      if (value === state) return;
      state = value;
      for (const listener of [...listeners]) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/* Perbandingan dangkal untuk hasil selector berbentuk objek/array
   kecil: kalau isinya sama, snapshot lama dipakai lagi sehingga
   komponen tidak render ulang. */
export function shallowEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const aObj = a as Record<string, unknown>;
  const bObj = b as Record<string, unknown>;
  const aKeys = Object.keys(aObj);
  const bKeys = Object.keys(bObj);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((k) => Object.is(aObj[k], bObj[k]));
}
