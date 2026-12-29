import type { ReactNode } from "react";
export function LegalPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return <div className="page pb-28 pt-14 lg:pt-20"><div className="mx-auto max-w-3xl"><p className="border-l-4 border-gold bg-white px-5 py-4 text-small">Draft for legal review. A lawyer must read this page before the shop opens.</p><h1 className="h1 mt-9">{title}</h1><p className="lead mt-4">{lead}</p><div className="legal">{children}</div></div></div>;
}
