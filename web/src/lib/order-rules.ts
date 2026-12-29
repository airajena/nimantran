import type { Order, OrderStatus } from "./api/types";

/** The one list of allowed moves. The backend will own these rules; the mock follows the same ones. */
const moves: Record<OrderStatus, OrderStatus[]> = {
  AWAITING_PAYMENT: ["PAID", "CANCELLED"], PAID: ["BRIEF_RECEIVED", "CANCELLED"], BRIEF_RECEIVED: ["IN_DESIGN", "CANCELLED"], IN_DESIGN: ["DRAFT_READY", "CANCELLED"],
  DRAFT_READY: ["CHANGES_REQUESTED", "APPROVED", "CANCELLED"], CHANGES_REQUESTED: ["IN_DESIGN", "CANCELLED"], APPROVED: ["DELIVERED", "CANCELLED"], DELIVERED: [], CANCELLED: [],
};
export const canMove = (from: OrderStatus, to: OrderStatus) => moves[from].includes(to);
export const roundsLeft = (order: Pick<Order, "changeRounds" | "rounds">) => Math.max(0, order.changeRounds - order.rounds.length);

export const statusWords: Record<OrderStatus, { title: string; next: string; turn: "you" | "us" | "nobody"; studio: string }> = {
  AWAITING_PAYMENT: { title: "Waiting for payment", next: "Your order is saved. It starts once you have paid.", turn: "you", studio: "Unpaid" },
  PAID: { title: "Paid. Now tell us about the wedding", next: "Fill in the names, functions and venues. The first draft date is counted from the day you send them.", turn: "you", studio: "Waiting for details" },
  BRIEF_RECEIVED: { title: "We have your details", next: "A designer will read them and start your draft.", turn: "us", studio: "Ready to start" },
  IN_DESIGN: { title: "Your draft is being made", next: "We will email you a link as soon as it is ready.", turn: "us", studio: "In design" },
  DRAFT_READY: { title: "Your draft is ready", next: "Look at it together with the family. Then ask for changes or approve it.", turn: "you", studio: "With customer" },
  CHANGES_REQUESTED: { title: "We have your changes", next: "A designer is working through your list.", turn: "us", studio: "Changes asked" },
  APPROVED: { title: "Approved", next: "We are making the final files. You will get an email with the link.", turn: "us", studio: "Make final files" },
  DELIVERED: { title: "Delivered", next: "Your invitation is ready to share.", turn: "nobody", studio: "Delivered" },
  CANCELLED: { title: "Cancelled", next: "This order was cancelled. Write to us if that is a surprise.", turn: "nobody", studio: "Cancelled" },
};
