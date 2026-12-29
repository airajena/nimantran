import type { Metadata } from "next";
import { StudioOrder } from "@/features/studio/order";
export const metadata: Metadata = { title: "Order" };
export default async function Page({ params }: { params: Promise<{ reference: string }> }) { return <StudioOrder reference={(await params).reference} />; }
