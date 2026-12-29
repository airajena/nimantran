import type { Product } from "@/lib/api/types";

/** Prices come from the brief. Days and change rounds are samples until the owner confirms them. */
export const products: Product[] = [
  {
    slug: "invitation-websites", kind: "website", name: "3D invitation website", plural: "Invitation websites", short: "Website", pricePaise: 499900, draftWorkingDays: 5, changeRounds: 2,
    line: "A private link your guests open on their phone. The doors part, and everything about the wedding is inside.",
    listing: "Your guests tap a link, the doors open, and they find your functions, maps and RSVP.",
    includes: ["Opening doors in the design you choose", "Every function with its own time, venue and map", "RSVP, with replies kept in one place", "One Indian language beside English", "Your own photos and music"],
    excludes: ["A custom web address", "Printing"],
    scene: "phone",
  },
  {
    slug: "video-invitations", kind: "video", name: "Video invitation", plural: "Video invitations", short: "Video", pricePaise: 149900, draftWorkingDays: 4, changeRounds: 2,
    line: "A vertical video, ready to forward on WhatsApp.",
    listing: "A vertical film of your invitation, sized for WhatsApp and Instagram.",
    includes: ["Vertical MP4 that WhatsApp accepts", "Names, dates and venues for each function", "One Indian language beside English"],
    excludes: ["Filming", "Songs you do not have the right to use"],
    scene: "video",
  },
  {
    slug: "function-cards", kind: "cards", name: "Function cards", plural: "Function cards", short: "Cards", pricePaise: 79900, draftWorkingDays: 3, changeRounds: 2,
    line: "A matching card for haldi, mehndi, sangeet, wedding and reception.",
    listing: "One matching card for each function, to send on the right day to the right people.",
    includes: ["Up to five cards", "Images for WhatsApp", "PDFs you can print", "One Indian language beside English"],
    excludes: ["Printing and delivery"],
    scene: "cards",
  },
  {
    slug: "welcome-signs", kind: "sign", name: "Welcome sign set", plural: "Welcome signs", short: "Sign", pricePaise: 99900, draftWorkingDays: 3, changeRounds: 2,
    line: "Print-ready signs for the entrance, the functions and the tables.",
    listing: "Print-ready files for the entrance, the functions and the tables.",
    includes: ["Welcome sign, function signs and table cards", "Print-ready PDFs with bleed", "A size guide for your printer"],
    excludes: ["Printing, frames and easels"],
    scene: "sign",
  },
];
export const productBySlug = (slug: string) => products.find((p) => p.slug === slug);
