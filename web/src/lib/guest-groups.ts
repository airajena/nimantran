import type { WeddingFunction } from "@/lib/api/types";

/** Limits the backend also checks. */
export const GROUP_COUNT = 8, GROUP_NAME = 40;
type F = WeddingFunction[];
const of = (f: WeddingFunction) => f.guestGroups ?? [];

/** A group exists because a function names it. A function that names nobody is open to every guest. */
export const groupsIn = (functions: F) => [...new Set(functions.flatMap(of))];
export const sees = (functions: F, group: string) => functions.filter((f) => of(f).includes(group));
export const setSees = (functions: F, group: string, id: string, on: boolean): F => functions.map((f) => (f.id !== id ? f : { ...f, guestGroups: on ? [...new Set([...of(f), group])] : of(f).filter((g) => g !== group) }));
export const dropGroup = (functions: F, group: string): F => functions.map((f) => ({ ...f, guestGroups: of(f).filter((g) => g !== group) }));
/** The first group sees everything. Later ones start with nothing, so nobody is invited by accident. */
export const addGroup = (functions: F, group: string, first: boolean): F => (first ? functions.map((f) => ({ ...f, guestGroups: [group] })) : functions);

export function groupProblem(name: string, groups: string[]) {
  const wanted = name.trim();
  if (!wanted) return "Give the group a name.";
  if (groups.some((g) => g.toLowerCase() === wanted.toLowerCase())) return "You already have this group.";
  if (groups.length >= GROUP_COUNT) return `You can have up to ${GROUP_COUNT} groups.`;
  return null;
}
