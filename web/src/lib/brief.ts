import type { Brief, WeddingFunction } from "./api/types";

export const PHOTO_LIMIT = 15 * 1024 * 1024;
export const PHOTO_COUNT = 20;
export const functionDone = (f: WeddingFunction) => !!(f.name.trim() && f.date && f.time && f.venue.trim());
/** The two names in the order the family chose. */
export const coupleOf = (b: Pick<Brief, "one" | "two" | "first">): [string, string] => (b.first === "one" ? [b.one, b.two] : [b.two, b.one]);
/** Which parts of the form are finished. Only the couple and the functions are needed to send it. */
export const briefDone = (b: Brief) => ({
  couple: !!(b.one.trim() && b.two.trim()), families: !!(b.familyOne.trim() && b.familyTwo.trim()), functions: b.functions.length > 0 && b.functions.every(functionDone),
  languages: b.languages.length > 0, music: !!b.music.trim(), photos: b.photos.length > 0, wishes: !!b.wishes.trim(),
});
export function photoProblem(file: { name: string; size: number; type: string }): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return `${file.name} is not a photo we can open. Send a JPG, PNG or WebP file.`;
  if (file.size > PHOTO_LIMIT) return `${file.name} is ${Math.ceil(file.size / 1024 / 1024)} MB. The limit is 15 MB. Try sending it to yourself on WhatsApp first to shrink it.`;
  return null;
}
/** Moves one item up or down, and returns the same list when it is already at the end. */
export function shift<T>(list: T[], from: number, by: 1 | -1): T[] {
  const to = from + by; if (to < 0 || to >= list.length) return list;
  const next = [...list]; [next[from], next[to]] = [next[to], next[from]]; return next;
}
