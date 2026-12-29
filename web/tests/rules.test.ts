import { describe, expect, it } from "vitest";
import type { Brief, OrderStatus } from "@/lib/api/types";
import { briefDone, photoProblem, shift } from "@/lib/brief";
import { addWorkingDays, checkDelivery, isoDay } from "@/lib/dates";
import { price } from "@/lib/money";
import { cleanName, fitNames, letters, NAME_LIMIT } from "@/lib/names";
import { canMove, roundsLeft, statusWords } from "@/lib/order-rules";

describe("order status", () => {
  const all = Object.keys(statusWords) as OrderStatus[];
  const allowed = ["AWAITING_PAYMENT>PAID", "AWAITING_PAYMENT>EXPIRED", "PAID>BRIEF_RECEIVED", "BRIEF_RECEIVED>IN_DESIGN", "IN_DESIGN>DRAFT_READY", "DRAFT_READY>CHANGES_REQUESTED", "DRAFT_READY>APPROVED", "CHANGES_REQUESTED>IN_DESIGN", "APPROVED>DELIVERED", ...all.filter((s) => !["DELIVERED", "EXPIRED", "CANCELLED"].includes(s)).map((s) => `${s}>CANCELLED`)];
  it.each(all.flatMap((a) => all.map((b) => [a, b] as const)))("%s to %s follows the list", (a, b) => expect(canMove(a, b)).toBe(allowed.includes(`${a}>${b}`)));
  it("never shows fewer than zero rounds", () => { const r = { draft: 1, sentAt: "", changes: [] }; expect(roundsLeft({ changeRounds: 2, rounds: [r] })).toBe(1); expect(roundsLeft({ changeRounds: 1, rounds: [r, r] })).toBe(0); });
});
describe("dates", () => {
  it("skips Sundays", () => { expect(addWorkingDays("2027-01-02", 1)).toBe("2027-01-04"); expect(addWorkingDays("2027-01-04", 6)).toBe("2027-01-11"); });
  it("uses the day in India", () => expect(isoDay(new Date("2027-01-01T19:00:00Z"))).toBe("2027-01-02"));
  it.each([["2027-01-04", "past"], ["2027-01-03", "past"], ["2027-01-10", "late"], ["2027-01-13", "tight"], ["2027-03-01", "fine"]])("an event on %s is %s", (event, result) => expect(checkDelivery("2027-01-04", event, 5).result).toBe(result));
});
describe("names", () => {
  it("counts Indian letters as readers do", () => { expect(letters("प्रिया")).toBeLessThanOrEqual(3); expect(letters("Om")).toBe(2); });
  it("removes links and markup", () => { expect(cleanName("<b>Om</b> http://x.in/9")).not.toMatch(/[<>/:0-9]/); expect(letters(cleanName("अ".repeat(90)))).toBe(NAME_LIMIT); });
  it("keeps names in their own script", () => expect(cleanName("வெங்கடேஷ் D’Souza")).toBe("வெங்கடேஷ் D’Souza"));
  it.each([[["Om", "Jo"]], [["Venkatalakshmi Subramaniam", "Thiruvenkatanathan Ramachandran"]], [["वेंकटलक्ष्मी सुब्रमण्यम", "राजराजेश्वरी"]]] as [[string, string]][])("fits %j in the space it has", (names) => { const { size, lines } = fitNames(names, 70, 45, 15); expect(size).toBeGreaterThan(4); expect(lines * size * 1.06 + size * 0.75).toBeLessThanOrEqual(45); });
});
describe("details form", () => {
  const f = { id: "a", name: "Haldi", date: "2027-02-10", time: "10:00", venue: "Home", address: "" };
  const brief: Brief = { one: "Om", two: "Jo", first: "one", familyOne: "", familyTwo: "", familyOrder: "one", functions: [f], languages: ["English"], music: "", photos: [], wishes: "" };
  it("needs names and complete functions", () => { expect(briefDone(brief)).toMatchObject({ couple: true, functions: true, families: false }); expect(briefDone({ ...brief, two: " ", functions: [{ ...f, venue: "" }] })).toMatchObject({ couple: false, functions: false }); expect(briefDone({ ...brief, functions: [] }).functions).toBe(false); });
  it("moves an item and stops at the ends", () => { expect(shift([1, 2, 3], 0, 1)).toEqual([2, 1, 3]); expect(shift([1, 2, 3], 0, -1)).toEqual([1, 2, 3]); expect(shift([1, 2, 3], 2, 1)).toEqual([1, 2, 3]); });
  it("explains a photo that is too large or not a photo", () => { expect(photoProblem({ name: "a.jpg", size: 32 * 1024 * 1024, type: "image/jpeg" })).toContain("a.jpg is 32 MB. The limit is 15 MB."); expect(photoProblem({ name: "a.svg", size: 10, type: "image/svg+xml" })).toContain("not a photo"); expect(photoProblem({ name: "a.jpg", size: 15 * 1024 * 1024, type: "image/jpeg" })).toBeNull(); });
});
it("writes rupees the Indian way", () => expect(price(12345600)).toBe("₹1,23,456"));
