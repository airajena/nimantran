import type { MetadataRoute } from "next";
import { site } from "@/content/site";
/** While the shop is a preview, search engines are asked to stay out. */
export default function robots(): MetadataRoute.Robots {
  if (!site.termsConfirmed) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/order", "/studio", "/s/", "/demo/"] }, sitemap: `${site.url}/sitemap.xml` };
}
