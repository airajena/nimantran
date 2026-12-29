import type { Metadata } from "next";
import { Closing } from "@/components/closing";
import { Crumbs } from "@/components/crumbs";
import { WordingHelper } from "@/features/tools/wording-helper";
export const metadata: Metadata = { title: "Wording helper", description: "Tell us who is inviting and how it should sound. We write a first version, and you make it yours.", alternates: { canonical: "/invitation-wording" } };
export default function Page() {
  return (
    <>
      <div className="page pb-24 pt-6 lg:pb-32"><Crumbs items={[{ href: "/", label: "Home" }, { label: "Wording helper" }]} />
        <div className="grid gap-5 pb-14 pt-8 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16"><h1 className="h1">The right words, <em>to start from</em></h1><p className="lead">Tell us who is inviting and how it should sound. We write a first version, and you make it yours.</p></div>
        <WordingHelper />
      </div>
      <Closing title="Good words" em="deserve a good door" text="Put them behind one of ours, with your names on it." />
    </>
  );
}
