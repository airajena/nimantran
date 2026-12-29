"use client";
import { PhoneFrame } from "@/components/phone-frame";
import { useCouple } from "@/components/scene";
import type { ChapterKey } from "@/content/chapters";
import { designBySlug } from "@/content/designs";
import { Chapter } from "./chapters";
type Screen = { design: string; colour?: string; chapter: Exclude<ChapterKey, "doors"> };
/** Three pages of three different invitations, standing together. */
export function Trio({ screens }: { screens: [Screen, Screen, Screen] }) {
  const couple = useCouple(designBySlug(screens[1].design)!);
  const place = ["mt-[14%]", "", "mt-[22%]"];
  return (
    <div aria-hidden="true" inert className="grid grid-cols-3 gap-[4%]">
      {screens.map((s, i) => <PhoneFrame key={s.design} small className={`self-start ${place[i]}`}><div data-design={s.design} data-colour={s.colour} className="inv absolute inset-0 overflow-hidden"><Chapter name={s.chapter} design={designBySlug(s.design)!} colour={s.colour} couple={couple} sizes="(min-width: 64rem) 16vw, 30vw" /></div></PhoneFrame>)}
    </div>
  );
}
