/** Sentences for the wording helper. {hosts} {one} {two} {function} {date} {time} {place} are filled in by the page. */
export const hosts = [
  { key: "both", label: "Both sets of parents" }, { key: "one", label: "One set of parents" }, { key: "elders", label: "Grandparents and parents" }, { key: "couple", label: "The two of us" },
] as const;
export const tones = [{ key: "formal", label: "Formal" }, { key: "warm", label: "Warm" }, { key: "short", label: "Short, for WhatsApp" }] as const;
export type HostKey = (typeof hosts)[number]["key"];
export type ToneKey = (typeof tones)[number]["key"];
export type Facts = { one: string; two: string; hosts: string; function: string; date: string; time: string; place: string };
const where = (f: Facts) => [f.date, f.time && `at ${f.time}`].filter(Boolean).join(" ") + (f.place ? `\n${f.place}` : "");
const names = (f: Facts) => `${f.one} and ${f.two}`;
const isWedding = (f: Facts) => f.function === "Wedding";
const what = (f: Facts) => (isWedding(f) ? "the wedding" : `the ${f.function.toLowerCase()}`);
const opening: Record<HostKey, Record<ToneKey, (f: Facts) => string>> = {
  both: {
    formal: (f) => `${f.hosts || "Together with our families, we"} request the pleasure of your company at ${what(f)} of our children`,
    warm: (f) => `Our children are getting married, and we want you there. ${f.hosts ? `${f.hosts} invite you` : "Please come"} to ${what(f)} of`,
    short: (f) => `You are invited to ${what(f)} of`,
  },
  one: {
    formal: (f) => `${f.hosts || "We"} request the pleasure of your company at ${what(f)} of`,
    warm: (f) => `It would make us very happy to have you with us at ${what(f)} of`,
    short: (f) => `Please join us for ${what(f)} of`,
  },
  elders: {
    formal: (f) => `With the blessings of our elders, ${f.hosts || "our families"} request the pleasure of your company at ${what(f)} of`,
    warm: (f) => `With our grandparents’ blessings, and a good deal of their advice, we invite you to ${what(f)} of`,
    short: (f) => `With the blessings of our elders, please join us for ${what(f)} of`,
  },
  couple: {
    formal: (f) => `Together with our families, we request the pleasure of your company at ${isWedding(f) ? "our wedding" : `our ${f.function.toLowerCase()}`}`,
    warm: (f) => `We are getting married, and we would love you to be there. Please come to ${isWedding(f) ? "our wedding" : `our ${f.function.toLowerCase()}`}`,
    short: (f) => `We are getting married. Come to ${isWedding(f) ? "the wedding" : `the ${f.function.toLowerCase()}`}`,
  },
};
const closing: Record<string, Record<ToneKey, string>> = {
  Haldi: { formal: "We request guests to wear yellow.", warm: "Wear something old and yellow. It will not survive.", short: "Wear old yellow clothes." },
  Mehndi: { formal: "Refreshments will be served through the afternoon.", warm: "Come with empty hands and stay until they are full.", short: "Come any time. Short sleeves help." },
  Sangeet: { formal: "Performances will be followed by dinner.", warm: "Both families are dancing. You have been warned.", short: "Dinner and dancing." },
  Wedding: { formal: "Dinner will follow the ceremony.", warm: "Your blessings mean the most to us. Please stay for dinner.", short: "Dinner follows." },
  Reception: { formal: "Kindly join us for dinner.", warm: "Come hungry, and stay for a photograph with us.", short: "Dinner from eight." },
};
export function write(host: HostKey, tone: ToneKey, f: Facts) {
  const start = opening[host][tone](f);
  return tone === "short" ? `${start} ${names(f)}\n${where(f)}\n${closing[f.function][tone]}` : `${start}\n\n${names(f)}\n\n${where(f)}\n\n${closing[f.function][tone]}`;
}
