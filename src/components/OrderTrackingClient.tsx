"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  PackageCheck,
  Package,
  Truck,
  Home,
  ShieldCheck,
  Copy,
  Check,
  MapPin,
  Clock,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { findOrderByQuery } from "@/data/orders";
import { formatTRY } from "@/data/products";
import { SmartImage } from "./SmartImage";
import { formatMinutesTr, formatTrDateTime } from "@/lib/logistics";
import { OrderRecord, ShipmentStage } from "@/types/store";

const STAGES: {
  key: ShipmentStage;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "received",
    label: "Sipariş Alındı",
    shortDesc: "Ödeme onaylandı",
    icon: PackageCheck,
  },
  {
    key: "preparing",
    label: "Hazırlanıyor",
    shortDesc: "Taze dolum & paketleme",
    icon: Package,
  },
  {
    key: "shipped",
    label: "Kargoya Verildi",
    shortDesc: "Dağıtım yolunda",
    icon: Truck,
  },
  {
    key: "delivered",
    label: "Teslim Edildi",
    shortDesc: "Adrese ulaştı",
    icon: Home,
  },
];

function stageIndex(stage: ShipmentStage): number {
  return STAGES.findIndex((s) => s.key === stage);
}

export function OrderTrackingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orders: localOrders } = useCart();
  const { user, userOrders, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/giris?next=/kargo-takip&reason=auth_required");
    }
  }, [authLoading, user, router]);

  // Merge Postgres user orders + local/demo orders uniquely
  const orders = React.useMemo(() => {
    const map = new Map<string, OrderRecord>();
    for (const o of [...userOrders, ...localOrders]) {
      if (!map.has(o.orderNumber)) map.set(o.orderNumber, o);
    }
    return Array.from(map.values());
  }, [userOrders, localOrders]);

  const initialQuery =
    searchParams.get("q") ?? searchParams.get("kod") ?? "ATA-2026-8412";
  const [query, setQuery] = useState(initialQuery);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [searching, setSearching] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const runLookup = React.useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        setActiveOrder(null);
        setNotFound(false);
        return;
      }

      setSearching(true);
      try {
        const res = await fetch(`/api/track?q=${encodeURIComponent(trimmed)}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/giris?next=/kargo-takip&reason=auth_required");
          return;
        }
        const data = await res.json();
        if (res.ok && data.ok && data.order) {
          setActiveOrder(data.order);
          setNotFound(false);
          setSearching(false);
          return;
        }
      } catch {
        // Fallback to local state if API unreachable
      }

      const foundLocal = findOrderByQuery(trimmed, orders);
      if (foundLocal) {
        setActiveOrder(foundLocal);
        setNotFound(false);
      } else {
        setActiveOrder(null);
        setNotFound(true);
      }
      setSearching(false);
    },
    [orders, router]
  );

  useEffect(() => {
    if (!user) return;
    const urlQuery = searchParams.get("q") ?? searchParams.get("kod");
    const target = urlQuery || orders[0]?.orderNumber || "ATA-2026-8412";
    setQuery(target);
    runLookup(target);
  }, [searchParams, orders, runLookup, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(query);
  };

  const handleCopyTracking = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted">
        Oturum doğrulanıyor...
      </div>
    );
  }

  const currentStageIdx = activeOrder ? stageIndex(activeOrder.stage) : -1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft text-olive text-xs font-semibold mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          Güvenli & KVKK Korumalı Kargo Takip Sistemi
        </span>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-anthracite">
          Sipariş & Kargo Takip
        </h1>
        <p className="text-sm sm:text-base text-muted mt-2">
          Sipariş numaranızı, kayıtlı telefon numaranızı veya e-posta adresinizi
          girerek gönderinizin anlık durumunu aşama aşama takip edin.
        </p>
      </div>

      {/* Search Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border shadow-xs mb-8">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sipariş No (ATA-2026-8412), Telefon veya E-posta"
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-ivory border border-stone-border text-sm text-anthracite placeholder:text-muted focus:outline-none focus:border-olive focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-7 py-3.5 rounded-2xl bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {searching ? "Sorgulanıyor..." : "Gönderiyi Sorgula"}
          </button>
        </form>

        {/* Quick Selectable Orders (includes live placed orders + demos) */}
        <div className="mt-4 pt-4 border-t border-stone-border/60 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted mr-1">Hızlı Test / Siparişleriniz:</span>
          {orders.slice(0, 4).map((ord) => {
            const labelMap: Record<ShipmentStage, string> = {
              received: "Alındı",
              preparing: "Hazırlanıyor",
              shipped: "Kargoda",
              delivered: "Teslim Edildi",
            };
            const isSelected = activeOrder?.orderNumber === ord.orderNumber;
            return (
              <button
                key={ord.orderNumber}
                type="button"
                onClick={() => {
                  setQuery(ord.orderNumber);
                  runLookup(ord.orderNumber);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? "bg-olive text-ivory"
                    : "bg-cream text-anthracite hover:bg-stone-border/70"
                }`}
              >
                {ord.orderNumber} • {labelMap[ord.stage]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Not Found Notice */}
      {notFound && (
        <div className="bg-white rounded-3xl p-8 border border-stone-border text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-gold-light text-gold flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="font-editorial text-2xl font-semibold text-anthracite">
            Eşleşen bir sipariş bulunamadı
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            Girdiğiniz sipariş numarası, telefon veya e-posta adresini kontrol edip
            tekrar deneyin. Örnek olarak yukarıdaki demo sipariş kodlarına
            tıklayabilirsiniz.
          </p>
        </div>
      )}

      {/* Active Order Result */}
      {activeOrder && (
        <div className="space-y-6">
          {/* 4-STAGE VISUAL PROGRESS BAR */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 mb-6 border-b border-stone-border/70">
              <div>
                <span className="text-xs text-muted block">Sipariş Numarası</span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-olive">
                  {activeOrder.orderNumber}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  {activeOrder.estimatedDelivery}
                </span>
              </div>
            </div>

            {/* Distance, Bus Transit & 3-Hour Auto-Ship Live Summary */}
            {(activeOrder.distanceKm || activeOrder.busTravelMinutes) && (
              <div className="mb-6 p-4 rounded-2xl bg-ivory border border-stone-border/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-muted block">
                    Güzergah & Mesafe
                  </span>
                  <span className="font-bold text-anthracite">
                    {activeOrder.originCity || "Akhisar / Manisa"} →{" "}
                    {activeOrder.city}
                  </span>
                  <span className="text-olive font-semibold block">
                    ~{activeOrder.distanceKm} km karayolu
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted block">
                    Otobüs Yolculuğu Süresi
                  </span>
                  <span className="font-bold text-anthracite">
                    ~{formatMinutesTr(activeOrder.busTravelMinutes ?? 360)}
                  </span>
                  <span className="text-muted block">
                    (+2 saat şehir içi dağıtım dahil)
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted block">
                    Hazırlık & Otomatik Çıkış
                  </span>
                  <span className="font-bold text-olive">
                    {activeOrder.earlyShippedByAdmin
                      ? "Erken Hazırlandı (Yönetici)"
                      : `${formatMinutesTr(activeOrder.prepMinutes ?? 180)} Hazırlık`}
                  </span>
                  {activeOrder.shipAt && (
                    <span className="text-muted block">
                      Çıkış: {formatTrDateTime(new Date(activeOrder.shipAt))}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Stepper — Desktop Horizontal, Mobile Compact Grid */}
            <div className="relative">
              {/* Connecting Track Line (Desktop) */}
              <div className="hidden sm:block absolute top-6 left-[12.5%] right-[12.5%] h-1 bg-cream rounded-full overflow-hidden">
                <div
                  className="h-full bg-olive transition-all duration-500 rounded-full"
                  style={{
                    width: `${(currentStageIdx / (STAGES.length - 1)) * 100}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-2 relative">
                {STAGES.map((stage, idx) => {
                  const isCompleted = idx <= currentStageIdx;
                  const isCurrent = idx === currentStageIdx;
                  const Icon = stage.icon;

                  return (
                    <div
                      key={stage.key}
                      className={`flex sm:flex-col items-center sm:text-center gap-3.5 sm:gap-2.5 p-3 sm:p-0 rounded-2xl sm:rounded-none ${
                        isCurrent
                          ? "bg-sage-soft/55 sm:bg-transparent border border-olive/20 sm:border-0"
                          : ""
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-all border-2 ${
                          isCurrent
                            ? "bg-olive text-ivory border-gold ring-4 ring-gold/25 shadow-sm"
                            : isCompleted
                            ? "bg-olive text-ivory border-olive"
                            : "bg-ivory text-muted border-stone-border"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div
                          className={`text-sm font-bold ${
                            isCompleted ? "text-anthracite" : "text-muted"
                          }`}
                        >
                          {stage.label}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {stage.shortDesc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* DETAILS & TIMELINE GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Movement History Timeline */}
            <section className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-border/80">
              <h3 className="font-editorial text-2xl font-semibold text-anthracite mb-5">
                Kargo Hareket Geçmişi
              </h3>

              <ol className="relative border-l-2 border-stone-border ml-3 space-y-6">
                {activeOrder.events.map((ev, idx) => (
                  <li key={idx} className="pl-6 relative">
                    <span
                      className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 ${
                        ev.completed
                          ? "bg-olive border-olive"
                          : "bg-ivory border-stone-border"
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4
                        className={`text-sm font-bold ${
                          ev.completed ? "text-anthracite" : "text-muted"
                        }`}
                      >
                        {ev.title}
                      </h4>
                      <span className="text-[11px] font-medium text-muted">
                        {ev.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-gold font-medium mt-0.5">
                      {ev.location}
                    </p>
                    <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                      {ev.description}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Right: Shipment Metadata & Ordered Items */}
            <aside className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-3xl p-6 border border-stone-border/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-2xl font-semibold text-anthracite">
                    Gönderi Bilgileri
                  </h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-cream text-olive">
                    Gizlilik Korumalı
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="p-3 rounded-2xl bg-ivory border border-stone-border/60 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-muted block">
                        Kargo Firması & Takip No
                      </span>
                      <span className="text-xs font-bold text-anthracite block">
                        {activeOrder.carrier}
                      </span>
                      <span className="text-xs font-mono text-olive">
                        {activeOrder.trackingCode}
                      </span>
                    </div>
                    {activeOrder.trackingCode.startsWith("YK-") && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyTracking(activeOrder.trackingCode)
                        }
                        className="p-2 rounded-xl bg-white border border-stone-border hover:border-olive text-olive cursor-pointer"
                        aria-label="Takip numarasını kopyala"
                      >
                        {copiedCode ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 text-xs">
                    <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-anthracite block">
                        {activeOrder.customerName} • {activeOrder.city}
                      </span>
                      <span className="text-muted">
                        {activeOrder.addressMasked}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    <CreditCard className="w-4 h-4 text-gold shrink-0" />
                    <span className="text-muted">
                      Ödeme:{" "}
                      <strong className="text-anthracite">
                        {activeOrder.paymentMethod}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Items Summary */}
              <div className="bg-white rounded-3xl p-6 border border-stone-border/80 space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-anthracite">
                  Sipariş İçeriği
                </h3>
                <ul className="space-y-3">
                  {activeOrder.items.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 pb-3 border-b border-stone-border/50 last:border-b-0 last:pb-0"
                    >
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-xl object-cover bg-cream border border-stone-border/60 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-anthracite line-clamp-1">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-muted">
                          {item.variantLabel} × {item.quantity}
                        </div>
                      </div>
                      <div className="text-xs font-bold text-olive shrink-0">
                        {formatTRY(item.price * item.quantity)}
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-stone-border flex justify-between items-center text-sm font-bold">
                  <span className="text-anthracite">Sipariş Toplamı</span>
                  <span className="text-lg text-olive">
                    {formatTRY(activeOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="text-center">
                <Link
                  href="/urunler"
                  className="text-xs font-semibold text-olive hover:text-gold underline underline-offset-4"
                >
                  ← 2026 Hasat Ürünlerine Geri Dön
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
