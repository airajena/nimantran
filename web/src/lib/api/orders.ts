import { call } from "./http";
import type { Brief, ChangeRound, Order, OrderStatus, Photo } from "./types";

type Changes = ChangeRound["changes"];
export type BriefView = { version: number; content: Omit<Brief, "photos" | "savedAt" | "submittedAt">; savedAt?: string | null; submittedAt?: string | null; photos: Photo[] };
export type OrderParts = {
  order: Omit<Order, "drafts" | "rounds" | "refunds" | "brief" | "briefVersion" | "openChanges" | "finalLinks" | "paid" | "colour" | "draftDue" | "approvedAt"> & { status: OrderStatus; colour?: string | null; draftDue?: string | null; approvedAt?: string | null };
  payment?: { razorpayPaymentId: string; amountPaise: number; method?: string | null; capturedAt: string } | null;
  refunds: { amountPaise: number; status: Order["refunds"][number]["status"]; askedAt: string; reason?: string }[];
  delivery: { drafts: Order["drafts"]; rounds: ChangeRound[]; openChanges: Changes; finalLinks: Order["finalLinks"] };
};
export const toBrief = (b: BriefView): Brief => ({ ...b.content, photos: b.photos, savedAt: b.savedAt ?? undefined, submittedAt: b.submittedAt ?? undefined });
export const toOrder = ({ order, payment, refunds, delivery }: OrderParts, brief: BriefView): Order => ({
  ...order, ...delivery, colour: order.colour ?? undefined, draftDue: order.draftDue ?? undefined, approvedAt: order.approvedAt ?? undefined, brief: toBrief(brief), briefVersion: brief.version,
  paid: payment ? { paise: payment.amountPaise, method: payment.method ?? "", at: payment.capturedAt, id: payment.razorpayPaymentId } : undefined,
  refunds: refunds.map((r) => ({ paise: r.amountPaise, status: r.status, at: r.askedAt, reason: r.reason })),
});
/** Failed refunds never left us, so they do not count. */
export const refunded = (order: Pick<Order, "refunds">) => order.refunds.reduce((sum, r) => sum + (r.status === "FAILED" ? 0 : r.paise), 0);

export const loadMyOrder = async () => { const [parts, brief] = await Promise.all([call<OrderParts>("GET", "/my-order"), call<BriefView>("GET", "/my-order/brief")]); return toOrder(parts, brief); };
export type NewOrder = { designSlug: string; productSlug: string; colour?: string; name: string; email: string; whatsapp: string; eventDate: string; noticeVersion: string };
/** The same key for the same request: pressing twice, or trying again after a lost connection, never makes two orders. */
export const placeOrder = (order: NewOrder, key: string) => call<{ reference: string; pricePaise: number }>("POST", "/orders", order, { key });

export type PaymentStart = { keyId: string; gatewayOrderId: string; amountPaise: number; currency: string; reference: string; simulated: boolean };
export const startPayment = () => call<PaymentStart>("POST", "/my-order/payment");
export const confirmPayment = (razorpayPaymentId: string, razorpaySignature: string) => call<{ paid: boolean }>("POST", "/my-order/payment/confirmation", { razorpayPaymentId, razorpaySignature });
/** Exists only while the API runs on a developer's computer without Razorpay keys. */
export const payWithoutMoney = () => call<{ paid: boolean }>("POST", "/dev/payment");
export const isPaid = async () => (await call<OrderParts>("GET", "/my-order")).order.status !== "AWAITING_PAYMENT";

export function saveBrief(version: number, brief: Brief, last?: boolean) {
  const { one, two, first, familyOne, familyTwo, familyOrder, functions, languages, music, wishes } = brief;
  return call<BriefView>("PUT", "/my-order/brief", { version, content: { one, two, first, familyOne, familyTwo, familyOrder, languages, music, wishes, functions: functions.map((f) => ({ ...f, guestGroups: f.guestGroups ?? [] })) } }, { last });
}
export const submitBrief = (version: number) => call<BriefView>("POST", "/my-order/brief/submission", { version });
export const addPhoto = (file: File) => { const form = new FormData(); form.set("file", file); return call<Photo>("POST", "/my-order/brief/photos", form); };
export const removePhoto = (id: string) => call("DELETE", `/my-order/brief/photos/${id}`);

export const saveChanges = (changes: Changes) => call("PUT", "/my-order/open-changes", { changes });
export const sendRound = (draft: number, changes: Changes) => call("POST", `/my-order/drafts/${draft}/change-round`, { changes });
export const approveDraft = (draft: number) => call("POST", `/my-order/drafts/${draft}/approval`, { namesChecked: true, datesChecked: true, venuesChecked: true });

export const askForLink = (email: string) => call("POST", "/access/links", { email });
export const renewLink = (token: string) => call("POST", "/access/links/renewal", { token });
/** Uses the link up and opens the order in this browser. */
export const openWithLink = (token: string) => call("POST", "/access/sessions", { token });
