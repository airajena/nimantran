import type { Design } from "@/lib/api/types";
import { designs } from "./designs";
export type Collection = { slug: string; name: string; title: [string, string]; lead: string; text: string; cover: string; has: (d: Design) => boolean };
export const collections: Collection[] = [
  { slug: "painted", name: "Painted", title: ["Painted", "by hand, long ago"], lead: "Flowers, windows and one very well-dressed elephant, from the albums of Indian courts.", text: "Court painters worked on small sheets of polished paper, with brushes of a few hairs. We photograph nothing new. We open a quiet space in the painting, and your names go there.", cover: "gulshan", has: (d) => d.style === "Painted" },
  { slug: "embroidered", name: "Embroidered", title: ["Embroidered", "stitch by stitch"], lead: "Phulkari from Punjab, kantha from Bengal and silk flowers from Delhi.", text: "Look closely and you can see the thread cross itself. These pieces were made for homes and for weddings, and every small unevenness is left in.", cover: "bagicha", has: (d) => d.style === "Embroidered" },
  { slug: "woven", name: "Woven", title: ["Woven", "in silk, wool and gold"], lead: "The border of a sari, the paisley of a Kashmir shawl, gold flowers on a night sky.", text: "Cloth you can almost feel. These designs also come in other colours, because a weave keeps its character when the ground changes.", cover: "rani", has: (d) => d.style === "Woven" },
  { slug: "rajasthani", name: "Rajasthani", title: ["Rajasthani", "windows and processions"], lead: "From the painting rooms of Bundi, Sawar and Udaipur.", text: "Strong colour, clean borders and a love of flowers. They suit a fort, a haveli, or a hall in the city that wishes it were one.", cover: "jharokha", has: (d) => d.tradition === "Rajasthani" },
];
export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);
export const inCollection = (c: Collection) => designs.filter(c.has);
