"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Doors } from "@/components/doors";
import { guests, type GuestKind } from "@/content/guests";
import { images } from "@/content/images";
import type { Design } from "@/lib/api/types";
import { Chapter, Cover } from "./chapters";

/** A sample of what guests receive. It always shows the sample couple, so a forwarded link reveals nothing. */
export function Demo(props: { design: Design }) { return <Suspense fallback={<Invitation {...props} />}><FromAddress {...props} /></Suspense>; }
function FromAddress(props: { design: Design }) { const search = useSearchParams(); return <Invitation {...props} asked={search.get("guest")} tint={search.get("colour")} />; }

const inside = ["invite", "story", "functions", "venue", "wear", "stay", "photos", "reply", "farewell"] as const;
function Invitation({ design, asked, tint }: { design: Design; asked?: string | null; tint?: string | null }) {
  const [guest, setGuest] = useState<GuestKind>(guests.find((g) => g.kind === asked)?.kind ?? "family");
  const [open, setOpen] = useState(false);
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) first.current?.focus({ preventScroll: true }); }, [open]);
  const [one, two] = design.names;
  const colour = design.colours?.others.find((c) => c.slug === tint)?.slug;
  const props = { design, colour, couple: design.names, guest, live: true, sizes: "(min-width: 28rem) 28rem, 100vw" };
  return (
    <div className="relative isolate min-h-dvh bg-wine-deep">
      <Image src={images.band.file} alt="" fill sizes="100vw" className="-z-10 hidden object-cover sm:block" />
      <main id="main" data-design={design.slug} data-colour={colour} className="inv relative mx-auto max-w-[28rem] overflow-hidden shadow-float">
        <section className="relative overflow-hidden" style={{ perspective: "1200px" }}>
          <div ref={first} tabIndex={-1} className="outline-none">
            <h1 className="sr-only">The wedding of {one} and {two}. A sample invitation.</h1>
            <div aria-hidden="true"><Cover {...props} /></div>
          </div>
          <Doors open={open} sizes="(min-width: 28rem) 28rem, 100vw" />
          {!open && <button type="button" className="absolute inset-0 flex justify-center" onClick={() => setOpen(true)}><span className="btn btn-light absolute top-[min(72svh,80%)]">Tap to open</span></button>}
        </section>
        {open && (
          <div className="motion-safe:animate-[appear_900ms_ease-out]">
            {inside.map((name) => <Chapter key={name} name={name} {...props} />)}
            <section className="on-dark bg-wine px-7 pb-16 pt-12 text-center font-sans font-normal text-ivory">
              <p className="label !text-gold-pale">Sample invitation</p>
              <fieldset className="mt-6">
                <legend className="mx-auto font-serif text-h2">Look at it as a guest</legend>
                <div className="mt-5 grid grid-cols-3 gap-2">{guests.map((g) => <label key={g.kind} className={`flex min-h-12 items-center justify-center border text-small ${guest === g.kind ? "border-ivory bg-ivory font-medium text-wine" : "border-gold"} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ivory`}><input type="radio" name="guest" className="sr-only" checked={guest === g.kind} onChange={() => setGuest(g.kind)} />{g.label}</label>)}</div>
                <p role="status" className="mt-3 text-small text-gold-pale">{guests.find((g) => g.kind === guest)!.sees}</p>
              </fieldset>
              <Link href={`/designs/${design.slug}${colour ? `?colour=${colour}` : ""}`} className="btn btn-light mt-9 w-full">Put your names on this</Link>
              <p className="mt-5 text-small text-gold-pale">The couple, the story and the places here are made up. This sample shows the look with pictures. The finished invitation is made for you in 3D.</p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
