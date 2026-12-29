import type { Metadata } from "next";
import { Closing } from "@/components/closing";
import { Crumbs } from "@/components/crumbs";
import { SaveTheDate } from "@/features/tools/save-the-date";
export const metadata: Metadata = { title: "Save-the-date maker", description: "Type two names and a date, choose a design, and download the picture for WhatsApp.", alternates: { canonical: "/save-the-date" } };
export default function Page() {
  return (
    <>
      <div className="page pb-24 pt-6 lg:pb-32"><Crumbs items={[{ href: "/", label: "Home" }, { label: "Save-the-date maker" }]} />
        <div className="grid gap-5 pb-14 pt-8 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16"><h1 className="h1">Save the date, <em>in five minutes</em></h1><p className="lead">Type two names and a date, choose a design, and download the picture for WhatsApp.</p></div>
        <SaveTheDate />
      </div>
      <Closing title="The date is out." em="Now the invitation." text="Order it in the same design, so guests recognise it when it arrives." />
    </>
  );
}
