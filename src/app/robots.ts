import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/notifications";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/urun/", "/parti/", "/okuryazarlik-testi", "/tadik-danismani"],
        disallow: ["/yonetim", "/panel/", "/api/", "/odeme"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
