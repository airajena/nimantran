export type GuestKind = "family" | "friends" | "office";
export const guests: { kind: GuestKind; label: string; sees: string }[] = [
  { kind: "family", label: "Family", sees: "All five functions" },
  { kind: "friends", label: "Friends", sees: "Sangeet and reception" },
  { kind: "office", label: "Office", sees: "Reception only" },
];
/** `wear` names swatches that are defined in design.css as --wear-*. */
export type SampleFunction = { name: string; day: string; time: string; place: string; note: string; wear: { text: string; colours: string[] }; for: GuestKind[] };
export const sampleFunctions: SampleFunction[] = [
  { name: "Haldi", day: "Wednesday, 10 February", time: "10 am", place: "The family home", note: "Wear yellow. It will stain.", wear: { text: "Old yellow cotton", colours: ["turmeric", "cream"] }, for: ["family"] },
  { name: "Mehndi", day: "Thursday, 11 February", time: "3 pm", place: "The garden", note: "Come with empty hands.", wear: { text: "Greens, short sleeves", colours: ["leaf", "pista"] }, for: ["family"] },
  { name: "Sangeet", day: "Thursday, 11 February", time: "7 pm", place: "The courtyard", note: "Both families are dancing.", wear: { text: "Anything you can dance in", colours: ["rani", "orange"] }, for: ["family", "friends"] },
  { name: "Wedding", day: "Friday, 12 February", time: "8 pm", place: "The lake terrace", note: "The baraat arrives at seven.", wear: { text: "Silk, and your good jewellery", colours: ["red", "gold"] }, for: ["family"] },
  { name: "Reception", day: "Saturday, 13 February", time: "7.30 pm", place: "The great hall", note: "Dinner is served from eight.", wear: { text: "Evening colours", colours: ["navy", "silver"] }, for: ["family", "friends", "office"] },
];
