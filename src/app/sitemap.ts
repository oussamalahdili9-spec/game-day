import type { MetadataRoute } from "next";
import { SAMPLE_SETS } from "@/lib/sample-sets";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/login", "/signup", ...SAMPLE_SETS.map((s) => `/play/${s.id}`)];
  return pages.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.6,
  }));
}
