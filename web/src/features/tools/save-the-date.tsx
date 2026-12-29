"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ColourPicker } from "@/features/designs/colours";
import { NameFields } from "@/features/designs/name-fields";
import { designBySlug, designs } from "@/content/designs";
import { useCouple } from "@/components/scene";
import { cardDate } from "@/lib/dates";
import { cardSize, drawCard, type CardShape } from "@/lib/draw-card";
import { useToday } from "@/lib/today";
import Image from "next/image";
import { faceFile } from "@/content/images";

const headings = ["Save the date", "Keep the day free", "We are getting married"];
const shapes: { key: CardShape; label: string }[] = [{ key: "card", label: "Card, for chats" }, { key: "phone", label: "Tall, for status and stories" }];
export function SaveTheDate() {
  const today = useToday();
  const [slug, setSlug] = useState("bagicha"), [colour, setColour] = useState<string>(), [shape, setShape] = useState<CardShape>("card");
  const [heading, setHeading] = useState(headings[0]), [date, setDate] = useState(""), [city, setCity] = useState("");
  const [state, setState] = useState<"" | "saved" | "failed">("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const design = designBySlug(slug)!, couple = useCouple(design);
  const [one, two] = couple, day = date ? cardDate(date) : "12 February 2027", place = city.trim() || (date ? "" : design.city);
  useEffect(() => {
    let wanted = true;
    const wait = setTimeout(() => drawCard(canvas.current!, design, colour, shape, { heading, names: [one, two], lines: [day, place] }, () => wanted).catch(() => wanted && setState("failed")), 120);
    return () => { wanted = false; clearTimeout(wait); };
  }, [design, colour, shape, heading, one, two, day, place]);
  /** Drawn again for the file, so pressing the button early or while typing never saves a half-made picture. */
  const file = async () => { const own = document.createElement("canvas"); await drawCard(own, design, colour, shape, { heading, names: [one, two], lines: [day, place] }, () => true); const blob = await new Promise<Blob | null>((r) => own.toBlob(r, "image/jpeg", 0.92)); if (!blob) throw new Error(); return new File([blob], "save-the-date.jpg", { type: "image/jpeg" }); };
  const download = async () => { try { const url = URL.createObjectURL(await file()); const a = document.createElement("a"); a.href = url; a.download = "save-the-date.jpg"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); setState("saved"); } catch { setState("failed"); } };
  const [W, H] = cardSize[shape];
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div className="lg:sticky lg:top-28 lg:order-2 lg:self-start"><div className="flex justify-center bg-ivory-deep p-6 sm:p-10"><canvas ref={canvas} width={W} height={H} role="img" aria-label={`${heading}. ${one} and ${two}. ${day}${place ? `, ${place}` : ""}. ${design.name} design.`} className="h-auto max-h-[70svh] w-auto max-w-full shadow-float" style={{ aspectRatio: `${W} / ${H}` }} /></div></div>
      <div className="space-y-9">
        <NameFields />
        <div className="grid gap-4 sm:grid-cols-2"><label className="field"><span>Date</span><input type="date" className="input" min={today || undefined} value={date} onChange={(e) => setDate(e.target.value)} /></label><label className="field"><span>City</span><input className="input" value={city} maxLength={40} onChange={(e) => setCity(e.target.value)} /></label></div>
        <label className="field block"><span>First line</span><select className="input" value={heading} onChange={(e) => setHeading(e.target.value)}>{headings.map((h) => <option key={h}>{h}</option>)}</select></label>
        <fieldset><legend className="text-small font-medium">Design: <span className="text-wine">{design.name}</span></legend><div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">{designs.map((d) => <label key={d.slug} className={`block border-2 p-0.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${d.slug === slug ? "border-wine" : "border-transparent hover:border-line"}`}><input type="radio" name="design" className="sr-only" checked={d.slug === slug} onChange={() => { setSlug(d.slug); setColour(undefined); }} /><span className="relative block aspect-[5/7] overflow-hidden"><Image src={faceFile(d.slug, "card")} alt="" fill sizes="110px" className="object-cover" /></span><span className="sr-only">{d.name}</span></label>)}</div></fieldset>
        <ColourPicker design={design} colour={colour} onColour={(c) => setColour(c || undefined)} />
        <fieldset><legend className="text-small font-medium">Shape</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{shapes.map((s) => <label key={s.key} className={`flex min-h-14 items-center border bg-white px-6 ${shape === s.key ? "picked font-medium" : "border-line"}`}><input type="radio" name="shape" className="sr-only" checked={shape === s.key} onChange={() => setShape(s.key)} />{s.label}</label>)}</div></fieldset>
        <div><button type="button" className="btn btn-primary w-full" onClick={download}>Download the picture</button><p role="status" className="hint">{state === "saved" ? <>Saved as save-the-date.jpg. When you are ready for the invitation, <Link href={`/designs/${slug}${colour ? `?colour=${colour}` : ""}`} className="link">see {design.name} in full</Link>.</> : state === "failed" ? "The picture could not be made. Reload the page and try once more." : "Free, with no sign-up. It is made on your phone, and nothing you type is sent to us."}</p></div>
      </div>
    </div>
  );
}
