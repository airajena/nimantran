"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { useLoad } from "@/lib/api/http";
import { loadSession, signOut } from "@/lib/api/studio";

const places = [["/studio/orders", "Orders"], ["/studio/messages", "Messages"], ["/studio/payments", "Payments"], ["/studio/catalogue", "Designs and prices"]];
const Owner = createContext(false);
/** Hides buttons a designer cannot use. The API checks the role again. */
export const useIsOwner = () => useContext(Owner);
export function Desk({ children }: { children: ReactNode }) {
  const { data: who, error, reload } = useLoad(loadSession, 5 * 60_000), path = usePathname(), router = useRouter();
  if (!who) return <main id="main" aria-busy={!error} className="page py-16">{error ? <p role="alert">{error.message} <button type="button" className="link min-h-11" onClick={() => void reload()}>Try again</button></p> : "Opening Studio"}</main>;
  if (who.kind !== "STAFF") return <main id="main" className="page py-24"><h1 className="h1">Sign in first</h1><Link href="/studio" className="btn btn-primary mt-7">Go to sign in</Link></main>;
  return (
    <Owner value={who.role === "OWNER"}>
      <header className="on-dark bg-wine-deep text-ivory"><div className="page flex flex-wrap items-center gap-x-8 gap-y-1 py-2">
        <Link href="/studio/orders" className="py-2 font-serif text-lead font-medium">Studio</Link>
        <nav aria-label="Studio" className="flex flex-wrap gap-x-6">{places.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} className="inline-flex min-h-11 items-center border-b-2 border-transparent text-small aria-[current]:border-gold-pale">{label}</Link>)}</nav>
        <button type="button" className="link ml-auto min-h-11 text-small" onClick={async () => { await signOut().catch(() => null); router.push("/studio"); }}>Sign out</button>
      </div></header>
      <main id="main" className="page pb-20 pt-8">{children}</main>
    </Owner>
  );
}
