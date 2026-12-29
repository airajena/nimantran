import Image from "next/image";
import Link from "next/link";
import { images } from "@/content/images";
/** The last word on a page: one line, one button. */
export function Closing({ title, em, text, href = "/wedding/invitation-websites", label = "See the designs" }: { title: string; em: string; text: string; href?: string; label?: string }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-wine-deep text-ivory"><Image src={images.band.file} alt="" fill sizes="100vw" className="-z-10 object-cover" />
      <div className="page py-24 text-center lg:py-32"><h2 className="h1 mx-auto max-w-3xl">{title} <em>{em}</em></h2><p className="lead mx-auto mt-5 max-w-xl !text-gold-pale">{text}</p><Link href={href} className="btn btn-light mt-9">{label}</Link></div>
    </section>
  );
}
