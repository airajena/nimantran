import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { Scene } from "@/components/scene";
import { StructuredData } from "@/components/structured-data";
import { designBySlug } from "@/content/designs";
import { guideBySlug, guides } from "@/content/guides";
import { sceneFile } from "@/content/images";
import { site } from "@/content/site";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const g = guideBySlug((await params).slug); return g ? { title: g.title, description: g.lead, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { images: [{ url: sceneFile(g.scene) }] } } : {}; }
export default async function Page({ params }: Props) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const i = guides.indexOf(g), more = [guides[(i + 1) % guides.length], guides[(i + 2) % guides.length]];
  return (
    <article>
      <StructuredData data={{ "@type": "Article", headline: g.title, description: g.lead, image: `${site.url}${sceneFile(g.scene)}`, publisher: { "@type": "Organization", name: site.name } }} />
      <div className="page pt-6"><Crumbs items={[{ href: "/guides", label: "Guides" }, { label: g.title }]} /></div>
      <header className="page pb-14 pt-8 lg:pb-20"><p className="label">{g.topic}</p><h1 className="h1 mt-4 max-w-3xl">{g.title}</h1><p className="lead mt-5 max-w-xl">{g.lead}</p></header>
      <div className="page grid gap-12 pb-24 lg:grid-cols-[1fr_1.35fr] lg:gap-24 lg:pb-32">
        <div className="lg:sticky lg:top-28 lg:self-start"><Scene name={g.scene} design={designBySlug(g.design)!} alt="" sizes="(min-width: 64rem) 38vw, 100vw" priority /></div>
        <div className="max-w-[62ch]">{g.sections.map((s) => <section key={s.title} className="border-t border-line pb-10 pt-8"><h2 className="h2">{s.title}</h2>{s.text?.map((t) => <p key={t} className="mt-4 text-ink-soft">{t}</p>)}{s.list && <ul className="mt-5 divide-y divide-line border-y border-line">{s.list.map((l) => <li key={l} className="py-3">{l}</li>)}</ul>}</section>)}<Link href={g.next.href} className="btn btn-primary mt-2">{g.next.label}</Link></div>
      </div>
      <aside aria-label="More guides" className="border-t border-line bg-ivory-deep py-20"><div className="page grid gap-10 md:grid-cols-2">{more.map((m) => <Link key={m.slug} href={`/guides/${m.slug}`} className="group border-t border-gold pt-6"><span className="label">{m.topic}</span><span className="mt-3 block font-serif text-h1 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{m.title}</span><span className="mt-3 block text-ink-soft">{m.lead}</span></Link>)}</div></aside>
    </article>
  );
}
