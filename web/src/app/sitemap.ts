import type { MetadataRoute } from "next";
import { designs } from "@/content/designs";
import { products } from "@/content/products";
import { site } from "@/content/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...products.map((p) => `/wedding/${p.slug}`), ...designs.map((d) => `/designs/${d.slug}`), "/how-it-works", "/questions", "/contact", "/refunds", "/terms", "/privacy", "/artwork"].map((path) => ({ url: `${site.url}${path}` }));
}
