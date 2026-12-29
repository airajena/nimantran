import type { Metadata } from "next";
import { DraftPage } from "@/features/order/draft";
export const metadata: Metadata = { title: "Your draft" };
export default function Page() { return <DraftPage />; }
