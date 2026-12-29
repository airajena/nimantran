"use client";
import Link from "next/link";
import { useState } from "react";
import { products } from "@/content/products";
import { usePicks } from "@/lib/api";
import { Dialog } from "./modal";
import { Wordmark } from "./wordmark";

const links = [
  { href: "/wedding/invitation-websites", label: "Designs" },
  { href: "/#set", label: "What you can order" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/questions", label: "Questions" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const count = usePicks().length;
  const shortlist = count > 0 && <Link href="/shortlist" className="link text-small font-medium" onClick={() => setOpen(false)}>Family shortlist ({count})</Link>;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ivory">
      <div className="page flex h-16 items-center justify-between gap-6 lg:h-20">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {links.map((l) => <Link key={l.href} href={l.href} className="py-3 text-small font-medium underline-offset-8 hover:underline hover:decoration-gold">{l.label}</Link>)}
        </nav>
        <div className="hidden items-center gap-7 lg:flex">
          {shortlist || <Link href="/order" className="py-3 text-small font-medium underline-offset-8 hover:underline hover:decoration-gold">Your order</Link>}
          <Link href="/wedding/invitation-websites" className="btn btn-primary min-h-11 px-6">See the designs</Link>
        </div>
          <div className="flex items-center gap-4 lg:hidden">
            {count > 0 && <Link href="/shortlist" className="text-small font-medium text-wine" aria-label={`Family shortlist, ${count} designs`}>Shortlist ({count})</Link>}
            <button type="button" aria-haspopup="dialog" className="min-h-11 min-w-11 text-small font-medium" onClick={() => setOpen(true)}>Menu</button>
          </div>
          <Dialog open={open} onClose={() => setOpen(false)} labelledBy="menu-title" className="m-0 h-dvh max-h-none w-full max-w-none">
              <div className="page flex h-16 shrink-0 items-center justify-between"><h2 id="menu-title" className="font-serif text-h2 font-medium">Menu</h2><button type="button" className="min-h-11 min-w-11 text-small font-medium" onClick={() => setOpen(false)}>Close</button></div>
              <nav aria-label="Main" className="page flex flex-col pb-12 pt-4">
                {products.map((p) => <Link key={p.slug} href={`/wedding/${p.slug}`} onClick={() => setOpen(false)} className="border-b border-line py-4 font-serif text-h2">{p.plural}</Link>)}
                {[...links.slice(2), { href: "/order", label: "Your order" }, { href: "/contact", label: "Contact" }].map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-4 font-medium">{l.label}</Link>)}
              </nav>
          </Dialog>
      </div>
    </header>
  );
}
