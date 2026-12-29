import type { Metadata } from "next";
import { Scene } from "@/components/scene";
import { designBySlug } from "@/content/designs";
import { TO_CONFIRM } from "@/content/site";
import { EnquiryForm } from "@/features/enquiry/enquiry-form";
export const metadata: Metadata = { title: "A design made only for you", description: "An invitation built from your own cloth, painting or family home.", alternates: { canonical: "/custom" } };
const start = [
  { title: "A cloth", text: "Your grandmother’s sari, a shawl, the border of a dupatta. A clear photograph in daylight is enough to begin." },
  { title: "A place", text: "The house you grew up in, the haveli you have booked, the temple gate in your town." },
  { title: "A painting", text: "Something on the wall at home, or something you wish were on it. We check that we are allowed to use it." },
];
const steps = ["You write to us. A designer reads it and asks a few questions.", "We tell you what is possible, one price and a date.", "You pay. We draw two directions and you choose one.", "We build it and you check it, as with every other order."];
export default function Page() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-ivory-deep">
        <Scene name="table" design={designBySlug("bundi")!} alt="A designer’s table: a phone with a painted bouquet, five invitation cards, brushes and bowls of colour" sizes="100vw" priority />
        <div className="page py-14 lg:grid lg:grid-cols-2 lg:gap-20 lg:py-20"><h1 className="h1">A design that starts <em>with something of yours</em></h1><p className="lead max-lg:mt-6">Every design in the shop began as a real cloth or a real painting. Yours can begin with one from your own family.</p></div>
      </section>
      <section className="section"><div className="page"><h2 className="h1">Where it can <em>begin</em></h2><div className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-3">{start.map((s) => <div key={s.title}><h3 className="h2">{s.title}</h3><p className="mt-2 text-ink-soft">{s.text}</p></div>)}</div></div></section>
      <section id="write" className="bg-blush py-20 lg:py-28"><div className="page grid gap-14 lg:grid-cols-2 lg:gap-24">
        <div><h2 className="h1">What <em>happens</em></h2><ol className="mt-8 border-t border-gold/50">{steps.map((s, i) => <li key={s} className="grid grid-cols-[3rem_1fr] border-b border-gold/50 py-5"><span aria-hidden="true" className="font-serif text-h2 text-gold-text">{i + 1}</span><p>{s}</p></li>)}</ol><p className="mt-7 text-ink-soft">Starting price and time: {TO_CONFIRM}</p></div>
        <div><h2 className="h2 mb-7">Tell us about it</h2><EnquiryForm kind="custom" /></div>
      </div></section>
    </>
  );
}
