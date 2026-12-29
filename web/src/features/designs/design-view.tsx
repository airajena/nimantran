"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { Scene, useCouple } from "@/components/scene";
import type { Design, Product } from "@/lib/api/types";
import { BuyPanel } from "./buy-panel";
import { ColourPicker, ColourScene, knownColour } from "./colours";
import { ClearNames, NameFields } from "./name-fields";

type Props = { design: Design; products: Product[] };
/** The page is sent with the plain version in it, so nothing jumps. The browser then applies what the address asks for. */
export function DesignView(props: Props) { return <Suspense fallback={<View {...props} />}><FromAddress {...props} /></Suspense>; }
function FromAddress(props: Props) { const search = useSearchParams(); return <View {...props} as={search.get("as")} colour={knownColour(props.design, search.get("colour"))} />; }

function View({ design, products, as, colour }: Props & { as?: string | null; colour?: string }) {
  const couple = useCouple(design);
  const product = products.find((p) => p.slug === as) ?? products[0];
  const set = (key: string, value: string) => { const next = new URLSearchParams(window.location.search); if (value) next.set(key, value); else next.delete(key); window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname); };
  const show = (slug: string) => set("as", slug);
  return (
    <div className="page grid gap-10 pb-16 pt-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-10">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <ViewTransition name={`${product.scene}-${design.slug}`} share="design" default="none"><div className="max-lg:-mx-[var(--gutter)]">{colour ? <ColourScene design={design} colour={colour} couple={couple} /> : <Scene key={product.scene} name={`${product.scene}-${design.slug}`} design={design} alt={`${design.name} as a ${product.name.toLowerCase()}`} sizes="(min-width: 64rem) 48vw, 100vw" priority />}</div></ViewTransition>
        <div role="group" aria-label="See the design as" className="mt-3 grid grid-cols-4 gap-3">
          {products.map((p) => (
            <button key={p.slug} type="button" aria-pressed={p.slug === product.slug} onClick={() => show(p.slug)} className="text-left"><span className={`block border-2 ${p.slug === product.slug ? "border-wine" : "border-transparent"}`}><Scene name={`${p.scene}-${design.slug}`} design={design} alt="" sizes="160px" /></span><span className={`mt-1 block text-small ${p.slug === product.slug ? "font-medium text-wine" : "text-ink-soft"}`}>{p.short}</span></button>
          ))}
        </div>
        {colour && <p className="hint">The small pictures show the original colour.</p>}
      </div>
      <div>
        <p className="label">{design.tradition}. Sample design</p>
        <h1 className="h1 mt-3">{design.name}</h1>
        <p className="lead mt-4">{design.summary}</p>
        <div className="mt-8 border-y border-line py-6"><NameFields /><div className="mt-2 flex flex-wrap items-center justify-between gap-x-6"><Link href={`/demo/${design.slug}${colour ? `?colour=${colour}` : ""}`} className="link inline-flex min-h-11 items-center font-medium">Open the live demo</Link><ClearNames /></div></div>
        {design.colours && <div className="mt-8"><ColourPicker design={design} colour={colour} onColour={(c) => set("colour", c)} /></div>}
        <div className="mt-8"><BuyPanel design={design} colour={colour} product={product} products={products} onProduct={show} /></div>
        <div className="mt-12 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
          <div><h2 className="h2">Included</h2><ul className="mt-3 space-y-2 text-ink-soft">{product.includes.map((i) => <li key={i} className="border-b border-line pb-2">{i}</li>)}</ul></div>
          <div><h2 className="h2">Not included</h2><ul className="mt-3 space-y-2 text-ink-soft">{product.excludes.map((i) => <li key={i} className="border-b border-line pb-2">{i}</li>)}</ul></div>
        </div>
      </div>
    </div>
  );
}
