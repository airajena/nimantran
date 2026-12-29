import Link from "next/link";
import { site } from "@/content/site";
export function Wordmark({ light = false }: { light?: boolean }) {
  return <Link href="/" aria-label={`${site.name}, home`} className={`inline-flex min-h-11 items-center font-serif text-h2 leading-none ${light ? "text-ivory" : "text-wine"}`}>{site.name}</Link>;
}
