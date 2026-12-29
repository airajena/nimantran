"use client";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/field";
import { Modal } from "@/components/modal";
import { designs } from "@/content/designs";
import { faceFile } from "@/content/images";
import { products } from "@/content/products";
import { saveDesign, saveProduct, useEdits } from "@/lib/api";
import { price } from "@/lib/money";

export function Catalogue() {
  const edits = useEdits();
  const [open, setOpen] = useState<{ kind: "product" | "design"; slug: string } | null>(null), [problem, setProblem] = useState("");
  const list = products.map((p) => ({ ...p, ...edits.products[p.slug] })), shown = designs.map((d) => ({ ...d, ...(edits.designs[d.slug] ?? { shown: true }) }));
  const product = open?.kind === "product" ? list.find((p) => p.slug === open.slug) : null, design = open?.kind === "design" ? shown.find((d) => d.slug === open.slug) : null;
  const close = () => { setOpen(null); setProblem(""); };
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (product) {
      const [rupees, days, rounds] = ["price", "days", "rounds"].map((k) => Number(f.get(k)));
      if (!(rupees > 0) || !Number.isInteger(days) || days < 1 || !Number.isInteger(rounds) || rounds < 0) { setProblem("Use a price above zero, and whole numbers for days and rounds."); return; }
      saveProduct(product.slug, { pricePaise: Math.round(rupees * 100), draftWorkingDays: days, changeRounds: rounds });
    } else if (design) {
      const name = String(f.get("name")).trim(), summary = String(f.get("summary")).trim(); if (!name || !summary) { setProblem("Write a name and one sentence."); return; }
      saveDesign(design.slug, { name, summary, shown: f.get("shown") === "on" });
    }
    close();
  };
  return (
    <>
      <h1 className="h2">Designs and prices</h1><p className="mt-2 max-w-2xl text-small text-ink-soft">Orders already placed keep the price they were placed at. In this preview, changes here do not reach the shop pages.</p>
      <section className="mt-8"><h2 className="font-sans font-medium">Prices</h2><div className="relative overflow-x-auto" role="region" aria-label="Prices" tabIndex={0}><table className="table mt-2"><thead><tr><th>Product</th><th>Price with tax</th><th>First draft</th><th>Change rounds</th><th><span className="sr-only">Edit</span></th></tr></thead><tbody>{list.map((p) => <tr key={p.slug}><td className="font-medium">{p.name}</td><td>{price(p.pricePaise)}</td><td>{p.draftWorkingDays} working days</td><td>{p.changeRounds}</td><td><button type="button" className="link min-h-11" aria-label={`Edit ${p.name}`} onClick={() => setOpen({ kind: "product", slug: p.slug })}>Edit</button></td></tr>)}</tbody></table></div></section>
      <section className="mt-10"><h2 className="font-sans font-medium">Designs ({shown.length})</h2><div className="relative overflow-x-auto" role="region" aria-label="Designs" tabIndex={0}><table className="table mt-2"><thead><tr><th>Artwork</th><th>Name</th><th>Tradition</th><th>Sentence</th><th>In the shop</th><th><span className="sr-only">Edit</span></th></tr></thead><tbody>{shown.map((d) => <tr key={d.slug}><td><Image src={faceFile(d.slug, "card")} alt="" width={60} height={84} className="h-21 w-15 object-cover" /></td><td className="font-medium">{d.name}</td><td>{d.tradition}</td><td>{d.summary}</td><td>{d.shown ? "Shown, as a sample" : "Hidden"}</td><td><button type="button" className="link min-h-11" aria-label={`Edit ${d.name}`} onClick={() => setOpen({ kind: "design", slug: d.slug })}>Edit</button></td></tr>)}</tbody></table></div></section>
      <Modal open={!!open} onClose={close} title={product?.name ?? design?.name ?? ""} back="Leave it" actions={<button type="submit" form="edit" className="btn btn-primary">Save</button>}>
        <form id="edit" noValidate onSubmit={save} className="grid gap-4">
          {product && <><TextField label="Price in rupees, with tax" name="price" inputMode="decimal" defaultValue={product.pricePaise / 100} /><TextField label="Working days to the first draft" name="days" inputMode="numeric" defaultValue={product.draftWorkingDays} /><TextField label="Change rounds" name="rounds" inputMode="numeric" defaultValue={product.changeRounds} /></>}
          {design && <><TextField label="Name" name="name" defaultValue={design.name} maxLength={40} /><TextField label="One plain sentence" name="summary" defaultValue={design.summary} maxLength={120} /><label className="flex min-h-11 items-center gap-4"><input type="checkbox" name="shown" defaultChecked={design.shown} className="size-6 accent-wine" />Show in the shop</label></>}
          <p role="alert" className="problem">{problem}</p>
        </form>
      </Modal>
    </>
  );
}
