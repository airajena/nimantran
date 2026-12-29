import type { Metadata } from "next";
import Link from "next/link";
import { PreviewNote } from "@/components/preview-note";
import { Wordmark } from "@/components/wordmark";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
/** Paying and following an order: no menu, nothing to wander off to. */
export default function QuietLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PreviewNote />
      <header className="border-b border-line"><div className="page flex h-16 items-center justify-between lg:h-20"><Wordmark /><Link href="/contact" className="link inline-flex min-h-11 items-center text-small font-medium">Contact us</Link></div></header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-line"><nav aria-label="Small print" className="page flex flex-wrap gap-x-7 py-4 text-small text-ink-soft">{[["/refunds", "Refunds"], ["/terms", "Terms"], ["/privacy", "Privacy"]].map(([href, label]) => <Link key={href} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{label}</Link>)}</nav></footer>
    </div>
  );
}
