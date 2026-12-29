import type { Metadata } from "next";
import { Queue } from "@/features/studio/queue";
export const metadata: Metadata = { title: "Orders" };
export default function Page() { return <Queue />; }
