import type { Metadata } from "next";
import { Payments } from "@/features/studio/payments";
export const metadata: Metadata = { title: "Payments" };
export default function Page() { return <Payments />; }
