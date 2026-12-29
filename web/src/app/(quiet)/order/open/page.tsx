import type { Metadata } from "next";
import { OpenLink } from "@/features/order/open-link";
export const metadata: Metadata = { title: "Open your order" };
export default function Page() { return <div className="page max-w-2xl py-24 text-center"><OpenLink /></div>; }
