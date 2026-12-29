import { call } from "./http";
import { toOrder, type BriefView, type OrderParts } from "./orders";
import type { OrderStatus } from "./types";

export type Session = { kind: "NOBODY" | "CUSTOMER" | "STAFF"; role?: "OWNER" | "DESIGNER" | null };
export const loadSession = () => call<Session>("GET", "/session");
export const signIn = (email: string, password: string, code: string) => call<Session>("POST", "/studio/session", { email, password, code });
export const signOut = () => call("DELETE", "/session");

export type QueueItem = { reference: string; status: OrderStatus; productName: string; designName: string; name: string; eventDate: string; draftDue?: string | null; placedAt: string };
type Page = { orders: QueueItem[]; next?: string | null };
/** Without a status: every order that still needs work. */
export async function loadQueue(status?: OrderStatus) {
  const all: QueueItem[] = []; let after: string | null | undefined;
  do { const page: Page = await call<Page>("GET", `/studio/orders?${new URLSearchParams({ size: "50", ...(status ? { status } : {}), ...(after ? { after } : {}) })}`); all.push(...page.orders); after = page.next; } while (after && all.length < 500);
  return all;
}
export const loadStudioOrder = async (reference: string) => { const all = await call<OrderParts & { brief: BriefView }>("GET", `/studio/orders/${encodeURIComponent(reference)}`); return toOrder(all, all.brief); };
const on = (reference: string) => `/studio/orders/${encodeURIComponent(reference)}`;
export const startDesign = (reference: string) => call("POST", `${on(reference)}/start`);
export const sendDraft = (reference: string, link: string, note: string) => call("POST", `${on(reference)}/drafts`, { link, note });
export const deliver = (reference: string, links: { label: string; url: string }[]) => call("POST", `${on(reference)}/delivery`, { links });
export const cancelOrder = (reference: string, reason: string) => call("POST", `${on(reference)}/cancellation`, { reason });
export const refund = (reference: string, amountPaise: number, reason: string, code: string, key: string) => call("POST", `${on(reference)}/refunds`, { amountPaise, reason, code }, { key });
export const photoAddress = (reference: string, id: string) => `/api${on(reference)}/photos/${id}`;

export type Review = { id: string; problem: string; razorpayPaymentId?: string; razorpayOrderId?: string; amountPaise: number; noticedAt: string };
export const loadReviews = () => call<Review[]>("GET", "/studio/payment-reviews");
export const resolveReview = (id: string, note: string) => call("POST", `/studio/payment-reviews/${id}/resolution`, { note });

export type Message = { id: string; kind: "CONTACT" | "CUSTOM"; name: string; email?: string | null; whatsapp?: string | null; eventDate?: string | null; message: string; receivedAt: string };
export const loadMessages = () => call<Message[]>("GET", "/studio/enquiries");
export const markAnswered = (id: string) => call("POST", `/studio/enquiries/${id}/answered`);
