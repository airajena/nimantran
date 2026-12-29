import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { shot, sound } from "./help";

/**
 * These use the real API: database, mailbox and simulated payments. Start it as api/README.md says, make an owner with
 * --create-owner, and pass its details in STAFF_EMAIL, STAFF_PASSWORD and STAFF_KEY. MAILBOX is where Mailpit answers.
 */
const staff = { email: process.env.STAFF_EMAIL ?? "", password: process.env.STAFF_PASSWORD ?? "", key: process.env.STAFF_KEY ?? "" }, mailbox = process.env.MAILBOX ?? "http://localhost:8025";
/** What an authenticator app would show now. */
function sixNumbers(key: string) {
  const bits = [...key.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join(""), count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)))).update(count).digest(), at = hash[19] & 15;
  return String((hash.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** The newest email to somebody whose text matches. */
async function email(page: Page, to: string, has: RegExp) {
  let text = "";
  await expect.poll(async () => {
    const list = await (await page.request.get(`${mailbox}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json() as { messages: { ID: string }[] };
    for (const m of list.messages) { text = (await (await page.request.get(`${mailbox}/api/v1/message/${m.ID}`)).json() as { Text: string }).Text; if (has.test(text)) return true; }
    return false;
  }, { timeout: 20_000 }).toBe(true);
  return text;
}

test.describe("with the API", () => {
  test.skip(!staff.key, "Needs the API and an owner account");
  /** One code works once, and only one browser may use it at a time. */
  test.describe.configure({ mode: "serial" });

  test("from names to delivered links", async ({ page, browser }, info) => {
    test.setTimeout(200_000);
    const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
    const day = new Date(Date.now() + 70 * 86_400_000).toISOString().slice(0, 10), who = `couple-${info.project.name}-${Date.now()}@example.com`;
    const step = async (name: string) => { await sound(page, name); await shot(page, `j_${name}`); };
    const desk = await (await browser.newContext({ viewport: page.viewportSize() })).newPage(); desk.on("pageerror", (e) => errors.push(e.message));
    const deskStep = async (name: string) => { await sound(desk, name); await shot(desk, `j_${name}`); };

    await page.goto("/designs/rani?colour=emerald");
    await page.getByLabel("Your name").fill("Aarohi"); await page.getByLabel("Your partner’s name").fill("Vivaan");
    await page.getByRole("button", { name: /^Order for/ }).click(); await expect(page.getByText("Choose the date, so we can check")).toBeVisible();
    await page.getByLabel("Date of the wedding").fill("2020-01-01"); await expect(page.getByText("already passed")).toBeVisible();
    await page.getByLabel("Date of the wedding").fill(day); await expect(page.getByText(/First draft by/)).toBeVisible(); await step("design");
    await page.getByRole("button", { name: /^Order for/ }).click();

    await expect(page).toHaveURL(/checkout/, { timeout: 15_000 }); await expect(page.getByLabel("Date of the wedding")).toHaveValue(day);
    await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await expect(page.getByText("Write your name")).toBeVisible(); await step("checkout-problems");
    await page.getByLabel("Your name").fill("Test Person"); await page.getByLabel("Email").fill(who); await page.getByLabel("WhatsApp number").fill("98765 43210"); await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await step("payment");
    await page.getByRole("button", { name: "Close without paying" }).click(); await expect(page.getByText("no money was taken")).toBeVisible();
    await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await page.getByRole("button", { name: "Pay ₹4,999 (test)" }).click();
    await expect(page.getByRole("heading", { name: /Thank you/ })).toBeVisible({ timeout: 25_000 }); await step("paid");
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
    const photo = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 640; c.height = 480; const x = c.getContext("2d")!; x.fillStyle = "#b5651d"; x.fillRect(0, 0, 640, 480); return c.toDataURL("image/jpeg").split(",")[1]; });
    await page.locator("input[type=file]").setInputFiles([{ name: "huge.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(16 * 1024 * 1024) }, { name: "us.jpg", mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64") }, { name: "not-a-photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("hello") }]);
    await expect(page.getByText("huge.jpg is 16 MB. The limit is 15 MB.")).toBeVisible(); await expect(page.getByText(/^us\.jpg, /)).toBeVisible(); await expect(page.getByText(/^not-a-photo\.jpg: /)).toBeVisible();
    await expect(page.getByText(/^Saved at/)).toBeVisible(); await step("brief");
    await page.reload(); await expect(page.getByLabel("Venue").last()).toHaveValue("झील महल"); await expect(page.getByRole("group", { name: "Friends" }).getByLabel("Wedding")).toBeChecked(); await expect(page.getByText(/^us\.jpg, /)).toBeVisible();

    // A lost connection must not lose answers.
    await page.context().setOffline(true); await page.getByLabel("Your wishes").fill("No red roses."); await expect(page.getByText(/^Not saved/)).toBeVisible();
    await page.context().setOffline(false); await expect(page.getByText(/^Saved at/)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Send to the designer" }).click(); await expect(page.getByRole("heading", { name: "We have your details" })).toBeVisible(); await step("status");

    await desk.goto("/studio/orders"); await expect(desk.getByRole("heading", { name: "Sign in first" })).toBeVisible(); await desk.goto("/studio");
    await desk.getByLabel("Email").fill(staff.email); await desk.getByLabel("Password").fill(staff.password); await desk.getByRole("button", { name: "Continue" }).click();
    await expect(async () => { await desk.getByLabel(/Six numbers/).fill(sixNumbers(staff.key)); await desk.getByRole("button", { name: "Sign in" }).click(); await expect(desk.getByRole("heading", { name: "Orders" })).toBeVisible({ timeout: 4000 }); }).toPass({ timeout: 70_000, intervals: [8000] });
    await expect(desk.getByRole("link", { name: reference })).toBeVisible(); await deskStep("studio-orders"); await desk.getByRole("link", { name: reference }).click(); await expect(desk.getByRole("heading", { name: reference })).toBeVisible();
    await expect(desk.getByRole("cell", { name: "Family, Friends" })).toBeVisible(); await expect(desk.getByText("Emerald")).toBeVisible(); await expect(desk.getByText("No red roses.")).toBeVisible(); await deskStep("studio-order");
    await desk.getByRole("button", { name: "Start the design" }).click();
    const draft = async () => { await desk.getByLabel("Link to the draft").fill("http://x"); await desk.getByRole("button", { name: /Send draft/ }).click(); await expect(desk.getByText("must start with https")).toBeVisible(); await desk.getByLabel("Link to the draft").fill("https://example.com/draft"); await desk.getByLabel("A line for the customer").fill("Please look at the family names first."); await desk.getByRole("button", { name: /Send draft/ }).click(); await expect(desk.getByText("We are waiting for the customer.")).toBeVisible(); };
    await draft();

    // The customer comes back on another phone, through the email.
    const link = (await email(page, who, /draft[\s\S]*\/order\/open#/i)).match(/\/order\/open#\S+/)![0]; await page.context().clearCookies();
    await page.goto("/order/status"); await expect(page.getByRole("heading", { name: /from your email/ })).toBeVisible();
    await page.goto(link); await step("open-link"); await page.getByRole("button", { name: "View my order" }).click(); await expect(page.getByRole("heading", { name: "Your draft is ready" })).toBeVisible();
    await page.goto(link); await page.reload(); await page.getByRole("button", { name: "View my order" }).click(); await expect(page.getByRole("heading", { name: /This link has ended/ })).toBeVisible();

    await page.goto("/order/draft"); await expect(page.getByRole("link", { name: "Open draft 1" })).toHaveAttribute("href", "https://example.com/draft"); await step("draft");
    await page.getByRole("button", { name: "Send the list" }).click(); await expect(page.getByText("Add at least one change")).toBeVisible();
    await page.getByLabel("What should be different?").fill("Make the names larger"); await page.getByRole("button", { name: "Add to the list" }).click(); await expect(page.getByRole("button", { name: "Send 1 change" })).toBeVisible();
    await page.reload(); await expect(page.getByText("Make the names larger")).toBeVisible();
    await page.getByRole("button", { name: "Send 1 change" }).click(); await page.getByRole("button", { name: "Send the list" }).click(); await expect(page.getByRole("heading", { name: "We have your changes" })).toBeVisible();
    await desk.reload(); await expect(desk.getByText("Make the names larger")).toBeVisible(); await desk.getByRole("button", { name: "Start the changes" }).click(); await draft();

    await page.goto("/order/draft"); await expect(page.getByText("1 of 2 rounds left")).toBeVisible(); await page.getByRole("button", { name: "Approve this design" }).click();
    const approve = page.getByRole("dialog").getByRole("button", { name: "Approve this design" }); await expect(approve).toBeDisabled(); for (const box of await page.getByRole("dialog").getByRole("checkbox").all()) await box.check(); await step("approve"); await approve.click();
    await expect(page.getByRole("heading", { name: "Approved" })).toBeVisible();
    await desk.reload(); await desk.getByRole("button", { name: "Deliver to the customer" }).click(); await desk.getByLabel("Link for Family").fill("https://example.com/family"); await desk.getByRole("button", { name: "Deliver", exact: true }).click(); await expect(desk.getByText("Every line needs a name and a link")).toBeVisible();
    await desk.getByLabel("Link for Friends").fill("https://example.com/friends"); await deskStep("deliver"); await desk.getByRole("button", { name: "Deliver", exact: true }).click(); await expect(desk.getByText("Nothing left to do.")).toBeVisible();
    await desk.getByRole("button", { name: "Refund" }).click(); await desk.getByLabel("Amount in rupees").fill("9000"); await desk.getByLabel("Reason").fill("Test"); await desk.getByRole("button", { name: "Make the refund" }).click(); await expect(desk.getByText("cannot be more than what is left")).toBeVisible();
    await desk.getByLabel("Amount in rupees").fill("500"); await expect(async () => { await desk.getByLabel(/Six numbers/).fill(sixNumbers(staff.key)); await desk.getByRole("button", { name: "Make the refund" }).click(); await expect(desk.getByText(/₹500, .*Test/)).toBeVisible({ timeout: 4000 }); }).toPass({ timeout: 70_000, intervals: [8000] });
    for (const place of ["catalogue", "payments", "messages"]) { await desk.goto(`/studio/${place}`); await expect(desk.getByRole("heading", { level: 1 })).toBeVisible(); await deskStep(`studio-${place}`); }

    await page.goto("/order/status"); await expect(page.getByRole("heading", { name: "Delivered" })).toBeVisible(); const friends = page.getByRole("region", { name: "Link for Friends" });
    await expect(friends).toContainText("Wedding"); await expect(friends).not.toContainText("Haldi"); await expect(friends.getByRole("link", { name: /Open it yourself/ })).toHaveAttribute("href", "https://example.com/friends"); await step("delivered");
    expect(errors).toEqual([]);
  });

  test("a message reaches the team", async ({ page }, info) => {
    const from = `Meera ${info.project.name} ${Date.now() % 100_000}`; await page.goto("/custom"); await page.getByLabel("Your name").fill(from); await page.getByLabel("Email or WhatsApp number").fill("98765 43210"); await page.getByLabel("What would you like us to make?").fill("A design from an old shawl.");
    await page.getByRole("button", { name: "Send the message" }).click(); await expect(page.getByText("We have your message")).toBeVisible();
  });

  test("the family chooses", async ({ page }) => {
    await page.goto("/wedding/invitation-websites");
    for (const d of ["Gulshan", "Rani", "Raat", "Baraat"]) await page.getByRole("button", { name: `Add ${d} to the family shortlist` }).click();
    await page.getByRole("button", { name: "Add Kesar to the family shortlist" }).click(); await expect(page.getByText("holds four designs")).toBeVisible();
    await page.goto("/shortlist"); await page.getByRole("button", { name: "Ask the family" }).click(); await expect(page.getByText("Type both names")).toBeVisible();
    await page.getByLabel("Your name").fill("Aarohi"); await page.getByLabel("Your partner’s name").fill("Vivaan"); await sound(page, "choosing"); await shot(page, "f_choosing");
    await page.getByRole("button", { name: "Ask the family" }).click(); await expect(page.getByRole("heading", { name: /ready to send/ })).toBeVisible();
    await page.getByRole("link", { name: "See what they see" }).click(); await expect(page.getByRole("heading", { name: /Aarohi and Vivaan are choosing/ })).toBeVisible(); await expect(page).toHaveTitle(/^(?!.*Aarohi)/);
    await page.getByLabel(/Your first name/).fill("Nani"); await page.getByRole("button", { name: "I like this one: Rani" }).click(); await expect(page.getByText("They can see your choice now")).toBeVisible(); await sound(page, "family"); await shot(page, "f_family");
    await page.getByRole("button", { name: "हिन्दी में देखें" }).click(); await expect(page.getByRole("button", { name: /मुझे यह पसंद है/ }).first()).toBeVisible(); await shot(page, "f_hindi");
    await page.goto("/shortlist"); await expect(page.getByText("1 person likes this: Nani")).toBeVisible(); await sound(page, "shared"); await shot(page, "f_shared");
    await page.getByRole("button", { name: "Delete the link" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Delete the link" }).click(); await expect(page.getByRole("button", { name: "Ask the family" })).toBeVisible();
  });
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
