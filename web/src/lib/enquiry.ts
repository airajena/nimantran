export type EnquiryFields = { name: string; reach: string; eventDate: string; message: string };
/** Written by hand: the form libraries would double the script of a page with three fields. The backend checks again. */
export const enquiryProblems: { [K in keyof EnquiryFields]: (value: string) => string | undefined } = {
  name: (v) => (v.trim().length < 2 ? "Write your name, so we know who to ask for." : v.trim().length > 80 ? "Use up to 80 letters." : undefined),
  reach: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || (/^\+?[\d\s-]+$/.test(v.trim()) && /^\d{10,15}$/.test(v.replace(/\D/g, ""))) ? undefined : "Write an email address, or a WhatsApp number with 10 digits or more."),
  eventDate: () => undefined,
  message: (v) => (v.trim().length < 10 ? "Tell us a little more, so we can answer properly." : v.trim().length > 2000 ? "That is longer than we can store. Use up to 2,000 letters." : undefined),
};
