import { expect, test } from "@playwright/test";
import { shot, sound } from "./help";
const pages = ["/", "/wedding/invitation-websites", "/wedding/video-invitations", "/wedding/function-cards", "/wedding/welcome-signs", "/designs/bundi", "/designs/kesar?as=welcome-signs", "/designs/gulshan?colour=rose", "/collections/painted", "/collections/embroidered", "/collections/woven", "/collections/rajasthani", "/functions/haldi", "/functions/mehndi", "/functions/sangeet", "/functions/wedding", "/functions/reception", "/features", "/pricing", "/custom", "/save-the-date", "/invitation-wording", "/when-to-send", "/guides", "/guides/what-to-write", "/guides/digital-or-printed", "/how-it-works", "/questions", "/contact", "/refunds", "/terms", "/privacy", "/artwork", "/shortlist", "/order", "/order/open", "/order/status", "/checkout", "/studio", "/s/not-a-real-list", "/nothing-here"];
/** Pages whose right answer is a refusal. Chrome writes that status to the console by itself. */
const refused: Record<string, string> = { "/nothing-here": "404", "/s/not-a-real-list": "404", "/order/status": "401" };
for (const path of pages) test(`page ${path}`, async ({ page }) => {
  const errors: string[] = []; page.on("console", (m) => m.type() === "error" && errors.push(m.text())); page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(path); await expect(page.locator("h1").first()).toBeVisible();
  await sound(page, path); await shot(page, path.replace(/\W+/g, "_"));
  expect(errors.filter((e) => !(refused[path] && e.includes(`status of ${refused[path]}`)))).toEqual([]);
});
test("pages do not jump while loading", async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { jump: number }; w.jump = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { w.jump += (e as unknown as { value: number }).value; })).observe({ type: "layout-shift", buffered: true }); });
  for (const path of ["/", "/wedding/function-cards", "/designs/rani", "/designs/rani?colour=emerald", "/demo/rani", "/features", "/save-the-date"]) { await page.goto(path, { waitUntil: "networkidle" }); expect(await page.evaluate(() => (window as unknown as { jump: number }).jump), path).toBeLessThan(0.1); }
});
for (const width of [768, 1024]) test(`fits ${width}`, async ({ page }, info) => {
  test.skip(info.project.name === "phone"); await page.setViewportSize({ width, height: 900 });
  for (const path of ["/", "/wedding/function-cards", "/designs/rani", "/shortlist", "/how-it-works", "/contact", "/features", "/pricing", "/functions/haldi", "/save-the-date"]) { await page.goto(path); await sound(page, `${path} at ${width}`); await shot(page, path.replace(/\W+/g, "_")); }
});
for (const names of [["Om", "Jo"], ["Venkatalakshmi Subramaniam", "Thiruvenkatanathan Ramachandran"], ["वेंकटलक्ष्मी सुब्रमण्यम", "राजराजेश्वरी"], ["வெங்கடலட்சுமி", "சுப்பிரமணியம்"], ["వెంకటలక్ష్మి", "సుబ్రహ్మణ్యం"], ["ವೆಂಕಟಲಕ್ಷ್ಮಿ", "ಸುಬ್ರಹ್ಮಣ್ಯ"], ["വെങ്കടലക്ഷ്മി", "സുബ്രഹ്മണ്യൻ"], ["ਹਰਜੀਤ ਕੌਰ", "ଜଗନ୍ନାଥ"], ["অনির্বাণ চট্টোপাধ্যায়", "ભૂપેન્દ્રસિંહ"]]) test(`names stay on the invitation: ${names[0]}`, async ({ page }) => {
  await page.goto("/designs/kesar");
  await page.getByLabel("Your name").fill(names[0]); await page.getByLabel("Your partner’s name").fill(names[1]);
  await page.goto("/wedding/function-cards"); await expect(page.getByLabel("Your name")).toHaveValue(names[0]);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  const over = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("article [style*='container-type']")].flatMap((face) => { const box = face.firstElementChild as HTMLElement; const text = [...box.children] as HTMLElement[]; const h = text.reduce((a, t) => a + t.offsetHeight + parseFloat(getComputedStyle(t).marginBottom) + parseFloat(getComputedStyle(t).marginTop), 0); return h > box.offsetHeight + 2 || text.some((t) => t.scrollWidth > box.offsetWidth + 2) ? [`${face.closest("article")?.querySelector("h3")?.textContent} ${h.toFixed(0)}/${box.offsetHeight} ${text.map((t) => t.scrollWidth)}/${box.offsetWidth}`] : []; }));
  await shot(page, `names_${names[0].slice(0, 6)}`); expect(over).toEqual([]);
});
