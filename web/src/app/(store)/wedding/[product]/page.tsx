import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { designs } from "@/content/designs";
import { productBySlug, products } from "@/content/products";
import { Listing } from "@/features/designs/listing";
import { price } from "@/lib/money";

type Props = { params: Promise<{ product: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ product: p.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productBySlug((await params).product);
  return p ? { title: `${p.plural} for Indian weddings`, description: `${p.listing} From ${price(p.pricePaise)}, tax included.`, alternates: { canonical: `/wedding/${p.slug}` } } : {};
}
export default async function ListingPage({ params }: Props) {
  const product = productBySlug((await params).product);
  if (!product) notFound();
  return (
    <div className="page pb-28 pt-12 lg:pt-16">
      <nav aria-label="Products" className="-mx-1 flex gap-x-7 overflow-x-auto pb-1">{products.map((p) => <Link key={p.slug} href={`/wedding/${p.slug}`} aria-current={p.slug === product.slug ? "page" : undefined} className="shrink-0 border-b-2 border-transparent px-1 py-3 text-small font-medium text-ink-soft hover:text-wine aria-[current]:border-wine aria-[current]:text-ink">{p.plural}</Link>)}</nav>
      <div className="grid gap-6 py-12 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16"><h1 className="h1">{product.plural}</h1><p className="lead">{product.listing}</p></div>
      <Listing designs={designs} product={product} />
    </div>
  );
}
