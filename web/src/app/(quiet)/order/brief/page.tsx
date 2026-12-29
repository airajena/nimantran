import type { Metadata } from "next";
import { BriefPage } from "@/features/order/brief";
export const metadata: Metadata = { title: "Tell us about the wedding" };
export default function Page() { return <BriefPage />; }
