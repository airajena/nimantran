import type { Metadata } from "next";
import { Paid } from "@/features/order/paid";
export const metadata: Metadata = { title: "Thank you" };
export default function Page() { return <Paid />; }
