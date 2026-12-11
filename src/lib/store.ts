import { useSyncExternalStore } from "react";

// Tiny localStorage-backed store. The server and the first client render both see
// `initial`, so saved data never causes a hydration mismatch.
export interface Store<T> {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  initial: T;
}

export function createStore<T>(key: string, initial: T): Store<T> {
  let cache = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        cache =
          initial && typeof initial === "object" && !Array.isArray(initial)
            ? { ...initial, ...parsed }
            : parsed;
      }
    } catch {
      cache = initial;
    }
  };

  return {
    initial,
    get: () => {
      load();
      return cache;
    },
    set: (next) => {
      load();
      cache = typeof next === "function" ? (next as (prev: T) => T)(cache) : next;
      try {
        window.localStorage.setItem(key, JSON.stringify(cache));
      } catch {
        // Storage full or unavailable: keep the in-memory value.
      }
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
