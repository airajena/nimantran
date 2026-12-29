import Image from "next/image";
import { designs } from "@/content/designs";
import { faceFile } from "@/content/images";
import { products } from "@/content/products";
import { price } from "@/lib/money";

/** To read only. Prices and designs change in the code, in the two files a test keeps in step. */
export function Catalogue() {
  return (
    <>
      <h1 className="h2">Designs and prices</h1><p className="mt-2 max-w-2xl text-small text-ink-soft">What the shop offers now. To change something, ask your developer. Orders already placed keep the price they were placed at.</p>
      <section className="mt-8"><h2 className="font-sans font-medium">Prices</h2><div className="relative overflow-x-auto" role="region" aria-label="Prices" tabIndex={0}><table className="table mt-2"><thead><tr><th>Product</th><th>Price with tax</th><th>First draft</th><th>Change rounds</th></tr></thead><tbody>{products.map((p) => <tr key={p.slug}><td className="font-medium">{p.name}</td><td>{price(p.pricePaise)}</td><td>{p.draftWorkingDays} working days</td><td>{p.changeRounds}</td></tr>)}</tbody></table></div></section>
      <section className="mt-10"><h2 className="font-sans font-medium">Designs ({designs.length})</h2><div className="relative overflow-x-auto" role="region" aria-label="Designs" tabIndex={0}><table className="table mt-2"><thead><tr><th>Artwork</th><th>Name</th><th>Tradition</th><th>Sentence</th><th>Colours</th></tr></thead><tbody>{designs.map((d) => <tr key={d.slug}><td><Image src={faceFile(d.slug, "card")} alt="" width={60} height={84} className="h-21 w-15 object-cover" /></td><td className="font-medium">{d.name}</td><td>{d.tradition}</td><td>{d.summary}</td><td>{d.colours ? [d.colours.first, ...d.colours.others.map((c) => c.name)].join(", ") : "One"}</td></tr>)}</tbody></table></div></section>
    </>
  );
}
