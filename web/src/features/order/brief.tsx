"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { TextArea, TextField } from "@/components/field";
import { OrderScene } from "@/features/designs/colours";
import { designBySlug } from "@/content/designs";
import { productBySlug } from "@/content/products";
import { scripts } from "@/content/steps";
import { useNames } from "@/lib/api";
import { problemText } from "@/lib/api/http";
import { addPhoto, removePhoto, submitBrief } from "@/lib/api/orders";
import { useBriefSaver } from "@/lib/use-brief";
import type { Brief, Order, WeddingFunction } from "@/lib/api/types";
import { briefDone, coupleOf, functionDone, PHOTO_COUNT, photoProblem, shift } from "@/lib/brief";
import { groupsIn, sees } from "@/lib/guest-groups";
import { addWorkingDays, clock, isoDay, longDate } from "@/lib/dates";
import { GuestGroups } from "./guest-groups";
import { WithOrder } from "./with-order";

export function BriefPage() {
  return <WithOrder>{(o) => o.status === "PAID" ? <Form key={o.reference} order={o} /> : (
    <div className="page max-w-3xl py-24"><h1 className="h1">{o.status === "AWAITING_PAYMENT" ? <>This opens <em>after you pay</em></> : <>Your details are <em>with the designer</em></>}</h1><p className="lead mt-5">{o.status === "AWAITING_PAYMENT" ? "Your order is saved. Pay first, then tell us about the wedding." : "They are fixed now, so the draft matches them. Something wrong or missing? Write to us, or put it in your list of changes when the draft arrives."}</p><Link href="/order/status" className="btn btn-primary mt-8">Go to your order</Link></div>
  )}</WithOrder>;
}

const usual = ["Haldi", "Mehndi", "Sangeet", "Wedding", "Reception"];
const sections = [["couple", "The couple"], ["families", "The families"], ["functions", "Functions"], ["guests", "Guest links"], ["languages", "Language"], ["music", "Music"], ["photos", "Photos"], ["wishes", "Anything else"]] as const;

function Form({ order }: { order: Order }) {
  const router = useRouter();
  const typed = useNames();
  const [brief, setBrief] = useState<Brief>(() => (order.brief.savedAt || order.brief.one || order.brief.two ? order.brief : { ...order.brief, one: typed[0].trim(), two: typed[1].trim() }));
  const { save, flush, saving, version } = useBriefSaver(order);
  const [groups, setGroups] = useState(() => groupsIn(order.brief.functions));
  const [tried, setTried] = useState(false), [photoNotes, setPhotoNotes] = useState<string[]>([]), [sending, setSending] = useState(""), [photoBusy, setPhotoBusy] = useState(""), [problem, setProblem] = useState("");
  const change = (part: Partial<Brief>) => { const next = { ...brief, ...part }; setBrief(next); save(next); };

  const setFunction = (i: number, part: Partial<WeddingFunction>) => change({ functions: brief.functions.map((f, n) => (n === i ? { ...f, ...part } : f)) });
  const add = (name: string) => change({ functions: [...brief.functions, { id: crypto.randomUUID(), name, date: order.eventDate, time: "", venue: brief.functions.at(-1)?.venue ?? "", address: brief.functions.at(-1)?.address ?? "", guestGroups: [] }] });
  const addPhotos = async (files: FileList | null) => {
    const list = [...(files ?? [])], problems = list.map(photoProblem), good = list.filter((_, i) => !problems[i]), room = PHOTO_COUNT - brief.photos.length;
    const notes = [...problems.filter((p) => p !== null), ...(good.length > room ? [`You can send up to ${PHOTO_COUNT} photos. We kept the first ${PHOTO_COUNT}.`] : [])]; setPhotoNotes(notes);
    for (const file of good.slice(0, room)) {
      setPhotoBusy(file.name);
      try { const photo = await addPhoto(file); setBrief((b) => ({ ...b, photos: [...b.photos, photo] })); } catch (e) { notes.push(`${file.name}: ${problemText(e)}`); setPhotoNotes([...notes]); }
    }
    setPhotoBusy("");
  };
  const dropPhoto = async (id: string) => { try { await removePhoto(id); setBrief((b) => ({ ...b, photos: b.photos.filter((p) => p.id !== id) })); } catch (e) { setPhotoNotes([problemText(e)]); } };
  const website = productBySlug(order.productSlug)!.kind === "website", emptyGroup = groups.find((g) => !sees(brief.functions, g).length);
  const done = { ...briefDone(brief), guests: groups.length > 0 && !emptyGroup }, ready = done.couple && done.functions && !emptyGroup;
  const send = async () => {
    setTried(true); setProblem("");
    if (!ready) { document.getElementById(!done.couple ? "couple" : !done.functions ? "functions" : "guests")?.scrollIntoView(); return; }
    setSending("saving"); if (!order.brief.savedAt) save(brief);
    try {
      if (!(await flush())) { setProblem("Your latest answers are not saved yet, so nothing was sent. Check your connection and press the button again."); return; }
      await submitBrief(version.current); router.push("/order/status");
    } catch (e) { setProblem(problemText(e)); } finally { setSending(""); }
  };
  const need = (value: string, text: string) => (tried && !value.trim() ? text : undefined);
  const design = designBySlug(order.designSlug)!, product = productBySlug(order.productSlug)!;
  const couple = coupleOf(brief);
  const saved = saving.state === "saving" ? "Saving" : saving.state === "failed" ? `Not saved. ${saving.problem}` : saving.at ? `Saved at ${clock(saving.at)}` : "Saves by itself";

  return (
    <div className="page grid gap-12 pb-24 pt-10 lg:grid-cols-[15rem_1fr_19rem] lg:gap-14 lg:pt-16">
      <nav aria-label="Parts of the form" className="hidden lg:sticky lg:top-10 lg:block lg:self-start">
        <ul className="border-t border-line">{sections.filter(([id]) => website || id !== "guests").map(([id, label]) => <li key={id} className="border-b border-line"><a href={`#${id}`} className="flex min-h-11 items-center justify-between py-2 text-small font-medium hover:text-wine">{label}<span className={done[id] ? "text-success" : "text-ink-soft"}>{done[id] ? "Done" : id === "couple" || id === "functions" ? "Needed" : ""}</span></a></li>)}</ul>
      </nav>
      <div className="min-w-0">
        <h1 className="h1">Tell us about <em>the wedding</em></h1>
        <p className="lead mt-4 max-w-xl">Write in any language. Leave a part empty if you do not know it yet, and come back later from the link in your email.</p>
        <p role="status" className={`sticky top-0 z-10 -mx-1 mt-4 bg-ivory px-1 py-2 text-small font-medium ${saving.state === "failed" ? "text-error" : "text-ink-soft"}`}>{saved}</p>

        <Part id="couple" title="The couple" text="Spelt the way it should be on the invitation.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="First name on the invitation" value={brief.one} maxLength={80} autoComplete="off" onChange={(e) => change({ one: e.target.value })} error={need(brief.one, "We need this name.")} />
            <TextField label="Second name on the invitation" value={brief.two} maxLength={80} autoComplete="off" onChange={(e) => change({ two: e.target.value })} error={need(brief.two, "We need this name.")} />
          </div>
          <Swap show={!!(brief.one && brief.two)} order={`${couple[0]}, then ${couple[1]}`} onSwap={() => change({ first: brief.first === "one" ? "two" : "one" })} />
        </Part>

        <Part id="families" title="The families" text="Parents, grandparents and anyone else who should be named, in the order you want.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextArea label={`Family of ${brief.one || "the first name"}`} value={brief.familyOne} maxLength={600} onChange={(e) => change({ familyOne: e.target.value })} />
            <TextArea label={`Family of ${brief.two || "the second name"}`} value={brief.familyTwo} maxLength={600} onChange={(e) => change({ familyTwo: e.target.value })} />
          </div>
          <Swap show={!!(brief.familyOne && brief.familyTwo)} order={`the family of ${brief.familyOrder === "one" ? brief.one || "the first name" : brief.two || "the second name"} first`} onSwap={() => change({ familyOrder: brief.familyOrder === "one" ? "two" : "one" })} />
        </Part>

        <Part id="functions" title="Functions" text="In the order guests should see them.">
          <ol className="grid gap-6">
            {brief.functions.map((f, i) => (
              <li key={f.id} className={`border bg-white p-5 sm:p-6 ${functionDone(f) ? "picked" : "border-line"}`}>
                <div className="flex flex-wrap items-center justify-between gap-x-6"><h3 className="h2">{f.name || `Function ${i + 1}`}</h3>
                  <div className="flex gap-x-5 text-small">
                    <button type="button" className="link min-h-11 disabled:opacity-45" disabled={i === 0} aria-label={`Move ${f.name || "this function"} up`} onClick={() => change({ functions: shift(brief.functions, i, -1) })}>Move up</button>
                    <button type="button" className="link min-h-11 disabled:opacity-45" disabled={i === brief.functions.length - 1} aria-label={`Move ${f.name || "this function"} down`} onClick={() => change({ functions: shift(brief.functions, i, 1) })}>Move down</button>
                    <button type="button" className="link min-h-11" aria-label={`Remove ${f.name || "this function"}`} onClick={() => change({ functions: brief.functions.filter((x) => x.id !== f.id) })}>Remove</button>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
                  <TextField label="Name" value={f.name} maxLength={60} onChange={(e) => setFunction(i, { name: e.target.value })} error={need(f.name, "Give it a name.")} />
                  <TextField label="Date" type="date" value={f.date} onChange={(e) => setFunction(i, { date: e.target.value })} error={need(f.date, "Choose a date.")} />
                  <TextField label="Time" type="time" value={f.time} onChange={(e) => setFunction(i, { time: e.target.value })} error={need(f.time, "Choose a time.")} />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextField label="Venue" value={f.venue} maxLength={120} onChange={(e) => setFunction(i, { venue: e.target.value })} error={need(f.venue, "Where is it?")} />
                  <TextField label="Address or map link" value={f.address} maxLength={400} onChange={(e) => setFunction(i, { address: e.target.value })} />
                </div>
              </li>
            ))}
          </ol>
          {tried && !brief.functions.length && <p className="problem">Add at least one function.</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3"><span className="text-small text-ink-soft">Add</span>{[...usual.filter((n) => !brief.functions.some((f) => f.name === n)), "Another"].map((n) => <button key={n} type="button" className="min-h-11 rounded-edge border border-gold px-4 text-small font-medium hover:border-wine hover:text-wine" onClick={() => add(n === "Another" ? "" : n)}>{n}</button>)}</div>
        </Part>

        {website && <Part id="guests" title="Guest links" text="Each group gets its own link and sees only its own functions. Skip this if everyone is invited to everything.">
          <GuestGroups functions={brief.functions} groups={groups} onGroups={setGroups} onFunctions={(functions) => change({ functions })} tried={tried} />
        </Part>}
        <Part id="languages" title="Language" text="English, and one Indian language if you like. It is part of the price.">
          <label className="field block max-w-sm"><span>Second language</span><select className="input" value={brief.languages[1] ?? ""} onChange={(e) => change({ languages: ["English", ...(e.target.value ? [e.target.value] : [])] })}><option value="">Only English</option>{scripts.flatMap((s) => s.name.split(" and ")).map((n) => <option key={n}>{n}</option>)}</select></label>
        </Part>
        <Part id="music" title="Music" text="A song you have in mind, or a mood such as shehnai or soft sitar.">
          <TextField label="Song or mood" value={brief.music} maxLength={300} onChange={(e) => change({ music: e.target.value })} hint="For a well-known song you need the right to use it. We will tell you if that is a problem." />
        </Part>
        <Part id="photos" title="Photos" text={`Up to ${PHOTO_COUNT} photos, 15 MB each. Clear faces and good light work best.`}>
          <label className="flex min-h-32 flex-col items-center justify-center border border-dashed border-field bg-white px-6 py-6 text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-wine"><span className="link font-medium">Choose photos</span><span className="hint">JPG, PNG or WebP</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!photoBusy} onChange={(e) => { const files = e.target.files; void addPhotos(files); }} onClick={(e) => { e.currentTarget.value = ""; }} /></label>
          <div role="alert">{photoNotes.map((n) => <p key={n} className="problem">{n}</p>)}</div>
          {brief.photos.length > 0 && <ul className="mt-4 divide-y divide-line border-y border-line">{brief.photos.map((p) => <li key={p.id} className="flex items-center justify-between gap-4 text-small"><span className="min-w-0 truncate py-3">{p.name}, {Math.max(1, Math.round(p.bytes / 1024 / 102.4) / 10)} MB</span><button type="button" className="link min-h-11" aria-label={`Remove ${p.name}`} onClick={() => void dropPhoto(p.id)}>Remove</button></li>)}</ul>}
          <p role="status" className="hint">{photoBusy ? `Sending ${photoBusy}` : ""}</p>
        </Part>
        <Part id="wishes" title="Anything else" text="Family customs, a line you love, a colour to avoid.">
          <TextArea label="Your wishes" value={brief.wishes} maxLength={2000} onChange={(e) => change({ wishes: e.target.value })} />
        </Part>

        <div className="mt-14 bg-blush p-6 sm:p-9">
          <h2 className="h2">Ready to send?</h2>
          <p className="mt-3">If you send this today, your first draft is ready by {longDate(addWorkingDays(isoDay(new Date()), order.draftWorkingDays))}. After you send it, the details are fixed so the designer can start.</p>
          <div role="alert">{tried && !ready && <p className="problem">{!done.couple ? "We need both names of the couple." : !brief.functions.length ? "Add at least one function." : !done.functions ? "One of the functions is missing its name, date, time or venue." : `The group ${emptyGroup} has no functions yet.`}</p>}{problem && <p className="problem">{problem}</p>}</div>
          <button type="button" className="btn btn-primary mt-6" disabled={!!sending || !!photoBusy} onClick={() => void send()}>{sending ? "Sending" : "Send to the designer"}</button>
        </div>
      </div>
      <aside aria-label="Your design" className="hidden lg:sticky lg:top-10 lg:block lg:self-start"><OrderScene order={order} scene={product.scene} design={design} couple={couple} alt={`${design.name} with your names`} sizes="19rem" /><p className="mt-3 text-small text-ink-soft">{design.name}. A picture to give you an idea. Your draft is made by hand.</p></aside>
    </div>
  );
}

function Part({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-14 border-t border-line py-10"><h2 id={`${id}-title`} className="h2">{title}</h2><p className="mb-6 mt-1 text-ink-soft">{text}</p>{children}</section>;
}
function Swap({ show, order, onSwap }: { show: boolean; order: string; onSwap: () => void }) {
  return show ? <p role="status" className="mt-3 text-small text-ink-soft">Written as: {order}. <button type="button" className="link min-h-11 font-medium" onClick={onSwap}>Swap the order</button></p> : null;
}
