"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useLoad } from "@/lib/api/http";
import { loadQueue, type QueueItem } from "@/lib/api/studio";
import type { OrderStatus } from "@/lib/api/types";
import { isoDay, shortDate } from "@/lib/dates";
import { statusWords } from "@/lib/order-rules";

const views = [["us", "To do"], ["you", "With customers"], ["", "All open"]] as const, closed: OrderStatus[] = ["DELIVERED", "AWAITING_PAYMENT", "EXPIRED", "CANCELLED"];
const due = (o: QueueItem) => (statusWords[o.status].turn === "us" ? (o.draftDue ?? o.eventDate) : o.eventDate);
export function Queue() {
  const [view, setView] = useState<string>("us"), [find, setFind] = useState("");
  const status = closed.find((s) => s === view);
  const { data, error, reload } = useLoad(useCallback(() => loadQueue(status).then((list) => ({ status, list })), [status]), 60_000);
  // While another list loads, the old one must not stand under the new heading.
  const orders = data?.status === status ? data?.list : undefined;
  const today = isoDay(new Date()), word = find.trim().toLowerCase();
  const inView = (v: string) => (orders ?? []).filter((o) => status || !v || statusWords[o.status].turn === v);
  const shown = inView(view).filter((o) => !word || [o.reference, o.name, o.designName].some((t) => t.toLowerCase().includes(word))).sort((a, b) => due(a).localeCompare(due(b)));
  const tab = (v: string, label: string) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-11 border-b-2 text-small font-medium ${view === v ? "border-wine" : "border-transparent text-ink-soft"}`}>{label}</button>;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="h2">Orders</h1>
        <label className="field w-full sm:w-72"><span>Find by order, name or design</span><input type="search" className="input" value={find} onChange={(e) => setFind(e.target.value)} /></label>
      </div>
      <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-x-6 border-b border-line">{views.map(([v, label]) => tab(v, orders && !status ? `${label} (${inView(v).length})` : label))}{closed.map((s) => tab(s, statusWords[s].studio))}</div>
      {error && <p role="alert" className="mt-5 border-l-4 border-error bg-white px-5 py-4">{error.message} <button type="button" className="link min-h-11" onClick={() => void reload()}>Try again</button></p>}
      {!orders ? !error && <p aria-busy="true" className="py-14 text-ink-soft">Loading the orders</p> : shown.length ? <div className="relative overflow-x-auto" role="region" aria-label="Orders" tabIndex={0}>
        <table className="table"><thead><tr><th>Due</th><th>Order</th><th>What to do</th><th>Customer</th><th>Design</th><th>Wedding</th></tr></thead>
          <tbody>{shown.map((o) => { const late = statusWords[o.status].turn === "us" && due(o) < today; return (
            <tr key={o.reference}><td className={`whitespace-nowrap ${late ? "font-medium text-error" : ""}`}>{shortDate(due(o))}{late && ", late"}</td><td className="whitespace-nowrap"><Link href={`/studio/orders/${o.reference}`} className="link font-medium">{o.reference}</Link></td><td className="font-medium">{statusWords[o.status].studio}</td><td>{o.name}</td><td>{o.designName}, {o.productName}</td><td className="whitespace-nowrap">{shortDate(o.eventDate)}</td></tr>); })}</tbody></table>
      </div> : <p className="py-14 text-ink-soft">{word ? `No order matches “${find.trim()}”.` : "Nothing here right now."}</p>}
    </>
  );
}
