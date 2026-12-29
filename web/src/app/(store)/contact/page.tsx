import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { images } from "@/content/images";
import { site, TO_CONFIRM } from "@/content/site";
import { EnquiryForm } from "@/features/enquiry/enquiry-form";
export const metadata: Metadata = { title: "Contact", description: "Write to the person who looks after your order.", alternates: { canonical: "/contact" } };
export default function Page() {
  const rows: { label: string; value: string; href?: string }[] = [
    { label: "Ask for", value: site.contactPerson }, { label: "WhatsApp", value: site.whatsapp, href: `https://wa.me/${(site.whatsapp as string).replace(/\D/g, "")}` }, { label: "Email", value: site.email, href: `mailto:${site.email}` },
    { label: "Hours", value: TO_CONFIRM }, { label: "Business", value: site.businessName }, { label: "Address", value: site.address },
  ];
  return (
    <>
    <div className="grid lg:grid-cols-2">
      <div className="half flex items-center"><div className="w-full max-w-lg">
        <h1 className="h1">Talk to <em>a person</em></h1><p className="lead mt-5">Ask before you order, or tell us what went wrong. If you have an order, send its number, such as INV-XXXX-XXXX.</p>
        <dl className="mt-9 divide-y divide-line border-y border-line">{rows.map((r) => <div key={r.label} className="grid grid-cols-[7rem_1fr] gap-4 py-4"><dt className="text-ink-soft">{r.label}</dt><dd className="font-medium">{r.href && r.value !== TO_CONFIRM ? <a href={r.href} className="link">{r.value}</a> : r.value}</dd></div>)}</dl>
        <p className="mt-7"><Link href="/order" className="link inline-flex min-h-11 items-center font-medium">Find your order</Link></p>
      </div></div>
      <div className="relative min-h-[26rem] lg:min-h-[46rem]"><Image src={images.holdingHands.file} alt={images.holdingHands.alt} fill sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" style={{ objectPosition: images.holdingHands.focus }} /></div>
    </div>
    <section className="border-t border-line bg-ivory-deep py-20 lg:py-28"><div className="page grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-24"><div><h2 className="h1">Write <em>to us</em></h2><p className="lead mt-5">Ask anything. If it is about a design, tell us its name.</p></div><EnquiryForm kind="question" /></div></section>
    </>
  );
}
