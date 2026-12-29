"use client";
import { useState } from "react";
import { togglePick, usePicks } from "@/lib/api";
export function PickButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const picked = usePicks().includes(slug);
  const [full, setFull] = useState(false);
  return (
    <span className={className}>
      <button type="button" aria-pressed={picked} aria-label={`${picked ? "Remove" : "Add"} ${name} ${picked ? "from" : "to"} the family shortlist`} className="link min-h-11 text-small font-medium" onClick={() => setFull(togglePick(slug) === "full")}>{picked ? "In your shortlist" : "Add to shortlist"}</button>
      <span role="status" className="problem block">{full && !picked ? "A shortlist holds four designs. Remove one first." : ""}</span>
    </span>
  );
}
