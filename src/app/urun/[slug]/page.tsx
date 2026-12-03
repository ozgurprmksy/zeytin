import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getAllProductsFromDb,
  getProductBySlugFromDb,
} from "@/lib/catalogDb";
import { getHarvestLotByProductSlug } from "@/lib/harvestLots";
import { getAppBaseUrl } from "@/lib/notifications";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlugFromDb(slug);
  if (!product) {
    return { title: "Ürün Bulunamadı | ATA Kuzey Ege" };
  }
  const baseUrl = getAppBaseUrl();
  const primaryImg = product.images[0]?.url || "/images/early-harvest-bottle.jpg";

  return {
    title: `${product.name} | ATA Kuzey Ege`,
    description: product.shortDescription,
    alternates: {
      canonical: `${baseUrl}/urun/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | ATA Kuzey Ege`,
      description: product.shortDescription,
      url: `${baseUrl}/urun/${product.slug}`,
      images: primaryImg.startsWith("data:") ? undefined : [{ url: primaryImg }],
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const [product, allProducts, harvestLot] = await Promise.all([
    getProductBySlugFromDb(slug),
    getAllProductsFromDb({ includeInactive: false }),
    getHarvestLotByProductSlug(slug).catch(() => null),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 3);

  const baseUrl = getAppBaseUrl();
  const prices = product.variants.map((v) => v.price);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.fullDescription,
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: "ATA Kuzey Ege",
    },
    category: product.categoryLabel,
    image: product.images
      .filter((img) => !img.url.startsWith("data:"))
      .map((img) =>
        img.url.startsWith("http") ? img.url : `${baseUrl}${img.url}`
      ),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "TRY",
      lowPrice,
      highPrice,
      offerCount: product.variants.length,
      availability:
        totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${baseUrl}/urun/${product.slug}`,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating.toFixed(1),
      reviewCount: Math.max(1, product.reviewCount),
      bestRating: 5,
      worstRating: 1,
    },
    review: product.reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: r.author,
      },
      name: r.title,
      reviewBody: r.comment,
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Ana Sayfa",
        item: `${baseUrl}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: product.categoryLabel,
        item: `${baseUrl}/#urunler`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${baseUrl}/urun/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        harvestLotNo={harvestLot?.lotNo}
      />
    </>
  );
}
