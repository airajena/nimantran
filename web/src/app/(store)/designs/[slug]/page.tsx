import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { StructuredData } from "@/components/structured-data";
import { ShareLink } from "@/components/share-link";
import { designBySlug, designs } from "@/content/designs";
import { sceneFile } from "@/content/images";
import { products } from "@/content/products";
import { site } from "@/content/site";
import { DesignCard } from "@/features/designs/design-card";
import { DesignView } from "@/features/designs/design-view";
import { MatchingSet } from "@/features/designs/matching-set";
import { Replies } from "@/features/designs/replies";
import { WalkThrough } from "@/features/designs/walk-through";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => designs.map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = designBySlug((await params).slug);
  return d ? { title: `${d.name}, a ${d.tradition} wedding invitation`, description: `${d.summary} ${d.story}`, alternates: { canonical: `/designs/${d.slug}` }, openGraph: { images: [{ url: sceneFile(`phone-${d.slug}`), width: 1200, height: 1500 }] } } : {};
}
export default async function DesignPage({ params }: Props) {
  const design = designBySlug((await params).slug);
  if (!design) notFound();
  const demo = `${site.url}/demo/${design.slug}`;
  const qr = await QRCode.toString(demo, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const others = designs.filter((d) => d.slug !== design.slug).sort((a, b) => Number(b.tradition === design.tradition) - Number(a.tradition === design.tradition)).slice(0, 3);
  const facts = [
    { title: "What we need from you", text: "Names, the date, and the time and place of each function. Photos, music and family names if you want them. You can fill it in over a few days." },
    { title: "How changes work", text: "You get a draft to check. List everything you want changed and send it back as one round. When you approve, we make the final files." },
    { title: "Refunds", text: "Full refund before the first draft. What applies after the first draft is [OWNER TO CONFIRM].", link: { href: "/refunds", label: "Read the refund rules" } },
  ];
  return (
    <>
      <StructuredData data={{ "@type": "Product", name: design.name, description: design.summary, image: `${site.url}${sceneFile(`phone-${design.slug}`)}`, offers: products.map((p) => ({ "@type": "Offer", name: p.name, price: p.pricePaise / 100, priceCurrency: "INR", availability: "https://schema.org/InStock", url: `${site.url}/designs/${design.slug}?as=${p.slug}` })) }} />
      <StructuredData data={{ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Designs", item: `${site.url}/wedding/invitation-websites` }, { "@type": "ListItem", position: 2, name: design.name }] }} />
      <DesignView design={design} products={products} />
      <WalkThrough design={design} />
      <MatchingSet design={design} products={products} />
      <Replies />
      <section className="border-t border-line bg-ivory-deep py-20"><div className="page grid gap-10 md:grid-cols-3">{facts.map((f) => <div key={f.title}><h2 className="h2">{f.title}</h2><p className="mt-3 text-ink-soft">{f.text}</p>{f.link && <p className="mt-3"><Link href={f.link.href} className="link">{f.link.label}</Link></p>}</div>)}</div></section>
      <section className="py-20"><div className="page grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
        {/* eslint-disable-next-line @next/next/no-img-element -- an inline code needs no optimising */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} alt={`QR code that opens the ${design.name} demo`} width={176} height={176} className="size-44" />
        <div><h2 className="h1">Will it open on your <em>family’s phones?</em></h2><p className="mt-4 max-w-xl text-ink-soft">Try it before you order. Scan the code with their phone, or send them the demo. It shows the sample names, never yours.</p><div className="mt-6"><ShareLink path={`/demo/${design.slug}`} message="Does this open well on your phone?" /></div></div>
      </div></section>
      <section className="border-t border-line py-20"><div className="page grid gap-8 md:grid-cols-[1fr_1.6fr]"><h2 className="h2">Where the artwork comes from</h2><div className="max-w-2xl text-ink-soft"><p>{design.story}</p><p className="mt-3 text-small">Based on: {design.art.title}. {design.art.holder}, {design.art.licence}. <a href={design.art.url} className="link" rel="noreferrer">See the original</a></p></div></div></section>
      <section className="border-t border-line pb-28 pt-20"><div className="page"><h2 className="h1">You may <em>also like</em></h2><div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{others.map((d) => <DesignCard key={d.slug} design={d} product={products[0]} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" />)}</div></div></section>
    </>
  );
}
