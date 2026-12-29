"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TextArea, TextField } from "@/components/field";
import { problemText } from "@/lib/api/http";
import { sendEnquiry } from "@/lib/api/enquiries";
import { enquiryProblems, type EnquiryFields } from "@/lib/enquiry";

type Key = keyof EnquiryFields;
const empty: EnquiryFields = { name: "", reach: "", eventDate: "", message: "" }, keys = Object.keys(empty) as Key[];
export function EnquiryForm({ kind }: { kind: "question" | "custom" }) {
  const [values, setValues] = useState(empty), [left, setLeft] = useState<Key[]>([]), [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false), [problem, setProblem] = useState("");
  const field = (key: Key) => ({ name: key, value: values[key], error: left.includes(key) ? enquiryProblems[key](values[key]) : undefined, onChange: (e: { target: { value: string } }) => setValues({ ...values, [key]: e.target.value }), onBlur: () => setLeft((l) => [...l, key]) });
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setLeft(keys);
    const wrong = keys.find((k) => enquiryProblems[k](values[k]));
    if (wrong) { e.currentTarget.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus(); return; }
    const trap = String(new FormData(e.currentTarget).get("website") ?? ""); setSending(true); setProblem("");
    try { await sendEnquiry(kind === "custom" ? "CUSTOM" : "CONTACT", values, trap); setSent(true); setValues(empty); setLeft([]); } catch (e) { setProblem(problemText(e)); }
    setSending(false);
  };
  if (sent) return <div role="status" className="picked bg-white px-8 py-10"><p className="h2">Thank you. We have your message.</p><p className="mt-3 text-ink-soft">A person reads every one and answers where you asked us to.</p><button type="button" className="link mt-4 min-h-11 font-medium" onClick={() => setSent(false)}>Write another</button></div>;
  return (
    <form noValidate onSubmit={submit} className="grid gap-6">
      <div hidden><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <TextField label="Your name" autoComplete="name" {...field("name")} />
      <TextField label="Email or WhatsApp number" autoComplete="email" hint="We answer there, and use it for nothing else." {...field("reach")} />
      {kind === "custom" && <TextField label="Date of the wedding, if you know it" type="date" {...field("eventDate")} />}
      <TextArea label={kind === "custom" ? "What would you like us to make?" : "Your message"} hint={kind === "custom" ? "Describe the cloth, painting or place. We will ask for photographs later." : undefined} {...field("message")} />
      <div role="alert">{problem && <p className="border-l-4 border-error bg-white px-5 py-4">Your message was not sent. It is still here. {problem}</p>}</div>
      <button type="submit" className="btn btn-primary justify-self-start max-sm:w-full" disabled={sending}>Send the message</button>
      <p className="text-small text-ink-soft">Read how we <Link href="/privacy" className="link">use your details</Link>.</p>
    </form>
  );
}
