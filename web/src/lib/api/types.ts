/** Shapes the pages work with. The server's own shapes are described in api/openapi.json; orders.ts and studio.ts translate. */
export type SceneKind = "phone" | "video" | "cards" | "sign";
export type Product = { slug: string; kind: "website" | "video" | "cards" | "sign"; name: string; plural: string; short: string; pricePaise: number; draftWorkingDays: number; changeRounds: number; line: string; listing: string; includes: string[]; excludes: string[]; scene: SceneKind };
export type Design = { slug: string; name: string; tradition: string; style: string; names: [string, string]; city: string; greeting: string; lang: string; summary: string; story: string; art: { title: string; holder: string; licence: string; url: string }; /** The colour of the original work, then the others we have made. Only on designs that suit it. */ colours?: { first: string; others: { slug: string; name: string }[] } };

export type OrderStatus = "AWAITING_PAYMENT" | "PAID" | "BRIEF_RECEIVED" | "IN_DESIGN" | "DRAFT_READY" | "CHANGES_REQUESTED" | "APPROVED" | "DELIVERED" | "EXPIRED" | "CANCELLED";
export type WeddingFunction = { id: string; name: string; date: string; time: string; venue: string; address: string; /** Who sees it. Each group gets its own link. Empty means every guest. */ guestGroups?: string[] };
export type Photo = { id: string; name: string; bytes: number };
export type Brief = {
  one: string; two: string; first: "one" | "two";
  familyOne: string; familyTwo: string; familyOrder: "one" | "two";
  functions: WeddingFunction[]; languages: string[]; music: string; photos: Photo[]; wishes: string;
  savedAt?: string; submittedAt?: string;
};
export type ChangeRound = { draft: number; sentAt: string; changes: { area: string; wish: string }[] };
export type Order = {
  reference: string; status: OrderStatus; designSlug: string; productSlug: string; colour?: string;
  /** Copied when the order is placed, so later price changes never alter it. */
  pricePaise: number; draftWorkingDays: number; changeRounds: number;
  name: string; email: string; whatsapp: string; eventDate: string;
  placedAt: string; draftDue?: string; drafts: { number: number; sentAt: string; note: string; link: string }[]; rounds: ChangeRound[]; approvedAt?: string; refunds: { paise: number; at: string; status: "ASKED" | "PENDING" | "PROCESSED" | "FAILED"; /** Only the team sees it. */ reason?: string }[];
  paid?: { paise: number; method: string; at: string; id: string }; finalLinks: { label: string; url: string }[];
  brief: Brief; /** Sent back with every save, so two open windows cannot overwrite each other. */ briefVersion: number;
  /** The change list the customer is still writing. */
  openChanges: ChangeRound["changes"];
};
export type Shortlist = { token: string; names: [string, string]; designs: string[]; choices: { design: string; name: string }[]; expiresOn: string };
