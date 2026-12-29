import type { Metadata } from "next";
import { ShortlistPage } from "@/features/shortlist/shortlist-page";
export const metadata: Metadata = { title: "Your family shortlist", robots: { index: false } };
export default function Page() { return <ShortlistPage />; }
