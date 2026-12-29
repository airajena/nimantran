"use client";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/field";
import { problemText } from "@/lib/api/http";
import { askForLink } from "@/lib/api/orders";

/** Always gives the same answer, so nobody can find out who has ordered. */
export function AskLink() {
  const [email, setEmail] = useState(""), [problem, setProblem] = useState(""), [state, setState] = useState<"" | "sending" | "sent">("");
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setProblem("Check the email address. It should look like name@example.com."); return; }
    setProblem(""); setState("sending"); try { await askForLink(email.trim()); setState("sent"); } catch (e) { setState(""); setProblem(problemText(e)); }
  };
  if (state === "sent") return (
    <div role="status"><h1 className="h1">Look in <em>your email</em></h1><p className="lead mt-5">If there is an order for that address, we have sent a link to it. The link works once, for 15 minutes.</p><p className="mt-4 text-ink-soft">Nothing after five minutes? Look in the spam folder, or use the address you ordered with.</p>
      <p className="mt-6"><button type="button" className="link min-h-11 font-medium" onClick={() => setState("")}>Use another address</button></p></div>
  );
  return (
    <form noValidate onSubmit={send}><h1 className="h1">Find <em>your order</em></h1><p className="lead mt-5">Write the email you ordered with. We send you a link, so there is no password to remember.</p>
      <TextField className="mt-8" label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={problem || undefined} /><button type="submit" className="btn btn-primary mt-6 w-full sm:w-auto" disabled={state === "sending"}>Send me the link</button></form>
  );
}
