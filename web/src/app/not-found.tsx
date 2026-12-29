import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/scene";
import { Wordmark } from "@/components/wordmark";
import { designBySlug } from "@/content/designs";
export const metadata: Metadata = { title: "Page not found", robots: { index: false } };
export default function NotFound() {
  return <><header className="page flex h-20 items-center"><Wordmark /></header><main id="main" className="page grid items-center gap-12 pb-20 lg:grid-cols-2"><div><h1 className="h1">There is nothing <em>at this address</em></h1><p className="lead mt-5 max-w-md">The link may be old, or a letter may be missing.</p><div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3"><Link href="/wedding/invitation-websites" className="btn btn-primary">See the designs</Link><Link href="/order" className="link inline-flex min-h-11 items-center font-medium">Find your order</Link></div></div><Scene name="phone-raat" design={designBySlug("raat")!} alt="An invitation on a phone" sizes="(min-width: 64rem) 45vw, 100vw" /></main></>;
}
