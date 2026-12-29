import type { Metadata } from "next";
import { FamilyPage } from "@/features/shortlist/family-page";
/** No names here: this text shows in WhatsApp's link preview. */
export const metadata: Metadata = { title: "Which invitation do you like?", description: "Tap the design you like best.", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) { return <FamilyPage token={(await params).token} />; }
