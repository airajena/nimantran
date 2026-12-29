"use client";
import Link from "next/link";
import { useState } from "react";
import { products } from "@/content/products";
import { planSending, stillPossible, type Travel } from "@/lib/calendar";
import { longDate } from "@/lib/dates";
import { useToday } from "@/lib/today";

const travels: { key: Travel; label: string; text: string }[] = [{ key: "near", label: "Mostly the same city", text: "Few people need tickets" }, { key: "india", label: "From all over India", text: "Trains and hotels to book" }, { key: "abroad", label: "Many from abroad", text: "Flights, leave and visas" }];
const website = products[0];
export function SendingCalendar() {
  const today = useToday();
  const [date, setDate] = useState(""), [travel, setTravel] = useState<Travel>("india");
  const ready = !!today && date > today;
  const steps = ready ? planSending(date, travel, today, website.draftWorkingDays) : [];
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
      <div className="space-y-8 lg:sticky lg:top-28 lg:self-start">
        <label className="field block"><span>Date of the wedding</span><input type="date" className="input" min={today || undefined} value={date} onChange={(e) => setDate(e.target.value)} />{date && today && date <= today && <span className="problem block">This date has already passed. Please check it.</span>}</label>
        <fieldset><legend className="text-small font-medium">Where are your guests coming from?</legend><div className="mt-3 grid gap-3">{travels.map((t) => <label key={t.key} className={`block border bg-white px-6 py-3.5 ${travel === t.key ? "picked" : "border-line hover:border-gold"}`}><input type="radio" name="travel" className="sr-only" checked={travel === t.key} onChange={() => setTravel(t.key)} /><span className="block font-medium">{t.label}</span><span className="block text-small text-ink-soft">{t.text}</span></label>)}</div></fieldset>
      </div>
      <div aria-live="polite">
        {!ready ? <div className="border border-line bg-ivory-deep px-8 py-20 text-center"><p className="h2">Choose the date to see your calendar.</p><p className="mt-3 text-ink-soft">It is counted back from the wedding day. Nothing you type is sent to us.</p></div> : (
          <>
            {!stillPossible(date, today, website.draftWorkingDays) && <p className="mb-6 border-l-4 border-error bg-white px-5 py-4">This is too close for a made-to-order website. <Link href="/contact" className="link">Write to us</Link> before you order, and we will tell you what is possible.</p>}
            <ol className="border-t border-gold">{steps.map((s) => (
              <li key={s.key} className={`grid gap-x-10 gap-y-1 border-b border-gold/50 py-6 sm:grid-cols-[13rem_1fr] ${s.state === "past" ? "text-ink-soft" : ""}`}>
                <p className="font-medium">{longDate(s.on)}{s.state === "now" && <span className="mt-1 block text-small text-wine">Your next step</span>}{s.state === "past" && <span className="mt-1 block text-small font-normal">Already passed. Do it now.</span>}</p>
                <div><h2 className="h2">{s.title}</h2><p className="mt-1 text-ink-soft">{s.text}</p>{s.key === "date" && <p className="mt-2"><Link href="/save-the-date" className="link">Make one now</Link></p>}{s.key === "order" && <p className="mt-2"><Link href="/wedding/invitation-websites" className="link">See the designs</Link></p>}</div>
              </li>))}</ol>
            <p className="hint">A guide, not a rule. Your family knows its people better than any calendar.</p>
          </>
        )}
      </div>
    </div>
  );
}
