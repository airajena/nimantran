"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main id="main" className="page flex min-h-[80dvh] max-w-3xl flex-col items-start justify-center"><h1 className="h1">Something went wrong <em>on our side</em></h1><p className="lead mt-5">What you typed before this is saved in your browser. Try once more. If it happens again, tell us which page you were on.</p><div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3"><button type="button" className="btn btn-primary" onClick={reset}>Try again</button><Link href="/contact" className="link inline-flex min-h-11 items-center font-medium">Contact us</Link></div></main>;
}
