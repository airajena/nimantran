import type { MetadataRoute } from "next";
import { designs } from "@/content/designs";
import { collections } from "@/content/collections";
import { functionPages } from "@/content/functions";
import { guides } from "@/content/guides";
import { products } from "@/content/products";
import { site } from "@/content/site";
import { tools } from "@/content/tools";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...products.map((p) => `/wedding/${p.slug}`), ...designs.map((d) => `/designs/${d.slug}`), ...collections.map((c) => `/collections/${c.slug}`), ...functionPages.map((f) => `/functions/${f.slug}`), ...tools.map((t) => t.href), "/guides", ...guides.map((g) => `/guides/${g.slug}`), "/features", "/pricing", "/custom", "/how-it-works", "/questions", "/contact", "/refunds", "/terms", "/privacy", "/artwork"].map((path) => ({ url: `${site.url}${path}` }));
}
