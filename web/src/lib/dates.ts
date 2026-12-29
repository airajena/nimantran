const ZONE = "Asia/Kolkata";
const DAY = 86_400_000;

/** Calendar date in India as yyyy-mm-dd. */
export const isoDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(d);
const atNoon = (iso: string) => new Date(`${iso}T12:00:00+05:30`);
const isSunday = (iso: string) => atNoon(iso).getUTCDay() === 0;

/** Working days are Monday to Saturday. The owner's holiday list arrives with the backend. */
export function addWorkingDays(fromIso: string, days: number): string {
  let day = fromIso;
  for (let left = days; left > 0; ) {
    day = isoDay(new Date(atNoon(day).getTime() + DAY));
    if (!isSunday(day)) left--;
  }
  return day;
}

export const longDate = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(atNoon(iso)).replace(/^(\w+) /, "$1, ");
/** As written on an invitation: 12 February 2027. */
export const cardDate = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, day: "numeric", month: "long", year: "numeric" }).format(atNoon(iso));
export const shortDate = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, weekday: "short", day: "numeric", month: "short" }).format(iso.length > 10 ? new Date(iso) : atNoon(iso));
export const clock = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export type DeliveryCheck = { result: "past" | "late" | "tight" | "fine"; draftOn: string };
/** Can a first draft and one round of changes be finished before the wedding, if details arrive today? */
export function checkDelivery(todayIso: string, eventIso: string, draftWorkingDays: number): DeliveryCheck {
  const draftOn = addWorkingDays(todayIso, draftWorkingDays);
  if (eventIso <= todayIso) return { result: "past", draftOn };
  if (eventIso <= addWorkingDays(draftOn, 2)) return { result: "late", draftOn };
  return { result: eventIso <= addWorkingDays(draftOn, 12) ? "tight" : "fine", draftOn };
}
