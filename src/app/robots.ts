import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/app-url";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl().replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/og/"],
        disallow: ["/api/", "/dashboard", "/admin", "/onboard", "/login", "/banned"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
