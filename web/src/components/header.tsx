"use client";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { collections } from "@/content/collections";
import { designBySlug } from "@/content/designs";
import { functionPages } from "@/content/functions";
import { products } from "@/content/products";
import { tools } from "@/content/tools";
import { usePicks } from "@/lib/api";
import { Dialog } from "./modal";
import { Scene } from "./scene";
import { Wordmark } from "./wordmark";

type Panel = "" | "designs" | "tools";
const flat = [{ href: "/features", label: "What is inside" }, { href: "/pricing", label: "Prices" }, { href: "/guides", label: "Guides" }];
const plain = "py-3 text-small font-medium underline-offset-8 hover:underline hover:decoration-gold";
const groups = [
  { title: "What you can order", links: products.map((p) => ({ href: `/wedding/${p.slug}`, label: p.plural })) },
  { title: "Collections", links: collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name })) },
  { title: "By function", links: functionPages.map((f) => ({ href: `/functions/${f.slug}`, label: f.name })) },
];

export function Header() {
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<Panel>("");
  const box = useRef<HTMLElement>(null), openers = useRef<Record<string, HTMLButtonElement | null>>({});
  const count = usePicks().length;
  const close = () => setPanel("");
  const opener = (key: Exclude<Panel, "">, label: string) => <button ref={(b) => { openers.current[key] = b; }} type="button" aria-expanded={panel === key} aria-controls={`panel-${key}`} onClick={() => setPanel(panel === key ? "" : key)} className={`${plain} ${panel === key ? "underline decoration-gold" : ""}`}>{label}</button>;
  const sheet = (key: Exclude<Panel, "">, children: ReactNode) => <div id={`panel-${key}`} hidden={panel !== key} className="absolute inset-x-0 top-full border-b border-line bg-ivory shadow-float">{panel === key && children}</div>;
  return (
    <header ref={box} className="sticky top-0 z-30 border-b border-line bg-ivory"
      onKeyDown={(e) => { if (e.key === "Escape" && panel) { openers.current[panel]?.focus(); close(); } }}
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget)) close(); }}
      onClick={(e) => { if ((e.target as HTMLElement).closest("a")) close(); }}>
      <div className="page flex h-16 items-center justify-between gap-6 lg:h-20">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {opener("designs", "Designs")}
          {flat.slice(0, 2).map((l) => <Link key={l.href} href={l.href} className={plain}>{l.label}</Link>)}
          {opener("tools", "Free tools")}
          <Link href="/guides" className={plain}>Guides</Link>
          {sheet("designs", (
            <div className="page grid grid-cols-[1fr_1fr_1fr_1.1fr] gap-10 py-10">
              {groups.map((g) => <div key={g.title}><p className="text-small text-ink-soft">{g.title}</p><ul className="mt-2">{g.links.map((l) => <li key={l.href}><Link href={l.href} className="block py-2 font-serif text-h2 hover:text-wine">{l.label}</Link></li>)}</ul></div>)}
              <Link href="/custom" className="group"><Scene name="table" design={designBySlug("bundi")!} alt="" sizes="24rem" /><span className="mt-3 block font-serif text-h2 group-hover:text-wine">A design only for you</span><span className="text-small text-ink-soft">Begin with your own cloth, painting or home.</span></Link>
            </div>
          ))}
          {sheet("tools", <ul className="page grid grid-cols-3 gap-10 py-10">{tools.map((t) => <li key={t.href}><Link href={t.href} className="group block border-t border-gold pt-5"><span className="block font-serif text-h2 group-hover:text-wine">{t.name}</span><span className="mt-1 block text-ink-soft">{t.line}</span></Link></li>)}</ul>)}
        </nav>
        <div className="hidden items-center gap-7 lg:flex">
          {count > 0 ? <Link href="/shortlist" className="link text-small font-medium">Family shortlist ({count})</Link> : <Link href="/order" className={plain}>Your order</Link>}
          <Link href="/wedding/invitation-websites" className="btn btn-primary min-h-11 px-6">See the designs</Link>
        </div>
        <div className="flex items-center gap-4 lg:hidden">
          {count > 0 && <Link href="/shortlist" className="text-small font-medium text-wine" aria-label={`Family shortlist, ${count} designs`}>Shortlist ({count})</Link>}
          <button type="button" aria-haspopup="dialog" className="min-h-11 min-w-11 text-small font-medium" onClick={() => setMenu(true)}>Menu</button>
        </div>
        <Dialog open={menu} onClose={() => setMenu(false)} labelledBy="menu-title" className="m-0 h-dvh max-h-none w-full max-w-none">
          <div className="page flex h-16 shrink-0 items-center justify-between"><h2 id="menu-title" className="font-serif text-h2">Menu</h2><button type="button" className="min-h-11 min-w-11 text-small font-medium" onClick={() => setMenu(false)}>Close</button></div>
          <nav aria-label="Main" className="page pb-14 pt-3" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setMenu(false); }}>
            {products.map((p) => <Link key={p.slug} href={`/wedding/${p.slug}`} className="block border-b border-line py-4 font-serif text-h2">{p.plural}</Link>)}
            {[...groups.slice(1), { title: "Free tools", links: tools.map((t) => ({ href: t.href, label: t.name })) }].map((g) => <details key={g.title} className="group border-b border-line"><summary className="flex min-h-14 list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">{g.title}<span aria-hidden="true" className="text-ink-soft group-open:hidden">Open</span><span aria-hidden="true" className="hidden text-ink-soft group-open:inline">Close</span></summary><ul className="pb-4">{g.links.map((l) => <li key={l.href}><Link href={l.href} className="block py-2.5 pl-4">{l.label}</Link></li>)}</ul></details>)}
            {[...flat, { href: "/custom", label: "A design only for you" }, { href: "/how-it-works", label: "How it works" }, { href: "/order", label: "Your order" }, { href: "/contact", label: "Contact" }].map((l) => <Link key={l.href} href={l.href} className="block border-b border-line py-4 font-medium">{l.label}</Link>)}
          </nav>
        </Dialog>
      </div>
    </header>
  );
}
