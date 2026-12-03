"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORY_OPTIONS, PRODUCTS } from "@/data/products";
import { Product, ProductCategory } from "@/types/store";
import { ProductCard } from "./ProductCard";

type SortMode = "featured" | "price-asc" | "price-desc" | "rating";

interface ProductShowcaseProps {
  products?: Product[];
}

export function ProductShowcase({ products }: ProductShowcaseProps) {
  const catalog = products && products.length > 0 ? products : PRODUCTS;
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("tumu");
  const [sortBy, setSortBy] = useState<SortMode>("featured");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = catalog.filter((product) => {
      const matchesCategory =
        activeCategory === "tumu" || product.category === activeCategory;
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.subtitle.toLowerCase().includes(q) ||
        product.shortDescription.toLowerCase().includes(q) ||
        product.categoryLabel.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") {
        return (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0);
      }
      if (sortBy === "price-desc") {
        return (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0);
      }
      if (sortBy === "rating") {
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      }
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [catalog, activeCategory, sortBy, searchQuery]);

  const currentCategoryMeta = CATEGORY_OPTIONS.find(
    (c) => c.id === activeCategory
  );

  return (
    <section id="urunler" className="scroll-mt-24 py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              2026 Kuzey Ege Hasadı
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-anthracite mt-1.5">
              Doğal Zeytin & Zeytinyağı Koleksiyonu
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
              {currentCategoryMeta?.description}
            </p>
          </div>

          <div className="text-xs font-medium text-muted">
            <strong className="text-olive">{filteredProducts.length}</strong> ürün
            listeleniyor
          </div>
        </div>

        {/* Category Filter Pills & Search/Sort Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 pb-5 border-b border-stone-border/80">
          {/* Touch-friendly horizontal scroll categories on mobile */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            {CATEGORY_OPTIONS.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-olive text-ivory shadow-sm"
                      : "bg-white text-anthracite border border-stone-border hover:border-olive/50 hover:bg-cream/60"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ürün veya özellik ara..."
                className="w-full pl-9 pr-8 py-2.5 rounded-full bg-white border border-stone-border text-xs sm:text-sm text-anthracite placeholder:text-muted/80 focus:outline-none focus:border-olive"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-anthracite cursor-pointer"
                  aria-label="Aramayı temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative inline-flex items-center">
              <SlidersHorizontal className="w-4 h-4 text-muted absolute left-3.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Sıralama"
                className="w-full sm:w-auto appearance-none pl-9 pr-8 py-2.5 rounded-full bg-white border border-stone-border text-xs sm:text-sm font-medium text-anthracite focus:outline-none focus:border-olive cursor-pointer"
              >
                <option value="featured">Önerilen Sıralama</option>
                <option value="price-asc">Fiyat: Artan</option>
                <option value="price-desc">Fiyat: Azalan</option>
                <option value="rating">En Yüksek Puan</option>
              </select>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 px-6 bg-white rounded-3xl border border-stone-border">
            <p className="font-editorial text-2xl text-anthracite mb-2">
              Aradığınız kriterlere uygun ürün bulunamadı
            </p>
            <p className="text-sm text-muted mb-5">
              Filtreleri sıfırlayarak tüm 2026 Kuzey Ege hasat ürünlerini görebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("tumu");
                setSearchQuery("");
              }}
              className="px-6 py-2.5 rounded-full bg-olive text-ivory text-sm font-medium hover:bg-olive-dark cursor-pointer"
            >
              Tüm Ürünleri Göster
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
