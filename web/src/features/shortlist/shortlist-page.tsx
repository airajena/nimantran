"use client";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { Scene } from "@/components/scene";
import { ShareLink } from "@/components/share-link";
import { designBySlug } from "@/content/designs";
import { ClearNames, NameFields } from "@/features/designs/name-fields";
import { setShared, togglePick, useNames, usePicks, useReady, useShared } from "@/lib/api";
import { problemText, useLoad } from "@/lib/api/http";
import { deleteShortlist, loadShortlist, shareShortlist } from "@/lib/api/shortlists";
import type { Shortlist } from "@/lib/api/types";
import { longDate } from "@/lib/dates";
import { ShortlistPeek } from "../home/shortlist-peek";

export function ShortlistPage() {
  const ready = useReady(), picks = usePicks(), shared = useShared();
  if (!ready) return <div className="page min-h-[70vh] py-16" aria-busy="true"><h1 className="h1">Your family shortlist</h1></div>;
  if (shared) return <SharedList />;
  return picks.length ? <Choosing picks={picks} /> : <Empty />;
}

const REFRESH = 20_000;
/** Asks again while the page is in view, so new choices appear by themselves. */
function SharedList() {
  const { data, error, reload } = useLoad(loadShortlist, REFRESH);
  if (data) return <Shared list={data} />;
  return (
    <div className="page min-h-[70vh] py-16" aria-busy={!error}><h1 className="h1">Your family shortlist</h1>
      {error && <><p role="alert" className="lead mt-5 max-w-lg">{error.message}</p><button type="button" className="btn btn-primary mt-8" onClick={() => (error.status === 404 ? setShared(false) : void reload())}>{error.status === 404 ? "Go to your shortlist" : "Try again"}</button></>}</div>
  );
}

function Empty() {
  return (
    <div className="page grid items-center gap-14 py-14 lg:grid-cols-[1.3fr_1fr] lg:py-20">
      <div>
        <h1 className="h1">Let the <em>whole family</em> choose</h1>
        <p className="lead mt-6 max-w-lg">Add up to four designs. We put your names on each, and you send one link on WhatsApp.</p>
        <ol className="mt-8 max-w-lg divide-y divide-line border-y border-line">{["Tap “Add to shortlist” on the designs you like.", "Come back here and tap “Ask the family”.", "Watch the choices come in, then order the favourite."].map((t, i) => <li key={t} className="flex gap-5 py-4"><span aria-hidden="true" className="font-serif text-lead text-gold-text">{i + 1}</span>{t}</li>)}</ol>
        <Link href="/wedding/invitation-websites" className="btn btn-primary mt-9">See the designs</Link>
      </div>
      <ShortlistPeek className="mx-auto w-72" />
    </div>
  );
}

function Choosing({ picks }: { picks: string[] }) {
  const names = useNames();
  const [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const missing = !names.every((n) => n.trim());
  const ask = async () => {
    if (missing) { setProblem("Type both names, so the family knows whose wedding this is."); return; }
    setBusy(true); setProblem(""); try { await shareShortlist([names[0].trim(), names[1].trim()], picks); setShared(true); window.scrollTo(0, 0); } catch (e) { setProblem(problemText(e)); setBusy(false); }
  };
  return (
    <div className="page grid gap-14 py-14 lg:grid-cols-[1.7fr_1fr] lg:gap-16 lg:py-20">
      <div>
        <h1 className="h1">Your family <em>shortlist</em></h1>
        <p className="mt-3 text-ink-soft" role="status">{picks.length} of 4 designs</p>
        <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
          {picks.map((slug) => { const d = designBySlug(slug)!; return (
            <li key={slug}>
              <Link href={`/designs/${slug}`} className="group block"><Scene name={`phone-${slug}`} design={d} alt={`${d.name}, on a phone`} sizes="(min-width: 64rem) 26rem, (min-width: 40rem) 45vw, 100vw" /><span className="mt-4 block font-serif text-h2 underline-offset-8 group-hover:underline group-hover:decoration-gold group-hover:decoration-1">{d.name}</span></Link>
              <button type="button" className="link min-h-11 text-small font-medium" aria-label={`Remove ${d.name} from the family shortlist`} onClick={() => togglePick(slug)}>Remove</button>
            </li>); })}
        </ul>
        {picks.length < 4 && <p className="mt-10"><Link href="/wedding/invitation-websites" className="link inline-flex min-h-11 items-center font-medium">Add another design</Link></p>}
      </div>
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="bg-blush p-6 sm:p-8">
          <h2 className="h2">Whose wedding is it?</h2>
          <div className="mt-5"><NameFields stacked /></div><ClearNames />
          <button type="button" className="btn btn-primary mt-5 w-full" disabled={busy} onClick={() => void ask()}>Ask the family</button>
          <p role="alert" className="problem">{problem}</p>
          <p className="mt-3 text-small">Anyone with this link can see your names and shortlist. You can delete it at any time, and it ends by itself after 30 days.</p>
        </div>
      </aside>
    </div>
  );
}

function Shared({ list }: { list: Shortlist }) {
  const [asking, setAsking] = useState(false), [problem, setProblem] = useState("");
  const drop = async () => { try { await deleteShortlist(); setShared(false); } catch (e) { setProblem(problemText(e)); } };
  const count = (slug: string) => list.choices.filter((c) => c.design === slug);
  const best = Math.max(...list.designs.map((d) => count(d).length));
  const ordered = [...list.designs].sort((a, b) => count(b).length - count(a).length);
  const total = list.choices.length;
  return (
    <div className="page py-14 lg:py-20">
      <div className="grid gap-10 border-b border-line pb-12 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16">
        <div>
          <h1 className="h1">{total ? <>The family is <em>choosing</em></> : <>Your link is <em>ready to send</em></>}</h1>
          <p className="lead mt-5 max-w-lg">{total ? `${total} ${total === 1 ? "person has" : "people have"} chosen so far. New choices show here by themselves.` : "Send it to the family group. Each person taps the design they like, and you see it here."}</p>
        </div>
        <div>
          <ShareLink path={`/s/${list.token}`} message="Which invitation do you like? Please tap your favourite:" primary={!total} />
          <p className="text-small text-ink-soft">Anyone with this link can see your names and shortlist. It ends on {longDate(list.expiresOn)}.</p>
          <div className="flex flex-wrap gap-x-7"><Link href={`/s/${list.token}`} className="link inline-flex min-h-11 items-center text-small font-medium">See what they see</Link><button type="button" className="link min-h-11 text-small font-medium" onClick={() => setAsking(true)}>Delete the link</button></div>
        </div>
      </div>
      <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {ordered.map((slug) => { const d = designBySlug(slug)!, votes = count(slug), named = votes.map((v) => v.name).filter(Boolean), leads = best > 0 && votes.length === best; return (
          <li key={slug}>
            <div className={leads ? "picked" : ""}><Scene name={`phone-${slug}`} design={d} given={list.names} alt={`${d.name}, on a phone`} sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 100vw" /></div>
            <p className="mt-4 flex items-baseline justify-between gap-3"><span className="font-serif text-h2">{d.name}</span>{leads && <span className="text-small font-medium text-wine">Favourite</span>}</p>
            <p className="mt-1 text-small text-ink-soft">{votes.length === 0 ? "No one yet" : `${votes.length} ${votes.length === 1 ? "person likes" : "people like"} this${named.length ? `: ${named.join(", ")}` : ""}`}</p>
            <Link href={`/designs/${slug}`} className={leads ? "btn btn-primary mt-4 w-full" : "link inline-flex min-h-11 items-center text-small font-medium"}>{leads ? `Go to ${d.name}` : "See this design"}</Link>
          </li>); })}
      </ul>
      <Modal open={asking} onClose={() => setAsking(false)} title="Delete this link?" back="Keep it" actions={<button type="button" className="btn btn-primary" onClick={() => void drop()}>Delete the link</button>}><p>The link stops working for everyone, and the choices are deleted with it. Your designs stay in your shortlist.</p><p role="alert" className="problem">{problem}</p></Modal>
    </div>
  );
}
