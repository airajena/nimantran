import type { Metadata } from "next";
import { Closing } from "@/components/closing";
import { Crumbs } from "@/components/crumbs";
import { SendingCalendar } from "@/features/tools/sending-calendar";
export const metadata: Metadata = { title: "When to send your invitation", description: "Give us the wedding day. We count back to the day each message should go out.", alternates: { canonical: "/when-to-send" } };
export default function Page() {
  return (
    <>
      <div className="page pb-24 pt-6 lg:pb-32"><Crumbs items={[{ href: "/", label: "Home" }, { label: "When to send your invitation" }]} />
        <div className="grid gap-5 pb-14 pt-8 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16"><h1 className="h1">When to send it, <em>day by day</em></h1><p className="lead">Give us the wedding day. We count back to the day each message should go out.</p></div>
        <SendingCalendar />
      </div>
      <Closing title="Start with" em="the design" text="It is the one step that everybody in the family wants to discuss." />
    </>
  );
}
