import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/content/site";
export const metadata: Metadata = { title: "Terms", description: "What you and we agree to when you order.", alternates: { canonical: "/terms" } };
export default function Page() {
  return (
    <LegalPage title="Terms" lead="What you and we agree to when you order an invitation.">
      <h2>Who we are</h2><p>{site.name} is run by {site.businessName}, {site.address}. GST number: [OWNER TO CONFIRM].</p>
      <h2>What you buy</h2><p>A digital invitation made for you from the design you chose. Printing, filming and delivery of goods are not included unless the design page says so.</p>
      <h2>Price</h2><p>The price on the design page includes tax. The price, delivery days and change rounds shown when you order are fixed for that order, even if we change them in the shop later.</p>
      <h2>What we need from you</h2><p>Correct names, dates, times and venues. The first draft date is counted from the day you send them. Please check every draft carefully, above all the spelling in each language.</p>
      <h2>Your photos, words and music</h2><p>They stay yours. You allow us to use them only to make and show your invitation. Please send only things you have the right to use.</p>
      <h2>Changes and approval</h2><p>One round is one list of changes. When you approve a draft we make the final files from it. Changes after that may cost extra, and we tell you the price first.</p>
      <h2>How long your link works</h2><p>[OWNER TO CONFIRM]</p>
      <h2>Showing your invitation to others</h2><p>We show your invitation as an example of our work only if you say yes in writing.</p>
      <h2>Refunds</h2><p>See the <Link href="/refunds" className="link">refund rules</Link>.</p>
      <h2>If something goes wrong</h2><p>Write to us first. Limits of responsibility, and which law and courts apply: [OWNER TO CONFIRM].</p>
    </LegalPage>
  );
}
