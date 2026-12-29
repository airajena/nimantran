"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useMyOrder, useReady } from "@/lib/api";
import type { Order } from "@/lib/api/types";

/** Shows a page only when this browser has an order open. */
export function WithOrder({ children }: { children: (order: Order) => ReactNode }) {
  const ready = useReady(), order = useMyOrder();
  if (!ready) return <div className="page min-h-[60vh] py-16" aria-busy="true"><p className="text-ink-soft">Opening your order</p></div>;
  if (!order) return (
    <div className="page max-w-3xl py-24"><h1 className="h1">Open your order <em>from your email</em></h1><p className="lead mt-5 max-w-lg">Your order opens through the link we send you, so nobody else can see your details. The link may have ended.</p><Link href="/order" className="btn btn-primary mt-8">Send me a new link</Link></div>
  );
  return children(order);
}
