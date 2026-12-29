"use client";
import Image from "next/image";
import { PhoneFrame } from "@/components/phone-frame";
import { FaceText, Scene, useCouple } from "@/components/scene";
import { faceFile } from "@/content/images";
import { Cover } from "@/features/invitation/chapters";
import type { Design, Order } from "@/lib/api/types";
import { cardDate } from "@/lib/dates";

export const knownColour = (design: Design, asked?: string | null) => design.colours?.others.find((c) => c.slug === asked)?.slug;
export const colourName = (design: Design, colour?: string) => design.colours?.others.find((c) => c.slug === colour)?.name ?? design.colours?.first;

export function ColourPicker({ design, colour, onColour }: { design: Design; colour?: string; onColour: (slug: string) => void }) {
  if (!design.colours) return null;
  return (
    <fieldset>
      <legend className="text-small font-medium">Colour: <span className="text-wine">{colourName(design, colour)}</span></legend>
      <div className="mt-3 flex flex-wrap gap-3">
        {[{ slug: "", name: design.colours.first }, ...design.colours.others].map((c) => (
          <label key={c.slug} className={`block border-2 p-0.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${(colour ?? "") === c.slug ? "border-wine" : "border-transparent hover:border-line"}`}>
            <input type="radio" name="colour" className="sr-only" checked={(colour ?? "") === c.slug} onChange={() => onColour(c.slug)} />
            <span className="relative block h-16 w-14 overflow-hidden"><Image src={faceFile(design.slug, "card", c.slug || undefined)} alt="" fill sizes="80px" className="object-cover object-top" /></span><span className="sr-only">{c.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The picture beside an order: the studio scene, or the chosen colour when it is not the first one. */
export function OrderScene({ order: o, design, scene, couple, alt, sizes, priority }: { order: Order; design: Design; scene: string; couple: [string, string]; alt: string; sizes: string; priority?: boolean }) {
  const colour = knownColour(design, o.colour), typed = useCouple(design), shown = couple[0].trim() || couple[1].trim() ? couple : typed;
  return colour ? <ColourScene design={design} colour={colour} couple={shown} date={cardDate(o.eventDate)} /> : <Scene name={`${scene}-${design.slug}`} design={design} given={shown} date={cardDate(o.eventDate)} alt={alt} sizes={sizes} priority={priority} />;
}

/** Stands in for the studio picture when another colour is chosen: the same invitation as a screen and a card. */
export function ColourScene({ design, colour, couple, date }: { design: Design; colour: string; couple: [string, string]; date?: string }) {
  return (
    <div data-design={design.slug} data-colour={colour} className="inv-tint relative aspect-[4/5] overflow-hidden" role="img" aria-label={`${design.name} in ${colourName(design, colour)?.toLowerCase()}, on a phone and as a card`}>
      <div className="absolute right-[5%] top-[7%] aspect-[5/7] w-[55%] rotate-[5deg] shadow-float" style={{ containerType: "size" }}><Image src={faceFile(design.slug, "card", colour)} alt="" fill sizes="(min-width: 64rem) 24vw, 50vw" className="object-cover" /><FaceText design={design} shape="card" aspect={7 / 5} couple={couple} bottom={date ? [date] : undefined} /></div>
      <PhoneFrame className="absolute left-[7%] top-[11%] w-[49%] -rotate-[4deg]"><Cover design={design} colour={colour} couple={couple} date={date} sizes="(min-width: 64rem) 22vw, 45vw" /></PhoneFrame>
    </div>
  );
}
