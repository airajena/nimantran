import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collections, inCollection } from "@/content/collections";
import { designBySlug, designs } from "@/content/designs";
import { functionPages } from "@/content/functions";
import { guides } from "@/content/guides";
import { faceFile, sceneFile } from "@/content/images";
import { hosts, tones, write } from "@/content/wording";
import { products } from "@/content/products";
import { planSending } from "@/lib/calendar";

const there = (file: string) => existsSync(`public${file}`);
describe("content", () => {
  it.each(designs.flatMap((d) => (d.colours?.others ?? []).map((c) => [d.slug, c.slug])))("%s in %s has both pictures", (d, c) => { expect(there(faceFile(d, "phone", c))).toBe(true); expect(there(faceFile(d, "card", c))).toBe(true); });
  it("publishes a collection only with three designs or more", () => collections.forEach((c) => expect(inCollection(c).length, c.slug).toBeGreaterThanOrEqual(3)));
  it("names only designs and pictures that exist", () => { functionPages.forEach((f) => { expect(there(sceneFile(`function-${f.slug}`)), f.slug).toBe(true); [f.face, ...f.designs].forEach((d) => expect(designBySlug(d), d).toBeTruthy()); }); guides.forEach((g) => { expect(there(sceneFile(g.scene)), g.slug).toBe(true); expect(designBySlug(g.design)).toBeTruthy(); }); });
  it("writes complete words for every host, tone and function", () => { for (const h of hosts) for (const t of tones) for (const f of ["Wedding", "Haldi", "Mehndi", "Sangeet", "Reception"]) { const text = write(h.key, t.key, { one: "Om", two: "Jo", hosts: "", function: f, date: "Friday", time: "8 pm", place: "Home" }); expect(text).toContain("Om and Jo"); expect(text).toContain("Friday at 8 pm"); expect(text).not.toMatch(/undefined|\{|  /); } });
});
describe("sending calendar", () => {
  it.each(["near", "india", "abroad"] as const)("runs in date order for guests who are %s", (travel) => { const on = planSending("2027-12-10", travel, "2026-12-29", 5).map((s) => s.on); expect(on).toEqual([...on].sort()); expect(on.at(-1)).toBe("2027-12-09"); });
  it("marks one next step and what has passed", () => { const s = planSending("2027-02-12", "india", "2026-12-29", 5); expect(s.filter((x) => x.state === "now")).toHaveLength(1); expect(s[0].state).toBe("past"); });
});
describe("the shop and the API agree", () => {
  const sql = readFileSync("../api/src/main/resources/db/migration/R__catalog_entries.sql", "utf8");
  it("on prices, days and change rounds", () => { const rows = [...sql.matchAll(/\('([\w-]+)',\s*'([^']+)',\s*(\d+), (\d+), (\d+), \d+\)/g)].map(([, slug, name, pricePaise, draftWorkingDays, changeRounds]) => ({ slug, name, pricePaise: +pricePaise, draftWorkingDays: +draftWorkingDays, changeRounds: +changeRounds })); expect(rows).toEqual(products.map(({ slug, name, pricePaise, draftWorkingDays, changeRounds }) => ({ slug, name, pricePaise, draftWorkingDays, changeRounds }))); });
  it("on designs and colours", () => { expect([...sql.matchAll(/\('(\w+)', '(\w+)', (?:true|false), \d+\)/g)].map((m) => `${m[1]} ${m[2]}`).sort()).toEqual(designs.map((d) => `${d.slug} ${d.name}`).sort()); expect([...sql.matchAll(/\('(\w+)', '(\w+)', \d+\)/g)].map((m) => `${m[1]} ${m[2]}`).sort()).toEqual(designs.flatMap((d) => (d.colours?.others ?? []).map((c) => `${d.slug} ${c.slug}`)).sort()); });
});
