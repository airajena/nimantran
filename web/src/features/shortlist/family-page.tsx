"use client";
import Link from "next/link";
import { useState } from "react";
import { Scene } from "@/components/scene";
import { TextField } from "@/components/field";
import { Wordmark } from "@/components/wordmark";
import { designBySlug } from "@/content/designs";
import { family } from "@/content/family";
import { site } from "@/content/site";
import { choose, useMe, useReady, useShortlist } from "@/lib/api";
import { isoDay } from "@/lib/dates";
import { cleanName } from "@/lib/names";

/** Opened from WhatsApp by parents. Large text, one thing to do, nothing to learn. */
export function FamilyPage({ token }: { token: string }) {
  const ready = useReady(), list = useShortlist(), me = useMe();
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const mine = list?.choices.find((c) => c.id === me);
  const [typed, setTyped] = useState<string | null>(null);
  const name = typed ?? mine?.name ?? "";
  const t = family[language];
  const found = list && list.token === token && list.expiresOn >= isoDay(new Date());
  const names = list?.names.map((n) => n.trim()).filter(Boolean) ?? [];
  return (
    <div lang={t.lang} className="text-lead">
      <header className="border-b border-line"><div className="page flex h-20 items-center justify-between"><Wordmark /><button type="button" lang={language === "en" ? "hi" : "en"} className="link min-h-12 text-body font-medium" onClick={() => setLanguage(language === "en" ? "hi" : "en")}>{t.other}</button></div></header>
      <main id="main" className="page min-h-[70vh] pb-24 pt-10" aria-busy={!ready}>
        {ready && !found && <div className="mx-auto max-w-xl py-16 text-center"><h1 className="h1">{t.gone}</h1><p className="mt-5">{t.goneText}</p>{!site.termsConfirmed && <p className="hint">{t.preview}</p>}</div>}
        {ready && found && (
          <>
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="h1"><em>{names.join(` ${t.and} `)}</em> {t.title}</h1>
              <p className="mt-5">{t.ask}</p>
              <div className="mx-auto mt-7 max-w-sm text-left"><TextField label={<span className="text-body">{t.name}</span>} value={name} autoComplete="given-name" onChange={(e) => setTyped(cleanName(e.target.value))} onBlur={() => mine && choose(mine.design, name.trim())} /></div>
            </div>
            <p role="status" className={mine ? "mx-auto mt-8 max-w-2xl border-l-4 border-marigold bg-white px-6 py-4 font-medium" : ""}>{mine ? t.thanks : ""}</p>
            <ul className="mx-auto mt-10 grid max-w-5xl gap-x-10 gap-y-14 md:grid-cols-2">
              {list.designs.map((slug, i) => { const d = designBySlug(slug)!, chosen = mine?.design === slug; return (
                <li key={slug}>
                  <div className={chosen ? "picked" : ""}><Scene name={`phone-${slug}`} design={d} given={list.names} alt={`${d.name}, on a phone`} sizes="(min-width: 48rem) 30rem, 100vw" priority={i === 0} /></div>
                  <div className="mt-4 flex items-baseline justify-between gap-4"><h2 className="h2">{d.name}</h2><Link href={`/demo/${slug}`} className="link inline-flex min-h-12 items-center font-medium">{t.demo}</Link></div>
                  <button type="button" aria-pressed={chosen} aria-label={`${chosen ? t.chosen : t.like}: ${d.name}`} className={`btn mt-3 min-h-16 w-full text-lead normal-case tracking-normal ${chosen ? "btn-outline" : "btn-primary"}`} onClick={() => choose(slug, name.trim())}>{chosen ? t.chosen : t.like}</button>
                </li>); })}
            </ul>
          </>
        )}
        <p className="mt-20 border-t border-line pt-8 text-center text-body"><Link href="/shortlist" className="link inline-flex min-h-12 items-center">{t.make}</Link></p>
      </main>
    </div>
  );
}
