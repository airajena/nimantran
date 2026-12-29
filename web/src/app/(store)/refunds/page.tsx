import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
export const metadata: Metadata = { title: "Refunds", description: "When you can get your money back, in plain words.", alternates: { canonical: "/refunds" } };
export default function Page() {
  return (
    <LegalPage title="Refunds" lead="Before the first draft, you get all your money back. After it, a designer has already done the work, so different rules apply.">
      <h2>Before the first draft</h2><p>Write to us and we refund the full amount. You do not need to give a reason.</p>
      <h2>After the first draft</h2><p>[OWNER TO CONFIRM]</p>
      <h2>After you approve</h2><p>[OWNER TO CONFIRM]</p>
      <h2>If we make a mistake</h2><p>If the final files do not match the draft you approved, we correct them at no cost, and this does not use a change round.</p>
      <h2>If we are late</h2><p>If your first draft is later than the date we gave you, tell us. What you can choose then is [OWNER TO CONFIRM].</p>
      <h2>If you were charged twice</h2><p>We refund the second payment in full.</p>
      <h2>How the money comes back</h2><p>It goes back to the card, account or UPI you paid with. How long that takes is [OWNER TO CONFIRM].</p>
      <h2>How to ask</h2><p>Send us your order number. The details are on the <Link href="/contact" className="link">contact page</Link>.</p>
    </LegalPage>
  );
}
