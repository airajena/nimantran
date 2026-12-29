import Link from "next/link";
import { Scene } from "@/components/scene";
import type { Design, Product } from "@/lib/api/types";
import { price } from "@/lib/money";

/** The same design as a sign, cards and a video, each with its own price. */
export function MatchingSet({ design, products }: { design: Design; products: Product[] }) {
  const place: Record<string, string> = { sign: "md:col-span-2 md:row-span-2", cards: "", video: "" };
  return (
    <section className="section"><div className="page">
      <div className="max-w-2xl"><h2 className="h1">The same design, <em>all the way to the venue</em></h2><p className="lead mt-5">Send the video first, a card for each function, and let the sign greet everyone at the gate. Each is ordered on its own.</p></div>
      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {["sign", "cards", "video"].map((kind) => products.find((p) => p.kind === kind)!).map((p) => (
          <Link key={p.slug} href={`/designs/${design.slug}?as=${p.slug}`} className={`group flex flex-col ${place[p.kind]}`}>
            <Scene name={`${p.scene}-${design.slug}`} design={design} alt={`${design.name} as a ${p.name.toLowerCase()}`} sizes={p.kind === "sign" ? "(min-width: 48rem) 60vw, 100vw" : "(min-width: 48rem) 30vw, 100vw"} />
            <span className="mt-4 flex items-baseline justify-between gap-4"><span className="font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{p.name}</span><span className="font-medium tabular-nums">{price(p.pricePaise)}</span></span>
          </Link>
        ))}
      </div>
    </div></section>
  );
}
