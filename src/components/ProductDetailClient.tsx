"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  ShoppingBag,
  Zap,
  ShieldCheck,
  Truck,
  Lock,
  Plus,
  Minus,
  Check,
  Sparkles,
  Calendar,
  Droplets,
  MapPin,
  ThermometerSnowflake,
  Leaf,
  Award,
  ChevronRight,
  Heart,
  BellRing,
  QrCode,
  FileDown,
} from "lucide-react";
import { Product } from "@/types/store";
import { formatTRY } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { ProductGallery } from "./ProductGallery";
import { ProductReviews } from "./ProductReviews";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
  harvestLotNo?: string;
}

export function ProductDetailClient({
  product,
  relatedProducts,
  harvestLotNo,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const { user, favoriteIds, toggleFavorite } = useAuth();

  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"tasting" | "usage" | "shipping">(
    "tasting"
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Back-in-stock alert state
  const [showStockAlertBox, setShowStockAlertBox] = useState(false);
  const [alertEmail, setAlertEmail] = useState(user?.email ?? "");
  const [alertPhone, setAlertPhone] = useState(user?.phone ?? "");
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const isFavorited = favoriteIds.includes(product.id);
  const isOutOfStock = selectedVariant.stock <= 0;
  const isLowStock = selectedVariant.stock > 0 && selectedVariant.stock <= 15;

  const handleStockAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertSubmitting(true);
    setAlertFeedback(null);
    try {
      const res = await fetch("/api/stock-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          variantId: selectedVariant.id,
          productName: product.name,
          variantLabel: selectedVariant.label,
          email: alertEmail || user?.email || "",
          phone: alertPhone || user?.phone || "",
        }),
      });
      const data = await res.json();
      setAlertFeedback({
        ok: Boolean(res.ok && data.ok),
        message: data.message || data.error || "İşlem tamamlandı.",
      });
    } catch {
      setAlertFeedback({
        ok: false,
        message: "Sunucuya bağlanılamadı.",
      });
    } finally {
      setAlertSubmitting(false);
    }
  };

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0].url,
      variantId: selectedVariant.id,
      variantLabel: selectedVariant.label,
      price: selectedVariant.price,
      quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleBuyNow = () => {
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images[0].url,
        variantId: selectedVariant.id,
        variantLabel: selectedVariant.label,
        price: selectedVariant.price,
        quantity,
      },
      false
    );
    router.push("/odeme");
  };

  const specRows = [
    { icon: Calendar, label: "Hasat Yılı", value: product.specs.harvestYear },
    { icon: Droplets, label: "Asit / Tuz Değeri", value: product.specs.acidity },
    {
      icon: ThermometerSnowflake,
      label: "Sıkım / Üretim Tekniği",
      value: product.specs.extractionMethod,
    },
    { icon: MapPin, label: "Yöre / Menşei", value: product.specs.origin },
    { icon: Leaf, label: "Zeytin Çeşidi", value: product.specs.oliveVariety },
    ...(product.specs.polyphenol
      ? [
          {
            icon: Award,
            label: "Polifenol Değeri",
            value: product.specs.polyphenol,
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted mb-6"
      >
        <Link href="/" className="hover:text-olive transition-colors">
          Ana Sayfa
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/#urunler" className="hover:text-olive transition-colors">
          {product.categoryLabel}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-anthracite font-medium">{product.name}</span>
      </nav>

      {/* Main 2-Column Product Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Zoomable Multi-Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28">
          <ProductGallery images={product.images} badge={product.badge} />
        </div>

        {/* Right: Structured Purchase & Spec Panel */}
        <div className="lg:col-span-6 space-y-6">
          {/* Category, Title & Rating */}
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{product.categoryLabel}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] font-semibold text-anthracite mt-2">
              {product.name}
            </h1>
            <p className="text-sm text-muted mt-2">{product.subtitle}</p>

            <div className="flex flex-wrap items-center gap-3 mt-4">
              <a
                href="#musteri-yorumlari"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-border text-xs font-semibold text-anthracite hover:border-olive transition-colors"
              >
                <div className="flex items-center text-gold">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-gold text-gold" />
                  ))}
                </div>
                <span>{product.rating.toFixed(1)}</span>
                <span className="text-muted font-normal">
                  ({product.reviewCount} doğrulanmış yorum)
                </span>
              </a>

              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  Tükendi — Yeni Dolum Bekleniyor
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-olive">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isLowStock ? "bg-amber-500" : "bg-emerald-600"
                    }`}
                  />
                  {isLowStock
                    ? `Son ${selectedVariant.stock} adet (Hızlı tükeniyor)`
                    : `Stokta (${selectedVariant.stock} adet hazır)`}
                </span>
              )}

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                  isFavorited
                    ? "bg-rose-50 border-rose-200 text-rose-600"
                    : "bg-white border-stone-border text-anthracite hover:border-rose-300 hover:text-rose-600"
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFavorited ? "fill-rose-500 text-rose-500" : ""}`}
                />
                <span>{isFavorited ? "Favorilerimde" : "Favorilere Ekle"}</span>
              </button>
            </div>
          </div>

          <p className="text-sm sm:text-base text-anthracite/85 leading-relaxed">
            {product.fullDescription}
          </p>

          {/* Price Summary */}
          <div className="flex items-baseline gap-3 pt-1">
            <span className="text-3xl sm:text-4xl font-bold text-olive">
              {formatTRY(selectedVariant.price)}
            </span>
            {selectedVariant.compareAtPrice && (
              <span className="text-base text-muted line-through">
                {formatTRY(selectedVariant.compareAtPrice)}
              </span>
            )}
            <span className="text-xs font-medium text-muted ml-1">
              ({selectedVariant.unitPriceNote})
            </span>
          </div>

          {/* Packaging / Variant Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-anthracite uppercase tracking-wider">
                Ambalaj & Boyut Seçimi
              </span>
              <span className="text-muted">{selectedVariant.packaging}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {product.variants.map((variant) => {
                const active = variant.id === selectedVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`relative text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                      active
                        ? "border-olive bg-sage-soft/55 shadow-xs"
                        : "border-stone-border bg-white hover:border-olive/40"
                    }`}
                  >
                    {variant.badge && (
                      <span className="inline-block mb-1 px-2 py-0.5 rounded-full bg-gold text-white text-[10px] font-semibold">
                        {variant.badge}
                      </span>
                    )}
                    <div className="text-sm font-bold text-anthracite">
                      {variant.shortLabel}
                    </div>
                    <div className="text-[11px] text-muted mt-0.5 line-clamp-1">
                      {variant.packaging}
                    </div>
                    <div className="text-sm font-bold text-olive mt-1.5">
                      {formatTRY(variant.price)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & CTAs or Back-In-Stock Subscription */}
          {isOutOfStock ? (
            <div className="p-5 rounded-3xl bg-amber-50/90 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5">
                <BellRing className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Stok Gelince Haber Ver ({selectedVariant.label})
                  </h3>
                  <p className="text-xs text-amber-900/80 mt-0.5">
                    Bu ambalaj şu an tükendi. E-posta veya telefonunuzu bırakın, yeni dolum yapıldığında anında haber verelim.
                  </p>
                </div>
              </div>
              <form onSubmit={handleStockAlertSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="email"
                  required
                  value={alertEmail || user?.email || ""}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  placeholder="E-posta adresiniz *"
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-xs focus:outline-none focus:border-olive"
                />
                <input
                  type="tel"
                  value={alertPhone || user?.phone || ""}
                  onChange={(e) => setAlertPhone(e.target.value)}
                  placeholder="SMS için telefon (ops.)"
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-xs focus:outline-none focus:border-olive"
                />
                <button
                  type="submit"
                  disabled={alertSubmitting}
                  className="px-4 py-2.5 rounded-xl bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-60"
                >
                  {alertSubmitting ? "Kaydediliyor..." : "Bana Haber Ver"}
                </button>
              </form>
              {alertFeedback && (
                <p
                  className={`text-xs font-medium ${
                    alertFeedback.ok ? "text-olive" : "text-red-700"
                  }`}
                >
                  {alertFeedback.message}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                {/* Stepper */}
                <div className="inline-flex items-center justify-between sm:justify-center rounded-full border border-stone-border bg-white px-2 h-13 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-anthracite hover:bg-cream cursor-pointer"
                    aria-label="Adedi azalt"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, selectedVariant.stock), Math.min(20, q + 1)))
                    }
                    className="w-9 h-9 rounded-full flex items-center justify-center text-anthracite hover:bg-cream cursor-pointer"
                    aria-label="Adedi artır"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={`flex-1 h-13 px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm ${
                    addedFeedback
                      ? "bg-sage text-white"
                      : "bg-olive text-ivory hover:bg-olive-dark"
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Sepete Eklendi</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        Sepete Ekle • {formatTRY(selectedVariant.price * quantity)}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="h-13 px-6 rounded-full bg-gold text-white text-sm font-semibold hover:bg-[#a3782f] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Zap className="w-4 h-4" />
                  <span>Hemen Al</span>
                </button>
              </div>

              {isLowStock && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowStockAlertBox((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-olive underline underline-offset-2 cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Stok azalıyor — Yeni dolum bildirimine kaydol</span>
                  </button>
                  {showStockAlertBox && (
                    <form
                      onSubmit={handleStockAlertSubmit}
                      className="mt-2 p-3.5 rounded-2xl bg-cream border border-stone-border grid grid-cols-1 sm:grid-cols-3 gap-2"
                    >
                      <input
                        type="email"
                        required
                        value={alertEmail || user?.email || ""}
                        onChange={(e) => setAlertEmail(e.target.value)}
                        placeholder="E-posta adresiniz *"
                        className="px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                      />
                      <input
                        type="tel"
                        value={alertPhone || user?.phone || ""}
                        onChange={(e) => setAlertPhone(e.target.value)}
                        placeholder="Telefon (opsiyonel)"
                        className="px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                      />
                      <button
                        type="submit"
                        disabled={alertSubmitting}
                        className="px-3 py-2 rounded-xl bg-olive text-ivory text-xs font-semibold cursor-pointer"
                      >
                        {alertSubmitting ? "Kaydediliyor..." : "Bildirime Kaydol"}
                      </button>
                      {alertFeedback && (
                        <p className="sm:col-span-3 text-xs font-medium text-olive">
                          {alertFeedback.message}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Trust Micro-Badges */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            {[
              { icon: Truck, text: "Aynı Gün Sigortalı Kargo" },
              { icon: Lock, text: "256-Bit SSL & 3D Secure" },
              { icon: ShieldCheck, text: "Kırılma Telafi Garantisi" },
            ].map((b) => (
              <div
                key={b.text}
                className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 p-3 rounded-2xl bg-cream/70 border border-stone-border/70 text-[11px] font-medium text-anthracite"
              >
                <b.icon className="w-4 h-4 text-olive shrink-0" />
                <span>{b.text}</span>
              </div>
            ))}
          </div>

          {/* Technical Provenance & Harvest Specifications Grid */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Ürün Kimliği & Hasat Özellikleri
              </h2>
              {harvestLotNo && (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/parti/${harvestLotNo}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark"
                  >
                    <QrCode className="w-3.5 h-3.5 text-gold-light" />
                    <span>QR Parti Karnesi ({harvestLotNo})</span>
                  </Link>
                  <a
                    href={`/api/lots/${harvestLotNo}/pdf`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-stone-border text-olive text-xs font-semibold hover:border-olive"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Lab PDF</span>
                  </a>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {specRows.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-ivory border border-stone-border/60"
                >
                  <div className="w-8 h-8 rounded-xl bg-sage-soft text-olive flex items-center justify-center shrink-0">
                    <spec.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">{spec.label}</div>
                    <div className="text-xs sm:text-sm font-semibold text-anthracite mt-0.5">
                      {spec.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabbed Tasting, Usage & Storage Details */}
          <div className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden">
            <div className="flex border-b border-stone-border/80 bg-cream/45">
              {[
                { id: "tasting" as const, label: "Tadım Profili" },
                { id: "usage" as const, label: "Kullanım Önerileri" },
                { id: "shipping" as const, label: "Saklama & Kargo" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-3.5 px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-white text-olive border-b-2 border-olive"
                      : "text-muted hover:text-anthracite"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 sm:p-6 text-sm text-anthracite/85 leading-relaxed">
              {activeTab === "tasting" && (
                <ul className="space-y-2.5">
                  {product.tastingNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-gold mt-2 shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "usage" && (
                <ul className="space-y-2.5">
                  {product.usageSuggestions.map((tip) => (
                    <li key={tip} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-olive mt-0.5 shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "shipping" && (
                <div className="space-y-2.5 text-sm">
                  <p>
                    <strong>Saklama Koşulları:</strong> {product.specs.storage}
                  </p>
                  <p>
                    <strong>Raf Ömrü:</strong> {product.specs.shelfLife}
                  </p>
                  <p>
                    <strong>Kargo Güvencesi:</strong> Saat 15:00&apos;e kadar verilen
                    siparişler aynı gün kırılmaz hava kanallı özel kolilerle kargoya
                    teslim edilir. Olası taşıma hasarında fotoğraf paylaşmanız
                    halinde 24 saat içinde ücretsiz yenisi gönderilir.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Verified Reviews Section */}
      <div className="mt-16">
        <ProductReviews
          productSlug={product.slug}
          initialReviews={product.reviews}
          variants={product.variants}
          baseRating={product.rating}
          baseReviewCount={product.reviewCount}
        />
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-14 border-t border-stone-border">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Sofranıza Eşlik Edecekler
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
                Diğer 2026 Hasat Ürünleri
              </h2>
            </div>
            <Link
              href="/#urunler"
              className="text-xs sm:text-sm font-semibold text-olive hover:text-gold transition-colors underline underline-offset-4"
            >
              Tümünü Gör
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
