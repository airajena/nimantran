import Link from "next/link";
import { collections } from "@/content/collections";
import { functionPages } from "@/content/functions";
import { products } from "@/content/products";
import { site } from "@/content/site";
import { tools } from "@/content/tools";
import { Wordmark } from "./wordmark";

const columns = [
  { title: "Designs", links: [...collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name })), { href: "/custom", label: "A design only for you" }] },
  { title: "Order", links: products.map((p) => ({ href: `/wedding/${p.slug}`, label: p.plural })) },
  { title: "Functions", links: functionPages.map((f) => ({ href: `/functions/${f.slug}`, label: f.name })) },
  { title: "Free tools", links: [...tools.map((t) => ({ href: t.href, label: t.name })), { href: "/guides", label: "Guides" }] },
  { title: "Help", links: [{ href: "/features", label: "What is inside" }, { href: "/pricing", label: "Prices" }, { href: "/how-it-works", label: "How it works" }, { href: "/questions", label: "Questions" }, { href: "/order", label: "Your order" }, { href: "/contact", label: "Contact" }] },
  { title: "The small print", links: [{ href: "/refunds", label: "Refunds" }, { href: "/terms", label: "Terms" }, { href: "/privacy", label: "Privacy" }, { href: "/artwork", label: "About the artwork" }] },
];
export function Footer() {
  return (
    <footer className="on-dark bg-wine-deep text-ivory">
      <div className="zari" />
      <div className="page grid gap-x-8 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-6">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-wine-bright pb-10 sm:col-span-2 lg:col-span-6"><Wordmark light /><p className="max-w-sm text-small text-gold-pale">Wedding invitations built on Indian painting and cloth, and made for you by a designer.</p></div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-sans text-small font-medium text-gold-pale">{c.title}</h2>
            <ul className="mt-3">{c.links.map((l) => <li key={l.href}><Link href={l.href} className="inline-block py-2 text-small underline-offset-4 hover:underline">{l.label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="page"><p className="border-t border-wine-bright py-6 text-small text-gold-pale">{site.name}. Run by {site.businessName}, {site.address}</p></div>
    </footer>
  );
}
