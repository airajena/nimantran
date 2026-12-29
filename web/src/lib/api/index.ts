"use client";
/**
 * Everything the pages can ask for. TODAY THIS IS A MOCK that keeps its data in this browser, so the whole
 * journey can be tried without a server. The backend phase replaces the bodies with calls to /api.
 */
import { useSyncExternalStore } from "react";
import { designBySlug } from "@/content/designs";
import { products, productBySlug } from "@/content/products";
import { addWorkingDays, isoDay } from "@/lib/dates";
import { canMove, roundsLeft } from "@/lib/order-rules";
import type { Brief, ChangeRound, Order, OrderStatus, Shortlist } from "./types";

type Store = { names: [string, string]; picks: string[]; shortlist: Shortlist | null; me: string; myOrder: string | null; orders: Order[]; studio: boolean; edits?: Edits };
/** Catalogue changes made in Studio. In the preview they do not reach the shop pages. */
export type Edits = { products: Record<string, { pricePaise: number; draftWorkingDays: number; changeRounds: number }>; designs: Record<string, { name: string; summary: string; shown: boolean }> };
const KEY = "invitesin3d.preview.v1";
const LIMIT = 4;

const emptyBrief = (one = "", two = ""): Brief => ({ one, two, first: "one", familyOne: "", familyTwo: "", familyOrder: "one", functions: [], languages: ["English"], music: "", photos: [], wishes: "" });
const sampleOrder = (reference: string, status: OrderStatus, designSlug: string, productIndex: number, name: string, days: number, extra: Partial<Order> = {}): Order => {
  const product = products[productIndex]; const [one, two] = designBySlug(designSlug)!.names; const placed = new Date(Date.now() - days * 86_400_000);
  return {
    reference, status, designSlug, productSlug: product.slug, pricePaise: product.pricePaise, draftWorkingDays: product.draftWorkingDays, changeRounds: product.changeRounds, name, email: "sample@example.com", whatsapp: "+91 00000 00000",
    eventDate: isoDay(new Date(Date.now() + (60 - days * 3) * 86_400_000)), placedAt: placed.toISOString(), draftDue: status === "PAID" ? undefined : addWorkingDays(isoDay(placed), product.draftWorkingDays), drafts: [], rounds: [], refunds: [], sample: true,
    brief: { ...emptyBrief(one, two), familyOne: "Sample family one", familyTwo: "Sample family two", languages: ["English", "Hindi"], functions: [{ id: "a", name: "Sangeet", date: "", time: "19:00", venue: "Sample venue", address: "" }, { id: "b", name: "Wedding", date: "", time: "20:30", venue: "Sample venue", address: "" }], wishes: "Sample wish: please keep the grandparents' names first." }, ...extra,
  };
};
const seed = (): Store => ({
  names: ["", ""], picks: [], shortlist: null, me: crypto.randomUUID(), myOrder: null, studio: false,
  orders: [
    sampleOrder("INV-7K4M-92QX", "BRIEF_RECEIVED", "bagicha", 0, "Sample customer A", 6), sampleOrder("INV-3TRD-81HB", "IN_DESIGN", "rani", 2, "Sample customer B", 3),
    sampleOrder("INV-9WQE-45LM", "CHANGES_REQUESTED", "jharokha", 0, "Sample customer C", 9, { drafts: [{ number: 1, sentAt: new Date(Date.now() - 2 * 86_400_000).toISOString(), note: "First draft" }], rounds: [{ draft: 1, sentAt: new Date().toISOString(), changes: [{ area: "Names", wish: "Sample change: one n in Ananya" }] }] }),
    sampleOrder("INV-2PLK-77VC", "PAID", "phulkari", 1, "Sample customer D", 1), sampleOrder("INV-5MNB-30ZX", "APPROVED", "kantha", 3, "Sample customer E", 8, { drafts: [{ number: 1, sentAt: new Date().toISOString(), note: "First draft" }], approvedAt: new Date().toISOString() }),
  ],
});

const server: Store = { names: ["", ""], picks: [], shortlist: null, me: "", myOrder: null, orders: [], studio: false };
let store: Store | null = null;
const listeners = new Set<() => void>();
function read(): Store {
  if (store) return store;
  try { const saved = localStorage.getItem(KEY); store = saved ? (JSON.parse(saved) as Store) : seed(); } catch { store = seed(); }
  return store;
}
function write(change: (s: Store) => Store) {
  store = change(read());
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* Private browsing: the preview still works until the tab closes. */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === KEY) { store = null; l(); } };
  listeners.add(l); addEventListener("storage", other);
  return () => { listeners.delete(l); removeEventListener("storage", other); };
};
const useStore = () => useSyncExternalStore(subscribe, read, () => server);
/** False while the server's version is on screen, true once this browser's data is known. */
export const useReady = () => useSyncExternalStore(subscribe, () => true, () => false);

// Names and shortlist
export const useNames = () => useStore().names;
export const setNames = (names: [string, string]) => write((s) => ({ ...s, names }));
export const usePicks = () => useStore().picks;
export function togglePick(slug: string): "added" | "removed" | "full" {
  const { picks } = read();
  if (picks.includes(slug)) { write((s) => ({ ...s, picks: picks.filter((p) => p !== slug) })); return "removed"; }
  if (picks.length >= LIMIT) return "full";
  write((s) => ({ ...s, picks: [...picks, slug] })); return "added";
}
export const useShortlist = () => useStore().shortlist;
export function shareShortlist(names: [string, string]) {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  write((s) => ({ ...s, shortlist: { token, names, designs: s.picks, choices: [], expiresOn: isoDay(new Date(Date.now() + 30 * 86_400_000)) } }));
}
export const deleteShortlist = () => write((s) => ({ ...s, shortlist: null }));
export const useMe = () => useStore().me;
export const choose = (design: string, name: string) => write((s) => s.shortlist ? { ...s, shortlist: { ...s.shortlist, choices: [...s.shortlist.choices.filter((c) => c.id !== s.me), { id: s.me, design, name }] } } : s);

// Orders
const reference = () => { const a = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; const r = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => a[b % 32]).join(""); return `INV-${r.slice(0, 4)}-${r.slice(4)}`; };
export type NewOrder = { designSlug: string; productSlug: string; colour?: string; name: string; email: string; whatsapp: string; eventDate: string };
export function placeOrder(input: NewOrder) {
  const product = productBySlug(input.productSlug); if (!product || !designBySlug(input.designSlug)) throw new Error("That design is no longer available.");
  const open = read().orders.find((o) => o.reference === read().myOrder && o.status === "AWAITING_PAYMENT" && o.designSlug === input.designSlug && o.productSlug === input.productSlug);
  if (open) { patch(open.reference, () => input); return open.reference; }
  const [one, two] = read().names;
  const order: Order = { ...input, reference: reference(), status: "AWAITING_PAYMENT", pricePaise: product.pricePaise, draftWorkingDays: product.draftWorkingDays, changeRounds: product.changeRounds, placedAt: new Date().toISOString(), drafts: [], rounds: [], refunds: [], brief: { ...emptyBrief(one, two), functions: [{ id: crypto.randomUUID(), name: "Wedding", date: input.eventDate, time: "", venue: "", address: "" }] } };
  write((s) => ({ ...s, myOrder: order.reference, orders: [order, ...s.orders] })); return order.reference;
}
const patch = (ref: string, change: (o: Order) => Partial<Order>) => write((s) => ({ ...s, orders: s.orders.map((o) => (o.reference === ref ? { ...o, ...change(o) } : o)) }));
function move(ref: string, to: OrderStatus, change: (o: Order) => Partial<Order> = () => ({})) {
  const order = read().orders.find((o) => o.reference === ref); if (!order || !canMove(order.status, to)) throw new Error("This order has moved on. Reload the page to see where it is.");
  patch(ref, (o) => ({ ...change(o), status: to }));
}
export const useMyOrder = () => { const s = useStore(); return s.orders.find((o) => o.reference === s.myOrder) ?? null; };
export const useOrders = () => useStore().orders;
export const pay = (ref: string) => move(ref, "PAID");
export const saveBrief = (ref: string, brief: Brief) => patch(ref, (o) => ({ brief: { ...brief, submittedAt: o.brief.submittedAt, savedAt: new Date().toISOString() } }));
export const submitBrief = (ref: string) => move(ref, "BRIEF_RECEIVED", (o) => ({ brief: { ...o.brief, submittedAt: new Date().toISOString() }, draftDue: addWorkingDays(isoDay(new Date()), o.draftWorkingDays) }));
export const startDesign = (ref: string) => move(ref, "IN_DESIGN");
export const sendDraft = (ref: string, note: string) => move(ref, "DRAFT_READY", (o) => ({ drafts: [...o.drafts, { number: o.drafts.length + 1, sentAt: new Date().toISOString(), note }] }));
export const sendRound = (ref: string, changes: ChangeRound["changes"]) => {
  const order = read().orders.find((o) => o.reference === ref); if (!order || roundsLeft(order) === 0) throw new Error("There are no change rounds left on this order.");
  move(ref, "CHANGES_REQUESTED", (o) => ({ openChanges: [], rounds: [...o.rounds, { draft: o.drafts.length, sentAt: new Date().toISOString(), changes }] }));
};
export const saveChanges = (ref: string, openChanges: ChangeRound["changes"]) => patch(ref, () => ({ openChanges }));
export const approveDraft = (ref: string) => move(ref, "APPROVED", () => ({ approvedAt: new Date().toISOString() }));
export const deliver = (ref: string) => move(ref, "DELIVERED");
export const cancelOrder = (ref: string) => move(ref, "CANCELLED");
export function refund(ref: string, paise: number, reason: string) {
  const order = read().orders.find((o) => o.reference === ref); const left = order ? order.pricePaise - order.refunds.reduce((a, r) => a + r.paise, 0) : 0;
  if (!(paise > 0) || paise > left) throw new Error("A refund cannot be more than what is left of the payment.");
  if (!reason.trim()) throw new Error("Write a reason. It goes into the record.");
  patch(ref, (o) => ({ refunds: [...o.refunds, { paise, reason, at: new Date().toISOString() }] }));
}
export type Enquiry = { kind: "question" | "custom"; name: string; reach: string; eventDate?: string; message: string };
/** In the preview nothing leaves this browser, and the page says so. */
export const sendEnquiry = async (enquiry: Enquiry) => { if (!enquiry.message.trim()) throw new Error("Write a few words first."); };
// Studio sign-in is only a door handle in the preview. Real accounts and codes come with the backend.
export const useStudio = () => useStore().studio;
export const setStudio = (studio: boolean) => write((s) => ({ ...s, studio }));
const noEdits: Edits = { products: {}, designs: {} };
export const useEdits = () => useStore().edits ?? noEdits;
export const saveProduct = (slug: string, value: Edits["products"][string]) => write((s) => ({ ...s, edits: { ...(s.edits ?? noEdits), products: { ...s.edits?.products, [slug]: value } } }));
export const saveDesign = (slug: string, value: Edits["designs"][string]) => write((s) => ({ ...s, edits: { ...(s.edits ?? noEdits), designs: { ...s.edits?.designs, [slug]: value } } }));
export const resetPreview = () => { localStorage.removeItem(KEY); store = null; listeners.forEach((l) => l()); };
