/**
 * Every picture on the site. To use your own, put the file in public/images, change the entry here
 * and set status to "owner". Pages never contain a file path.
 */
export type Picture = { file: string; width: number; height: number; alt: string; focus: string; madeBy: string; licence: string; status: "generated" | "licensed" | "owner" };

const studio = { madeBy: "Rendered in Blender by assets/images/pipeline/studio.py", licence: "Our own work, using CC0 artwork and textures", status: "generated" } as const;
const commons = (page: string) => ({ madeBy: `Photograph, https://commons.wikimedia.org/wiki/File:${page}`, status: "licensed" }) as const;

export const images = {
  heroWide: { file: "/images/scenes/hero-wide.webp", width: 2880, height: 1620, alt: "A phone showing a painted invitation, among printed cards, peonies, marigolds, gold bangles and wine silk", focus: "right center", ...studio },
  heroMobile: { file: "/images/scenes/hero-mobile.webp", width: 1200, height: 1500, alt: "A phone showing a painted invitation, among printed cards, peonies, marigolds and wine silk", focus: "center", ...studio },
  set: { file: "/images/scenes/set.webp", width: 2880, height: 1620, alt: "One design as a website, a video, function cards and a framed welcome sign", focus: "center", ...studio },
  table: { file: "/images/scenes/table.webp", width: 2880, height: 1620, alt: "A designer’s table: a phone with a painted bouquet, five invitation cards, brushes and bowls of colour", focus: "center", ...studio },
  band: { file: "/images/scenes/band.webp", width: 2880, height: 1440, alt: "", focus: "center", ...studio },
  doors: { file: "/images/scenes/doors.webp", width: 1080, height: 2340, alt: "Painted palace doors, closed", focus: "center", ...studio },
  holdingHands: { file: "/images/photos/holding-hands.webp", width: 1600, height: 2301, alt: "A couple in gold wedding clothes holding hands", focus: "50% 22%", licence: "CC0", ...commons("Indian_Wedding_Couple_(Unsplash).jpg") },
  mehndi: { file: "/images/photos/mehndi.webp", width: 1600, height: 2208, alt: "A bride's hands with dark mehndi and gold bangles", focus: "50% 45%", licence: "Public domain", ...commons("Indian_wedding_moment.jpeg") },
} satisfies Record<string, Picture>;

/** Pictures of each design as each product, and the flat artwork itself. */
export const sceneFile = (name: string) => `/images/scenes/${name}.webp`;
export const faceFile = (design: string, shape: "phone" | "card", colour?: string) => `/images/faces/${design}${colour ? `-${colour}` : ""}-${shape}.webp`;
