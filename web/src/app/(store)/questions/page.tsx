import type { Metadata } from "next";
import Link from "next/link";
import { QuestionsList } from "@/components/questions-list";
import { questions } from "@/content/questions";
export const metadata: Metadata = { title: "Questions", description: "Answers about ordering, changes, guests and payment.", alternates: { canonical: "/questions" } };
export default function Page() {
  return (
    <div className="page pb-28 pt-14 lg:pt-20">
      <h1 className="h1">Questions, <em>answered plainly</em></h1>
      <div className="mt-14 space-y-16">{[...new Set(questions.map((q) => q.topic))].map((t) => <section key={t} className="grid gap-x-16 gap-y-5 lg:grid-cols-[1fr_2.4fr]"><h2 className="h2">{t}</h2><QuestionsList items={questions.filter((q) => q.topic === t)} /></section>)}</div>
      <p className="lead mt-16">Something else? <Link href="/contact" className="link">Contact us</Link>.</p>
    </div>
  );
}
