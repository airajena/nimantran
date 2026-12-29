import { expect, test, type Page } from "@playwright/test";

/** Our half of the conversation with Razorpay's window. Its script and our API are played by the test, so no keys are needed. */
async function checkout(page: Page, { confirmed, script = true }: { confirmed: boolean; script?: boolean }) {
  const asked: { path: string; body: unknown; key?: string }[] = [], broken: string[] = []; page.on("console", (m) => { if (/Content Security Policy/.test(m.text())) broken.push(m.text()); });
  await page.route("**/api/**", (route) => {
    const r = route.request(), path = new URL(r.url()).pathname; if (r.method() !== "GET") asked.push({ path, body: r.postDataJSON(), key: r.headers()["idempotency-key"] });
    const answer: Record<string, object> = {
      "/api/session": { kind: "NOBODY" }, "/api/orders": { reference: "INV-TEST-TEST", pricePaise: 499900, currency: "INR" },
      "/api/my-order/payment": { keyId: "rzp_test_example", gatewayOrderId: "order_example", amountPaise: 499900, currency: "INR", reference: "INV-TEST-TEST", simulated: false },
      "/api/my-order/payment/confirmation": { paid: confirmed }, "/api/my-order": { order: { status: "AWAITING_PAYMENT" } },
    };
    return route.fulfill({ json: answer[path] ?? {}, status: answer[path] ? 200 : 404 });
  });
  await page.route("https://checkout.razorpay.com/**", (r) => (script ? r.fulfill({ contentType: "text/javascript", body: "window.Razorpay = class { constructor(o) { window.options = o; } open() { window.opened = (window.opened ?? 0) + 1; } }" }) : r.abort()));
  await page.goto("/checkout?design=rani&as=invitation-websites&date=2027-12-10");
  await page.getByLabel("Your name").fill("Test Person"); await page.getByLabel("Email").fill("test@example.com"); await page.getByLabel("WhatsApp number").fill("98765 43210"); await page.getByRole("checkbox").check(); await page.getByRole("button", { name: "Pay ₹4,999" }).click();
  return { asked, broken };
}
type Fake = { options: { key: string; order_id: string; amount: number; prefill: { contact: string }; handler: (p: object) => void; modal: { ondismiss: () => void } }; opened: number };
const opened = (page: Page) => expect.poll(() => page.evaluate(() => (window as unknown as Fake).opened)).toBe(1);

test("Razorpay opens for our order, and the server decides", async ({ page }) => {
  const { asked, broken } = await checkout(page, { confirmed: true }); await opened(page);
  expect(await page.evaluate(() => { const o = (window as unknown as Fake).options; return [o.key, o.order_id, o.amount, o.prefill.contact]; })).toEqual(["rzp_test_example", "order_example", 499900, "9876543210"]);
  await page.evaluate(() => (window as unknown as Fake).options.handler({ razorpay_payment_id: "pay_1", razorpay_signature: "signed" })); await expect(page).toHaveURL(/checkout\/done/);
  expect(asked.at(-1)).toMatchObject({ path: "/api/my-order/payment/confirmation", body: { razorpayPaymentId: "pay_1", razorpaySignature: "signed" } }); expect(broken).toEqual([]);
});
test("closing Razorpay keeps the order, and trying again reuses it", async ({ page }) => {
  const { asked } = await checkout(page, { confirmed: false }); await opened(page); await page.evaluate(() => (window as unknown as Fake).options.modal.ondismiss()); await expect(page.getByText("no money was taken")).toBeVisible();
  await page.getByRole("button", { name: "Pay ₹4,999" }).click(); await expect.poll(() => asked.filter((a) => a.path === "/api/orders").length).toBe(2); const keys = asked.filter((a) => a.path === "/api/orders").map((a) => a.key); expect(keys[0]).toMatch(/^[\w-]{36}$/); expect(keys[1]).toBe(keys[0]);
});
test("an unconfirmed payment never says it failed", async ({ page }) => {
  await checkout(page, { confirmed: false }); await opened(page); await page.evaluate(() => (window as unknown as Fake).options.handler({ razorpay_payment_id: "pay_1", razorpay_signature: "signed" }));
  await expect(page.getByRole("button", { name: "Checking your payment" })).toBeDisabled(); await expect(page.getByText("Please do not pay again")).toBeVisible({ timeout: 30_000 });
});
test("a blocked payment window says so", async ({ page }) => { await checkout(page, { confirmed: false, script: false }); await expect(page.getByText("The payment window did not load. No money was taken.")).toBeVisible(); });
