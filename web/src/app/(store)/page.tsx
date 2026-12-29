import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { QuestionsList } from "@/components/questions-list";
import { Scene } from "@/components/scene";
import { designBySlug, designs } from "@/content/designs";
import { functionPages } from "@/content/functions";
import { images } from "@/content/images";
import { products } from "@/content/products";
import { questions } from "@/content/questions";
import { scripts, steps } from "@/content/steps";
import { tools } from "@/content/tools";
import { DesignCard } from "@/features/designs/design-card";
import { NameFields } from "@/features/designs/name-fields";
import { ShortlistPeek } from "@/features/home/shortlist-peek";
import { StepInside } from "@/features/home/step-inside";
import { price } from "@/lib/money";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const website = products[0];
  const gulshan = designBySlug("gulshan")!;
  const [lead, ...rest] = ["jharokha", "rani", "bagicha", "kesar"].map((s) => designBySlug(s)!);
  return (
    <>
      <section className="relative overflow-hidden bg-ivory-deep lg:h-[clamp(40rem,56.25vw,56rem)]">
        <div className="absolute right-[-22vw] top-1/2 hidden w-[max(107vw,80rem)] xl:right-[-6vw] -translate-y-1/2 lg:block"><Scene name="hero-wide" design={gulshan} alt={images.heroWide.alt} sizes="100vw" priority /></div>
        <div className="page relative pb-9 pt-10 lg:flex lg:h-full lg:flex-col lg:justify-center lg:py-0">
          <div className="lg:max-w-[min(34rem,41vw)]">
            <p className="label label-line">Made for Indian weddings</p>
            <h1 className="display mt-6">A wedding invitation <em>they step into</em></h1>
            <p className="lead mt-6 max-w-[27rem]">Doors open on your guests’ own phone. Behind them are your functions, your music and the way to the venue.</p>
            <div className="mt-8 hidden max-w-[25rem] lg:block"><NameFields /></div>
            <div className="mt-6 hidden flex-wrap items-center gap-x-8 gap-y-3 lg:flex lg:max-xl:flex-col lg:max-xl:items-start"><Link href="/wedding/invitation-websites" className="btn btn-primary">See the designs</Link><Link href="/demo/gulshan" className="link font-medium">Open a live demo</Link></div>
          </div>
        </div>
        <div className="lg:hidden"><Scene name="hero-mobile" design={gulshan} alt={images.heroMobile.alt} sizes="(min-width: 64rem) 1px, 100vw" priority /></div>
        <div className="page py-9 lg:hidden"><NameFields /><Link href="/wedding/invitation-websites" className="btn btn-primary mt-5 w-full">See the designs</Link><p className="mt-3 text-center"><Link href="/demo/gulshan" className="link inline-flex min-h-11 items-center font-medium">Open a live demo</Link></p></div>
      </section>

      <div className="zari" />
      <ul className="page flex flex-col divide-y divide-line py-3 font-invitation text-lead font-medium md:flex-row md:gap-x-8 md:justify-between md:divide-y-0 md:py-7">
        <li className="py-3 md:py-0">Websites from {price(website.pricePaise)}, tax included</li>
        <li className="py-3 md:py-0">First draft in {website.draftWorkingDays} working days</li>
        <li className="py-3 md:py-0">{website.changeRounds} rounds of changes included</li>
      </ul>

      <section className="section !pt-[calc(var(--section)*0.7)]">
        <div className="page">
          <div className="max-w-3xl"><h2 className="h1">Drawn from the finest <em>Indian painting and cloth</em></h2><p className="lead mt-6">Court paintings, wedding saris, shawls and quilts from museum collections, rebuilt as invitations. Every one already has your names on it.</p></div>
          <div className="mt-14 grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
            <Link href={`/designs/${lead.slug}?as=${website.slug}`} className="group lg:col-span-7"><Scene name={`phone-${lead.slug}`} design={lead} alt={`${lead.name}, on a phone`} sizes="(min-width: 64rem) 55vw, 100vw" /></Link>
            <div className="lg:col-span-5"><p className="label">{lead.tradition}</p><h3 className="h1 mt-3">{lead.name}</h3><p className="lead mt-4">{lead.summary}</p><p className="mt-4 max-w-md text-ink-soft">{lead.story}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3"><Link href={`/designs/${lead.slug}?as=${website.slug}`} className="btn btn-outline">See this design</Link><Link href={`/demo/${lead.slug}`} className="link font-medium">Open the live demo</Link></div></div>
          </div>
          <div className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:[&>*:nth-child(2)]:mt-20">{rest.map((d) => <DesignCard key={d.slug} design={d} product={website} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" />)}</div>
          <p className="mt-16 text-center"><Link href="/wedding/invitation-websites" className="btn btn-primary">See all {designs.length} designs</Link></p>
        </div>
      </section>

      <StepInside />

      <section className="grid items-stretch bg-blush lg:grid-cols-2">
        <div className="relative min-h-[30rem] lg:min-h-[46rem]"><Image src={images.holdingHands.file} alt={images.holdingHands.alt} fill sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" style={{ objectPosition: images.holdingHands.focus }} /><ShortlistPeek className="absolute bottom-[-4rem] right-6 w-52 sm:w-60 lg:bottom-auto lg:right-[-3.5rem] lg:top-1/2 lg:w-64 lg:-translate-y-1/2" /></div>
        <div className="page flex flex-col justify-center pb-20 pt-32 lg:py-20 lg:pl-36">
          <h2 className="h1">Let the <em>whole family</em> choose</h2>
          <p className="lead mt-6 max-w-md">Pick up to four designs and send one link on WhatsApp. Parents see your names on each and tap the one they like. There is nothing to install and no password.</p>
          <p className="mt-9"><Link href="/shortlist" className="btn btn-primary">Ask the family</Link></p>
        </div>
      </section>

      <section id="set" className="section">
        <div className="page"><h2 className="h1 max-w-3xl">One design, from the first message to <em>the venue door</em></h2></div>
        <div role="region" aria-label="The whole set" tabIndex={0} className="mx-auto mt-12 max-w-[112rem] max-lg:overflow-x-auto"><Scene name="set" design={designBySlug("bagicha")!} alt={images.set.alt} sizes="(min-width: 64rem) 100vw, 56rem" className="max-lg:w-[56rem]" /></div>
        <ul className="page mt-10 grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4">
          {products.map((p) => <li key={p.slug} className="border-t border-gold"><Link href={`/wedding/${p.slug}`} className="group block h-full py-6"><h3 className="font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{p.name}</h3><p className="mt-2 text-ink-soft">{p.line}</p><p className="mt-3 font-medium">From {price(p.pricePaise)}</p></Link></li>)}
        </ul>
      </section>

      <section aria-labelledby="functions" className="overflow-hidden pb-[var(--section)]">
        <div className="page flex flex-wrap items-end justify-between gap-6"><h2 id="functions" className="h1 max-w-2xl">Five functions. <em>Five moods.</em></h2><p className="max-w-sm text-ink-soft">Each gets its own card, with its own words, in the design you chose.</p></div>
        <ul className="mt-12 flex snap-x gap-4 overflow-x-auto px-[var(--gutter)] pb-4 lg:mx-auto lg:grid lg:max-w-[calc(var(--page)+2*var(--gutter))] lg:grid-cols-5 lg:gap-5">{functionPages.map((f, i) => <li key={f.slug} className={`w-[64vw] shrink-0 snap-center sm:w-[38vw] lg:w-auto ${i % 2 ? "lg:mt-14" : ""}`}><Link href={`/functions/${f.slug}`} className="group block"><Scene name={`function-${f.slug}`} design={designBySlug(f.face)!} alt={`A ${f.name.toLowerCase()} card`} sizes="(min-width: 64rem) 18vw, (min-width: 40rem) 38vw, 64vw" /><span className="mt-4 block font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{f.name}</span></Link></li>)}</ul>
      </section>

      <section className="on-dark relative isolate overflow-hidden bg-wine-deep py-28 text-ivory lg:py-40">
        <Image src={images.band.file} alt="" fill sizes="100vw" className="-z-20 object-cover" /><div className="absolute inset-0 -z-10 bg-wine-deep/60" />
        <div className="page"><h2 className="h1 max-w-2xl">Written the way <em>your family</em> writes it</h2>
          <ul className="mt-14 grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-3">{scripts.map((s) => <li key={s.lang}><span lang={s.lang} className="greeting block text-h2 leading-snug sm:text-h1 text-gold-pale">{s.word}</span><span className="text-small">{s.name}</span></li>)}</ul>
          <p className="mt-14 max-w-xl">Choose one Indian language beside English. It is part of the normal price.</p></div>
      </section>

      <section className="section"><div className="page">
        <h2 className="h1 max-w-2xl">Five steps, and <em>a real person</em> in the middle</h2>
        <ol className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-5">{steps.map((s, i) => <li key={s.title}><span className="block border-b border-gold pb-3 font-serif text-h1 text-gold" aria-hidden="true">{i + 1}</span><h3 className="mt-5 font-serif text-h2">{s.title}</h3><p className="mt-2 text-ink-soft">{s.text}</p></li>)}</ol>
      </div></section>

      <section className="border-t border-line py-20 lg:py-28"><div className="page grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-12"><div><h2 className="h1">Free while <em>you decide</em></h2><p className="mt-5 max-w-xs text-ink-soft">No sign-up. What you type stays on your phone.</p></div>
        <ul className="border-t border-gold">{tools.map((x) => <li key={x.href} className="border-b border-gold/50"><Link href={x.href} className="group grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[1fr_1.3fr] sm:items-baseline"><span className="font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{x.name}</span><span className="text-ink-soft">{x.line}</span></Link></li>)}</ul></div></section>

      <section className="section border-t border-line bg-ivory-deep"><div className="page grid gap-12 lg:grid-cols-[1fr_1.7fr]">
        <div><h2 className="h1">Before you <em>order</em></h2><p className="mt-6"><Link href="/questions" className="link">All questions</Link></p></div>
        <QuestionsList items={questions.filter((_, i) => [0, 3, 5, 6, 7].includes(i))} />
      </div></section>
    </>
  );
}
