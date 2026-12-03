import type { MetadataRoute } from "next";
import { getAllProductsFromDb } from "@/lib/catalogDb";
import { getAllHarvestLots } from "@/lib/harvestLots";
import { getAppBaseUrl } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();
  const now = new Date();

  const [products, lots] = await Promise.all([
    getAllProductsFromDb({ includeInactive: false }).catch(() => []),
    getAllHarvestLots().catch(() => []),
  ]);

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/urunler`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/parti`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/okuryazarlik-testi`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tadik-danismani`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/kargo-takip`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/urun/${product.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const lotEntries: MetadataRoute.Sitemap = lots.map((lot) => ({
    url: `${baseUrl}/parti/${lot.lotNo}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticEntries, ...productEntries, ...lotEntries];
}
