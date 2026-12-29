"use client";
import { groupsIn } from "@/lib/guest-groups";
import Link from "next/link";
import { OrderScene } from "@/features/designs/colours";
import { ShareLink } from "@/components/share-link";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { usePayment } from "@/features/payment/use-payment";
import { refunded } from "@/lib/api/orders";
import type { Order, OrderStatus } from "@/lib/api/types";
import { longDate } from "@/lib/dates";
import { coupleOf } from "@/lib/brief";
import { price } from "@/lib/money";
import { roundsLeft, statusWords } from "@/lib/order-rules";
import { WithOrder } from "./with-order";

const stages: { label: string; from: OrderStatus[] }[] = [
  { label: "Paid", from: ["AWAITING_PAYMENT"] }, { label: "Details sent", from: ["PAID"] }, { label: "First draft made", from: ["BRIEF_RECEIVED", "IN_DESIGN"] }, { label: "Draft approved", from: ["DRAFT_READY", "CHANGES_REQUESTED"] }, { label: "Final files", from: ["APPROVED"] },
];
const turnWords = { you: "Your turn", us: "Our turn", nobody: "All done" };

export function Status() { return <WithOrder>{(o, reload) => <View order={o} reload={reload} />}</WithOrder>; }

function View({ order: o, reload }: { order: Order; reload: () => Promise<void> }) {
  const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!, words = statusWords[o.status];
  const payment = usePayment(() => void reload());
  const secondTime = o.status === "IN_DESIGN" && o.drafts.length > 0;
  const now = secondTime ? 3 : o.status === "DELIVERED" ? stages.length : stages.findIndex((s) => s.from.includes(o.status));
  const due = o.draftDue && ["BRIEF_RECEIVED", "IN_DESIGN"].includes(o.status) && !secondTime;
  const action = o.status === "AWAITING_PAYMENT" ? <button type="button" className="btn btn-primary" disabled={payment.busy} onClick={() => void payment.start(o)}>{payment.confirming ? "Checking your payment" : `Pay ${price(o.pricePaise)}`}</button>
    : o.status === "PAID" ? <Link href="/order/brief" className="btn btn-primary">{o.brief.savedAt ? "Go on with the details" : "Tell us about the wedding"}</Link>
    : o.status === "DRAFT_READY" ? <Link href="/order/draft" className="btn btn-primary">Look at the draft</Link>
    : o.status === "CHANGES_REQUESTED" ? <Link href="/order/draft" className="btn btn-outline">See the draft and your list</Link>
    : o.status === "EXPIRED" ? <Link href={`/designs/${o.designSlug}`} className="btn btn-primary">Go to {design.name}</Link> : null;
  const facts = [["Order", o.reference], ["Design", design.name], ["Product", product.name], ["Wedding", longDate(o.eventDate)], ["Paid", o.paid ? price(o.paid.paise) : "Not yet"], ...(refunded(o) ? [["Refunded", price(refunded(o))]] : []), ["Change rounds left", `${roundsLeft(o)} of ${o.changeRounds}`]];
  return (
    <div className="page grid gap-14 py-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20 lg:py-20">
      <div>
        <p className="label label-line">{turnWords[words.turn]}</p>
        <h1 className="h1 mt-4">{secondTime ? "Your next draft is being made" : words.title}</h1>
        <p className="lead mt-5 max-w-xl">{words.next}</p>
        {due && <p className="mt-4 font-medium">First draft by {longDate(o.draftDue!)}.</p>}
        {action && <div className="mt-8">{action}</div>}
        <div role="alert">{payment.problem && <p className="mt-6 border-l-4 border-error bg-white px-5 py-4">{payment.problem}</p>}</div>
        {o.status === "DELIVERED" && <Files order={o} />}
        {!["CANCELLED", "EXPIRED"].includes(o.status) && (
          <ol className="mt-14 border-t border-line">
            {stages.map((s, i) => { const done = i < now, current = i === now; return (
              <li key={s.label} aria-current={current ? "step" : undefined} className={`flex items-center gap-5 border-b border-line py-4 ${done || current ? "" : "text-ink-soft"}`}>
                <span aria-hidden="true" className={`size-5 shrink-0 ${done ? "bg-marigold [clip-path:polygon(0_0,100%_0,0_100%)]" : current ? "border-2 border-wine" : "border border-line"}`} />
                <span className={`flex-1 ${current ? "font-medium" : ""}`}>{s.label}</span><span className="text-small text-ink-soft">{done ? "Done" : current ? "Now" : "Later"}</span>
              </li>); })}
          </ol>
        )}
      </div>
      <aside aria-label="Your order" className="border border-line bg-white lg:self-start">
        <OrderScene order={o} scene={product.scene} design={design} couple={coupleOf(o.brief)} alt={`${design.name} with your names`} sizes="(min-width: 64rem) 32rem, 100vw" priority />
        <dl className="divide-y divide-line px-6 py-3 text-small">{facts.map(([a, b]) => <div key={a} className="flex justify-between gap-6 py-2.5"><dt className="text-ink-soft">{a}</dt><dd className="text-right font-medium">{b}</dd></div>)}</dl>
      </aside>
      {payment.view}
    </div>
  );
}

/** What the team delivered: links to share for a website, files to keep for everything else. */
function Files({ order: o }: { order: Order }) {
  const website = productBySlug(o.productSlug)!.kind === "website", groups = groupsIn(o.brief.functions), many = o.finalLinks.length > 1;
  const sees = (label: string) => groups.includes(label) && o.brief.functions.filter((f) => !f.guestGroups?.length || f.guestGroups.includes(label)).map((f) => f.name).join(", ");
  return (
    <div className="mt-8 bg-blush p-6 sm:p-8">
      <h2 className="h2">{website ? (many ? "Your invitation links" : "Your invitation link") : "Your files"}</h2>
      <p className="mt-2 text-ink-soft">{website ? (many ? "One for each group. Take care to send the right one." : "Send it to your guests.") : "Save them on your own phone or computer too."}</p>
      {o.finalLinks.map((l) => (
        <section key={l.url + l.label} aria-label={website ? `Link for ${l.label}` : l.label} className="mt-6 border-t border-gold pt-5">
          <h3 className="font-serif text-h2">{l.label}</h3>{sees(l.label) && <p className="text-small text-ink-soft">{sees(l.label)}</p>}
          <div className="mt-4">{website && <ShareLink path={l.url} message="You are invited to our wedding." primary={!many} />}<a href={l.url} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center font-medium">{website ? "Open it yourself first" : "Open"}</a></div>
        </section>
      ))}
    </div>
  );
}
