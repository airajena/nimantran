"use client";
import { useState } from "react";
import { TextField } from "@/components/field";
import { problemText, useLoad } from "@/lib/api/http";
import { loadReviews, resolveReview } from "@/lib/api/studio";
import { shortDate } from "@/lib/dates";
import { price } from "@/lib/money";

const words: Record<string, string> = { PAID_TWICE: "Paid twice", WRONG_AMOUNT: "The amount is not the price of the order", ORDER_CLOSED: "The order had already closed", UNKNOWN_ORDER: "We know no order for it", UNKNOWN_REFUND: "A refund we did not make" };
export function Payments() {
  const { data, error, reload } = useLoad(loadReviews, 60_000);
  const [note, setNote] = useState<Record<string, string>>({}), [problem, setProblem] = useState<[string, string]>(["", ""]);
  if (error?.status === 403) return <><h1 className="h2">Payments</h1><p className="mt-4">Only the owner can see this page.</p></>;
  const done = async (id: string) => { if (!note[id]?.trim()) { setProblem([id, "Write what you did about it."]); return; } try { await resolveReview(id, note[id].trim()); setProblem(["", ""]); await reload(); } catch (e) { setProblem([id, problemText(e)]); } };
  return (
    <>
      <h1 className="h2">Payments to check by hand{data && ` (${data.length})`}</h1><p className="mt-2 max-w-2xl text-small text-ink-soft">A payment lands here when it does not match one of our orders. It is never accepted by itself. The payment of a normal order is on the page of that order.</p>
      {error && <p role="alert" className="mt-5">{error.message}</p>}
      {data?.length === 0 && <p className="mt-6 bg-blush p-5 sm:p-6">Nothing to check.</p>}
      <ul className="mt-6 grid gap-4">{data?.map((r) => (
        <li key={r.id} className="border border-line bg-white p-5"><p className="font-medium">{words[r.problem] ?? r.problem}. {price(r.amountPaise)}, {shortDate(r.noticedAt)}</p><p className="mt-1 break-all text-small text-ink-soft">Razorpay payment {r.razorpayPaymentId ?? "unknown"}, order {r.razorpayOrderId ?? "unknown"}</p>
          <div className="mt-3 flex flex-wrap items-start gap-4"><div className="min-w-64 flex-1"><TextField label="What did you do about it?" value={note[r.id] ?? ""} maxLength={500} onChange={(e) => setNote({ ...note, [r.id]: e.target.value })} error={problem[0] === r.id ? problem[1] : undefined} /></div><button type="button" className="btn btn-outline mt-7" onClick={() => void done(r.id)}>Mark as settled</button></div></li>
      ))}</ul>
    </>
  );
}
