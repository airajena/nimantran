import type { Metadata } from "next";
import Link from "next/link";
import { Closing } from "@/components/closing";
import { QuestionsList } from "@/components/questions-list";
import { Scene } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { products } from "@/content/products";
import { questions } from "@/content/questions";
import { TO_CONFIRM } from "@/content/site";
import { price } from "@/lib/money";
export const metadata: Metadata = { title: "Prices", description: `Invitation websites from ${price(products[0].pricePaise)}, tax included. One price, one payment.`, alternates: { canonical: "/pricing" } };
const faces = ["gulshan", "rani", "kantha", "bagicha"];
export default function Page() {
  const same = [["Tax", "Included in every price"], ["Payment", "Once, in full, before we start"], ["Languages", "English and one Indian language"], ["Changes", "Two rounds, before you approve"], ["How long links stay open", TO_CONFIRM]];
  return (
    <>
      <div className="page pt-14 lg:pt-20"><h1 className="h1 max-w-3xl">Four things to order. <em>Four plain prices.</em></h1><p className="lead mt-6 max-w-xl">You pay once. Tax is already in the number you see, and nothing is added at the end.</p></div>
      <div className="page py-14 lg:py-20">
        {products.map((p, i) => { const d = designBySlug(faces[i])!; return (
          <section key={p.slug} className="grid gap-x-16 gap-y-8 border-t border-line py-12 md:grid-cols-[16rem_1fr] lg:grid-cols-[20rem_1fr]">
            <Link href={`/wedding/${p.slug}`} aria-hidden="true" tabIndex={-1}><Scene name={`${p.scene}-${d.slug}`} design={d} alt="" sizes="(min-width: 64rem) 20rem, (min-width: 48rem) 16rem, 100vw" priority={i === 0} /></Link>
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2"><h2 className="h1">{p.name}</h2><p className="h1 tabular-nums text-wine">{price(p.pricePaise)}</p></div>
              <p className="lead mt-3 max-w-xl">{p.line}</p>
              <div className="mt-8 grid gap-x-12 gap-y-7 lg:grid-cols-2">
                <div><h3 className="font-sans text-small font-medium">Included</h3><ul className="mt-2 divide-y divide-line border-y border-line text-ink-soft">{[...p.includes, `${p.changeRounds} rounds of changes`].map((x) => <li key={x} className="py-2.5">{x}</li>)}</ul></div>
                <div><h3 className="font-sans text-small font-medium">Not included</h3><ul className="mt-2 divide-y divide-line border-y border-line text-ink-soft">{p.excludes.map((x) => <li key={x} className="py-2.5">{x}</li>)}</ul><p className="mt-5 text-small text-ink-soft">First draft {p.draftWorkingDays} working days after you send the details.</p><Link href={`/wedding/${p.slug}`} className="btn btn-outline mt-5">See {p.plural.toLowerCase()}</Link></div>
              </div>
            </div>
          </section>); })}
      </div>
      <section className="bg-blush py-20 lg:py-24"><div className="page grid gap-12 lg:grid-cols-2 lg:gap-24"><div><h2 className="h1">The same for <em>every order</em></h2><dl className="mt-8 divide-y divide-gold/40 border-y border-gold/40">{same.map(([a, b]) => <div key={a} className="flex justify-between gap-8 py-3.5"><dt>{a}</dt><dd className="text-right font-medium">{b}</dd></div>)}</dl></div>
        <div className="lg:border-l lg:border-gold/40 lg:pl-16"><h2 className="h1">Something <em>only for you</em></h2><p className="lead mt-5">A design built from your own cloth, painting or family home. We look at what you have first, then give you one price.</p><p className="mt-5 text-ink-soft">Starting price: {TO_CONFIRM}</p><Link href="/custom" className="btn btn-primary mt-7">Tell us about it</Link></div></div></section>
      <section className="py-20 lg:py-28"><div className="page grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_2.4fr]"><h2 className="h1">About <em>paying</em></h2><QuestionsList items={questions.filter((q) => q.topic === "Payment" || q.topic === "Changes")} /></div></section>
      <Closing title="See it with" em="your names first" text="Type two names and every design on the site wears them. It costs nothing to look." />
    </>
  );
}
