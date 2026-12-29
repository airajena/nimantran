"use client";
import Link from "next/link";
import { useState } from "react";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { useOrders } from "@/lib/api";
import type { Order } from "@/lib/api/types";
import { isoDay, shortDate } from "@/lib/dates";
import { statusWords } from "@/lib/order-rules";

const views = [["us", "To do"], ["you", "With customers"], ["nobody", "Finished"], ["", "All"]] as const;
const due = (o: Order) => (statusWords[o.status].turn === "us" ? (o.draftDue ?? o.eventDate) : o.eventDate);
export function Queue() {
  const orders = useOrders(), [view, setView] = useState<string>("us"), [find, setFind] = useState("");
  const today = isoDay(new Date()), word = find.trim().toLowerCase();
  const inView = (v: string) => orders.filter((o) => !v || statusWords[o.status].turn === v);
  const shown = inView(view).filter((o) => !word || [o.reference, o.name, designBySlug(o.designSlug)?.name].some((t) => t?.toLowerCase().includes(word))).sort((a, b) => due(a).localeCompare(due(b)));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="h2">Orders</h1>
        <label className="field w-full sm:w-72"><span>Find by order, name or design</span><input type="search" className="input" value={find} onChange={(e) => setFind(e.target.value)} /></label>
      </div>
      <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-x-6 border-b border-line">{views.map(([v, label]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-11 border-b-2 text-small font-medium ${view === v ? "border-wine" : "border-transparent text-ink-soft"}`}>{label} ({inView(v).length})</button>)}</div>
      {shown.length ? <div className="relative overflow-x-auto" role="region" aria-label="Orders" tabIndex={0}>
        <table className="table"><thead><tr><th>Due</th><th>Order</th><th>What to do</th><th>Customer</th><th>Design</th><th>Wedding</th></tr></thead>
          <tbody>{shown.map((o) => { const late = statusWords[o.status].turn === "us" && due(o) < today; return (
            <tr key={o.reference}><td className={`whitespace-nowrap ${late ? "font-medium text-error" : ""}`}>{shortDate(due(o))}{late && ", late"}</td><td className="whitespace-nowrap"><Link href={`/studio/orders/${o.reference}`} className="link font-medium">{o.reference}</Link></td><td className="font-medium">{statusWords[o.status].studio}</td><td>{o.name}{o.sample && " (sample)"}</td><td>{designBySlug(o.designSlug)?.name}, {productBySlug(o.productSlug)?.short.toLowerCase()}</td><td className="whitespace-nowrap">{shortDate(o.eventDate)}</td></tr>); })}</tbody></table>
      </div> : <p className="py-14 text-ink-soft">{word ? `No order matches “${find.trim()}”.` : "Nothing here right now."}</p>}
    </>
  );
}
