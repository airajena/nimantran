"use client";
import { groupsIn } from "@/lib/guest-groups";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { OrderScene } from "@/features/designs/colours";
import { ShareLink } from "@/components/share-link";
import { designBySlug } from "@/content/designs";
import { faceFile, sceneFile } from "@/content/images";
import { productBySlug } from "@/content/products";
import { site } from "@/content/site";
import { pay } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/api/types";
import { longDate, shortDate } from "@/lib/dates";
import { price } from "@/lib/money";
import { roundsLeft, statusWords } from "@/lib/order-rules";
import { WithOrder } from "./with-order";

const stages: { label: string; from: OrderStatus[] }[] = [
  { label: "Paid", from: ["AWAITING_PAYMENT"] }, { label: "Details sent", from: ["PAID"] }, { label: "First draft made", from: ["BRIEF_RECEIVED", "IN_DESIGN"] }, { label: "Draft approved", from: ["DRAFT_READY", "CHANGES_REQUESTED"] }, { label: "Final files", from: ["APPROVED"] },
];
const turnWords = { you: "Your turn", us: "Our turn", nobody: "All done" };

export function Status() { return <WithOrder>{(o) => <View order={o} />}</WithOrder>; }

function View({ order: o }: { order: Order }) {
  const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!, words = statusWords[o.status];
  const [paying, setPaying] = useState(false);
  const secondTime = o.status === "IN_DESIGN" && o.drafts.length > 0;
  const now = secondTime ? 3 : o.status === "DELIVERED" ? stages.length : stages.findIndex((s) => s.from.includes(o.status));
  const due = o.draftDue && ["BRIEF_RECEIVED", "IN_DESIGN"].includes(o.status) && !secondTime;
  const action = o.status === "AWAITING_PAYMENT" ? <button type="button" className="btn btn-primary" onClick={() => setPaying(true)}>Pay {price(o.pricePaise)}</button>
    : o.status === "PAID" ? <Link href="/order/brief" className="btn btn-primary">{o.brief.savedAt ? "Go on with the details" : "Tell us about the wedding"}</Link>
    : o.status === "BRIEF_RECEIVED" ? <Link href="/order/brief" className="btn btn-outline">See or change the details</Link>
    : o.status === "DRAFT_READY" ? <Link href="/order/draft" className="btn btn-primary">Look at the draft</Link>
    : o.status === "CHANGES_REQUESTED" ? <Link href="/order/draft" className="btn btn-outline">See the draft and your list</Link> : null;
  const facts = [["Order", o.reference], ["Design", design.name], ["Product", product.name], ["Wedding", longDate(o.eventDate)], ["Paid", o.status === "AWAITING_PAYMENT" ? "Not yet" : price(o.pricePaise)], ...(o.refunds.length ? [["Refunded", price(o.refunds.reduce((a, r) => a + r.paise, 0))]] : []), ["Change rounds left", `${roundsLeft(o)} of ${o.changeRounds}`]];
  return (
    <div className="page grid gap-14 py-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20 lg:py-20">
      <div>
        <p className="label label-line">{turnWords[words.turn]}</p>
        <h1 className="h1 mt-4">{secondTime ? "Your next draft is being made" : words.title}</h1>
        <p className="lead mt-5 max-w-xl">{words.next}</p>
        {due && <p className="mt-4 font-medium">First draft by {longDate(o.draftDue!)}.</p>}
        {action && <div className="mt-8">{action}</div>}
        {o.status === "DELIVERED" && <Files order={o} />}
        {o.status !== "CANCELLED" && (
          <ol className="mt-14 border-t border-line">
            {stages.map((s, i) => { const done = i < now, current = i === now; return (
              <li key={s.label} aria-current={current ? "step" : undefined} className={`flex items-center gap-5 border-b border-line py-4 ${done || current ? "" : "text-ink-soft"}`}>
                <span aria-hidden="true" className={`size-5 shrink-0 ${done ? "bg-marigold [clip-path:polygon(0_0,100%_0,0_100%)]" : current ? "border-2 border-wine" : "border border-line"}`} />
                <span className={`flex-1 ${current ? "font-medium" : ""}`}>{s.label}</span><span className="text-small text-ink-soft">{done ? "Done" : current ? "Now" : "Later"}</span>
              </li>); })}
          </ol>
        )}
        {!site.termsConfirmed && <p className="mt-8 border-l-4 border-gold bg-white px-5 py-4 text-small">Preview: to play the designer’s part and move this order on, <Link href="/studio/orders" className="link">open Studio</Link>.</p>}
      </div>
      <aside aria-label="Your order" className="border border-line bg-white lg:self-start">
        <OrderScene order={o} scene={product.scene} design={design} couple={[o.brief.one, o.brief.two]} alt={`${design.name} with your names`} sizes="(min-width: 64rem) 32rem, 100vw" priority />
        <dl className="divide-y divide-line px-6 py-3 text-small">{facts.map(([a, b]) => <div key={a} className="flex justify-between gap-6 py-2.5"><dt className="text-ink-soft">{a}</dt><dd className="text-right font-medium">{b}</dd></div>)}</dl>
      </aside>
      <Modal open={paying} onClose={() => setPaying(false)} title="Test payment" back="Close without paying" actions={<button type="button" className="btn btn-primary" onClick={() => { pay(o.reference); setPaying(false); }}>Pay {price(o.pricePaise)} (test)</button>}><p>No money moves here. Razorpay’s own window opens at this point once it is connected.</p></Modal>
    </div>
  );
}

function Files({ order: o }: { order: Order }) {
  const kind = productBySlug(o.productSlug)!.kind, groups = groupsIn(o.brief.functions);
  if (kind === "website" && groups.length) return <div className="mt-8 bg-blush p-6 sm:p-8"><h2 className="h2">Your invitation links</h2><p className="mt-2 text-ink-soft">One for each group. Take care to send the right one. In this preview they all open the sample invitation.</p>{groups.map((g) => <section key={g} aria-label={`Link for ${g}`} className="mt-6 border-t border-gold pt-5"><h3 className="font-serif text-h2">{g}</h3><p className="mb-4 text-small text-ink-soft">{o.brief.functions.filter((f) => !f.guestGroups?.length || f.guestGroups.includes(g)).map((f) => f.name).join(", ")}</p><ShareLink path={`/demo/${o.designSlug}`} message="You are invited to our wedding." /></section>)}</div>;
  if (kind === "website") return <div className="mt-8 bg-blush p-6 sm:p-8"><h2 className="h2">Your invitation link</h2><p className="mb-5 mt-2 text-ink-soft">Send it to your guests. In this preview it opens the sample invitation.</p><ShareLink path={`/demo/${o.designSlug}`} message="You are invited to our wedding." primary /></div>;
  const files = kind === "video" ? [["Your video", sceneFile(`video-${o.designSlug}`)]] : kind === "cards" ? [["Your cards", faceFile(o.designSlug, "card")]] : [["Your welcome sign", faceFile(o.designSlug, "card")]];
  return <div className="mt-8 bg-blush p-6 sm:p-8"><h2 className="h2">Your files</h2><ul className="mt-4 divide-y divide-gold border-y border-gold">{files.map(([label, file]) => <li key={label} className="flex items-center justify-between gap-4 py-3"><span>{label}<span className="block text-small text-ink-soft">Sample picture. The real files come from the designer. Sent {shortDate(o.approvedAt ?? o.placedAt)}</span></span><a href={file} download className="link inline-flex min-h-11 items-center font-medium">Download</a></li>)}</ul></div>;
}
