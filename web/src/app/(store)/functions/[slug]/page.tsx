import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Closing } from "@/components/closing";
import { Crumbs } from "@/components/crumbs";
import { Scene } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { functionBySlug, functionPages } from "@/content/functions";
import { sceneFile } from "@/content/images";
import { products } from "@/content/products";
import { DesignCard } from "@/features/designs/design-card";
import { NameFields } from "@/features/designs/name-fields";
import { SampleWords } from "@/features/designs/sample-words";
import { price } from "@/lib/money";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => functionPages.map((f) => ({ slug: f.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const f = functionBySlug((await params).slug); return f ? { title: `${f.name} invitations`, description: f.lead, alternates: { canonical: `/functions/${f.slug}` }, openGraph: { images: [{ url: sceneFile(`function-${f.slug}`), width: 1200, height: 1500 }] } } : {}; }
export default async function Page({ params }: Props) {
  const f = functionBySlug((await params).slug);
  if (!f) notFound();
  const cards = products.find((p) => p.kind === "cards")!, face = designBySlug(f.face)!;
  const others = functionPages.filter((o) => o.slug !== f.slug);
  return (
    <>
      <div className="page pt-6"><Crumbs items={[{ href: "/", label: "Home" }, { href: "/wedding/function-cards", label: "Function cards" }, { label: f.name }]} /></div>
      <section className="page grid items-center gap-10 pb-20 pt-6 lg:grid-cols-[1fr_1.05fr] lg:gap-20 lg:pb-28">
        <Scene name={`function-${f.slug}`} design={face} alt={`A ${f.name.toLowerCase()} invitation card in the ${face.name} design`} sizes="(min-width: 64rem) 50vw, 100vw" priority className="max-lg:-mx-[var(--gutter)] lg:order-2" />
        <div><h1 className="h1">{f.title[0]} <em>{f.title[1]}</em></h1><p className="lead mt-6 max-w-lg">{f.lead}</p>
          <div className="mt-9 border-y border-line py-6"><p className="mb-4 text-small text-ink-soft">Type your names. They appear on every card here.</p><NameFields /></div>
          <p className="mt-7 text-ink-soft">A set of up to five matching cards is <span className="font-medium text-ink">{price(cards.pricePaise)}</span>, tax included.</p><Link href="/wedding/function-cards" className="btn btn-primary mt-6">See all function cards</Link></div>
      </section>
      <section className="border-t border-line bg-ivory-deep py-20 lg:py-28"><div className="page grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
        <div><h2 className="h1">What guests <em>need to know</em></h2><dl className="mt-9 divide-y divide-line border-y border-line">{f.tell.map((t) => <div key={t.title} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[11rem_1fr]"><dt className="font-serif text-h2">{t.title}</dt><dd className="text-ink-soft">{t.text}</dd></div>)}</dl></div>
        <SampleWords design={face} lines={f.sample} label={`Words for a ${f.name.toLowerCase()} card`} />
      </div></section>
      <section className="py-20 lg:py-28"><div className="page"><div className="flex flex-wrap items-end justify-between gap-6"><h2 className="h1">Designs that <em>suit it</em></h2><Link href="/wedding/function-cards" className="link inline-flex min-h-11 items-center font-medium">See every design</Link></div>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{f.designs.map((s) => <DesignCard key={s} design={designBySlug(s)!} product={cards} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" />)}</div></div></section>
      <section className="border-t border-line py-20"><div className="page grid gap-8 md:grid-cols-[1fr_1.6fr]"><h2 className="h2">About the {f.name.toLowerCase()}</h2><div className="max-w-2xl space-y-4 text-ink-soft">{[...f.about, f.also].map((p) => <p key={p}>{p}</p>)}</div></div></section>
      <section className="border-t border-line bg-ivory-deep py-20"><div className="page"><h2 className="h2">The other functions</h2><div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">{others.map((o) => <Link key={o.slug} href={`/functions/${o.slug}`} className="group"><Scene name={`function-${o.slug}`} design={designBySlug(o.face)!} alt="" sizes="(min-width: 64rem) 22vw, 45vw" /><span className="mt-3 block font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{o.name}</span></Link>)}</div></div></section>
      <Closing title="One design," em="every function" text="Choose a design once. We carry it from the first card to the welcome sign." />
    </>
  );
}
