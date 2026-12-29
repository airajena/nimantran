import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "@/features/checkout/checkout";
export const metadata: Metadata = { title: "Your order" };
export default function Page() { return <Suspense><Checkout /></Suspense>; }
