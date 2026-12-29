import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { sound } from "./help";
const main = "main";
test("a colour follows the visitor from the design to the order", async ({ page }) => {
  await page.goto("/designs/rani"); await page.getByRole("radio", { name: "Emerald" }).click({ force: true });
  await expect(page).toHaveURL(/colour=emerald/); await expect(page.getByRole("img", { name: /Rani in emerald/ })).toBeVisible();
  await page.getByLabel("Date of the wedding").fill("2027-12-10"); await page.getByRole("button", { name: /^Order for/ }).click();
  await expect(page).toHaveURL(/checkout\?.*colour=emerald/); await expect(page.locator(main).getByText("Emerald").first()).toBeAttached();
});
test("a made-up colour is ignored", async ({ page }) => { await page.goto("/designs/rani?colour=neon"); await expect(page.getByText("Colour: Rani pink")).toBeVisible(); });
test("the save-the-date maker gives a picture with the right size", async ({ page }) => {
  await page.goto("/save-the-date"); await page.getByLabel("Your name").fill("Priyanka"); await page.getByLabel("Your partner’s name").fill("Kabir"); await page.getByLabel("City").fill("Udaipur"); await page.getByLabel("Date", { exact: true }).fill("2027-11-28");
  await expect(page.getByRole("img", { name: /Priyanka and Kabir. 28 November 2027, Udaipur/ })).toBeVisible();
  // Pressed at once, before the preview is drawn: the file must still be complete.
  const wait = page.waitForEvent("download"); await page.getByRole("button", { name: "Download the picture" }).click(); const file = await wait; expect(file.suggestedFilename()).toBe("save-the-date.jpg"); await expect(page.getByText("Saved as save-the-date.jpg")).toBeVisible();
  const bytes = readFileSync(await file.path()); expect(bytes.length).toBeGreaterThan(60_000);
  const size = await page.evaluate(async (data) => { const i = new Image(); i.src = `data:image/jpeg;base64,${data}`; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, bytes.toString("base64")); expect(size[0]).toBe(1080);
});
test("the wording helper writes with the visitor's names", async ({ page }) => {
  await page.goto("/invitation-wording"); await page.getByLabel("Your name").fill("Meera"); await page.getByLabel("Your partner’s name").fill("Om");
  await page.getByRole("radio", { name: "Sangeet" }).check({ force: true }); await page.getByRole("radio", { name: "Warm" }).check({ force: true });
  await expect(page.locator("[aria-live]").filter({ hasText: "Meera and Om" })).toContainText("Both families are dancing."); await sound(page, "wording filled in");
});
test("the calendar counts back from the wedding", async ({ page }) => {
  await page.goto("/when-to-send"); await page.getByLabel("Date of the wedding").fill("2029-12-14"); await expect(page.getByText("Your next step")).toHaveCount(1); await expect(page.getByText("Thursday, 13 December 2029")).toBeVisible(); await sound(page, "calendar filled in");
});
test("a message needs a way to answer", async ({ page }) => {
  await page.goto("/custom"); await page.getByRole("button", { name: "Send the message" }).click(); await expect(page.getByText("Write an email address, or a WhatsApp number")).toBeVisible();
  await page.getByLabel("Your name").fill("Meera"); await page.getByLabel("Email or WhatsApp number").fill("98765 43210"); await page.getByLabel("What would you like us to make?").fill("A design from an old shawl.");
  await page.route("**/api/**", (r) => r.abort()); await page.getByRole("button", { name: "Send the message" }).click(); await expect(page.getByText("Your message was not sent. It is still here.")).toBeVisible(); await expect(page.getByLabel("Your name")).toHaveValue("Meera");
});
test("the menu opens, closes on Escape and gives the focus back", async ({ page }, info) => {
  test.skip(info.project.name === "phone"); await page.goto("/pricing"); const button = page.getByRole("button", { name: "Designs", exact: true }); await button.click(); await expect(page.getByRole("link", { name: "Rajasthani" }).first()).toBeVisible(); await sound(page, "open menu");
  await page.keyboard.press("Escape"); await expect(button).toBeFocused(); await expect(button).toHaveAttribute("aria-expanded", "false");
});
