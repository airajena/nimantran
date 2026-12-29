import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Open your order" };
/** Email scanners open links on their own. The link is used up only when a person presses the button. */
export default function Page() {
  return <div className="page max-w-2xl py-24 text-center"><h1 className="h1">Your order is <em>one tap away</em></h1><p className="lead mt-5">Press the button to open it on this phone or computer.</p><Link href="/order/status" className="btn btn-primary mt-8">View my order</Link></div>;
}
