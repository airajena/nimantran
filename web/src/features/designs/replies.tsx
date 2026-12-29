import { guests } from "@/content/guests";
/** Made-up households, so the page can show what a couple receives. */
const households = [
  { who: "Household one", group: "Family", coming: 5, food: "2 Jain" }, { who: "Household two", group: "Family", coming: 3, food: "All vegetarian" },
  { who: "College friends", group: "Friends", coming: 6, food: "1 no nuts" }, { who: "Household three", group: "Friends", coming: 0, food: "" }, { who: "Office team", group: "Office", coming: 8, food: "3 vegetarian" },
];
export function Replies() {
  const total = households.reduce((a, h) => a + h.coming, 0);
  return (
    <section className="on-dark bg-wine py-20 text-ivory lg:py-28"><div className="page grid items-center gap-14 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
      <div>
        <h2 className="h1">Three links. <em>One wedding.</em></h2>
        <p className="lead mt-5 !text-gold-pale">Each group gets its own link and sees only the functions you invite them to. Nobody at the office asks about the haldi.</p>
        <ul className="mt-8 divide-y divide-wine-bright border-y border-wine-bright">{guests.map((g) => <li key={g.kind} className="flex items-baseline justify-between gap-6 py-4"><span className="font-serif text-h2">{g.label}</span><span className="text-right text-small text-gold-pale">{g.sees}</span></li>)}</ul>
      </div>
      <figure className="bg-ivory p-6 text-ink sm:p-9">
        <div className="flex items-baseline justify-between gap-6 border-b border-line pb-5"><h3 className="h2">Replies so far</h3><p className="font-medium"><span className="font-serif text-h1 text-wine">{total}</span> coming</p></div>
        <ul className="divide-y divide-line">{households.map((h) => <li key={h.who} className="grid grid-cols-[1fr_auto] gap-x-6 py-3.5"><span className="font-medium">{h.who}</span><span className={h.coming ? "text-right font-medium text-success" : "text-right text-ink-soft"}>{h.coming ? `${h.coming} coming` : "Cannot come"}</span><span className="text-small text-ink-soft">{h.group}</span><span className="text-right text-small text-ink-soft">{h.food}</span></li>)}</ul>
        <figcaption className="mt-5 text-small text-ink-soft">A sample with made-up households. It comes with invitation websites.</figcaption>
      </figure>
    </div></section>
  );
}
