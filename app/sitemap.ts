import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { SPOTS } from "@/lib/spots-data";

/** Every page search engines should know about. Forecasts change daily, beach pages most of all. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, changeFrequency: "hourly" | "daily" | "weekly" | "monthly", priority: number) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  });
  return [
    page("/", "hourly", 1),
    page("/?e=sunset", "hourly", 0.9),
    page("/new-year", "daily", 0.9),
    page("/map", "daily", 0.7),
    page("/near", "daily", 0.6),
    page("/alerts", "monthly", 0.4),
    page("/accuracy", "weekly", 0.3),
    ...SPOTS.map((s) => page(`/spot/${s.slug}`, "hourly", 0.8)),
  ];
}
