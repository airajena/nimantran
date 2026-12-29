"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Design, Product } from "@/lib/api/types";
import { DesignCard } from "./design-card";
import { ClearNames, NameFields } from "./name-fields";

const FEWEST_FOR_FILTERS = 12;
type Props = { designs: Design[]; product: Product };
/** Filters live in the address, so a filtered page can be shared and the back button works. */
export function Listing(props: Props) { return <Suspense fallback={<List {...props} search={new URLSearchParams()} />}><FromAddress {...props} /></Suspense>; }
function FromAddress(props: Props) { return <List {...props} search={useSearchParams()} />; }

function List({ designs, product, search }: Props & { search: { get(key: string): string | null; toString(): string } }) {
  const router = useRouter();
  const filters = [{ key: "tradition", label: "Tradition", all: "Every tradition" }, { key: "style", label: "Style", all: "Every style" }] as const;
  const shown = designs.filter((d) => filters.every((f) => !search.get(f.key) || d[f.key] === search.get(f.key)));
  const set = (key: string, value: string) => { const next = new URLSearchParams(search.toString()); if (value) next.set(key, value); else next.delete(key); router.replace(next.size ? `?${next}` : "?", { scroll: false }); };
  return (
    <>
      <div className="grid gap-8 border-y border-line py-8 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
        <div><NameFields /><ClearNames /></div>
        {designs.length >= FEWEST_FOR_FILTERS && (
          <div className="grid grid-cols-2 gap-4">
            {filters.map((f) => (
              <label key={f.key} className="field"><span>{f.label}</span>
                <select className="input" value={search.get(f.key) ?? ""} onChange={(e) => set(f.key, e.target.value)}><option value="">{f.all}</option>{[...new Set(designs.map((d) => d[f.key]))].sort().map((v) => <option key={v}>{v}</option>)}</select>
              </label>
            ))}
          </div>
        )}
      </div>
      <p role="status" className="py-6 text-small text-ink-soft">{shown.length === 1 ? "1 design" : `${shown.length} designs`}. All are sample designs.</p>
      {shown.length ? (
        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{shown.map((d, i) => <DesignCard key={d.slug} design={d} product={product} priority={i < 2} sizes="(min-width: 80rem) 400px, (min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw" />)}</div>
      ) : (
        <div className="py-20 text-center"><p className="h2">No design matches both choices.</p><button type="button" className="btn btn-outline mt-6" onClick={() => router.replace("?", { scroll: false })}>Show every design</button></div>
      )}
    </>
  );
}
