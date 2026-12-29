"use client";
import Link from "next/link";
import { OrderScene } from "@/features/designs/colours";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { coupleOf } from "@/lib/brief";
import { price } from "@/lib/money";
import { WithOrder } from "./with-order";

export function Paid() {
  return <WithOrder>{(o) => { const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!; return (
    <div className="page grid items-center gap-12 py-12 lg:grid-cols-2 lg:gap-20 lg:py-20">
      <OrderScene order={o} scene={product.scene} design={design} couple={coupleOf(o.brief)} alt={`${design.name} with your names`} sizes="(min-width: 64rem) 45vw, 100vw" priority />
      <div>
        {o.status === "AWAITING_PAYMENT" ? <><h1 className="h1">This order is <em>not paid yet</em></h1><p className="lead mt-5">If you have just paid, the bank may need another minute. Please do not pay twice.</p><p className="mt-5"><Link href="/order/status" className="btn btn-primary">See your order</Link></p></> : <>
          <h1 className="h1">Thank you. <em>We have your order.</em></h1>
          <p className="lead mt-5">You paid {price(o.pricePaise)}. A receipt and the link to your order are on their way to your email.</p>
          <p className="mt-6 inline-block border border-line bg-white px-5 py-3">Order <span className="font-medium tabular-nums">{o.reference}</span></p>
          <h2 className="h2 mt-10">Next, tell us about the wedding</h2>
          <p className="mt-3 max-w-lg text-ink-soft">Names, functions and venues take about ten minutes. It saves as you go, so you can finish it another day. Your first draft date is counted from the day you send it.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3"><Link href="/order/brief" className="btn btn-primary">Tell us about the wedding</Link><Link href="/order/status" className="link inline-flex min-h-11 items-center font-medium">I will do it later</Link></div>
        </>}
      </div>
    </div>); }}</WithOrder>;
}
