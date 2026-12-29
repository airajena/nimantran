"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { setStudio, useReady, useStudio } from "@/lib/api";

const places = [["/studio/orders", "Orders"], ["/studio/catalogue", "Designs and prices"], ["/studio/payments", "Payments"]];
export function Desk({ children }: { children: ReactNode }) {
  const ready = useReady(), inside = useStudio(), path = usePathname(), router = useRouter();
  if (!ready) return <main id="main" aria-busy="true" className="page py-16">Opening Studio</main>;
  if (!inside) return <main id="main" className="page py-24"><h1 className="h1">Sign in first</h1><Link href="/studio" className="btn btn-primary mt-7">Go to sign in</Link></main>;
  return (
    <>
      <header className="on-dark bg-wine-deep text-ivory"><div className="page flex flex-wrap items-center gap-x-8 gap-y-1 py-2">
        <Link href="/studio/orders" className="py-2 font-serif text-lead font-medium">Studio</Link>
        <nav aria-label="Studio" className="flex flex-wrap gap-x-6">{places.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} className="inline-flex min-h-11 items-center border-b-2 border-transparent text-small aria-[current]:border-gold-pale">{label}</Link>)}</nav>
        <button type="button" className="link ml-auto min-h-11 text-small" onClick={() => { setStudio(false); router.push("/studio"); }}>Sign out</button>
      </div></header>
      <p className="bg-ivory-deep px-4 py-1.5 text-center text-small">Preview. Sample orders, kept in this browser only.</p>
      <main id="main" className="page pb-20 pt-8">{children}</main>
    </>
  );
}
