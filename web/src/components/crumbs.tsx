import Link from "next/link";
import { site } from "@/content/site";
import { StructuredData } from "./structured-data";
export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <>
      <StructuredData data={{ "@type": "BreadcrumbList", itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.href && { item: `${site.url}${c.href}` }) })) }} />
      <nav aria-label="You are here"><ol className="flex flex-wrap gap-x-3 text-small text-ink-soft">{items.map((c, i) => <li key={c.label} className="flex items-center gap-x-3">{i > 0 && <span aria-hidden="true">/</span>}{c.href ? <Link href={c.href} className="py-2 underline-offset-4 hover:underline">{c.label}</Link> : <span aria-current="page" className="py-2 text-ink">{c.label}</span>}</li>)}</ol></nav>
    </>
  );
}
