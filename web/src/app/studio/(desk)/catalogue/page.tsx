import type { Metadata } from "next";
import { Catalogue } from "@/features/studio/catalogue";
export const metadata: Metadata = { title: "Designs and prices" };
export default function Page() { return <Catalogue />; }
