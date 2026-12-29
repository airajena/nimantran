import type { Metadata } from "next";
import Link from "next/link";
import { Closing } from "@/components/closing";
import { Scene } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { guides } from "@/content/guides";
import { tools } from "@/content/tools";
export const metadata: Metadata = { title: "Guides", description: "Short, plain advice on wording, dates, guest lists and sending wedding invitations.", alternates: { canonical: "/guides" } };
export default function Page() {
  const [first, ...rest] = guides;
  const under = "underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1";
  return (
    <>
      <div className="page pb-24 pt-14 lg:pt-20"><h1 className="h1 max-w-3xl">Advice for weddings planned <em>in a family group chat</em></h1>
        <Link href={`/guides/${first.slug}`} className="group mt-14 grid items-center gap-8 border-y border-line py-10 lg:grid-cols-2 lg:gap-16"><Scene name={first.scene} design={designBySlug(first.design)!} alt="" sizes="(min-width: 64rem) 45vw, 100vw" priority /><span><span className="label">{first.topic}</span><span className={`h1 mt-4 block ${under}`}>{first.title}</span><span className="lead mt-5 block">{first.lead}</span><span className="mt-5 block text-small text-ink-soft">{first.minutes} minutes to read</span></span></Link>
        <ul className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{rest.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`} className="group block"><div className="aspect-[4/5] overflow-hidden"><Scene name={g.scene} design={designBySlug(g.design)!} alt="" sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" className={g.scene === "table" ? "!w-[222%] -translate-x-[12%]" : ""} /></div><span className="label mt-5 block">{g.topic}</span><span className={`mt-2 block font-serif text-h2 ${under}`}>{g.title}</span><span className="mt-2 block text-ink-soft">{g.lead}</span></Link></li>)}</ul>
      </div>
      <section className="bg-blush py-20"><div className="page grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16"><h2 className="h1">Free <em>tools</em></h2><ul className="border-t border-gold/40">{tools.map((t) => <li key={t.href} className="border-b border-gold/40"><Link href={t.href} className="group grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[1fr_1.4fr]"><span className={`font-serif text-h2 ${under}`}>{t.name}</span><span>{t.line}</span></Link></li>)}</ul></div></section>
      <Closing title="Enough reading." em="Look at some doors." text="Twelve sample designs, each one with your names on it." />
    </>
  );
}
