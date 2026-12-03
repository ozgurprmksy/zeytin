"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, ShoppingBag, Check, ArrowUpRight, Heart } from "lucide-react";
import { Product } from "@/types/store";
import { formatTRY } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { SmartImage } from "./SmartImage";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { favoriteIds, toggleFavorite } = useAuth();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const isFavorited = favoriteIds.includes(product.id);
  const isOutOfStock = selectedVariant.stock <= 0;

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.url || "/images/early-harvest-bottle.jpg",
      variantId: selectedVariant.id,
      variantLabel: selectedVariant.label,
      price: selectedVariant.price,
      quantity: 1,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group bg-white rounded-3xl border border-stone-border/80 overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_14px_34px_rgba(46,61,45,0.08)] hover:border-olive/30">
      {/* Product Image */}
      <Link
        href={`/urun/${product.slug}`}
        className="relative block aspect-square bg-cream overflow-hidden"
      >
        <SmartImage
          src={product.images[0]?.url || "/images/early-harvest-bottle.jpg"}
          alt={product.images[0]?.alt || product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
          {product.badge ? (
            <span className="px-3 py-1 rounded-full bg-olive/92 backdrop-blur-sm text-ivory text-[11px] font-semibold tracking-wide">
              {product.badge}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-sm text-anthracite text-xs font-semibold shadow-xs">
              <Star className="w-3.5 h-3.5 fill-gold text-gold" />
              {product.rating.toFixed(1)}
              <span className="text-muted font-normal">({product.reviewCount})</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(product.id);
              }}
              aria-label={isFavorited ? "Favorilerden çıkar" : "Favorilere ekle"}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-all shadow-xs cursor-pointer ${
                isFavorited
                  ? "bg-rose-500 text-white"
                  : "bg-white/92 text-anthracite hover:text-rose-500"
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? "fill-white" : ""}`} />
            </button>
          </div>
        </div>

        {/* Hover Quick View Hint */}
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-ivory/95 text-olive text-xs font-semibold opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-sm">
          İncele
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </Link>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="text-[11px] uppercase tracking-[0.14em] text-gold font-semibold mb-1.5">
          {product.categoryLabel}
        </div>

        <Link href={`/urun/${product.slug}`} className="group/title">
          <h3 className="font-editorial text-[22px] leading-snug font-semibold text-anthracite group-hover/title:text-olive transition-colors">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-muted mt-1">{product.subtitle}</p>

        <p className="text-sm text-anthracite/80 mt-2.5 line-clamp-2 leading-relaxed">
          {product.shortDescription}
        </p>

        {/* Packaging / Size Pills */}
        <div className="mt-4 pt-4 border-t border-stone-border/60">
          <span className="text-[11px] font-medium text-muted block mb-2">
            Ambalaj Seçeneği:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {product.variants.map((variant) => {
              const active = variant.id === selectedVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-olive text-ivory shadow-xs"
                      : "bg-ivory text-anthracite border border-stone-border hover:border-olive/50"
                  }`}
                >
                  {variant.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Price & Action */}
        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-olive">
                {formatTRY(selectedVariant.price)}
              </span>
              {selectedVariant.compareAtPrice && (
                <span className="text-xs text-muted line-through">
                  {formatTRY(selectedVariant.compareAtPrice)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-muted block">
              {selectedVariant.unitPriceNote}
            </span>
          </div>

          {isOutOfStock ? (
            <Link
              href={`/urun/${product.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 transition-all shrink-0"
            >
              <span>Stok Bildirimi</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                justAdded
                  ? "bg-sage text-white"
                  : "bg-olive text-ivory hover:bg-olive-dark shadow-xs"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Eklendi</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Sepete Ekle</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
