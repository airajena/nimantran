"use client";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { FaceText } from "@/components/scene";
import type { ChapterKey } from "@/content/chapters";
import { sampleFunctions, type GuestKind } from "@/content/guests";
import { faceFile, images } from "@/content/images";
import { useToday } from "@/lib/today";
import type { Design } from "@/lib/api/types";
import { fitNames } from "@/lib/names";

/** `live` is the real demo. Without it a chapter is a still picture of itself, for previews. */
export type ChapterProps = { design: Design; colour?: string; couple: [string, string]; guest?: GuestKind; live?: boolean; sizes?: string };
const WEDDING_DAY = "2027-02-12";
const seen = (guest: GuestKind = "family") => sampleFunctions.filter((f) => f.for.includes(guest));

/** Where the painting is, on designs that have bare paper above it. */
const PAINTED: Record<string, number> = { gulshan: 74, bundi: 72, kesar: 74, baraat: 78, jharokha: 92 };
/** A strip of the design's own artwork. `y` picks which part shows. */
function Art({ design, colour, y, className, sizes = "28rem" }: { design: Design; colour?: string; y: number; className: string; sizes?: string }) {
  return <div className={`relative overflow-hidden ${className}`}><Image src={faceFile(design.slug, "card", colour)} alt="" fill sizes={sizes} className="object-cover" style={{ objectPosition: `50% ${y}%` }} /></div>;
}
const Body = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`flex flex-1 flex-col justify-center px-[8cqi] py-[14cqi] text-center ${className}`}>{children}</div>;
const Rule = () => <div className="inv-rule my-[6cqi]" />;

export function Cover({ design, colour, couple, sizes = "28rem", live, date }: ChapterProps & { date?: string }) {
  return (
    <div className="relative aspect-[1080/2340] w-full" style={{ containerType: "size" }}>
      <Image src={faceFile(design.slug, "phone", colour)} alt="" fill sizes={sizes} preload={live} className="object-cover" />
      <FaceText design={design} shape="phone" aspect={2340 / 1080} couple={couple} bottom={date ? [date] : undefined} />
    </div>
  );
}
function Invite({ design, colour, couple, sizes, live }: ChapterProps) {
  const { size } = fitNames(couple, 78, 52, 15);
  return (
    <section className="flex min-h-full flex-col">
      {/* In the demo the cover is right above, so the strip would repeat it. */}
      {!live && <Art design={design} colour={colour} y={PAINTED[design.slug] ?? 2} className="h-[38cqi]" sizes={sizes} />}
      <Body>
        <p className="inv-text">With the blessings of our grandparents and parents, we invite you to the wedding of</p>
        <p className="mt-[7cqi]" style={{ fontSize: `${size}cqi`, lineHeight: 1.05 }}>{couple[0]}<em className="inv-accent block" style={{ fontSize: "0.5em", lineHeight: 1.5 }}>and</em>{couple[1]}</p>
        <Rule />
        <p className="inv-head">Friday</p><p className="inv-big inv-accent my-[2cqi]">12</p><p className="inv-head">February 2027<br />{design.city}</p>
      </Body>
    </section>
  );
}
function Story({ couple }: ChapterProps) {
  return (
    <section className="inv-tint flex min-h-full flex-col">
      <Body>
        <div className="inv-arch relative mx-auto h-[82cqi] w-[62cqi] overflow-hidden"><Image src={images.holdingHands.file} alt="" fill sizes="18rem" className="object-cover" style={{ objectPosition: images.holdingHands.focus }} /></div>
        <h2 className="inv-title mt-[8cqi]">How it <em>began</em></h2>
        <p className="inv-text mt-[4cqi]">A delayed train, one umbrella and a cup of station tea. {couple[0]} still says the tea was terrible. {couple[1]} still says it was worth the wait.</p>
      </Body>
    </section>
  );
}
function Functions({ design, colour, guest, sizes }: ChapterProps) {
  return (
    <section className="flex min-h-full flex-col">
      <Body>
        <h2 className="inv-title">Come and <em>celebrate</em></h2>
        <ol className="mt-[8cqi]">
          {seen(guest).map((f) => <li key={f.name} className="inv-line border-t py-[4.4cqi] last:border-b"><h3 className="inv-head">{f.name}</h3><p className="inv-small mt-[1cqi]">{f.day}, {f.time}</p><p className="inv-small">{f.place}</p><p className="inv-text inv-accent mt-[1cqi] italic">{f.note}</p></li>)}
        </ol>
      </Body>
      <Art design={design} colour={colour} y={98} className="h-[22cqi]" sizes={sizes} />
    </section>
  );
}
function Venue({ design, colour, live, sizes }: ChapterProps) {
  const [asked, setAsked] = useState(false);
  return (
    <section className="inv-deep flex min-h-full flex-col">
      <Body>
        <Art design={design} colour={colour} y={60} className="mx-auto h-[58cqi] w-[58cqi] rounded-[50%] outline outline-1 outline-offset-[1.6cqi] outline-gold" sizes={sizes} />
        <h2 className="inv-title mt-[10cqi]">The lake terrace</h2>
        <p className="inv-text mt-[4cqi]">{design.city}. Enter by the north gate, where the lamps are lit. Cars can wait inside.</p>
        <p className="mt-[8cqi]">{live ? <button type="button" className="inv-btn inv-btn-full" onClick={() => setAsked(true)}>Show me the way</button> : <span className="inv-btn inv-btn-full">Show me the way</span>}</p>
        {live && <p role="status" className="inv-small mt-[4cqi]">{asked ? "In your invitation, this opens your venue in the phone’s own map." : ""}</p>}
      </Body>
    </section>
  );
}
function Wear({ guest }: ChapterProps) {
  return (
    <section className="inv-tint flex min-h-full flex-col">
      <Body>
        <h2 className="inv-title">What to <em>wear</em></h2>
        <ul className="mt-[8cqi] text-left">
          {seen(guest).map((f) => (
            <li key={f.name} className="inv-line flex items-center justify-between gap-[4cqi] border-t py-[5cqi] last:border-b">
              <div><p className="inv-head">{f.name}</p><p className="inv-small">{f.wear.text}</p></div>
              <div className="flex shrink-0 gap-[2.6cqi]">{f.wear.colours.map((c) => <span key={c} className="inv-dot" style={{ background: `var(--wear-${c})` }} />)}</div>
            </li>
          ))}
        </ul>
      </Body>
    </section>
  );
}
function Stay({ design, colour, sizes }: ChapterProps) {
  const rows = [["By air", "The airport is 40 minutes away. A car with our names on it will be waiting."], ["By train", "Tell us your train, and someone will meet you on the platform."], ["Rooms", "We have kept rooms from 10 to 14 February. Ask for the wedding block."], ["Lost?", "Call the cousin on duty. There is always a cousin on duty."]];
  return (
    <section className="flex min-h-full flex-col">
      <Art design={design} colour={colour} y={100} className="h-[26cqi]" sizes={sizes} />
      <Body>
        <h2 className="inv-title">Coming from <em>far?</em></h2>
        <dl className="mt-[7cqi]">{rows.map(([a, b]) => <div key={a} className="inv-line border-t py-[4.6cqi] last:border-b"><dt className="inv-head">{a}</dt><dd className="inv-text mt-[1cqi]">{b}</dd></div>)}</dl>
      </Body>
    </section>
  );
}
function Photos({ design, colour, sizes }: ChapterProps) {
  const photo = (p: typeof images.mehndi | typeof images.holdingHands, className: string) => <div className={`relative overflow-hidden ${className}`}><Image src={p.file} alt="" fill sizes="20rem" className="object-cover" style={{ objectPosition: p.focus }} /></div>;
  return (
    <section className="inv-deep flex min-h-full flex-col">
      <Body>
        <h2 className="inv-title">A few <em>favourites</em></h2>
        <div className="mt-[8cqi] grid grid-cols-2 gap-[3cqi]">
          {photo(images.mehndi, "col-span-2 h-[72cqi]")}
          <Art design={design} colour={colour} y={88} className="h-[46cqi]" sizes={sizes} />
          {photo(images.holdingHands, "h-[46cqi]")}
        </div>
        <p className="inv-text mt-[6cqi]">Your own photographs go here.</p>
      </Body>
    </section>
  );
}
function Reply({ live }: ChapterProps) {
  const [coming, setComing] = useState<"" | "yes" | "no">("");
  const [sent, setSent] = useState(false);
  const answers = [["yes", "Yes, gladly"], ["no", "Sorry, I can’t"]] as const;
  return (
    <section className="flex min-h-full flex-col">
      <Body>
        <h2 className="inv-title">Will you <em>come?</em></h2>
        <p className="inv-text mt-[3cqi]">Please tell us by 20 January.</p>
        {!live ? (
          <div className="mt-[8cqi] grid gap-[3cqi]"><span className="inv-btn inv-btn-full">Yes, gladly</span><span className="inv-btn">Sorry, I can’t</span><span className="inv-field mt-[4cqi] flex items-center">4 of us are coming</span><span className="inv-field flex items-center">2 vegetarian, 1 Jain</span><span className="inv-btn inv-btn-full mt-[2cqi]">Send reply</span></div>
        ) : sent ? <p role="status" className="inv-head mt-[8cqi]">{coming === "yes" ? "We will be so happy to see you." : "We will miss you. Thank you for telling us."}<span className="inv-small mt-[3cqi] block">This is a sample, so nothing was sent.</span></p> : (
          <form className="mt-[8cqi] text-left" onSubmit={(e) => { e.preventDefault(); if (coming) setSent(true); }}>
            <fieldset><legend className="sr-only">Will you come?</legend><div className="grid gap-[3cqi]">{answers.map(([v, l]) => <label key={v} className={`inv-btn has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${coming === v ? "inv-btn-full" : ""}`}><input type="radio" name="coming" className="sr-only" checked={coming === v} onChange={() => setComing(v)} />{l}</label>)}</div></fieldset>
            {coming === "yes" && <><label className="mt-[5cqi] block"><span className="inv-small">How many of you?</span><select className="inv-field mt-[1cqi]" defaultValue="2">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label><label className="mt-[4cqi] block"><span className="inv-small">Anything we should know about food?</span><input className="inv-field mt-[1cqi]" placeholder="Vegetarian, Jain, no nuts" /></label></>}
            <button type="submit" className="inv-btn inv-btn-full mt-[5cqi] w-full disabled:opacity-60" disabled={!coming}>Send reply</button>
          </form>
        )}
      </Body>
    </section>
  );
}
function Farewell({ design, colour, couple, sizes }: ChapterProps) {
  const today = useToday();
  const left = today ? Math.round((Date.parse(WEDDING_DAY) - Date.parse(today)) / 86_400_000) : 0;
  return (
    <section className="flex min-h-full flex-col">
      <Body>
        {left > 0 ? <><p className="inv-big inv-accent">{left}</p><p className="inv-head mt-[2cqi]">{left === 1 ? "day to go" : "days to go"}</p></> : <p className="inv-title">See you <em>soon</em></p>}
        <Rule />
        <p className="inv-text">Bring your loudest laugh and your most comfortable shoes. We will bring everything else.</p>
        <p className="inv-head mt-[6cqi] italic">{couple[0]} and {couple[1]}</p>
      </Body>
      <Art design={design} colour={colour} y={100} className="h-[70cqi]" sizes={sizes} />
    </section>
  );
}
const parts: Record<Exclude<ChapterKey, "doors">, (p: ChapterProps) => ReactNode> = { cover: Cover, invite: Invite, story: Story, functions: Functions, venue: Venue, wear: Wear, stay: Stay, photos: Photos, reply: Reply, farewell: Farewell };
export function Chapter({ name, ...props }: ChapterProps & { name: Exclude<ChapterKey, "doors"> }) { const Part = parts[name]; return <Part {...props} />; }
