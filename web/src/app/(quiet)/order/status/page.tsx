import type { Metadata } from "next";
import { Status } from "@/features/order/status";
export const metadata: Metadata = { title: "Your order" };
export default function Page() { return <Status />; }
