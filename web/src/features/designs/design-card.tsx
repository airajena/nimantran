import Link from "next/link";
import { ViewTransition } from "react";
import { Scene } from "@/components/scene";
import type { Design, Product } from "@/lib/api/types";
import { price } from "@/lib/money";
import { PickButton } from "../shortlist/pick-button";

export function DesignCard({ design, product, sizes, priority }: { design: Design; product: Product; sizes: string; priority?: boolean }) {
  return (
    <article>
      <Link href={`/designs/${design.slug}?as=${product.slug}`} className="group block">
        <ViewTransition name={`${product.scene}-${design.slug}`} share="design" default="none">
          <div><Scene name={`${product.scene}-${design.slug}`} design={design} alt={`${design.name}, shown as a ${product.name.toLowerCase()}`} sizes={sizes} priority={priority} /></div>
        </ViewTransition>
        <h3 className="mt-5 font-serif text-h2 font-medium underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{design.name}</h3>
        <p className="mt-1 text-ink-soft">{design.summary}</p>
      </Link>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="text-small"><span className="font-medium">{price(product.pricePaise)}</span><span className="text-ink-soft"> · first draft in {product.draftWorkingDays} working days</span></p>
        <PickButton slug={design.slug} name={design.name} />
      </div>
    </article>
  );
}
