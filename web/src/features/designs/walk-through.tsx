"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import { useCouple } from "@/components/scene";
import { chapters } from "@/content/chapters";
import { images } from "@/content/images";
import { Chapter } from "@/features/invitation/chapters";
import type { Design } from "@/lib/api/types";
import { knownColour } from "./colours";

/** Every part of the invitation, side by side, with the visitor's names and chosen colour. */
export function WalkThrough(props: { design: Design }) { return <Suspense fallback={<Film {...props} />}><FromAddress {...props} /></Suspense>; }
function FromAddress(props: { design: Design }) { return <Film {...props} colour={knownColour(props.design, useSearchParams().get("colour"))} />; }

function Film({ design, colour }: { design: Design; colour?: string }) {
  const couple = useCouple(design);
  const row = useRef<HTMLOListElement>(null);
  const slide = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className="overflow-hidden border-t border-line bg-ivory-deep py-20 lg:py-28">
      <div className="page flex flex-wrap items-end justify-between gap-x-16 gap-y-7">
        <div className="max-w-2xl"><h2 className="h1">Walk <em>through it</em></h2><p className="lead mt-5">This is {design.name} as a guest sees it, from the closed doors to the last page. Leave out any part you do not need.</p></div>
        <div className="flex items-center gap-7"><button type="button" className="link hidden min-h-11 font-medium lg:block" onClick={() => slide(-1)}>Back</button><button type="button" className="link hidden min-h-11 font-medium lg:block" onClick={() => slide(1)}>Next pages</button><Link href={`/demo/${design.slug}${colour ? `?colour=${colour}` : ""}`} className="btn btn-outline">Open the live demo</Link></div>
      </div>
      <ol ref={row} tabIndex={0} aria-label="Pages of the invitation" className="mt-12 flex snap-x snap-proximity gap-7 overflow-x-auto px-[max(var(--gutter),(100vw-var(--page))/2)] pb-10 lg:gap-9" style={{ scrollPaddingInline: "max(var(--gutter), (100vw - var(--page)) / 2)" }}>
        {chapters.map((c) => (
          <li key={c.key} className="w-[min(16.5rem,72vw)] shrink-0 snap-start">
            <div aria-hidden="true" inert><PhoneFrame className="!shadow-none"><div data-design={design.slug} data-colour={colour} className="inv absolute inset-0 overflow-hidden">
              {c.key === "doors" ? <Image src={images.doors.file} alt="" fill sizes="17rem" className="object-cover" /> : <Chapter name={c.key} design={design} colour={colour} couple={couple} sizes="17rem" />}
            </div></PhoneFrame></div>
            <h3 className="mt-6 font-serif text-h2">{c.title}</h3><p className="mt-1 text-ink-soft">{c.line}</p>
          </li>
        ))}
      </ol>
      <p className="page text-small text-ink-soft">The story, places and photographs are samples. Yours replace them.</p>
    </section>
  );
}
