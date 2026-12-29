"use client";
import { useState } from "react";
import { problemText, useLoad } from "@/lib/api/http";
import { loadMessages, markAnswered } from "@/lib/api/studio";
import { longDate, shortDate } from "@/lib/dates";

export function Messages() {
  const { data, error, reload } = useLoad(loadMessages, 60_000), [problem, setProblem] = useState("");
  const done = async (id: string) => { try { setProblem(""); await markAnswered(id); await reload(); } catch (e) { setProblem(problemText(e)); } };
  return (
    <>
      <h1 className="h2">Messages{data && ` (${data.length})`}</h1><p className="mt-2 text-small text-ink-soft">From the contact page and the custom design page. The oldest is first.</p>
      <p role="alert" className="problem">{problem || error?.message}</p>
      {data?.length === 0 && <p className="mt-6 bg-blush p-5 sm:p-6">Every message has an answer.</p>}
      <ul className="mt-6 grid gap-4">{data?.map((m) => (
        <li key={m.id} className="border border-line bg-white p-5"><div className="flex flex-wrap items-baseline justify-between gap-x-6"><h2 className="font-sans font-medium">{m.name}{m.kind === "CUSTOM" && ", asking for a design of their own"}</h2><p className="text-small text-ink-soft">{shortDate(m.receivedAt)}</p></div>
          <p className="mt-1 text-small">Answer at <span className="font-medium">{m.email ?? m.whatsapp}</span>{m.eventDate && `. Wedding on ${longDate(m.eventDate)}`}</p><p className="mt-3 whitespace-pre-line break-words">{m.message}</p>
          <button type="button" className="link mt-2 min-h-11 text-small font-medium" aria-label={`Mark the message from ${m.name} as answered`} onClick={() => void done(m.id)}>Mark as answered</button></li>
      ))}</ul>
    </>
  );
}
