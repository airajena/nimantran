import { questions } from "@/content/questions";
export function QuestionsList({ items = questions }: { items?: typeof questions }) {
  return (
    <div className="border-t border-field">
      {items.map((item) => (
        <details key={item.q} className="group border-b border-line">
          <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 font-serif text-lead font-medium [&::-webkit-details-marker]:hidden">{item.q}<span aria-hidden="true" className="relative size-4 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-wine after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-wine after:transition-opacity group-open:after:opacity-0" /></summary>
          <p className="max-w-[62ch] pb-7 text-ink-soft">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
