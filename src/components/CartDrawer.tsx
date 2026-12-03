"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Tag,
  ArrowRight,
  Lock,
} from "lucide-react";
import {
  FREE_SHIPPING_THRESHOLD,
  useCart,
} from "@/context/CartContext";
import { formatTRY } from "@/data/products";
import { SmartImage } from "./SmartImage";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotal,
    discountAmount,
    shippingFee,
    total,
    promoCode,
    appliedCoupon,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const [codeInput, setCodeInput] = useState("");
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawerOpen) closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - afterDiscount
  );
  const progressPercent = Math.min(
    100,
    Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setApplyingPromo(true);
    try {
      const res = await applyPromoCode(codeInput);
      setPromoFeedback(res);
      if (res.ok) setCodeInput("");
    } finally {
      setApplyingPromo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Alışveriş Sepeti"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-anthracite/45 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-md bg-ivory h-full shadow-2xl flex flex-col border-l border-stone-border">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-border bg-white/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-olive" />
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Sepetiniz
            </h2>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-sage-soft text-olive">
              {items.reduce((acc, i) => acc + i.quantity, 0)} ürün
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:text-anthracite hover:bg-cream transition-colors cursor-pointer"
            aria-label="Sepeti kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Meter */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-sage-soft/75 border-b border-stone-border/70">
            <div className="flex items-center gap-2 text-xs font-medium text-olive mb-1.5">
              <Truck className="w-4 h-4 text-gold shrink-0" />
              {remainingForFreeShipping > 0 ? (
                <span>
                  Ücretsiz sigortalı kargo için{" "}
                  <strong>{formatTRY(remainingForFreeShipping)}</strong> daha ekleyin.
                </span>
              ) : (
                <span>
                  Tebrikler! <strong>Ücretsiz kırılmaz sigortalı kargo</strong> kazandınız.
                </span>
              )}
            </div>
            <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
              <div
                className="h-full bg-olive transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-full bg-cream flex items-center justify-center text-olive/60 mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-anthracite mb-2">
                Sepetiniz henüz boş
              </h3>
              <p className="text-sm text-muted max-w-xs mb-6">
                2026 Kuzey Ege erken hasat soğuk sıkım zeytinyağlarımızı ve doğal
                zeytin çeşitlerimizi keşfedin.
              </p>
              <Link
                href="/urunler"
                onClick={closeDrawer}
                className="px-6 py-3 rounded-full bg-olive text-ivory text-sm font-medium hover:bg-olive-dark transition-colors cursor-pointer"
              >
                Ürünleri İncele
              </Link>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId}`}
                    className="flex gap-3.5 p-3 rounded-2xl bg-white border border-stone-border/80 shadow-[0_1px_4px_rgba(30,32,29,0.03)]"
                  >
                    <Link
                      href={`/urun/${item.slug}`}
                      onClick={closeDrawer}
                      className="w-20 h-20 rounded-xl overflow-hidden bg-cream shrink-0 border border-stone-border/50"
                    >
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        width={80}
                        height={80}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/urun/${item.slug}`}
                            onClick={closeDrawer}
                            className="text-sm font-semibold text-anthracite hover:text-olive line-clamp-1"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="text-muted hover:text-red-700 transition-colors p-0.5 cursor-pointer"
                            aria-label="Ürünü kaldır"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-muted mt-0.5">{item.variantLabel}</p>
                      </div>

                      <div className="flex items-center justify-between mt-2.5">
                        <div className="inline-flex items-center rounded-full border border-stone-border bg-ivory">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.variantId,
                                item.quantity - 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-anthracite hover:text-olive cursor-pointer"
                            aria-label="Azalt"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.variantId,
                                item.quantity + 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-anthracite hover:text-olive cursor-pointer"
                            aria-label="Artır"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-olive">
                          {formatTRY(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Promo Code Box */}
              <div className="pt-2">
                {promoCode ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gold-light border border-gold/30 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-olive">
                      <Tag className="w-3.5 h-3.5 text-gold" />
                      {promoCode} (
                      {appliedCoupon?.discountType === "fixed"
                        ? `-${formatTRY(appliedCoupon.discountValue)}`
                        : `-%${appliedCoupon?.discountValue ?? 10}`}{" "}
                      aktif)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removePromoCode();
                        setPromoFeedback(null);
                      }}
                      className="text-muted hover:text-anthracite underline cursor-pointer"
                    >
                      Kaldır
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromoSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="İndirim kodu (Örn: EGE10)"
                      className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-stone-border bg-white focus:outline-none focus:border-olive"
                    />
                    <button
                      type="submit"
                      disabled={applyingPromo}
                      className="px-4 py-2 rounded-xl bg-cream text-olive text-xs font-semibold hover:bg-stone-border/70 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {applyingPromo ? "..." : "Uygula"}
                    </button>
                  </form>
                )}
                {promoFeedback && !promoCode && (
                  <p className="text-[11px] mt-1.5 text-red-700">
                    {promoFeedback.message}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Totals & Express Checkout */}
        {items.length > 0 && (
          <div className="px-5 py-4 bg-white border-t border-stone-border space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Ara Toplam</span>
                <span>{formatTRY(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sage font-medium">
                  <span>Hasat İndirimi ({promoCode})</span>
                  <span>-{formatTRY(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Sigortalı Kargo</span>
                <span className={shippingFee === 0 ? "text-olive font-semibold" : ""}>
                  {shippingFee === 0 ? "Ücretsiz" : formatTRY(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-anthracite pt-2 border-t border-stone-border/60">
                <span>Toplam</span>
                <span className="text-olive text-lg">{formatTRY(total)}</span>
              </div>
            </div>

            <Link
              href="/odeme"
              prefetch={false}
              onClick={closeDrawer}
              className="w-full py-3.5 px-5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Güvenli Ödemeye Geç</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="flex items-center justify-center gap-4 text-[11px] text-muted pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3 text-gold" /> 256-Bit SSL
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-gold" /> 3D Secure & Kapıda Ödeme
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
