import React from "react";
import type { Metadata } from "next";
import { ProductShowcase } from "@/components/ProductShowcase";
import { getAllProductsFromDb } from "@/lib/catalogDb";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Doğal Zeytin & Zeytinyağı Koleksiyonu | ATA Manisa Akhisar",
  description:
    "Manisa Akhisar bahçelerinden 2026 erken hasat soğuk sıkım natürel sızma zeytinyağı, kostiksiz doğal siyah ve taş kırma yeşil zeytin koleksiyonu.",
};

export default async function ProductsCatalogPage() {
  const products = await getAllProductsFromDb({ includeInactive: false });

  return (
    <div className="min-h-screen">
      <ProductShowcase products={products} />
    </div>
  );
}
