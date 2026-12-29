import type { PaymentStart } from "@/lib/api/orders";

type Paid = { razorpay_payment_id: string; razorpay_signature: string };
type Options = { key: string; order_id: string; amount: number; currency: string; name: string; description: string; prefill: { name: string; email: string; contact: string }; theme: { color: string }; handler: (paid: Paid) => void; modal: { ondismiss: () => void; confirm_close: boolean } };
declare global { interface Window { Razorpay?: new (options: Options) => { open: () => void } } }

/** Loaded only when somebody presses Pay, and only from Razorpay, as its rules ask. */
const loadScript = () => new Promise<void>((done, fail) => {
  if (window.Razorpay) return done();
  const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.onload = () => done(); script.onerror = () => { script.remove(); fail(new Error("The payment window did not load. No money was taken. Check your connection and try again.")); };
  document.head.append(script);
});
export async function openRazorpay(start: PaymentStart, who: { name: string; email: string; whatsapp: string }, shop: string, done: { paid: (id: string, signature: string) => void; closed: () => void }) {
  await loadScript();
  const colour = getComputedStyle(document.documentElement).getPropertyValue("--color-wine").trim();
  new window.Razorpay!({
    key: start.keyId, order_id: start.gatewayOrderId, amount: start.amountPaise, currency: start.currency, name: shop, description: start.reference,
    prefill: { name: who.name, email: who.email, contact: who.whatsapp.replace(/[\s-]/g, "") }, theme: { color: colour },
    handler: (p) => done.paid(p.razorpay_payment_id, p.razorpay_signature), modal: { ondismiss: done.closed, confirm_close: true },
  }).open();
}
