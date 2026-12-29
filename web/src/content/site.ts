/** Business facts. Anything marked [OWNER TO CONFIRM] blocks launch. */
export const TO_CONFIRM = "[OWNER TO CONFIRM]";

export const site = {
  name: "Nimantran",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description: "Digital wedding invitations built on Indian painting and textiles. A 3D website, a video, function cards and a welcome sign, made for you by a designer.",
  businessName: TO_CONFIRM,
  address: TO_CONFIRM,
  contactPerson: TO_CONFIRM,
  whatsapp: TO_CONFIRM,
  email: TO_CONFIRM,
  /** While false, a thin notice on every page says that prices and terms are placeholders. */
  termsConfirmed: false,
  /** Stored with every order: which privacy notice and terms the customer agreed to. Change it whenever they change. */
  noticeVersion: "2026-12-draft",
} as const;
