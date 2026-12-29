"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Scene } from "@/components/scene";
import { TextField } from "@/components/field";
import { Wordmark } from "@/components/wordmark";
import { designBySlug } from "@/content/designs";
import { family } from "@/content/family";
import { problemText, useLoad } from "@/lib/api/http";
import { choose, loadFamily, type FamilyView } from "@/lib/api/shortlists";
import { cleanName } from "@/lib/names";

/** Opened from WhatsApp by parents. Large text, one thing to do, nothing to learn. */
export function FamilyPage({ token }: { token: string }) {
  const { data, error, reload } = useLoad(useCallback(() => loadFamily(token), [token]));
  const [language, setLanguage] = useState<"en" | "hi">("en"), [answered, setAnswered] = useState<FamilyView>(), [name, setName] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const list = answered ?? data, mine = list?.myChoice, gone = !list && error?.status === 404;
  const t = family[language], names = list?.names.map((n) => n.trim()).filter(Boolean) ?? [];
  const pick = async (design: string) => { setBusy(true); setProblem(""); try { setAnswered(await choose(token, design, name.trim())); } catch (e) { setProblem(problemText(e)); } setBusy(false); };
  return (
    <div lang={t.lang} className="text-lead">
      <header className="border-b border-line"><div className="page flex h-20 items-center justify-between"><Wordmark /><button type="button" lang={language === "en" ? "hi" : "en"} className="link min-h-12 text-body font-medium" onClick={() => setLanguage(language === "en" ? "hi" : "en")}>{t.other}</button></div></header>
      <main id="main" className="page min-h-[70vh] pb-24 pt-10" aria-busy={!list && !error}>
        {gone && <div className="mx-auto max-w-xl py-16 text-center"><h1 className="h1">{t.gone}</h1><p className="mt-5">{t.goneText}</p></div>}
        {!list && error && !gone && <div className="mx-auto max-w-xl py-16 text-center"><h1 className="h1">{t.failed}</h1><button type="button" className="btn btn-primary mt-8" onClick={() => void reload()}>{t.retry}</button></div>}
        {list && (
          <>
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="h1"><em>{names.join(` ${t.and} `)}</em> {t.title}</h1>
              <p className="mt-5">{t.ask}</p>
              <div className="mx-auto mt-7 max-w-sm text-left"><TextField label={<span className="text-body">{t.name}</span>} value={name} autoComplete="given-name" onChange={(e) => setName(cleanName(e.target.value))} onBlur={() => { if (mine && name.trim()) void pick(mine); }} /></div>
            </div>
            <p role="status" className={mine ? "mx-auto mt-8 max-w-2xl border-l-4 border-marigold bg-white px-6 py-4 font-medium" : ""}>{mine ? t.thanks : ""}</p>
            <div role="alert">{problem && <p className="mx-auto mt-8 max-w-2xl border-l-4 border-error bg-white px-6 py-4">{t.failed}</p>}</div>
            <ul className="mx-auto mt-10 grid max-w-5xl gap-x-10 gap-y-14 md:grid-cols-2">
              {list.designs.map((slug, i) => { const d = designBySlug(slug)!, chosen = mine === slug; return (
                <li key={slug}>
                  <div className={chosen ? "picked" : ""}><Scene name={`phone-${slug}`} design={d} given={list.names} alt={`${d.name}, on a phone`} sizes="(min-width: 48rem) 30rem, 100vw" priority={i === 0} /></div>
                  <div className="mt-4 flex items-baseline justify-between gap-4"><h2 className="h2">{d.name}</h2><Link href={`/demo/${slug}`} className="link inline-flex min-h-12 items-center font-medium">{t.demo}</Link></div>
                  <button type="button" aria-pressed={chosen} disabled={busy} aria-label={`${chosen ? t.chosen : t.like}: ${d.name}`} className={`btn mt-3 min-h-16 w-full text-lead normal-case tracking-normal ${chosen ? "btn-outline" : "btn-primary"}`} onClick={() => void pick(slug)}>{chosen ? t.chosen : t.like}</button>
                </li>); })}
            </ul>
          </>
        )}
        <p className="mt-20 border-t border-line pt-8 text-center text-body"><Link href="/shortlist" className="link inline-flex min-h-12 items-center">{t.make}</Link></p>
      </main>
    </div>
  );
}
