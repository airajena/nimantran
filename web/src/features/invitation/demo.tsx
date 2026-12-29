"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Doors } from "@/components/doors";
import { FaceText } from "@/components/scene";
import { guests, sampleFunctions, type GuestKind } from "@/content/guests";
import { faceFile, images } from "@/content/images";
import type { Design } from "@/lib/api/types";

/** A sample of what guests receive. It always shows the sample couple, so a forwarded link reveals nothing. */
export function Demo(props: { design: Design }) { return <Suspense fallback={<Invitation {...props} />}><FromAddress {...props} /></Suspense>; }
function FromAddress(props: { design: Design }) { return <Invitation {...props} asked={useSearchParams().get("guest")} />; }

function Invitation({ design, asked }: { design: Design; asked?: string | null }) {
  const [guest, setGuest] = useState<GuestKind>(guests.find((g) => g.kind === asked)?.kind ?? "family");
  const [open, setOpen] = useState(false);
  const [way, setWay] = useState("");
  const [coming, setComing] = useState<"" | "yes" | "no">("");
  const [sent, setSent] = useState(false);
  const inside = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) inside.current?.focus({ preventScroll: true }); }, [open]);
  const [one, two] = design.names;
  const shown = sampleFunctions.filter((f) => f.for.includes(guest));
  const art = (y: string, className: string) => <div className={`relative overflow-hidden ${className}`}><Image src={faceFile(design.slug, "card")} alt="" fill sizes="(min-width: 28rem) 28rem, 100vw" className="object-cover" style={{ objectPosition: `50% ${y}` }} /></div>;
  return (
    <div className="relative isolate min-h-dvh bg-wine-deep">
      <Image src={images.band.file} alt="" fill sizes="100vw" className="-z-10 hidden object-cover sm:block" />
      <main id="main" className="relative mx-auto max-w-[28rem] overflow-hidden bg-ivory shadow-float">
        <section className="relative aspect-[1080/2340] w-full overflow-hidden" style={{ containerType: "size", perspective: "1200px" }}>
          <Image src={faceFile(design.slug, "phone")} alt="" fill preload sizes="(min-width: 28rem) 28rem, 100vw" className="object-cover" />
          <div ref={inside} tabIndex={-1} className="outline-none">
            <h1 className="sr-only">The wedding of {one} and {two}. A sample invitation.</h1>
            <div aria-hidden="true"><FaceText design={design} shape="phone" aspect={2340 / 1080} couple={design.names} /></div>
          </div>
          <Doors open={open} sizes="(min-width: 28rem) 28rem, 100vw" />
          {!open && <button type="button" className="absolute inset-0 flex justify-center" onClick={() => setOpen(true)}><span className="btn btn-light absolute top-[min(72svh,80%)]">Tap to open</span></button>}
        </section>

        {open && (
          <div className="motion-safe:animate-[appear_900ms_ease-out]">
            <div className="zari" />
            <section className="px-7 py-14 text-center">
              <p className="lead">With the blessings of our families, we invite you to celebrate with us.</p>
              <p className="mt-6 font-serif text-h2">12 February 2027<br />{design.city}</p>
            </section>

            <section aria-label="Functions" className="border-t border-line bg-ivory-deep px-5 pb-16 pt-12">
              <h2 className="h1 text-center">Your <em>functions</em></h2>
              <ol className="mt-9 space-y-6">
                {shown.map((f, i) => (
                  <li key={f.name} className="bg-white">
                    {art(`${[96, 6, 70, 30, 100][i % 5]}%`, "h-24")}
                    <div className="px-6 pb-4 pt-6 text-center">
                      <h3 className="h2">{f.name}</h3>
                      <p className="mt-2 font-medium">{f.day}, {f.time}</p><p>{f.place}</p><p className="mt-2 font-serif text-lead italic text-ink-soft">{f.note}</p>
                      <button type="button" className="link mt-1 min-h-11 text-small font-medium" onClick={() => setWay(way === f.name ? "" : f.name)}>Find the way</button>
                      <p role="status" className="text-small text-ink-soft">{way === f.name ? "In your invitation, this opens your venue in the phone’s own map." : ""}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="px-7 py-16">
              <h2 className="h1 text-center">Will you <em>come?</em></h2>
              {sent ? <p role="status" className="picked mt-8 bg-white px-6 py-6 text-center font-medium">{coming === "yes" ? "We will be so happy to see you." : "We will miss you. Thank you for telling us."}<span className="mt-1 block text-small font-normal text-ink-soft">This is a sample, so nothing was sent.</span></p> : (
                <form className="mt-8" onSubmit={(e) => { e.preventDefault(); if (coming) setSent(true); }}>
                  <fieldset><legend className="sr-only">Will you come?</legend><div className="grid grid-cols-2 gap-3">{([["yes", "Yes, gladly"], ["no", "Sorry, I can’t"]] as const).map(([v, l]) => <label key={v} className={`flex min-h-14 items-center justify-center border bg-white px-3 text-center ${coming === v ? "picked font-medium" : "border-field"}`}><input type="radio" name="coming" className="sr-only" checked={coming === v} onChange={() => setComing(v)} />{l}</label>)}</div></fieldset>
                  {coming === "yes" && <label className="field mt-5 block"><span>How many of you?</span><select className="input" defaultValue="2">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label>}
                  <button type="submit" className="btn btn-primary mt-5 w-full" disabled={!coming}>Send reply</button>
                </form>
              )}
            </section>

            {art("100%", "h-44")}
            <section className="on-dark bg-wine px-7 pb-16 pt-12 text-center text-ivory">
              <p className="label !text-gold-pale">Sample invitation</p>
              <fieldset className="mt-6">
                <legend className="mx-auto font-serif text-h2">Look at it as a guest</legend>
                <div className="mt-5 grid grid-cols-3 gap-2">{guests.map((g) => <label key={g.kind} className={`flex min-h-12 items-center justify-center border text-small ${guest === g.kind ? "border-ivory bg-ivory font-medium text-wine" : "border-gold"} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ivory`}><input type="radio" name="guest" className="sr-only" checked={guest === g.kind} onChange={() => setGuest(g.kind)} />{g.label}</label>)}</div>
                <p role="status" className="mt-3 text-small text-gold-pale">{guests.find((g) => g.kind === guest)!.sees}</p>
              </fieldset>
              <Link href={`/designs/${design.slug}`} className="btn btn-light mt-9 w-full">Put your names on this</Link>
              <p className="mt-5 text-small text-gold-pale">This sample shows the look with pictures. Live 3D and the lighter version for older phones are [OWNER TO CONFIRM].</p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
