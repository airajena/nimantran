"use client";
import { setNames, useNames } from "@/lib/api";
import { cleanName } from "@/lib/names";
/** Two names, shown on every design in the shop. They stay in this browser. */
export function NameFields({ stacked = false }: { stacked?: boolean }) {
  const names = useNames();
  const change = (i: 0 | 1, value: string) => { const next: [string, string] = [...names]; next[i] = cleanName(value); setNames(next); };
  return (
    <div role="group" aria-label="Names to show on every design" className={`grid gap-4 ${stacked ? "" : "sm:grid-cols-2"}`}>
      {(["Your name", "Your partner’s name"] as const).map((label, i) => (
        <label key={label} className="field"><span>{label}</span><input className="input" value={names[i as 0 | 1]} onChange={(e) => change(i as 0 | 1, e.target.value)} autoComplete="off" spellCheck={false} /></label>
      ))}
    </div>
  );
}
export function ClearNames() {
  const names = useNames();
  if (!names.some((n) => n.trim())) return null;
  return <button type="button" className="link min-h-11 text-small" onClick={() => setNames(["", ""])}>Clear the names</button>;
}
