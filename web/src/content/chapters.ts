/** The parts of an invitation website, in the order guests meet them. */
export const chapters = [
  { key: "doors", title: "The doors", line: "Closed at first. A tap opens them." },
  { key: "cover", title: "Your names", line: "In English, and in your own script." },
  { key: "invite", title: "The invitation", line: "From the families, in your words." },
  { key: "story", title: "Your story", line: "A photo and a few lines, if you like." },
  { key: "functions", title: "The functions", line: "Each guest sees only their own." },
  { key: "venue", title: "The way there", line: "One tap opens the map on their phone." },
  { key: "wear", title: "What to wear", line: "Colours for each function." },
  { key: "stay", title: "Travel and rooms", line: "For everyone coming from far away." },
  { key: "photos", title: "Photographs", line: "Yours, cut to suit the design." },
  { key: "reply", title: "Will you come?", line: "Replies reach you, not a group chat." },
  { key: "farewell", title: "The last page", line: "The days left, and a goodbye." },
] as const;
export type ChapterKey = (typeof chapters)[number]["key"];
