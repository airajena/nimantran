"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { groupsIn } from "@/lib/guest-groups";
import { OrderScene } from "@/features/designs/colours";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { problemText } from "@/lib/api/http";
import { approveDraft, saveChanges, sendRound } from "@/lib/api/orders";
import type { ChangeRound, Order } from "@/lib/api/types";
import { coupleOf } from "@/lib/brief";
import { longDate, shortDate } from "@/lib/dates";
import { roundsLeft } from "@/lib/order-rules";
import { WithOrder } from "./with-order";

const areas = ["Names", "Date or time", "Venue", "Words", "Photos", "Music", "Colours", "Something else"];
export function DraftPage() {
  return <WithOrder>{(o) => o.drafts.length ? <Review order={o} /> : <div className="page max-w-3xl py-24"><h1 className="h1">Your draft is <em>not ready yet</em></h1><p className="lead mt-5">We email you as soon as it is.</p><Link href="/order/status" className="btn btn-primary mt-8">Go to your order</Link></div>}</WithOrder>;
}
function Review({ order: o }: { order: Order }) {
  const router = useRouter();
  const design = designBySlug(o.designSlug)!, product = productBySlug(o.productSlug)!, draft = o.drafts.at(-1)!;
  const left = roundsLeft(o), canAct = o.status === "DRAFT_READY";
  const [changes, setChanges] = useState(o.openChanges), [busy, setBusy] = useState(false);
  const [area, setArea] = useState(areas[0]), [wish, setWish] = useState(""), [note, setNote] = useState("");
  const [asking, setAsking] = useState<"" | "send" | "approve">(""), [checked, setChecked] = useState<string[]>([]);
  const couple = coupleOf(o.brief);
  /** The list is kept on the server, so the family can go on with it from another phone. */
  const keep = async (next: ChangeRound["changes"]) => { setBusy(true); try { await saveChanges(next); setChanges(next); setNote(""); return true; } catch (e) { setNote(problemText(e)); return false; } finally { setBusy(false); } };
  const finish = async (work: () => Promise<void>) => { setBusy(true); try { await work(); router.push("/order/status"); } catch (e) { setAsking(""); setNote(problemText(e)); setBusy(false); } };
  const add = async () => { if (!wish.trim()) { setNote("Write what should be different."); return; } if (await keep([...changes, { area, wish: wish.trim() }])) setWish(""); };
  const openSend = () => { if (wish.trim()) { setNote("Add this change to the list first, or clear the box."); return; } if (!changes.length) { setNote("Add at least one change to the list."); return; } setAsking("send"); };
  const groups = groupsIn(o.brief.functions);
  const checks = [
    { id: "names", label: "The names are spelt correctly", value: couple.join(" and ") },
    { id: "dates", label: "The dates and times are correct", value: o.brief.functions.map((f) => `${f.name}: ${f.date ? longDate(f.date) : "no date given"}${f.time ? `, ${f.time}` : ""}`).join("\n") },
    { id: "venues", label: "The venues are correct", value: o.brief.functions.map((f) => `${f.name}: ${f.venue || "no venue given"}`).join("\n") },
    ...(groups.length ? [{ id: "guests", label: "Each group sees the right functions", value: groups.map((g) => `${g}: ${o.brief.functions.filter((f) => !f.guestGroups?.length || f.guestGroups.includes(g)).map((f) => f.name).join(", ")}`).join("\n") }] : []),
  ];
  return (
    <div className="page grid gap-12 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-16">
      <div className="lg:sticky lg:top-10 lg:self-start">
        <OrderScene order={o} scene={product.scene} design={design} couple={couple} alt={`Draft ${draft.number} of your ${product.name.toLowerCase()}`} sizes="(min-width: 64rem) 48vw, 100vw" priority />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6"><p className="text-small text-ink-soft">Draft {draft.number}, sent {shortDate(draft.sentAt)}. The picture shows the design. The draft itself opens from the button.</p><a href={draft.link} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-3">Open draft {draft.number}</a></div>
      </div>
      <div>
        <h1 className="h1">{canAct ? <>Your draft is <em>ready to check</em></> : <>Draft {draft.number}</>}</h1>
        {draft.note && <p className="lead mt-4">{draft.note}</p>}
        {canAct ? (
          <>
            <p className="mt-4 text-ink-soft">Look at it with the family, on more than one phone. Then do one of these two things.</p>
            <section className="mt-9 border border-line bg-white p-6 sm:p-8">
              <h2 className="h2">Ask for changes</h2>
              <p className="mt-2 text-ink-soft" role="status">{left === 0 ? "You have used all the change rounds in the price. If something is wrong, write to us before you approve." : `Put everything in one list and send it together. You have ${left} of ${o.changeRounds} rounds left.`}</p>
              {left > 0 ? <>
                {changes.length > 0 && <ol className="mt-5 divide-y divide-line border-y border-line">{changes.map((c, i) => <li key={i} className="flex items-start justify-between gap-4 py-3"><p><span className="font-medium">{c.area}.</span> {c.wish}</p><button type="button" className="link min-h-11 shrink-0 text-small" aria-label={`Remove change ${i + 1}`} disabled={busy} onClick={() => void keep(changes.filter((_, n) => n !== i))}>Remove</button></li>)}</ol>}
                <div className="mt-6 grid gap-4">
                  <label className="field"><span>What is it about?</span><select className="input" value={area} onChange={(e) => setArea(e.target.value)}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
                  <label className="field"><span>What should be different?</span><textarea className="input" maxLength={600} value={wish} aria-invalid={!!note} aria-describedby="wish-note" onChange={(e) => { setWish(e.target.value); setNote(""); }} /></label>
                </div>
                <p id="wish-note" role="alert" className="problem">{note}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-3"><button type="button" className="link min-h-11 font-medium" disabled={busy} onClick={() => void add()}>Add to the list</button><button type="button" className="btn btn-outline" onClick={openSend}>{changes.length ? `Send ${changes.length} ${changes.length === 1 ? "change" : "changes"}` : "Send the list"}</button></div>
              </> : <Link href="/contact" className="link mt-4 inline-flex min-h-11 items-center font-medium">Contact us</Link>}
            </section>
            <section className="mt-6 bg-blush p-6 sm:p-8"><h2 className="h2">Or approve it</h2><p className="mt-2">When everything is right, approve the draft and we make the final files.</p><button type="button" className="btn btn-primary mt-5" onClick={() => setAsking("approve")}>Approve this design</button></section>
          </>
        ) : <p className="lead mt-4">{o.status === "CHANGES_REQUESTED" || o.status === "IN_DESIGN" ? "We have your list and are working on the next draft." : "You approved this draft."}</p>}
        {o.rounds.length > 0 && <section className="mt-10"><h2 className="h2">Changes you sent</h2>{o.rounds.map((r, n) => <div key={n} className="mt-4 border-t border-line pt-4"><h3 className="font-sans text-small font-medium text-ink-soft">Round {n + 1}, {shortDate(r.sentAt)}</h3><ul className="mt-2 space-y-1">{r.changes.map((c, i) => <li key={i}><span className="font-medium">{c.area}.</span> {c.wish}</li>)}</ul></div>)}</section>}
        <p className="mt-10"><Link href="/order/status" className="link inline-flex min-h-11 items-center">Back to your order</Link></p>
      </div>
      <Modal open={asking === "send"} onClose={() => setAsking("")} title={`Send ${changes.length} ${changes.length === 1 ? "change" : "changes"}?`} actions={<button type="button" className="btn btn-primary" disabled={busy} onClick={() => void finish(() => sendRound(draft.number, changes))}>Send the list</button>}>
        <p>This uses one round. After it you have {left - 1} left. Is everything from the family on the list?</p>
      </Modal>
      <Modal open={asking === "approve"} onClose={() => { setAsking(""); setChecked([]); }} title="Check these things first" actions={<button type="button" className="btn btn-primary" disabled={busy || checked.length < checks.length} onClick={() => void finish(() => approveDraft(draft.number))}>Approve this design</button>}>
        <p>After this we make the final files. Changes later may cost extra.</p>
        <div className="mt-5 grid gap-3">{checks.map((c) => <label key={c.id} className="flex gap-4 border border-line bg-white p-4"><input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-wine" checked={checked.includes(c.id)} onChange={() => setChecked(checked.includes(c.id) ? checked.filter((x) => x !== c.id) : [...checked, c.id])} /><span><span className="font-medium">{c.label}</span><span className="block whitespace-pre-line text-ink-soft">{c.value}</span></span></label>)}</div>
        {changes.length > 0 && <p className="problem">You still have {changes.length} unsent {changes.length === 1 ? "change" : "changes"}. Approving leaves {changes.length === 1 ? "it" : "them"} out.</p>}
      </Modal>
    </div>
  );
}
