import type { Metadata } from "next";
import Image from "next/image";
import { images } from "@/content/images";
import { AskLink } from "@/features/order/ask-link";
export const metadata: Metadata = { title: "Find your order" };
export default function Page() {
  return <div className="grid lg:min-h-[44rem] lg:grid-cols-2"><div className="half flex items-center"><div className="w-full max-w-lg"><AskLink /></div></div><div className="relative min-h-72"><Image src={images.mehndi.file} alt={images.mehndi.alt} fill sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" style={{ objectPosition: images.mehndi.focus }} /></div></div>;
}
