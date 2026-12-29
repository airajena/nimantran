"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/field";
import { site } from "@/content/site";

/** Always gives the same answer, so nobody can find out who has ordered. */
export function AskLink() {
  const [email, setEmail] = useState(""), [problem, setProblem] = useState(""), [sent, setSent] = useState(false);
  const send = (e: FormEvent) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setProblem("Check the email address. It should look like name@example.com."); return; } setProblem(""); setSent(true); };
  if (sent) return (
    <div role="status"><h1 className="h1">Look in <em>your email</em></h1><p className="lead mt-5">If there is an order for that address, we have sent a link to it. The link works for 30 minutes.</p><p className="mt-4 text-ink-soft">Nothing after five minutes? Look in the spam folder, or use the address you ordered with.</p>
      <p className="mt-6"><button type="button" className="link min-h-11 font-medium" onClick={() => setSent(false)}>Use another address</button></p>
      {!site.termsConfirmed && <p className="mt-6 border-l-4 border-gold bg-white px-5 py-4 text-small">Preview: no email is sent. <Link href="/order/open" className="link">Open the page the email would lead to</Link></p>}</div>
  );
  return (
    <form noValidate onSubmit={send}><h1 className="h1">Find <em>your order</em></h1><p className="lead mt-5">Write the email you ordered with. We send you a link, so there is no password to remember.</p>
      <TextField className="mt-8" label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={problem || undefined} /><button type="submit" className="btn btn-primary mt-6 w-full sm:w-auto">Send me the link</button></form>
  );
}
