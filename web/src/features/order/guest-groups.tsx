"use client";
import { useState } from "react";
import { TextField } from "@/components/field";
import type { WeddingFunction } from "@/lib/api/types";
import { addGroup, dropGroup, GROUP_COUNT, GROUP_NAME, groupProblem, sees, setSees } from "@/lib/guest-groups";

const usual = ["Family", "Friends", "Office"];
type Props = { functions: WeddingFunction[]; groups: string[]; onGroups: (groups: string[]) => void; onFunctions: (functions: WeddingFunction[]) => void; tried: boolean };

/** Which guests see which functions. Each group becomes one link. */
export function GuestGroups({ functions, groups, onGroups, onFunctions, tried }: Props) {
  const [name, setName] = useState(""), [problem, setProblem] = useState<string | null>(null);
  const add = (wanted: string) => {
    const wrong = groupProblem(wanted, groups); setProblem(wrong);
    if (wrong) return;
    onGroups([...groups, wanted.trim()]); onFunctions(addGroup(functions, wanted.trim(), !groups.length)); setName("");
  };
  const open = groups.length ? functions.filter((f) => !f.guestGroups?.length) : [];
  if (!functions.length) return <p className="text-ink-soft">Add your functions first.</p>;
  return (
    <>
      {groups.length === 0 && <p className="mb-5">Now: one link, and every guest sees every function.</p>}
      <ul className="grid gap-4">
        {groups.map((g) => {
          const none = !sees(functions, g).length;
          return (
            <li key={g} className="border border-line bg-white p-5 sm:p-6">
              <fieldset><legend className="float-left font-serif text-h2">{g}</legend>
                <button type="button" className="link float-right min-h-11 text-small" aria-label={`Remove the group ${g}`} onClick={() => { onGroups(groups.filter((x) => x !== g)); onFunctions(dropGroup(functions, g)); }}>Remove</button>
                <div className="clear-both flex flex-wrap gap-x-7 pt-2">{functions.map((f, i) => (
                  <label key={f.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-6 shrink-0 accent-wine" checked={!!f.guestGroups?.includes(g)} onChange={(e) => onFunctions(setSees(functions, g, f.id, e.target.checked))} />{f.name || `Function ${i + 1}`}</label>
                ))}</div>
              </fieldset>
              {none && <p className={tried ? "problem" : "hint"}>Choose what {g} should see, or remove the group.</p>}
            </li>
          );
        })}
      </ul>
      <div role="status">{open.length > 0 && <p className="mt-4 bg-blush p-4 text-small">No group is chosen for {open.map((f) => f.name || "a function without a name").join(", ")}, so every guest will see it.</p>}</div>
      {groups.length < GROUP_COUNT && <>
        <div className="mt-5 flex flex-wrap items-center gap-3"><span className="text-small text-ink-soft">Add</span>{usual.filter((n) => !groups.some((g) => g.toLowerCase() === n.toLowerCase())).map((n) => <button key={n} type="button" className="min-h-11 rounded-edge border border-gold px-4 text-small font-medium hover:border-wine hover:text-wine" onClick={() => add(n)}>{n}</button>)}</div>
        <div className="mt-5 flex max-w-md items-start gap-3"><div className="flex-1"><TextField label="Another group" value={name} maxLength={GROUP_NAME} autoComplete="off" onChange={(e) => { setName(e.target.value); setProblem(null); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(name); } }} error={problem ?? undefined} /></div><button type="button" className="btn btn-outline mt-7" onClick={() => add(name)}>Add group</button></div>
      </>}
    </>
  );
}
