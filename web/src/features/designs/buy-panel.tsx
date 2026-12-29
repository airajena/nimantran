"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Design, Product } from "@/lib/api/types";
import { checkDelivery, isoDay, longDate, shortDate } from "@/lib/dates";
import { price } from "@/lib/money";
import { PickButton } from "../shortlist/pick-button";

const never = () => () => {};
/** Today's date in India, known only in the browser so a cached page never shows an old one. */
export const useToday = () => useSyncExternalStore(never, () => isoDay(new Date()), () => "");

export function DeliveryNote({ product, eventDate }: { product: Product; eventDate: string }) {
  const today = useToday();
  if (!today || !eventDate) return null;
  const { result, draftOn } = checkDelivery(today, eventDate, product.draftWorkingDays);
  const text = {
    past: "This date has already passed. Please check it.",
    late: `The first draft would be ready on ${shortDate(draftOn)}, which is too close to your date. Write to us before you order.`,
    tight: `First draft by ${shortDate(draftOn)}, if you send the details today. That leaves little time for changes, so check the draft quickly.`,
    fine: `First draft by ${shortDate(draftOn)}, if you send the details today. There is time for all ${product.changeRounds} rounds of changes.`,
  }[result];
  return <p role="status" className={result === "past" || result === "late" ? "problem" : "mt-2 text-small font-medium text-success"}>{text}{result === "late" && <> <Link href="/contact" className="link">Contact us</Link></>}</p>;
}

export function BuyPanel({ design, product, products, onProduct }: { design: Design; product: Product; products: Product[]; onProduct: (slug: string) => void }) {
  const router = useRouter();
  const today = useToday();
  const [date, setDate] = useState("");
  const [asked, setAsked] = useState(false);
  const main = useRef<HTMLButtonElement>(null), field = useRef<HTMLInputElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    if (!main.current) return;
    const seen = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0)); seen.observe(main.current); return () => seen.disconnect();
  }, []);
  const check = date && today ? checkDelivery(today, date, product.draftWorkingDays).result : "";
  const blocked = check === "past" || check === "late";
  const order = () => {
    if (!date || blocked) { setAsked(true); field.current?.focus(); field.current?.scrollIntoView({ block: "center" }); return; }
    router.push(`/checkout?design=${design.slug}&as=${product.slug}&date=${date}`);
  };
  return (
    <div>
      <fieldset>
        <legend className="text-small font-medium">What would you like it as?</legend>
        <div className="mt-3 grid gap-3">
          {products.map((p) => (
            <label key={p.slug} className={`flex items-center justify-between gap-4 border bg-white px-5 py-3.5 ${p.slug === product.slug ? "picked" : "border-line hover:border-gold"}`}>
              <input type="radio" name="product" className="sr-only" checked={p.slug === product.slug} onChange={() => onProduct(p.slug)} />
              <span><span className="block font-medium">{p.name}</span><span className="block text-small text-ink-soft">Draft in {p.draftWorkingDays} working days, {p.changeRounds} change rounds</span></span>
              <span className="text-right"><span className="block font-medium tabular-nums">{price(p.pricePaise)}</span>{p.slug === product.slug && <span className="block text-small font-medium text-wine">Selected</span>}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field mt-6 block"><span>Date of the wedding</span><input ref={field} type="date" className="input" min={today || undefined} value={date} aria-invalid={asked && !date} aria-describedby="date-note" onChange={(e) => { setDate(e.target.value); router.prefetch("/checkout"); }} /></label>
      <div id="date-note">{date ? <DeliveryNote product={product} eventDate={date} /> : <p className={asked ? "problem" : "hint"}>{asked ? "Choose the date, so we can check that there is time." : "We check that there is time, before you pay."}</p>}</div>
      <button ref={main} type="button" className="btn btn-primary mt-6 w-full" onClick={order}>Order for {price(product.pricePaise)}</button>
      <p className="mt-3 text-center text-small text-ink-soft">Tax included. Nothing is added later.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-x-8"><PickButton slug={design.slug} name={design.name} /></div>
      <div className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ivory px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-200 lg:hidden ${bar ? "" : "invisible translate-y-full"}`}>
        <div className="flex items-center justify-between gap-4"><p className="text-small"><span className="block font-medium">{price(product.pricePaise)}</span>{date ? longDate(date) : product.short}</p><button type="button" className="btn btn-primary px-8" onClick={order}>Order</button></div>
      </div>
    </div>
  );
}
