"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useLoad } from "@/lib/api/http";
import { loadMyOrder } from "@/lib/api/orders";
import type { Order } from "@/lib/api/types";

/** Shows a page only when this browser may see an order. */
export function WithOrder({ children }: { children: (order: Order, reload: () => Promise<void>) => ReactNode }) {
  const { data, error, reload } = useLoad(loadMyOrder);
  if (data) return children(data, reload);
  if (!error) return <div className="page min-h-[60vh] py-16" aria-busy="true"><p className="text-ink-soft">Opening your order</p></div>;
  if (error.status === 401 || error.status === 403) return (
    <div className="page max-w-3xl py-24"><h1 className="h1">Open your order <em>from your email</em></h1><p className="lead mt-5 max-w-lg">Your order opens through the link we send you, so nobody else can see your details. The link may have ended.</p><Link href="/order" className="btn btn-primary mt-8">Send me a new link</Link></div>
  );
  return <div className="page max-w-3xl py-24"><h1 className="h1">We could not <em>open your order</em></h1><p role="alert" className="lead mt-5 max-w-lg">{error.message}</p><button type="button" className="btn btn-primary mt-8" onClick={() => void reload()}>Try again</button></div>;
}
