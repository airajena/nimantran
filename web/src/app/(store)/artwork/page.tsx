import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { designs } from "@/content/designs";
import { faceFile, images } from "@/content/images";
export const metadata: Metadata = { title: "About the artwork", description: "The paintings and textiles our designs are based on, and who looks after them.", alternates: { canonical: "/artwork" } };
export default function Page() {
  return (
    <div className="page pb-28 pt-14 lg:pt-20">
      <div className="max-w-3xl"><h1 className="h1">The paintings and cloth <em>behind the designs</em></h1><p className="lead mt-6">Each design starts from a work that a museum has placed in the public domain. We clean it, open a space for your names, and rebuild it for a phone, a card and a sign. The museums have no part in this shop and do not endorse it.</p></div>
      <ul className="mt-16 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">{designs.map((d) => <li key={d.slug}><Link href={`/designs/${d.slug}`} className="group block"><span className="relative block aspect-[5/7] overflow-hidden"><Image src={faceFile(d.slug, "card")} alt={`The artwork of ${d.name}, without any names`} fill sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" className="object-cover" /></span><h2 className="h2 mt-5 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{d.name}</h2></Link><p className="mt-2 text-ink-soft">{d.story}</p><p className="mt-2 text-small">{d.art.title}. {d.art.holder}, {d.art.licence}. <a href={d.art.url} className="link" rel="noreferrer">See the original</a></p></li>)}</ul>
      <section className="mt-20 border-t border-line pt-10"><h2 className="h2">Photographs and scenes</h2><ul className="mt-4 max-w-2xl space-y-3 text-ink-soft"><li>{images.holdingHands.alt}. {images.holdingHands.licence}, from Wikimedia Commons.</li><li>{images.mehndi.alt}. {images.mehndi.licence}, from Wikimedia Commons.</li><li>The scenes with phones, cards and signs are computer pictures made by us. The people in the photographs are not our customers.</li></ul></section>
    </div>
  );
}
