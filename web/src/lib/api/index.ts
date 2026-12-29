"use client";
/** What this browser remembers by itself: the names typed on the shop pages and the designs picked. Everything else is on the server. */
import { useSyncExternalStore } from "react";

type Store = { names: [string, string]; picks: string[]; /** Whether to ask the server for this browser's shared list. */ shared: boolean };
const KEY = "nimantran.v1", LIMIT = 4;
const empty: Store = { names: ["", ""], picks: [], shared: false };
let store: Store | null = null;
const listeners = new Set<() => void>();
function read(): Store {
  if (store) return store;
  try { store = { ...empty, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Store>) }; } catch { store = empty; }
  return store;
}
function write(change: Partial<Store>) {
  store = { ...read(), ...change };
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* Private browsing: it lasts until the tab closes. */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === KEY) { store = null; l(); } };
  listeners.add(l); addEventListener("storage", other);
  return () => { listeners.delete(l); removeEventListener("storage", other); };
};
const useStore = () => useSyncExternalStore(subscribe, read, () => empty);
/** False while the server's version is on screen, true once this browser's data is known. */
export const useReady = () => useSyncExternalStore(subscribe, () => true, () => false);

export const useNames = () => useStore().names;
export const setNames = (names: [string, string]) => write({ names });
export const usePicks = () => useStore().picks;
export function togglePick(slug: string): "added" | "removed" | "full" {
  const { picks } = read();
  if (picks.includes(slug)) { write({ picks: picks.filter((p) => p !== slug) }); return "removed"; }
  if (picks.length >= LIMIT) return "full";
  write({ picks: [...picks, slug] }); return "added";
}
export const useShared = () => useStore().shared;
export const setShared = (shared: boolean) => write({ shared });
