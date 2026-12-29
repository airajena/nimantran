"use client";
import Link from "next/link";
import { useCouple } from "@/components/scene";
import type { Design } from "@/lib/api/types";
/** Example words for a card, with the visitor's names in them. */
export function SampleWords({ design, lines, label }: { design: Design; lines: string[]; label: string }) {
  const [one, two] = useCouple(design);
  const [first, ...rest] = lines.map((l) => l.replace("{one}", one).replace("{two}", two));
  return (
    <figure className="self-start"><figcaption className="text-small font-medium">{label}</figcaption>
      <blockquote data-design={design.slug} className="inv mt-4 border border-gold px-8 py-14 text-center"><p className="font-serif text-h1 text-[var(--inv-accent)] italic">{first}</p><div className="lead mt-6 space-y-1 !text-inherit">{rest.map((l) => <p key={l}>{l}</p>)}</div></blockquote>
      <p className="hint">Use it, change it, or write your own. <Link href="/invitation-wording" className="link">Open the wording helper</Link></p></figure>
  );
}
