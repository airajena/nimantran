"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TextArea, TextField } from "@/components/field";
import { Modal } from "@/components/modal";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { colourName } from "@/features/designs/colours";
import { cancelOrder, deliver, refund, sendDraft, startDesign, useOrders } from "@/lib/api";
import type { Order } from "@/lib/api/types";
import { longDate, shortDate } from "@/lib/dates";
import { price } from "@/lib/money";
import { canMove, roundsLeft, statusWords } from "@/lib/order-rules";

const DRAFT_LIMIT = 200 * 1024 * 1024;
export function StudioOrder({ reference }: { reference: string }) {
  const order = useOrders().find((o) => o.reference === reference);
  return order ? <Detail order={order} /> : <><h1 className="h2">No order with this number</h1><p className="mt-4"><Link href="/studio/orders" className="link">Back to orders</Link></p></>;
}
function Detail({ order: o }: { order: Order }) {
  const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!, words = statusWords[o.status], b = o.brief;
  const [asking, setAsking] = useState<"" | "cancel" | "refund" | "deliver">(""), [problem, setProblem] = useState("");
  const refunded = o.refunds.reduce((a, r) => a + r.paise, 0), paid = !["AWAITING_PAYMENT"].includes(o.status) && !(o.status === "CANCELLED" && !o.brief.submittedAt && !o.refunds.length && !o.sample) ? o.pricePaise : 0, left = paid - refunded;
  const attempt = (work: () => void) => { try { work(); setAsking(""); setProblem(""); } catch (e) { setProblem((e as Error).message); } };
  const upload = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), file = f.get("file") as File, link = String(f.get("link") ?? "").trim(), note = String(f.get("note") ?? "").trim();
    if (!file?.size && !link) { setProblem("Add a file or a link."); return; }
    if (link && !/^https:\/\//.test(link)) { setProblem("The link must start with https://"); return; }
    if (file?.size > DRAFT_LIMIT) { setProblem("This file is larger than 200 MB."); return; }
    attempt(() => sendDraft(o.reference, note));
  };
  const giveBack = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); attempt(() => refund(o.reference, Math.round(Number(f.get("amount")) * 100), String(f.get("reason") ?? ""))); };
  const lists: [string, [string, string][]][] = [
    ["Order", [["Design", design.name], ...(design.colours ? [["Colour", colourName(design, o.colour)!] as [string, string]] : []), ["Product", product.name], ["Price", price(o.pricePaise)], ["Placed", shortDate(o.placedAt)], ["Draft due", o.draftDue ? longDate(o.draftDue) : "Counted from the day the details arrive"], ["Wedding", longDate(o.eventDate)], ["Rounds left", `${roundsLeft(o)} of ${o.changeRounds}`]]],
    ["Customer", [["Name", o.name], ["Email", o.email], ["WhatsApp", o.whatsapp]]],
  ];
  const details: [string, string][] = [["Couple", (b.first === "one" ? [b.one, b.two] : [b.two, b.one]).filter(Boolean).join(", then ")], ...((b.familyOrder === "one" ? [["Family, first", b.familyOne], ["Family, second", b.familyTwo]] : [["Family, first", b.familyTwo], ["Family, second", b.familyOne]]) as [string, string][]), ["Languages", b.languages.join(", ")], ["Music", b.music], ["Photos", b.photos.map((p) => p.name).join(", ")], ["Wishes", b.wishes]];
  const rows = (list: [string, string][]) => <dl className="divide-y divide-line border-y border-line text-small">{list.map(([a, v]) => <div key={a} className="grid grid-cols-[8.5rem_1fr] gap-4 py-2"><dt className="text-ink-soft">{a}</dt><dd className="min-w-0 whitespace-pre-line break-words">{v || "Not given"}</dd></div>)}</dl>;
  return (
    <>
      <p><Link href="/studio/orders" className="link inline-flex min-h-11 items-center text-small">All orders</Link></p>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8"><h1 className="h2">{o.reference}</h1><p className="font-medium">{words.studio}</p></div>
      <div className="mt-7 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section className="bg-blush p-5 sm:p-6">
            <h2 className="h2">Next</h2>
            {o.status === "BRIEF_RECEIVED" && <><p className="mt-2">Read the details below. Starting fixes them, so the customer cannot change them any more.</p><button type="button" className="btn btn-primary mt-4" onClick={() => attempt(() => startDesign(o.reference))}>Start the design</button></>}
            {o.status === "CHANGES_REQUESTED" && <><p className="mt-2">The customer sent a list of changes. It is below.</p><button type="button" className="btn btn-primary mt-4" onClick={() => attempt(() => startDesign(o.reference))}>Start the changes</button></>}
            {o.status === "IN_DESIGN" && <form noValidate onSubmit={upload} className="mt-3 grid gap-4">
              <label className="field"><span>Draft file (PDF, MP4 or ZIP, up to 200 MB)</span><input type="file" name="file" accept=".pdf,.mp4,.zip,.jpg,.png" className="input file:mr-4 file:font-medium" /></label>
              <TextField label="Or a private link" name="link" type="url" inputMode="url" placeholder="https://" /><TextArea label="A line for the customer" name="note" maxLength={400} />
              <p role="alert" className="problem">{problem}</p><button className="btn btn-primary justify-self-start">Send draft {o.drafts.length + 1}</button></form>}
            {o.status === "APPROVED" && <><p className="mt-2">Approved {o.approvedAt && shortDate(o.approvedAt)}. Upload the final files, then deliver.</p><label className="field mt-4 block"><span>Final files</span><input type="file" multiple className="input file:mr-4 file:font-medium" /></label><button type="button" className="btn btn-primary mt-4" onClick={() => setAsking("deliver")}>Deliver to the customer</button></>}
            {words.turn !== "us" && <p className="mt-2">{words.turn === "you" ? "Nothing to do. We are waiting for the customer." : "Nothing left to do."}</p>}
          </section>
          {o.rounds.length > 0 && <section><h2 className="h2">Changes asked</h2>{[...o.rounds].reverse().map((r, i) => <div key={r.sentAt} className="mt-3 border-t border-line pt-3"><h3 className="font-sans text-small font-medium">Round {o.rounds.length - i}, on draft {r.draft}, {shortDate(r.sentAt)}</h3><ol className="mt-1 list-decimal pl-5">{r.changes.map((c, n) => <li key={n}><span className="font-medium">{c.area}.</span> {c.wish}</li>)}</ol></div>)}</section>}
          <section><h2 className="h2 mb-3">Wedding details</h2>
            {b.submittedAt || o.sample || b.savedAt ? <>{!b.submittedAt && !o.sample && <p className="mb-3 text-small text-ink-soft">Not sent yet. This is what the customer has written so far.</p>}{rows(details)}
              <div className="relative mt-5 overflow-x-auto" role="region" aria-label="Functions" tabIndex={0}><table className="table"><thead><tr><th>Function</th><th>Date</th><th>Time</th><th>Venue</th><th>Guests</th></tr></thead><tbody>{b.functions.map((f) => <tr key={f.id}><td className="font-medium">{f.name}</td><td>{f.date ? shortDate(f.date) : "Not given"}</td><td>{f.time || "Not given"}</td><td>{f.venue || "Not given"}{f.address && <span className="block text-ink-soft">{f.address}</span>}</td><td>{f.guestGroups?.join(", ") || "Everyone"}</td></tr>)}</tbody></table></div></> : <p className="text-ink-soft">The customer has not started the form.</p>}
          </section>
          {o.drafts.length > 0 && <section><h2 className="h2">Drafts sent</h2><ul className="mt-3 divide-y divide-line border-y border-line text-small">{o.drafts.map((d) => <li key={d.number} className="py-2">Draft {d.number}, {shortDate(d.sentAt)}{d.note && `. ${d.note}`}</li>)}</ul></section>}
        </div>
        <aside className="space-y-8">
          {lists.map(([title, list]) => <section key={title}><h2 className="h2 mb-3">{title}</h2>{rows(list)}</section>)}
          <section><h2 className="h2 mb-3">Payment</h2>{rows([["Paid", paid ? price(paid) : "Nothing yet"], ...(o.refunds.map((r) => [`Refund, ${shortDate(r.at)}`, `${price(r.paise)}. ${r.reason}`]) as [string, string][])])}
            <div className="mt-3 flex flex-wrap gap-x-7">{left > 0 && <button type="button" className="link min-h-11 text-small font-medium" onClick={() => { setProblem(""); setAsking("refund"); }}>Refund</button>}{canMove(o.status, "CANCELLED") && <button type="button" className="link min-h-11 text-small font-medium" onClick={() => { setProblem(""); setAsking("cancel"); }}>Cancel this order</button>}</div></section>
        </aside>
      </div>
      <Modal open={asking === "cancel"} onClose={() => setAsking("")} title="Cancel this order?" back="Keep it" actions={<button type="button" className="btn btn-primary" onClick={() => attempt(() => cancelOrder(o.reference))}>Cancel the order</button>}><p>This cannot be undone. Cancelling does not refund the money. {left > 0 && `${price(left)} is still with us, so make the refund as well if it is due.`}</p></Modal>
      <Modal open={asking === "deliver"} onClose={() => setAsking("")} title="Deliver to the customer?" actions={<button type="button" className="btn btn-primary" onClick={() => attempt(() => deliver(o.reference))}>Deliver</button>}><p>The customer gets an email with the final link and files. Open each file once before you go on.</p></Modal>
      <Modal open={asking === "refund"} onClose={() => setAsking("")} title="Refund" actions={<button type="submit" form="refund" className="btn btn-primary">Make the refund (test)</button>}><form id="refund" noValidate onSubmit={giveBack} className="grid gap-4"><TextField label="Amount in rupees" name="amount" inputMode="decimal" defaultValue={left / 100} hint={`Up to ${price(left)}.`} /><TextArea label="Reason" name="reason" maxLength={300} hint="Kept in the record of this order." /><p role="alert" className="problem">{problem}</p></form></Modal>
    </>
  );
}
