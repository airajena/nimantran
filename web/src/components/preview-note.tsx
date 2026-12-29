import { site } from "@/content/site";
/** Honest notice while prices, times and terms are placeholders. It disappears when the owner confirms them. */
export function PreviewNote() {
  if (site.termsConfirmed) return null;
  return <p className="bg-ivory-deep px-4 py-2 text-center text-small text-ink-soft">Preview. Designs, prices and delivery times are samples, and no real payment is taken.</p>;
}
