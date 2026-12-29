"use client";
import { PhoneFrame } from "@/components/phone-frame";
import { Scene, useCouple } from "@/components/scene";
import { designBySlug } from "@/content/designs";
/** The shared shortlist, as it looks on a parent's phone. */
export function ShortlistPeek({ className = "" }: { className?: string }) {
  const first = designBySlug("jharokha")!, second = designBySlug("rani")!;
  const [a, b] = useCouple(first);
  return (
    <PhoneFrame className={className}>
      <div className="flex h-full flex-col px-[6cqw] pt-[13cqw]">
        <p className="font-serif font-medium" style={{ fontSize: "8.6cqw", lineHeight: 1.12 }}>{a} and {b} are choosing their invitation</p>
        <p className="mt-[3cqw] text-ink-soft" style={{ fontSize: "5cqw", lineHeight: 1.4 }}>Which one do you like?</p>
        <div className="picked mt-[6cqw]"><Scene name="phone-jharokha" design={first} alt="Jharokha" sizes="280px" className="!aspect-[4/3.7]" /></div>
        <p className="mt-[3cqw] flex items-baseline justify-between"><span className="font-serif font-medium" style={{ fontSize: "7cqw" }}>{first.name}</span><span className="font-medium text-wine" style={{ fontSize: "4.4cqw" }}>You chose this</span></p>
        <Scene name="phone-rani" design={second} alt="Rani" sizes="280px" className="mt-[5cqw]" />
      </div>
    </PhoneFrame>
  );
}
