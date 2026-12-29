import { expect, test } from "@playwright/test";
import { shot, sound } from "./help";

test("from names to delivered files", async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  const day = new Date(Date.now() + 70 * 86_400_000).toISOString().slice(0, 10);
  const step = async (name: string) => { await sound(page, name); await shot(page, `j_${name}`); };

  await page.goto("/designs/jharokha");
  await page.getByLabel("Your name").fill("Aarohi"); await page.getByLabel("Your partner’s name").fill("Vivaan");
  await page.getByRole("button", { name: /^Order for/ }).click(); await expect(page.getByText("Choose the date, so we can check")).toBeVisible();
  await page.getByLabel("Date of the wedding").fill("2020-01-01"); await expect(page.getByText("already passed")).toBeVisible();
  await page.getByLabel("Date of the wedding").fill(day); await expect(page.getByText(/First draft by/)).toBeVisible(); await step("design");
  await page.getByRole("button", { name: /^Order for/ }).click();

  await expect(page).toHaveURL(/checkout/, { timeout: 15_000 }); await expect(page.getByLabel("Date of the wedding")).toHaveValue(day);
  await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await expect(page.getByText("Write your name")).toBeVisible(); await step("checkout-problems");
  await page.getByLabel("Your name").fill("Test Person"); await page.getByLabel("Email").fill("test@example.com"); await page.getByLabel("WhatsApp number").fill("98765 43210"); await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await step("payment");
  await page.getByRole("button", { name: "Try a payment that fails" }).click(); await expect(page.getByText("no money was taken")).toBeVisible();
  await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await page.getByRole("button", { name: "Pay ₹4,999 (test)" }).click();
  await expect(page.getByRole("heading", { name: /Thank you/ })).toBeVisible(); await step("paid");
  const reference = (await page.getByText(/INV-/).first().innerText()).match(/INV-\w{4}-\w{4}/)![0];

  await page.getByRole("link", { name: "Tell us about the wedding" }).click();
  await expect(page.getByLabel("First name on the invitation")).toHaveValue("Aarohi");
  await page.getByRole("button", { name: "Send to the designer" }).click(); await expect(page.getByText("missing its name, date, time or venue")).toBeVisible();
  await page.getByLabel("Time").fill("20:00"); await page.getByLabel("Venue").fill("झील महल");
  await page.getByRole("button", { name: "Haldi", exact: true }).click(); await page.getByLabel("Time").nth(1).fill("10:00"); await page.getByRole("button", { name: "Move Haldi up" }).click(); await expect(page.getByLabel("Name", { exact: true }).first()).toHaveValue("Haldi");
  await page.getByRole("button", { name: "Family", exact: true }).click(); await page.getByRole("button", { name: "Friends", exact: true }).click();
  await expect(page.getByRole("group", { name: "Family" }).getByRole("checkbox", { checked: true })).toHaveCount(2); await expect(page.getByText("Choose what Friends should see")).toBeVisible();
  await page.getByRole("group", { name: "Family" }).getByLabel("Wedding").uncheck(); await expect(page.getByText("No group is chosen for Wedding, so every guest will see it.")).toBeVisible();
  await page.getByRole("group", { name: "Family" }).getByLabel("Wedding").check(); await page.getByRole("button", { name: "Send to the designer" }).click(); await expect(page.getByText("The group Friends has no functions yet.")).toBeVisible();
  await page.getByRole("group", { name: "Friends" }).getByLabel("Wedding").check();
  await page.getByRole("button", { name: "Swap the order" }).first().click(); await expect(page.getByText("Vivaan, then Aarohi")).toBeVisible();
  await page.locator("input[type=file]").setInputFiles([{ name: "huge.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(16 * 1024 * 1024) }, { name: "us.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(2000) }]);
  await expect(page.getByText("huge.jpg is 16 MB. The limit is 15 MB.")).toBeVisible(); await expect(page.getByText(/^us\.jpg/)).toBeVisible();
  await expect(page.getByText(/^Saved at/)).toBeVisible(); await step("brief");
  await page.reload(); await expect(page.getByLabel("Venue").first()).toHaveValue("झील महल");
  await page.getByRole("button", { name: "Send to the designer" }).click(); await expect(page.getByRole("heading", { name: "We have your details" })).toBeVisible(); await step("status");

  const studio = async () => { await page.goto("/studio"); await page.getByLabel("Email").fill("a@example.com"); await page.getByLabel("Password").fill("x"); await page.getByRole("button", { name: "Continue" }).click(); await page.getByLabel(/Six numbers/).fill("123456"); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible(); };
  const openOrder = async () => { await page.goto(`/studio/orders/${reference}`); await expect(page.getByRole("heading", { name: reference })).toBeVisible(); };
  const draft = async () => { await page.getByLabel("Or a private link").fill("http://x"); await page.getByRole("button", { name: /Send draft/ }).click(); await expect(page.getByText("must start with https")).toBeVisible(); await page.getByLabel("Or a private link").fill("https://example.com/draft"); await page.getByLabel("A line for the customer").fill("Please look at the family names first."); await page.getByRole("button", { name: /Send draft/ }).click(); await expect(page.getByText("We are waiting for the customer.")).toBeVisible(); };
  await studio(); await step("studio-orders"); await openOrder(); await expect(page.getByRole("cell", { name: "Family, Friends" })).toBeVisible(); await step("studio-order"); await page.getByRole("button", { name: "Start the design" }).click(); await draft();

  await page.goto("/order/draft"); await step("draft");
  await page.getByRole("button", { name: "Send the list" }).click(); await expect(page.getByText("Add at least one change")).toBeVisible();
  await page.getByLabel("What should be different?").fill("Make the names larger"); await page.getByRole("button", { name: "Add to the list" }).click();
  await page.reload(); await expect(page.getByText("Make the names larger")).toBeVisible();
  await page.getByRole("button", { name: "Send 1 change" }).click(); await page.getByRole("button", { name: "Send the list" }).click(); await expect(page.getByRole("heading", { name: "We have your changes" })).toBeVisible();
  await openOrder(); await expect(page.getByText("Make the names larger")).toBeVisible(); await page.getByRole("button", { name: "Start the changes" }).click(); await draft();

  await page.goto("/order/draft"); await expect(page.getByText("1 of 2 rounds left")).toBeVisible(); await page.getByRole("button", { name: "Approve this design" }).click();
  const approve = page.getByRole("dialog").getByRole("button", { name: "Approve this design" }); await expect(approve).toBeDisabled(); for (const box of await page.getByRole("dialog").getByRole("checkbox").all()) await box.check(); await step("approve"); await approve.click();
  await expect(page.getByRole("heading", { name: "Approved" })).toBeVisible();
  await openOrder(); await page.getByRole("button", { name: "Deliver to the customer" }).click(); await page.getByRole("button", { name: "Deliver", exact: true }).click(); await expect(page.getByText("Nothing left to do.")).toBeVisible();
  await page.getByRole("button", { name: "Refund" }).click(); await page.getByLabel("Amount in rupees").fill("9000"); await page.getByLabel("Reason").fill("Test"); await page.getByRole("button", { name: /Make the refund/ }).click(); await expect(page.getByText("cannot be more than what is left")).toBeVisible();
  await page.getByLabel("Amount in rupees").fill("500"); await page.getByRole("button", { name: /Make the refund/ }).click(); await expect(page.getByText("₹500. Test")).toBeVisible();
  await page.goto("/studio/catalogue"); await step("studio-catalogue"); await page.goto("/studio/payments"); await step("studio-payments");
  await page.goto("/order/status"); await expect(page.getByRole("heading", { name: "Delivered" })).toBeVisible(); await expect(page.getByRole("region", { name: "Link for Friends" })).toContainText("Wedding"); await expect(page.getByRole("region", { name: "Link for Friends" })).not.toContainText("Haldi"); await step("delivered");
  expect(errors).toEqual([]);
});

test("the family chooses", async ({ page }) => {
  await page.goto("/wedding/invitation-websites");
  for (const d of ["Gulshan", "Rani", "Raat", "Baraat"]) await page.getByRole("button", { name: `Add ${d} to the family shortlist` }).click();
  await page.getByRole("button", { name: "Add Kesar to the family shortlist" }).click(); await expect(page.getByText("holds four designs")).toBeVisible();
  await page.goto("/shortlist"); await page.getByRole("button", { name: "Ask the family" }).click(); await expect(page.getByText("Type at least one name")).toBeVisible();
  await page.getByLabel("Your name").fill("Aarohi"); await page.getByLabel("Your partner’s name").fill("Vivaan"); await sound(page, "choosing"); await shot(page, "f_choosing");
  await page.getByRole("button", { name: "Ask the family" }).click(); await expect(page.getByRole("heading", { name: /ready to send/ })).toBeVisible();
  await page.getByRole("link", { name: "See what they see" }).click(); await expect(page.getByRole("heading", { name: /Aarohi and Vivaan are choosing/ })).toBeVisible(); await expect(page).toHaveTitle(/^(?!.*Aarohi)/);
  await page.getByLabel(/Your first name/).fill("Nani"); await page.getByRole("button", { name: "I like this one: Rani" }).click(); await expect(page.getByText("They can see your choice now")).toBeVisible(); await sound(page, "family"); await shot(page, "f_family");
  await page.getByRole("button", { name: "हिन्दी में देखें" }).click(); await expect(page.getByRole("button", { name: /मुझे यह पसंद है/ }).first()).toBeVisible(); await shot(page, "f_hindi");
  await page.goto("/shortlist"); await expect(page.getByText("1 person likes this: Nani")).toBeVisible(); await sound(page, "shared"); await shot(page, "f_shared");
  await page.getByRole("button", { name: "Delete the link" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Delete the link" }).click(); await expect(page.getByRole("button", { name: "Ask the family" })).toBeVisible();
});

test("a guest opens the doors", async ({ page }) => {
  await page.goto("/demo/bagicha?guest=friends"); await page.getByRole("button", { name: "Tap to open" }).click(); await page.waitForTimeout(1300);
  await expect(page.getByRole("heading", { name: "Sangeet" })).toBeVisible(); await expect(page.getByRole("heading", { name: "Haldi" })).toHaveCount(0);
  await page.getByText("Family", { exact: true }).click(); await expect(page.getByRole("heading", { name: "Haldi" })).toBeVisible();
  await page.getByText("Yes, gladly").click(); await page.getByRole("button", { name: "Send reply" }).click(); await expect(page.getByText("nothing was sent")).toBeVisible();
  await sound(page, "demo"); await shot(page, "demo");
});

test("filters live in the address", async ({ page }) => {
  await page.goto("/wedding/function-cards"); await page.getByLabel("Tradition").selectOption("Mughal"); await expect(page).toHaveURL(/tradition=Mughal/); await expect(page.getByText("2 designs.")).toBeVisible();
  await page.getByLabel("Style").selectOption("Woven"); await expect(page.getByText("No design matches")).toBeVisible(); await page.getByRole("button", { name: "Show every design" }).click(); await expect(page.getByText("12 designs.")).toBeVisible();
});

test("the phone menu opens, closes with Escape and leads on", async ({ page }, info) => {
  test.skip(info.project.name !== "phone"); await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" }); await menu.click(); await sound(page, "menu"); await shot(page, "menu");
  await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(menu).toBeFocused();
  await menu.click(); await page.getByRole("dialog").getByRole("link", { name: "Function cards" }).click(); await expect(page).toHaveURL(/function-cards/); await expect(page.getByRole("dialog")).toHaveCount(0);
});
