import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Scene } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { images } from "@/content/images";
import { products } from "@/content/products";
import { steps } from "@/content/steps";
import { price } from "@/lib/money";

export const metadata: Metadata = { title: "How ordering works", description: "Choose a design, pay one clear price, tell us about the wedding, check your draft, and share it.", alternates: { canonical: "/how-it-works" } };
const more = [
  "Every design in the shop can become a website, a video, cards or a sign. Try the live demo on the phone your parents use.",
  "You pay as a guest. There is no account to make. Your order opens through a link in your email.",
  "Only the names and the functions are needed to start. Write in any Indian script. You can put families and functions in the order you want.",
  "Each round is one list, so nothing gets lost between calls and messages. We show how many rounds are left.",
  "Before the final files are made, we ask you to check the names, dates and venues one last time.",
];
export default function Page() {
  return (
    <>
      <section className="page grid items-center gap-12 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20">
        <div><h1 className="h1">From choosing to <em>sharing</em></h1><p className="lead mt-6 max-w-lg">You choose and check. A designer does the rest. Here is what happens, and when it is your turn.</p><Link href="/wedding/invitation-websites" className="btn btn-primary mt-8">See the designs</Link></div>
        <Scene name="phone-gulshan" design={designBySlug("gulshan")!} alt="A painted invitation on a phone" sizes="(min-width: 64rem) 45vw, 100vw" priority />
      </section>
      <section className="section border-t border-line bg-ivory-deep"><div className="page grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
        <ol className="border-t border-gold">{steps.map((s, i) => <li key={s.title} className="grid gap-x-8 border-b border-gold py-8 sm:grid-cols-[4rem_1fr]"><span aria-hidden="true" className="font-serif text-h1 text-gold-text">{i + 1}</span><div><h2 className="h2">{s.title}</h2><p className="mt-2">{s.text}</p><p className="mt-2 text-ink-soft">{more[i]}</p></div></li>)}</ol>
        <div className="relative min-h-[26rem] lg:sticky lg:top-28 lg:h-[36rem]"><Image src={images.mehndi.file} alt={images.mehndi.alt} fill sizes="(min-width: 64rem) 35vw, 100vw" className="object-cover" style={{ objectPosition: images.mehndi.focus }} /></div>
      </div></section>
      <section className="section"><div className="page"><h2 className="h1">Prices and <em>times</em></h2><p className="lead mt-4">Tax is included in every price. First drafts are counted in working days, Monday to Saturday.</p>
        <div className="mt-9 overflow-x-auto" role="region" aria-label="Prices and times" tabIndex={0}><table className="table !text-body"><thead><tr><th>What</th><th>From</th><th>First draft</th><th>Changes</th></tr></thead><tbody>{products.map((p) => <tr key={p.slug}><td><Link href={`/wedding/${p.slug}`} className="link font-medium">{p.name}</Link></td><td>{price(p.pricePaise)}</td><td>{p.draftWorkingDays} working days</td><td>{p.changeRounds} rounds</td></tr>)}</tbody></table></div>
        <p className="mt-9"><Link href="/questions" className="link inline-flex min-h-11 items-center">Read the questions people ask</Link></p></div></section>
    </>
  );
}
