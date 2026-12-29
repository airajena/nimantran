import { addWorkingDays, isoDay } from "./dates";
export type Travel = "near" | "india" | "abroad";
export type Step = { key: string; on: string; title: string; text: string; state: "past" | "now" | "later" };
const before = (iso: string, days: number) => isoDay(new Date(Date.parse(`${iso}T12:00:00+05:30`) - days * 86_400_000));
/** Days before the wedding, by how far guests must travel. */
const DAYS: Record<Travel, { date: number; send: number }> = { near: { date: 90, send: 28 }, india: { date: 150, send: 42 }, abroad: { date: 210, send: 70 } };
/** The day we would need the order: time for the draft, two rounds of changes and a quiet week. */
export function planSending(weddingIso: string, travel: Travel, todayIso: string, draftWorkingDays: number): Step[] {
  const { date, send } = DAYS[travel];
  const sendOn = before(weddingIso, send);
  const steps = [
    { key: "date", on: before(weddingIso, date), title: "Send the save-the-date", text: "Only the date and the city, so that people can keep it free." },
    { key: "order", on: before(sendOn, 28), title: "Order the invitation", text: `The first draft takes ${draftWorkingDays} working days. This leaves time for the family to read it and for two rounds of changes.` },
    { key: "send", on: sendOn, title: travel === "near" ? "Send the invitation" : "Send it to guests who must travel", text: "Call the elders first. Then send the link to each household." },
    ...(travel === "near" ? [] : [{ key: "city", on: before(weddingIso, 24), title: "Send it to everyone in the city", text: "The same link, or a different one for each group of guests." }]),
    { key: "replies", on: before(weddingIso, 14), title: "Count the replies", text: "The caterer will ask. Ring the people who have not answered." },
    { key: "cards", on: before(weddingIso, 7), title: "Send the function cards", text: "One card for each function, only to the people invited to it." },
    { key: "map", on: before(weddingIso, 1), title: "Send the map once more", text: "Everyone has lost it." },
  ];
  const next = steps.findIndex((s) => s.on >= todayIso);
  return steps.map((s, i) => ({ ...s, state: s.on < todayIso ? "past" : i === next ? "now" : "later" }));
}
/** False when even an order placed today would be too late for a first draft. */
export const stillPossible = (weddingIso: string, todayIso: string, draftWorkingDays: number) => weddingIso > addWorkingDays(todayIso, draftWorkingDays + 2);
