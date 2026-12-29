export type GuestKind = "family" | "friends" | "office";
export const guests: { kind: GuestKind; label: string; sees: string }[] = [
  { kind: "family", label: "Family", sees: "All five functions" },
  { kind: "friends", label: "Friends", sees: "Sangeet and reception" },
  { kind: "office", label: "Office", sees: "Reception only" },
];
export const sampleFunctions: { name: string; day: string; time: string; place: string; note: string; for: GuestKind[] }[] = [
  { name: "Haldi", day: "Wednesday, 10 February", time: "10 am", place: "The family home", note: "Wear yellow. It will stain.", for: ["family"] },
  { name: "Mehndi", day: "Thursday, 11 February", time: "3 pm", place: "The garden", note: "Come with empty hands.", for: ["family"] },
  { name: "Sangeet", day: "Thursday, 11 February", time: "7 pm", place: "The courtyard", note: "Both families are dancing.", for: ["family", "friends"] },
  { name: "Wedding", day: "Friday, 12 February", time: "8 pm", place: "The lake terrace", note: "The baraat arrives at seven.", for: ["family"] },
  { name: "Reception", day: "Saturday, 13 February", time: "7.30 pm", place: "The great hall", note: "Dinner is served from eight.", for: ["family", "friends", "office"] },
];
