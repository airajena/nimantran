"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { TextArea, TextField } from "@/components/field";
import { Modal } from "@/components/modal";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { colourName } from "@/features/designs/colours";
import { problemText, useLoad } from "@/lib/api/http";
import { refunded } from "@/lib/api/orders";
import { cancelOrder, deliver, loadStudioOrder, photoAddress, refund, sendDraft, startDesign } from "@/lib/api/studio";
import type { Order } from "@/lib/api/types";
import { longDate, shortDate } from "@/lib/dates";
import { coupleOf } from "@/lib/brief";
import { groupsIn } from "@/lib/guest-groups";
import { price } from "@/lib/money";
import { canMove, roundsLeft, statusWords } from "@/lib/order-rules";
import { useIsOwner } from "./desk";

const isLink = (link: string) => /^https:\/\/\S+$/.test(link);
export function StudioOrder({ reference }: { reference: string }) {
  const { data, error, reload } = useLoad(useCallback(() => loadStudioOrder(reference), [reference]));
  if (data) return <Detail order={data} reload={reload} />;
  if (!error) return <p aria-busy="true">Opening the order</p>;
  return <><h1 className="h2">{error.status === 404 ? "No order with this number" : error.message}</h1><p className="mt-4"><Link href="/studio/orders" className="link">Back to orders</Link></p></>;
}
function Detail({ order: o, reload }: { order: Order; reload: () => Promise<void> }) {
  const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!, words = statusWords[o.status], b = o.brief, owner = useIsOwner();
  const [asking, setAsking] = useState<"" | "cancel" | "refund" | "deliver">(""), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const refundKey = useRef({ body: "", key: "" });
  const left = (o.paid?.paise ?? 0) - refunded(o);
  const attempt = async (work: () => Promise<unknown>) => { setBusy(true); setProblem(""); try { await work(); setAsking(""); await reload(); } catch (e) { setProblem(problemText(e)); } setBusy(false); };
  const upload = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), link = String(f.get("link")).trim();
    if (!isLink(link)) { setProblem("The link must start with https://"); return; }
    void attempt(() => sendDraft(o.reference, link, String(f.get("note")).trim()));
  };
  const giveBack = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), paise = Math.round(Number(f.get("amount")) * 100), reason = String(f.get("reason")).trim(), code = String(f.get("code")).trim(), body = `${paise} ${reason}`;
    if (!(paise > 0) || paise > left) { setProblem("A refund cannot be more than what is left of the payment."); return; }
    if (!reason) { setProblem("Write a reason. It goes into the record."); return; }
    if (refundKey.current.body !== body) refundKey.current = { body, key: crypto.randomUUID() };
    void attempt(async () => { await refund(o.reference, paise, reason, code, refundKey.current.key); refundKey.current = { body: "", key: "" }; });
  };
  const stop = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const reason = String(new FormData(e.currentTarget).get("reason")).trim(); if (!reason) { setProblem("Write a reason. It goes into the record."); return; } void attempt(() => cancelOrder(o.reference, reason)); };
  const refundWords = { ASKED: "asked", PENDING: "on its way", PROCESSED: "done", FAILED: "failed" };
  const lists: [string, [string, string][]][] = [
    ["Order", [["Design", design.name], ...(design.colours ? [["Colour", colourName(design, o.colour)!] as [string, string]] : []), ["Product", product.name], ["Price", price(o.pricePaise)], ["Placed", shortDate(o.placedAt)], ["Draft due", o.draftDue ? longDate(o.draftDue) : "Counted from the day the details arrive"], ["Wedding", longDate(o.eventDate)], ["Rounds left", `${roundsLeft(o)} of ${o.changeRounds}`]]],
    ["Customer", [["Name", o.name], ["Email", o.email], ["WhatsApp", o.whatsapp]]],
  ];
  const details: [string, string][] = [["Couple", coupleOf(b).filter(Boolean).join(", then ")], ...((b.familyOrder === "one" ? [["Family, first", b.familyOne], ["Family, second", b.familyTwo]] : [["Family, first", b.familyTwo], ["Family, second", b.familyOne]]) as [string, string][]), ["Languages", b.languages.join(", ")], ["Music", b.music], ["Wishes", b.wishes]];
  const rows = (list: [string, string][]) => <dl className="divide-y divide-line border-y border-line text-small">{list.map(([a, v]) => <div key={a} className="grid grid-cols-[8.5rem_1fr] gap-4 py-2"><dt className="text-ink-soft">{a}</dt><dd className="min-w-0 whitespace-pre-line break-words">{v || "Not given"}</dd></div>)}</dl>;
  return (
    <>
      <p><Link href="/studio/orders" className="link inline-flex min-h-11 items-center text-small">All orders</Link></p>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8"><h1 className="h2">{o.reference}</h1><p className="font-medium">{words.studio}</p></div>
      <div className="mt-7 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section className="bg-blush p-5 sm:p-6">
            <h2 className="h2">Next</h2>
            {o.status === "BRIEF_RECEIVED" && <><p className="mt-2">Read the details below. Anything unclear? Ask the customer before you start.</p><button type="button" className="btn btn-primary mt-4" disabled={busy} onClick={() => void attempt(() => startDesign(o.reference))}>Start the design</button></>}
            {o.status === "CHANGES_REQUESTED" && <><p className="mt-2">The customer sent a list of changes. It is below.</p><button type="button" className="btn btn-primary mt-4" disabled={busy} onClick={() => void attempt(() => startDesign(o.reference))}>Start the changes</button></>}
            {o.status === "IN_DESIGN" && <form noValidate onSubmit={upload} className="mt-3 grid gap-4">
              <TextField label="Link to the draft" name="link" type="url" inputMode="url" placeholder="https://" hint="Your own test link, or a file in a shared folder that opens without an account." /><TextArea label="A line for the customer" name="note" maxLength={400} />
              <p role="alert" className="problem">{problem}</p><button className="btn btn-primary justify-self-start" disabled={busy}>Send draft {o.drafts.length + 1}</button></form>}
            {o.status === "APPROVED" && <><p className="mt-2">Approved {o.approvedAt && shortDate(o.approvedAt)}. Make the final files, then deliver the links.</p><button type="button" className="btn btn-primary mt-4" onClick={() => setAsking("deliver")}>Deliver to the customer</button></>}
            {words.turn !== "us" && <p className="mt-2">{words.turn === "you" ? "Nothing to do. We are waiting for the customer." : "Nothing left to do."}</p>}
          </section>
          {o.rounds.length > 0 && <section><h2 className="h2">Changes asked</h2>{[...o.rounds].reverse().map((r, i) => <div key={r.sentAt} className="mt-3 border-t border-line pt-3"><h3 className="font-sans text-small font-medium">Round {o.rounds.length - i}, on draft {r.draft}, {shortDate(r.sentAt)}</h3><ol className="mt-1 list-decimal pl-5">{r.changes.map((c, n) => <li key={n}><span className="font-medium">{c.area}.</span> {c.wish}</li>)}</ol></div>)}</section>}
          <section><h2 className="h2 mb-3">Wedding details</h2>
            {b.submittedAt || b.savedAt ? <>{!b.submittedAt && <p className="mb-3 text-small text-ink-soft">Not sent yet. This is what the customer has written so far.</p>}{rows(details)}
              <div className="relative mt-5 overflow-x-auto" role="region" aria-label="Functions" tabIndex={0}><table className="table"><thead><tr><th>Function</th><th>Date</th><th>Time</th><th>Venue</th><th>Guests</th></tr></thead><tbody>{b.functions.map((f) => <tr key={f.id}><td className="font-medium">{f.name}</td><td>{f.date ? shortDate(f.date) : "Not given"}</td><td>{f.time || "Not given"}</td><td>{f.venue || "Not given"}{f.address && <span className="block text-ink-soft">{f.address}</span>}</td><td>{f.guestGroups?.join(", ") || "Everyone"}</td></tr>)}</tbody></table></div></> : <p className="text-ink-soft">The customer has not started the form.</p>}
          </section>
          {b.photos.length > 0 && <section><h2 className="h2">Photos ({b.photos.length})</h2><ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">{b.photos.map((p) => <li key={p.id}><a href={photoAddress(o.reference, p.id)} target="_blank" className="block text-small"><Image unoptimized src={photoAddress(o.reference, p.id)} alt="" width={160} height={160} className="aspect-square w-full object-cover" /><span className="mt-1 block truncate underline underline-offset-4">{p.name}</span></a></li>)}</ul></section>}
          {o.finalLinks.length > 0 && <section><h2 className="h2">Delivered</h2><ul className="mt-3 divide-y divide-line border-y border-line text-small">{o.finalLinks.map((l) => <li key={l.label + l.url} className="py-2">{l.label}: <a href={l.url} target="_blank" rel="noopener noreferrer" className="link break-all">{l.url}</a></li>)}</ul></section>}
          {o.drafts.length > 0 && <section><h2 className="h2">Drafts sent</h2><ul className="mt-3 divide-y divide-line border-y border-line text-small">{o.drafts.map((d) => <li key={d.number} className="py-2"><a href={d.link} target="_blank" rel="noopener noreferrer" className="link">Draft {d.number}</a>, {shortDate(d.sentAt)}{d.note && `. ${d.note}`}</li>)}</ul></section>}
        </div>
        <aside className="space-y-8">
          {lists.map(([title, list]) => <section key={title}><h2 className="h2 mb-3">{title}</h2>{rows(list)}</section>)}
          <section><h2 className="h2 mb-3">Payment</h2>{rows([["Paid", o.paid ? `${price(o.paid.paise)}, ${shortDate(o.paid.at)}${o.paid.method ? `, ${o.paid.method}` : ""}` : "Nothing yet"], ...(o.paid ? [["Razorpay", o.paid.id] as [string, string]] : []), ...o.refunds.map((r) => [`Refund, ${shortDate(r.at)}`, `${price(r.paise)}, ${refundWords[r.status]}. ${r.reason ?? ""}`] as [string, string])])}
            <div className="mt-3 flex flex-wrap gap-x-7">{owner && left > 0 && <button type="button" className="link min-h-11 text-small font-medium" onClick={() => { setProblem(""); setAsking("refund"); }}>Refund</button>}{owner && canMove(o.status, "CANCELLED") && <button type="button" className="link min-h-11 text-small font-medium" onClick={() => { setProblem(""); setAsking("cancel"); }}>Cancel this order</button>}</div></section>
        </aside>
      </div>
      <Modal open={asking === "cancel"} onClose={() => setAsking("")} title="Cancel this order?" back="Keep it" actions={<button type="submit" form="cancel" className="btn btn-primary" disabled={busy}>Cancel the order</button>}><form id="cancel" noValidate onSubmit={stop} className="grid gap-4"><p>This cannot be undone. Cancelling does not refund the money. {left > 0 && `${price(left)} is still with us, so make the refund as well if it is due.`}</p><TextArea label="Reason" name="reason" maxLength={500} hint="Kept in the record of this order." /><p role="alert" className="problem">{problem}</p></form></Modal>
      <Modal open={asking === "refund"} onClose={() => setAsking("")} title="Refund" actions={<button type="submit" form="refund" className="btn btn-primary" disabled={busy}>Make the refund</button>}><form id="refund" noValidate onSubmit={giveBack} className="grid gap-4"><TextField label="Amount in rupees" name="amount" inputMode="decimal" defaultValue={left / 100} hint={`Up to ${price(left)}.`} /><TextArea label="Reason" name="reason" maxLength={500} hint="Kept in the record of this order." /><TextField label="Six numbers from your authenticator app" name="code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" /><p role="alert" className="problem">{problem}</p></form></Modal>
      <Modal open={asking === "deliver"} onClose={() => setAsking("")} title="Deliver to the customer?" actions={<button type="submit" form="deliver" className="btn btn-primary" disabled={busy}>Deliver</button>}><Links order={o} problem={problem} onProblem={setProblem} onSend={(links) => void attempt(() => deliver(o.reference, links))} /></Modal>
    </>
  );
}

/** One link for each guest group of a website, or one for each file. */
function Links({ order: o, problem, onProblem, onSend }: { order: Order; problem: string; onProblem: (text: string) => void; onSend: (links: { label: string; url: string }[]) => void }) {
  const kind = productBySlug(o.productSlug)!.kind, groups = kind === "website" ? groupsIn(o.brief.functions) : [];
  const [links, setLinks] = useState(() => (groups.length ? groups : [{ website: "All guests", video: "Video", cards: "Cards", sign: "Signs" }[kind]]).map((label) => ({ label, url: "" })));
  const set = (i: number, part: Partial<(typeof links)[number]>) => setLinks(links.map((l, n) => (n === i ? { ...l, ...part } : l)));
  const send = (e: FormEvent) => { e.preventDefault(); const clean = links.map((l) => ({ label: l.label.trim(), url: l.url.trim() })); if (clean.some((l) => !l.label || !isLink(l.url))) { onProblem("Every line needs a name and a link that starts with https://"); return; } onSend(clean); };
  return (
    <form id="deliver" noValidate onSubmit={send} className="grid gap-4"><p>The customer gets an email and finds these links on the order page. Open each one once before you go on.{groups.length > 0 && " Every group needs its own link."}</p>
      {links.map((l, i) => <fieldset key={i} className="grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_2fr]"><legend className="sr-only">Link {i + 1}</legend><TextField label="Name" value={l.label} maxLength={60} onChange={(e) => set(i, { label: e.target.value })} /><TextField label={`Link for ${l.label || `line ${i + 1}`}`} type="url" inputMode="url" placeholder="https://" value={l.url} onChange={(e) => set(i, { url: e.target.value })} />{links.length > 1 && !groups.includes(l.label) && <button type="button" className="link min-h-11 justify-self-start text-small" onClick={() => setLinks(links.filter((_, n) => n !== i))}>Remove this line</button>}</fieldset>)}
      <button type="button" className="link min-h-11 justify-self-start text-small font-medium" onClick={() => setLinks([...links, { label: "", url: "" }])}>Add a line</button><p role="alert" className="problem">{problem}</p>
    </form>
  );
}
