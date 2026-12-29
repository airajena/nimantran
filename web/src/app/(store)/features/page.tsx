import type { Metadata } from "next";
import Link from "next/link";
import { Closing } from "@/components/closing";
import { designBySlug } from "@/content/designs";
import { Replies } from "@/features/designs/replies";
import { WalkThrough } from "@/features/designs/walk-through";
import { StepInside } from "@/features/home/step-inside";
import { Trio } from "@/features/invitation/trio";
export const metadata: Metadata = { title: "What is inside an invitation", description: "Opening doors, your functions, the map, what to wear, travel, photographs and replies. See every part before you order.", alternates: { canonical: "/features" } };
const decide = [
  { title: "Your scripts", text: "English and one Indian language are in the price. Names, the greeting and the functions can appear in both." },
  { title: "Your order of names", text: "Which family comes first, and which elder. We ask, and we keep it." },
  { title: "Your functions", text: "Five, two or seven. Name them as your family does." },
  { title: "Your music", text: "A song you have the right to use, or none. It never starts before the guest taps the doors." },
  { title: "Your photographs", text: "As many or as few as you like. Many families use none, and the design carries it." },
  { title: "What to leave out", text: "No story? No dress colours? Tell us, and that page is not there." },
];
export default function Page() {
  return (
    <>
      <section className="page grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.15fr] lg:gap-20 lg:py-20">
        <div><h1 className="h1">Everything a guest needs, <em>behind one door</em></h1><p className="lead mt-6 max-w-lg">One link holds the whole wedding: when, where, what to wear and how to say yes. It opens in the browser your guests already have.</p><div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3"><Link href="/demo/bagicha" className="btn btn-primary">Open a live demo</Link><Link href="/pricing" className="link inline-flex min-h-11 items-center font-medium">See the prices</Link></div></div>
        <Trio screens={[{ design: "rani", colour: "emerald", chapter: "functions" }, { design: "gulshan", chapter: "cover" }, { design: "kesar", colour: "mauve", chapter: "wear" }]} />
      </section>
      <StepInside />
      <WalkThrough design={designBySlug("bagicha")!} />
      <Replies />
      <section className="section"><div className="page"><h2 className="h1 max-w-2xl">What <em>you decide</em></h2><dl className="mt-12 grid gap-x-12 gap-y-10 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-3">{decide.map((d) => <div key={d.title}><dt className="h2">{d.title}</dt><dd className="mt-2 text-ink-soft">{d.text}</dd></div>)}</dl></div></section>
      <Closing title="Look at it" em="on your mother’s phone" text="Open any demo there first. If she can find the haldi, everyone can." />
    </>
  );
}
