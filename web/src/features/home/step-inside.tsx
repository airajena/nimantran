"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Doors } from "@/components/doors";
import { PhoneFrame } from "@/components/phone-frame";
import { useCouple, zoneOf } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { guests, sampleFunctions, type GuestKind } from "@/content/guests";
import { faceFile } from "@/content/images";
import { fitNames } from "@/lib/names";

export function StepInside() {
  const [open, setOpen] = useState(false);
  const [guest, setGuest] = useState<GuestKind>("family");
  const design = designBySlug("bagicha")!;
  const couple = useCouple(design);
  const zone = zoneOf("bagicha", "phone");
  const { size } = fitNames(couple, zone.w * 0.94, 38, 12.5);
  return (
    <section className="section bg-ivory-deep">
      <div className="page grid items-center gap-14 lg:grid-cols-[1fr_22rem_1fr] lg:gap-16">
        <div className="lg:col-start-1">
          <h2 className="h1">Not an envelope. <em>A palace door.</em></h2>
          <p className="lead mt-6 max-w-md">Tap the doors. Your guests do the same on their own phone, and walk into your wedding.</p>
          <Link href="/demo/bagicha" className="btn btn-outline mt-9">Open the full demo</Link>
        </div>
        <PhoneFrame className="mx-auto w-[min(20rem,82vw)] lg:row-span-1 lg:w-full">
          <div className="absolute inset-0" style={{ perspective: "1100px" }}>
            <Image src={faceFile("bagicha", "phone")} alt="" fill sizes="340px" className="object-cover" />
            <div aria-live="polite" className="absolute flex flex-col items-center justify-center text-center font-invitation" style={{ left: `${zone.x}%`, top: `${zone.y - 6}%`, width: `${zone.w}%`, height: `${zone.h + 8}%`, color: zone.ink }}>
              <p className="greeting" lang="hi" style={{ fontSize: "7.4cqw", color: zone.accent }}>{design.greeting}</p>
              <p className="font-medium" style={{ fontSize: `${size}cqw`, lineHeight: 1.05 }}>{couple[0]} <em style={{ fontSize: "0.6em", color: zone.accent }}>and</em><br />{couple[1]}</p>
              <ul className="mt-[4cqw] w-full" style={{ fontSize: "4.1cqw", lineHeight: 1.35 }}>
                {sampleFunctions.filter((f) => f.for.includes(guest)).map((f) => <li key={f.name} className="border-t border-gold py-[1.7cqw] font-medium motion-safe:animate-[appear_300ms_ease-out]"><span className="font-semibold">{f.name}</span>, {f.time}<br />{f.place}</li>)}
              </ul>
            </div>
            <Doors open={open} sizes="340px" />
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="absolute inset-0 flex items-end justify-center pb-[9%]">
              <span className="rounded-edge bg-ivory px-5 py-2.5 text-small font-medium text-wine">{open ? "Close the doors" : "Tap to open"}</span>
            </button>
          </div>
        </PhoneFrame>
        <fieldset className="lg:pl-2">
          <legend className="h2">Who is at the door?</legend>
          <p className="mt-3 text-ink-soft">Each group gets its own link, and sees only the functions they are invited to.</p>
          <div className="mt-6 grid gap-3">
            {guests.map((g) => (
              <label key={g.kind} className={`flex min-h-16 items-center justify-between gap-4 border bg-ivory px-6 py-3 ${guest === g.kind ? "picked" : "border-line"}`}>
                <input type="radio" name="guest" className="sr-only" checked={guest === g.kind} onChange={() => { setGuest(g.kind); setOpen(true); }} />
                <span><span className="block font-medium">{g.label}</span><span className="block text-small text-ink-soft">{g.sees}</span></span>
                {guest === g.kind && <span className="text-small font-medium text-wine">Selected</span>}
              </label>
            ))}
          </div>
          <p className="hint">Separate guest links are [OWNER TO CONFIRM].</p>
        </fieldset>
      </div>
    </section>
  );
}
