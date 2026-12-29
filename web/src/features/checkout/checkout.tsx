"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { TextField } from "@/components/field";
import { Scene, useCouple } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { site } from "@/content/site";
import { usePayment } from "@/features/payment/use-payment";
import { ColourScene, colourName, knownColour } from "@/features/designs/colours";
import { DeliveryNote } from "@/features/designs/buy-panel";
import { useToday } from "@/lib/today";
import { ApiError, problemText } from "@/lib/api/http";
import { placeOrder, type NewOrder } from "@/lib/api/orders";
import type { Design, Product } from "@/lib/api/types";
import { cardDate, checkDelivery, isoDay } from "@/lib/dates";
import { price } from "@/lib/money";

const details = z.object({
  name: z.string().trim().min(2, "Write your name, so we know who to ask for.").max(80, "That is longer than we can store. Use up to 80 letters."),
  email: z.email("Check the email address. It should look like name@example.com."),
  whatsapp: z.string().trim().regex(/^\+?[\d\s-]{10,17}$/, "Write the full number, for example 98765 43210. Add the country code if it is outside India."),
  eventDate: z.iso.date("Choose the date of the wedding.").refine((d) => d > isoDay(new Date()), "This date has already passed. Please check it."),
  agreed: z.literal(true, "Tick this box to go on."),
});
type Details = z.input<typeof details>;

export function Checkout() {
  const search = useSearchParams();
  const design = designBySlug(search.get("design") ?? ""), product = productBySlug(search.get("as") ?? "");
  if (!design || !product) return (
    <div className="page py-24 text-center"><h1 className="h1">Choose a design <em>first</em></h1><p className="lead mx-auto mt-5 max-w-md">This page needs to know which design you want. Pick one, and the order button brings you back here.</p><Link href="/wedding/invitation-websites" className="btn btn-primary mt-8">See the designs</Link></div>
  );
  return <Form design={design} colour={knownColour(design, search.get("colour"))} product={product} date={/^\d{4}-\d{2}-\d{2}$/.test(search.get("date") ?? "") ? search.get("date")! : ""} />;
}

function Form({ design, colour, product, date }: { design: Design; colour?: string; product: Product; date: string }) {
  const router = useRouter(), today = useToday();
  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<Details>({ resolver: zodResolver(details), defaultValues: { name: "", email: "", whatsapp: "", eventDate: date }, mode: "onTouched" });
  const eventDate = useWatch({ control, name: "eventDate" });
  const [placing, setPlacing] = useState(false), [paise, setPaise] = useState(product.pricePaise);
  const attempt = useRef({ body: "", key: "" });
  const payment = usePayment(() => router.push("/checkout/done"));
  const amount = price(paise), couple = useCouple(design), busy = placing || payment.busy;

  const place = async ({ name, email, whatsapp, eventDate }: Details) => {
    if (busy) return;
    if (checkDelivery(isoDay(new Date()), eventDate, product.draftWorkingDays).result === "late") { setError("eventDate", { message: "This is too close for us to promise a draft in time. Contact us before you order." }, { shouldFocus: true }); return; }
    const order: NewOrder = { designSlug: design.slug, colour, productSlug: product.slug, name, email, whatsapp, eventDate, noticeVersion: site.noticeVersion }, body = JSON.stringify(order);
    if (attempt.current.body !== body) attempt.current = { body, key: crypto.randomUUID() };
    payment.setProblem(""); setPlacing(true);
    try {
      const placed = await placeOrder(order, attempt.current.key);
      if (placed.pricePaise !== paise) { setPaise(placed.pricePaise); payment.setProblem(`The price has changed to ${price(placed.pricePaise)}. Nothing was paid. Press the button again if you agree.`); return; }
      await payment.start({ name, email, whatsapp });
    } catch (e) {
      const fields = e instanceof ApiError ? e.fields.filter((f) => ["name", "email", "whatsapp", "eventDate"].includes(f.field)) : [];
      if (e instanceof ApiError && e.code.startsWith("EVENT_")) setError("eventDate", { message: e.message }, { shouldFocus: true });
      else if (fields.length) fields.forEach((f) => setError(f.field as "name", { message: f.message }, { shouldFocus: true }));
      else { if (e instanceof ApiError && e.code === "KEY_ALREADY_USED") attempt.current = { body: "", key: "" }; payment.setProblem(problemText(e)); }
    } finally { setPlacing(false); }
  };
  const rows = [...(design.colours ? [["Colour", colourName(design, colour)!]] : []), ["First draft", `${product.draftWorkingDays} working days after you send the details`], ["Changes", `${product.changeRounds} rounds included`], ["Tax", "Included"]];
  const summary = (
    <>
      {colour ? <ColourScene design={design} colour={colour} couple={couple} date={eventDate && eventDate > today ? cardDate(eventDate) : undefined} /> : <Scene name={`${product.scene}-${design.slug}`} design={design} date={eventDate && eventDate > today ? cardDate(eventDate) : undefined} alt={`${design.name} as a ${product.name.toLowerCase()}`} sizes="(min-width: 64rem) 30rem, 100vw" priority />}
      <div className="p-6"><p className="font-serif text-h2">{design.name}</p><p className="text-ink-soft">{product.name}</p>
        <dl className="mt-4 divide-y divide-line border-y border-line text-small">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-6 py-2.5"><dt className="text-ink-soft">{a}</dt><dd className="text-right">{b}</dd></div>)}</dl>
        <p className="mt-4 flex items-baseline justify-between"><span className="font-medium">Total</span><span className="font-serif text-h2">{amount}</span></p></div>
    </>
  );
  return (
    <div className="page grid gap-10 pb-24 pt-8 lg:grid-cols-[1.25fr_1fr] lg:gap-20 lg:pt-14">
      <div>
        <h1 className="h1">Your <em>order</em></h1>
        <details className="mt-6 border border-line bg-white lg:hidden"><summary className="flex min-h-14 items-center justify-between gap-4 px-5"><span><span className="font-medium">{design.name}</span>, {product.short.toLowerCase()}. See the summary</span><span className="font-medium">{amount}</span></summary>{summary}</details>
        <form noValidate onSubmit={(e) => void handleSubmit(place)(e)} className="mt-8 max-w-xl">
          <div className="grid gap-6">
            <TextField label="Your name" autoComplete="name" error={errors.name?.message} {...register("name")} />
            <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="The link to your order goes here." error={errors.email?.message} {...register("email")} />
            <TextField label="WhatsApp number" type="tel" inputMode="tel" autoComplete="tel" hint="Only for questions about this order." error={errors.whatsapp?.message} {...register("whatsapp")} />
            <div><TextField label="Date of the wedding" type="date" min={today || undefined} error={errors.eventDate?.message} {...register("eventDate")} />{!errors.eventDate && <DeliveryNote product={product} eventDate={eventDate} />}</div>
            <div>
              <label className="flex gap-4"><input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-wine" aria-invalid={!!errors.agreed} aria-describedby={errors.agreed ? "agreed-note" : undefined} {...register("agreed")} /><span>I agree to the <Link href="/terms" target="_blank" className="link">terms</Link> and <Link href="/refunds" target="_blank" className="link">refund rules</Link>, and have read how you <Link href="/privacy" target="_blank" className="link">use my details</Link>.</span></label>
              {errors.agreed && <p id="agreed-note" className="problem">{errors.agreed.message}</p>}
            </div>
          </div>
          <div role="alert">{payment.problem && <p className="mt-7 border-l-4 border-error bg-white px-5 py-4">{payment.problem}</p>}</div>
          <button type="submit" className="btn btn-primary mt-8 w-full" disabled={busy}>{payment.confirming ? "Checking your payment" : `Pay ${amount}`}</button>
          <p className="mt-3 text-center text-small text-ink-soft">You tell us about the wedding after you pay. Full refund before the first draft.</p>
        </form>
      </div>
      <aside aria-label="Order summary" className="hidden border border-line bg-white lg:sticky lg:top-10 lg:block lg:self-start">{summary}</aside>
      {payment.view}
    </div>
  );
}
