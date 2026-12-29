import { expect, it } from "vitest";
import { enquiryProblems as p } from "@/lib/enquiry";
it.each(["a@b.in", " meera@example.com ", "98765 43210", "+91 98765-43210"])("can answer at %s", (v) => expect(p.reach(v)).toBeUndefined());
it.each(["", "meera", "a@b", "12345", "+91 abc 98765 43210", "----------", "1234567890123456"])("cannot answer at %j", (v) => expect(p.reach(v)).toMatch(/email address/));
it("asks for a name and a real message", () => { expect(p.name(" a ")).toMatch(/name/); expect(p.message("hi")).toMatch(/little more/); expect(p.message("x".repeat(2001))).toMatch(/longer/); });
