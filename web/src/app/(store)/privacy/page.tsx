import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/content/site";
export const metadata: Metadata = { title: "Privacy", description: "What we keep, why, and for how long.", alternates: { canonical: "/privacy" } };
export default function Page() {
  return (
    <LegalPage title="Privacy" lead="What we keep, why we keep it, and how you can have it deleted.">
      <h2>What we ask for</h2><ul><li>To take your order: your name, email, WhatsApp number and the wedding date.</li><li>To make your invitation: the names, families, functions, venues, photos and wishes you send.</li></ul>
      <h2>What we do not keep</h2><p>Card, UPI and bank details go straight to Razorpay, the payment company. They never reach us.</p>
      <h2>Names you type in the shop</h2><p>The two names stay in your own browser until you order or share a shortlist. The “Clear the names” button removes them.</p>
      <h2>Family shortlists</h2><p>Anyone with the link can see your names and the designs. A shortlist is deleted after 30 days, or as soon as you delete it.</p>
      <h2>Who else sees your details</h2><p>Only the companies that help us run the shop: Razorpay for payment, and the ones for email and storage: [OWNER TO CONFIRM]. We do not sell your details.</p>
      <h2>How long we keep things</h2><p>Photos and wedding details are deleted [OWNER TO CONFIRM] after delivery. Records the tax law asks for are kept for as long as that law says.</p>
      <h2>Your rights</h2><p>You can ask what we hold, have it corrected, take back your consent, or ask us to delete it. You can also name someone to do this for you.</p>
      <h2>Who to write to</h2><p>Person responsible for complaints: {site.contactPerson}. Email: {site.email}. If our answer does not settle it, you can complain to the Data Protection Board of India.</p>
    </LegalPage>
  );
}
