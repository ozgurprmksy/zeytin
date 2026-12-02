"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  LogOut,
  Package,
  Truck,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  Gauge,
  Clock,
  Sparkles,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatTRY } from "@/data/products";
import { ShipmentStage } from "@/types/store";

const STAGE_BADGE: Record<ShipmentStage, string> = {
  received: "Sipariş Alındı",
  preparing: "Hazırlanıyor",
  shipped: "Kargoya Verildi",
  delivered: "Teslim Edildi",
};

function formatLocalTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function AccountPage() {
  const router = useRouter();
  const { user, userOrders, quota, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/giris?next=/hesabim&reason=auth_required");
    }
  }, [loading, user, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (loading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted">
        Hesap bilgileriniz doğrulanıyor...
      </div>
    );
  }

  const used = quota?.used ?? 0;
  const limit = quota?.limit ?? 5;
  const remaining = quota?.remaining ?? limit;
  const percentUsed = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const isLimitReached = remaining === 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Üye Hesabı & Kullanım Paneli
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
            Hoş geldiniz, {user.fullName}
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-border bg-white text-sm font-semibold text-anthracite hover:border-red-300 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Güvenli Çıkış Yap</span>
        </button>
      </div>

      {/* DAILY QUOTA TRACKING PANEL */}
      <section className="bg-white rounded-3xl p-6 border border-stone-border/80 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                    isLimitReached
                      ? "bg-amber-100 text-amber-800"
                      : "bg-sage-soft text-olive"
                  }`}
                >
                  <Gauge className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
                    Günlük Kullanım Kotanız
                  </h2>
                  <p className="text-xs text-muted">
                    Hasat Danışmanı analizleri, sipariş oluşturma ve manuel kargo
                    sorguları dahildir.
                  </p>
                </div>
              </div>

              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  isLimitReached
                    ? "bg-amber-100 text-amber-900"
                    : "bg-sage-soft text-olive"
                }`}
              >
                Kalan Hak: {remaining} / {limit}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full h-3 rounded-full bg-cream overflow-hidden border border-stone-border/60">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isLimitReached
                      ? "bg-amber-600"
                      : percentUsed >= 80
                      ? "bg-gold"
                      : "bg-olive"
                  }`}
                  style={{ width: `${percentUsed}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  Bugün kullanılan: <strong className="text-anthracite">{used}</strong> /{" "}
                  {limit} hak
                </span>
                {quota?.resetsAt && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-gold" />
                    Yenilenme: {formatLocalTime(quota.resetsAt)}
                  </span>
                )}
              </div>
            </div>

            {isLimitReached && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Günlük işlem kotanız doldu. Ürün kataloğunu incelemeye devam
                  edebilir, kotanız yenilendiğinde yeni analiz ve sipariş
                  oluşturabilirsiniz.
                </span>
              </div>
            )}
          </div>

          {/* Right: Recent Usage Activity from Postgres */}
          <div className="lg:col-span-5 bg-ivory rounded-2xl p-4 border border-stone-border/70 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-anthracite">
                <Activity className="w-3.5 h-3.5 text-gold" />
                Bugünkü Kota Hareketleri
              </span>
              <Link
                href="/tadik-danismani"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-olive hover:text-gold"
              >
                <Sparkles className="w-3 h-3" />
                <span>Hasat Danışmanı</span>
              </Link>
            </div>

            {quota && quota.recentLogs.length > 0 ? (
              <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {quota.recentLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-stone-border/50 last:border-b-0"
                  >
                    <span className="text-anthracite/85 truncate">
                      {log.actionLabel}
                    </span>
                    <span className="text-[11px] text-muted shrink-0">
                      {formatLocalTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted py-2">
                Bugün henüz bir kullanım hakkı harcanmadı. Tüm{" "}
                <strong>{limit}</strong> hakkınız hazır.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* PROFILE & ORDER HISTORY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Profile Card */}
        <aside className="lg:col-span-4 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b border-stone-border/60">
            <div className="w-12 h-12 rounded-full bg-olive text-ivory font-editorial text-2xl font-semibold flex items-center justify-center shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold text-anthracite truncate">
                {user.fullName}
              </div>
              <div className="text-xs text-muted">OLEA Kuzey Ege Üyesi</div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2.5 text-anthracite/85">
              <Mail className="w-4 h-4 text-gold shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-anthracite/85">
              <Phone className="w-4 h-4 text-gold shrink-0" />
              <span>{user.phone || "Telefon eklenmemiş"}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-border/60 flex flex-col gap-2">
            <Link
              href="/tadik-danismani"
              className="w-full py-2.5 px-4 rounded-full bg-olive text-ivory text-xs font-semibold text-center hover:bg-olive-dark transition-colors"
            >
              Hasat & Kalite Danışmanı
            </Link>
            <Link
              href="/kargo-takip"
              className="w-full py-2.5 px-4 rounded-full border border-stone-border bg-ivory text-anthracite text-xs font-semibold text-center hover:border-olive transition-colors"
            >
              Kargo Takip Ekranı
            </Link>
          </div>
        </aside>

        {/* Order History from PostgreSQL */}
        <section className="lg:col-span-8 bg-white rounded-3xl p-6 border border-stone-border/80">
          <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-stone-border/70">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-olive" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Siparişlerim
              </h2>
            </div>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-cream text-olive">
              {userOrders.length} sipariş
            </span>
          </div>

          {userOrders.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-14 h-14 rounded-full bg-cream text-olive/70 flex items-center justify-center mx-auto mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-anthracite">
                Henüz bir siparişiniz yok
              </h3>
              <p className="text-sm text-muted mt-1 mb-6 max-w-md mx-auto">
                2026 erken hasat soğuk sıkım zeytinyağlarımızdan sipariş verdiğinizde
                tüm geçmişiniz burada otomatik listelenecektir.
              </p>
              <Link
                href="/#urunler"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors"
              >
                <span>Alışverişe Başla</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {userOrders.map((order) => (
                <article
                  key={order.orderNumber}
                  className="p-4 sm:p-5 rounded-2xl bg-ivory border border-stone-border/80 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-muted block">
                        {order.createdAt}
                      </span>
                      <span className="text-base font-bold text-olive">
                        {order.orderNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-sage-soft text-olive text-xs font-semibold">
                        {STAGE_BADGE[order.stage] ?? order.stage}
                      </span>
                      <span className="text-base font-bold text-anthracite">
                        {formatTRY(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-border/60 text-xs">
                    <span className="text-muted">
                      {order.items
                        .map((i) => `${i.name} (${i.quantity}x)`)
                        .join(", ")}
                    </span>
                    <Link
                      href={`/kargo-takip?q=${encodeURIComponent(order.orderNumber)}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-olive hover:text-gold shrink-0"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Kargoyu Takip Et</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
