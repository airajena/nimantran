import Link from "next/link";
export function Wordmark({ light = false }: { light?: boolean }) {
  return <Link href="/" aria-label="InvitesIn3D, home" className={`font-serif text-h2 font-medium leading-none tracking-tight ${light ? "text-ivory" : "text-ink"}`}>InvitesIn<span className={light ? "text-gold-pale" : "text-wine"}>3D</span></Link>;
}
