import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Closing } from "@/components/closing";
import { Crumbs } from "@/components/crumbs";
import { Scene } from "@/components/scene";
import { collectionBySlug, collections, inCollection } from "@/content/collections";
import { designBySlug } from "@/content/designs";
import { sceneFile } from "@/content/images";
import { products } from "@/content/products";
import { DesignCard } from "@/features/designs/design-card";
import { ClearNames, NameFields } from "@/features/designs/name-fields";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => collections.map((c) => ({ slug: c.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const c = collectionBySlug((await params).slug); return c ? { title: `${c.name} wedding invitation designs`, description: c.lead, alternates: { canonical: `/collections/${c.slug}` }, openGraph: { images: [{ url: sceneFile(`phone-${c.cover}`), width: 1200, height: 1500 }] } } : {}; }
export default async function Page({ params }: Props) {
  const c = collectionBySlug((await params).slug);
  if (!c) notFound();
  const cover = designBySlug(c.cover)!, list = inCollection(c), [first, ...rest] = list;
  return (
    <>
      <div className="grid border-b border-line bg-ivory-deep lg:grid-cols-2">
        <div className="half flex items-center"><div className="max-w-lg"><Crumbs items={[{ href: "/wedding/invitation-websites", label: "Designs" }, { label: c.name }]} /><h1 className="h1 mt-5">{c.title[0]} <em>{c.title[1]}</em></h1><p className="lead mt-6">{c.lead}</p><p className="mt-5 text-ink-soft">{c.text}</p></div></div>
        <div className="grid grid-cols-2"><Scene name={`sign-${cover.slug}`} design={cover} alt={`${cover.name} as a welcome sign`} sizes="(min-width: 64rem) 25vw, 50vw" priority /><Scene name={`cards-${first.slug === cover.slug ? rest[0].slug : first.slug}`} design={first.slug === cover.slug ? rest[0] : first} alt="Function cards from this collection" sizes="(min-width: 64rem) 25vw, 50vw" priority /></div>
      </div>
      <section className="page py-16 lg:py-24">
        <div className="grid gap-6 border-b border-line pb-10 lg:grid-cols-[1fr_1.4fr] lg:items-end lg:gap-16"><p className="text-ink-soft">{list.length} sample designs. Type your names to see them on each one.</p><div><NameFields /><ClearNames /></div></div>
        <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{list.map((d) => <DesignCard key={d.slug} design={d} product={products[0]} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" />)}</div>
      </section>
      <section className="border-t border-line py-20"><div className="page"><h2 className="h2">Other collections</h2><div className="mt-8 grid gap-8 md:grid-cols-3">{collections.filter((o) => o.slug !== c.slug).map((o) => <Link key={o.slug} href={`/collections/${o.slug}`} className="group"><Scene name={`phone-${o.cover}`} design={designBySlug(o.cover)!} alt="" sizes="(min-width: 48rem) 30vw, 100vw" /><span className="mt-4 block font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{o.name}</span><span className="mt-1 block text-ink-soft">{o.lead}</span></Link>)}</div></div></section>
      <Closing title="Cannot find" em="your grandmother’s sari?" text="Send us a photograph of it. We can build a design from a cloth, a painting or a wall at home." href="/custom" label="Ask for your own design" />
    </>
  );
}
