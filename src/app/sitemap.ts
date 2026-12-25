import type { MetadataRoute } from "next";
import { siteConfig } from "../data/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/journal", "/projects", "/photography", "/oshikatsu", "/about", "/versions"];
  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    changeFrequency: route === "/photography" ? "monthly" : "yearly",
    priority: route === "" ? 1 : 0.8,
  }));
}
