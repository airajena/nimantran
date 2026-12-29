import type { EnquiryFields } from "@/lib/enquiry";
import { call } from "./http";
export type EnquiryKind = "CONTACT" | "CUSTOM";
/** `website` is a box people cannot see. Only programs fill it in, and the server drops those messages. */
export const sendEnquiry = (kind: EnquiryKind, v: EnquiryFields, website: string) => {
  const email = v.reach.includes("@");
  return call("POST", "/enquiries", { kind, name: v.name.trim(), email: email ? v.reach.trim() : null, whatsapp: email ? null : v.reach.trim(), eventDate: v.eventDate || null, message: v.message.trim(), website });
};
