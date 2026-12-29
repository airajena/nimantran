export const NAME_LIMIT = 40;
const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
/** Counts what a reader sees as one letter, so "क्ष" is one, not three. */
export const letters = (text: string) => [...segmenter.segment(text)].length;

/** Keeps letters, marks, spaces and the punctuation real names use. Links and numbers cannot get in. */
export const cleanName = (text: string) => {
  const kept = text.normalize("NFC").replace(/[^\p{L}\p{M}\u200c\u200d .'’&-]/gu, "").replace(/\s+/g, " ").trimStart();
  return [...segmenter.segment(kept)].slice(0, NAME_LIMIT).map((s) => s.segment).join("");
};

/** Average width of one letter, in ems, for each script. Tamil and Malayalam letters are the widest. */
const letterWidth = (text: string) => (/[\u0b80-\u0bff\u0d00-\u0d7f]/.test(text) ? 1.3 : /[\u0c00-\u0cff]/.test(text) ? 1.05 : /[\u0980-\u09ff]/.test(text) ? 0.88 : /[\u0900-\u0d7f]/.test(text) ? 0.72 : 0.47);
/** Rough width of a word in ems. Close enough to size a name without measuring it on screen. */
const wordWidth = (word: string) => letters(word) * letterWidth(word) + 0.25;

export type NameFit = { size: number; lines: number };
/**
 * Picks a type size, as a percentage of the invitation's width, that fits both names into `width` x `height`
 * (same unit). Long names wrap between words, never inside one.
 */
export function fitNames(names: [string, string], width: number, height: number, max: number): NameFit {
  const linesAt = (size: number) => names.reduce((sum, name) => {
    let lines = 1, used = 0;
    for (const word of name.split(" ")) { const w = wordWidth(word) * size; if (used && used + w > width) { lines++; used = 0; } used += w; }
    return sum + lines;
  }, 0);
  const longest = Math.max(...names.flatMap((n) => n.split(" ").map(wordWidth)));
  for (let size = max; size > 4; size -= 0.5) {
    const lines = linesAt(size);
    if (longest * size <= width && lines * size * 1.06 + size * 0.75 <= height) return { size, lines };
  }
  return { size: 4, lines: linesAt(4) };
}
