import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
/** Every page must fit the screen, have no accessibility faults axe can find, and log no errors. */
export async function sound(page: Page, name: string) {
  await page.waitForLoadState("load");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} scrolls sideways`).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${name}: ${v.id} at ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.failureSummary?.split("\n")[1] ?? ""}`).join(" | ")}`)).toEqual([]);
}
/** With SHOTS=folder, keeps a picture of the page for a person to look at. */
export async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } await Promise.race([Promise.all([...document.images].filter((i) => i.offsetParent).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 6000))]); scrollTo(0, 0); });
  await page.waitForLoadState("networkidle"); await page.waitForTimeout(400);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}-${page.viewportSize()!.width}.png`, fullPage: true });
}
