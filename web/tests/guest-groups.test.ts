import { describe, expect, it } from "vitest";
import { addGroup, dropGroup, groupProblem, groupsIn, sees, setSees } from "@/lib/guest-groups";

const f = (id: string, guestGroups?: string[]) => ({ id, name: id, date: "", time: "", venue: "", address: "", guestGroups });
describe("guest groups", () => {
  it("gives the first group everything and later groups nothing", () => { const one = addGroup([f("a"), f("b")], "Family", true); expect(sees(one, "Family")).toHaveLength(2); expect(sees(addGroup(one, "Office", false), "Office")).toHaveLength(0); });
  it("adds and removes one function without touching the rest", () => { const on = setSees([f("a", ["Family"]), f("b", ["Family"])], "Office", "b", true); expect(sees(on, "Office").map((x) => x.id)).toEqual(["b"]); expect(sees(on, "Family")).toHaveLength(2); expect(setSees(on, "Office", "b", false)[1].guestGroups).toEqual(["Family"]); });
  it("forgets a group everywhere", () => expect(groupsIn(dropGroup([f("a", ["Family", "Office"]), f("b", ["Office"])], "Office"))).toEqual(["Family"]));
  it("reads orders saved before groups existed", () => expect(groupsIn([f("a")])).toEqual([]));
  it("refuses empty, repeated and too many names", () => { expect(groupProblem("  ", [])).toMatch(/name/); expect(groupProblem("family", ["Family"])).toMatch(/already/); expect(groupProblem("New", [..."12345678"])).toMatch(/up to 8/); expect(groupProblem("Office", ["Family"])).toBeNull(); });
});
