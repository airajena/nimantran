"use client";
import Link from "next/link";
import { useOrders } from "@/lib/api";
import { shortDate } from "@/lib/dates";
import { price } from "@/lib/money";
export function Payments() {
  const orders = useOrders().filter((o) => o.status !== "AWAITING_PAYMENT");
  return (
    <>
      <h1 className="h2">Payments</h1>
      <section className="mt-6 bg-blush p-5 sm:p-6"><h2 className="font-sans font-medium">To check by hand (0)</h2><p className="mt-1">Nothing to check. A payment lands here when its amount or order does not match ours. It is never accepted by itself.</p></section>
      <section className="mt-9"><h2 className="font-sans font-medium">All payments</h2><div className="relative overflow-x-auto" role="region" aria-label="Payments" tabIndex={0}><table className="table mt-2"><thead><tr><th>Placed</th><th>Order</th><th>Amount</th><th>Refunded</th><th>State</th></tr></thead><tbody>{orders.map((o) => { const back = o.refunds.reduce((a, r) => a + r.paise, 0); return <tr key={o.reference}><td className="whitespace-nowrap">{shortDate(o.placedAt)}</td><td><Link href={`/studio/orders/${o.reference}`} className="link">{o.reference}</Link></td><td className="tabular-nums">{price(o.pricePaise)}</td><td className="tabular-nums">{back ? price(back) : "None"}</td><td>{o.sample ? "Sample" : "Test payment"}</td></tr>; })}</tbody></table></div></section>
    </>
  );
}
