"use client";
import { useState } from "react";
import { hosts, tones, write, type HostKey, type ToneKey } from "@/content/wording";
import { NameFields } from "@/features/designs/name-fields";
import { useNames } from "@/lib/api";
import { longDate } from "@/lib/dates";
import { whatsappLink } from "@/components/share-link";

const occasions = ["Wedding", "Haldi", "Mehndi", "Sangeet", "Reception"];
const clockWords = (t: string) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? `.${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`; };
export function WordingHelper() {
  const [a, b] = useNames();
  const [host, setHost] = useState<HostKey>("both"), [tone, setTone] = useState<ToneKey>("formal"), [occasion, setOccasion] = useState(occasions[0]);
  const [names, setHosts] = useState(""), [date, setDate] = useState(""), [time, setTime] = useState(""), [place, setPlace] = useState("");
  const [state, setState] = useState("");
  const text = write(host, tone, { one: a.trim() || "Ananya", two: b.trim() || "Rohan", hosts: names.trim(), function: occasion, date: date ? longDate(date) : "Friday, 12 February 2027", time: clockWords(time) || (date ? "" : "8 pm"), place: place.trim() || (date ? "" : "The lake terrace, Lucknow") });
  const copy = async () => { try { await navigator.clipboard.writeText(text); setState("Copied."); } catch { setState("Your browser did not allow copying. Select the words and copy them by hand."); } };
  const choice = <K extends string>(name: string, legend: string, items: readonly { key: K; label: string }[], value: K, set: (k: K) => void, cols: string) => (
    <fieldset><legend className="text-small font-medium">{legend}</legend><div className={`mt-3 grid gap-3 ${cols}`}>{items.map((i) => <label key={i.key} className={`flex min-h-14 items-center border bg-white px-6 py-2 ${value === i.key ? "picked font-medium" : "border-line hover:border-gold"}`}><input type="radio" name={name} className="sr-only" checked={value === i.key} onChange={() => { set(i.key); setState(""); }} />{i.label}</label>)}</div></fieldset>
  );
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
      <div className="space-y-9">
        {choice("function", "Which function?", occasions.map((o) => ({ key: o, label: o })), occasion, setOccasion, "grid-cols-2 sm:grid-cols-3")}
        {choice("host", "Who is inviting?", hosts, host, setHost, "sm:grid-cols-2")}
        {choice("tone", "How should it sound?", tones, tone, setTone, "sm:grid-cols-3")}
        <NameFields />
        {host !== "couple" && <label className="field block"><span>Names of the hosts, if you want them</span><input className="input" value={names} maxLength={120} placeholder="Sunita and Rajesh Mehra" onChange={(e) => setHosts(e.target.value)} /></label>}
        <div className="grid gap-4 sm:grid-cols-2"><label className="field"><span>Date</span><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></label><label className="field"><span>Time</span><input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} /></label></div>
        <label className="field block"><span>Place</span><input className="input" value={place} maxLength={120} onChange={(e) => setPlace(e.target.value)} /></label>
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-gold bg-white px-7 py-14 text-center sm:px-12"><h2 className="sr-only">Your words</h2><p aria-live="polite" className="lead whitespace-pre-line !text-ink">{text}</p></div>
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3"><button type="button" className="btn btn-primary" onClick={copy}>Copy the words</button><button type="button" className="link min-h-11 font-medium" onClick={() => window.open(whatsappLink(text), "_blank", "noopener")}>Send on WhatsApp</button></div>
        <p role="status" className="hint">{state || "Until you fill in a line, it shows a sample. Nothing you type is sent to us."}</p>
      </div>
    </div>
  );
}
