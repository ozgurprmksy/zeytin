"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Users,
  Package,
  TrendingUp,
  Gauge,
  MessageSquare,
  RotateCcw,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  LogOut,
  UserCog,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatTRY } from "@/data/products";
import { OrderRecord, ShipmentStage } from "@/types/store";

interface AdminUserRow {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: "admin" | "user";
  createdAt: string;
  todayUsed: number;
  quotaLimit: number;
  orderCount: number;
  chatCount: number;
}

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalOrders: number;
    totalRevenue: number;
    todayUsageCount: number;
    totalChatQuestions: number;
    dailyQuotaLimit: number;
  };
  users: AdminUserRow[];
  orders: OrderRecord[];
}

const STAGE_OPTIONS: { value: ShipmentStage; label: string }[] = [
  { value: "received", label: "Sipariş Alındı" },
  { value: "preparing", label: "Hazırlanıyor" },
  { value: "shipped", label: "Kargoya Verildi" },
  { value: "delivered", label: "Teslim Edildi" },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/giris?next=/yonetim&reason=auth_required");
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData({
          stats: json.stats,
          users: json.users,
          orders: json.orders,
        });
        setForbidden(false);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/giris?next=/yonetim&reason=auth_required");
      return;
    }
    if (!authLoading && user) {
      if (user.role !== "admin") {
        setForbidden(true);
        setLoading(false);
        return;
      }
      loadOverview();
    }
  }, [authLoading, user, router, loadOverview]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleResetQuota = async (targetUser: AdminUserRow) => {
    setBusyKey(`reset-${targetUser.id}`);
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetQuota: true }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`${targetUser.fullName} için günlük kota sıfırlandı.`);
        await loadOverview();
        await refreshUser();
      } else {
        showToast(json.error || "İşlem başarısız.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleRole = async (targetUser: AdminUserRow) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    setBusyKey(`role-${targetUser.id}`);
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(
          `${targetUser.fullName} rolü "${
            nextRole === "admin" ? "Yönetici" : "Üye"
          }" yapıldı.`
        );
        await loadOverview();
      } else {
        showToast(json.error || "Rol güncellenemedi.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleStageChange = async (
    orderNumber: string,
    stage: ShipmentStage
  ) => {
    setBusyKey(`order-${orderNumber}`);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stage }),
        }
      );
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`${orderNumber} kargo durumu güncellendi.`);
        await loadOverview();
      } else {
        showToast(json.error || "Sipariş durumu güncellenemedi.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-muted">
        Yönetici paneli yükleniyor...
      </div>
    );
  }

  if (forbidden || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-stone-border space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-anthracite">
            Yönetici Yetkisi Gerekli
          </h1>
          <p className="text-sm text-muted">
            Bu sayfa yalnızca <strong>Yönetici (Admin)</strong> rolüne sahip
            hesaplara açıktır. Kendi kişisel yönetim sayfanıza geçebilirsiniz.
          </p>
          {user && (
            <Link
              href={`/panel/${user.id}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark"
            >
              Kişisel Sayfama Git (/panel/{user.id})
            </Link>
          )}
        </div>
      </div>
    );
  }

  const { stats, users, orders } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-light border border-gold/40 text-olive text-xs font-bold mb-2">
            <Shield className="w-3.5 h-3.5 text-gold" />
            OLEA Sistem Yönetimi • Yönetici Paneli
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite">
            Yönetici Kontrol Merkezi
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Tüm kullanıcıları, günlük kotaları, chatbot istatistiklerini ve
            sipariş kargo aşamalarını PostgreSQL üzerinden canlı yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <Link
              href={`/panel/${user.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-stone-border bg-white text-xs sm:text-sm font-semibold text-anthracite hover:border-olive"
            >
              <span>Kişisel Sayfam</span>
            </Link>
          )}
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Yenile</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-stone-border bg-white text-xs sm:text-sm font-semibold text-anthracite hover:border-red-300 hover:text-red-700 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış</span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-sage-soft border border-olive/25 text-olive text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            icon: Users,
            label: "Toplam Kullanıcı",
            value: String(stats.totalUsers),
            sub: "Kayıtlı üye & yönetici",
          },
          {
            icon: Package,
            label: "Toplam Sipariş",
            value: String(stats.totalOrders),
            sub: "PostgreSQL kayıtları",
          },
          {
            icon: TrendingUp,
            label: "Toplam Sipariş Hacmi",
            value: formatTRY(stats.totalRevenue),
            sub: "Tüm siparişler toplamı",
          },
          {
            icon: Gauge,
            label: "Bugünkü Kota Kullanımı",
            value: String(stats.todayUsageCount),
            sub: `Kullanıcı başı ${stats.dailyQuotaLimit} hak/gün`,
          },
          {
            icon: MessageSquare,
            label: "Chatbot Soruları",
            value: String(stats.totalChatQuestions),
            sub: "Orijinal yağ bilgilendirme",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl p-5 border border-stone-border/80 space-y-2 shadow-xs"
          >
            <div className="w-9 h-9 rounded-xl bg-sage-soft text-olive flex items-center justify-center">
              <card.icon className="w-4 h-4" />
            </div>
            <div className="text-xs text-muted">{card.label}</div>
            <div className="font-editorial text-3xl font-bold text-anthracite leading-none">
              {card.value}
            </div>
            <div className="text-[11px] text-gold font-medium">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* USERS MANAGEMENT TABLE */}
      <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-stone-border/70 flex items-center justify-between gap-2 bg-ivory/70">
          <div className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-olive" />
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Kullanıcılar & Kota Yönetimi
            </h2>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cream text-olive">
            {users.length} kayıt
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                <th className="py-3 px-4">Kullanıcı</th>
                <th className="py-3 px-4">Rol</th>
                <th className="py-3 px-4">Günlük Kota</th>
                <th className="py-3 px-4">Sipariş / Sohbet</th>
                <th className="py-3 px-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-ivory/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-anthracite">
                      #{u.id} • {u.fullName}
                    </div>
                    <div className="text-xs text-muted">{u.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        u.role === "admin"
                          ? "bg-gold-light text-olive border border-gold/40"
                          : "bg-sage-soft text-olive"
                      }`}
                    >
                      {u.role === "admin" ? "Yönetici" : "Üye"}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-semibold ${
                        u.todayUsed >= u.quotaLimit
                          ? "text-amber-700"
                          : "text-olive"
                      }`}
                    >
                      {u.todayUsed} / {u.quotaLimit}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-muted">
                    {u.orderCount} sipariş • {u.chatCount} soru
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Link
                        href={`/panel/${u.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-ivory border border-stone-border text-xs font-medium text-anthracite hover:border-olive hover:text-olive"
                      >
                        <span>Sayfası</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        disabled={busyKey === `reset-${u.id}`}
                        onClick={() => handleResetQuota(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-cream text-olive text-xs font-semibold hover:bg-stone-border/70 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Kotayı Sıfırla</span>
                      </button>
                      {u.id !== user?.id && (
                        <button
                          type="button"
                          disabled={busyKey === `role-${u.id}`}
                          onClick={() => handleToggleRole(u)}
                          className="inline-flex items-center px-2.5 py-1.5 rounded-full border border-stone-border bg-white text-xs font-medium text-anthracite hover:border-olive cursor-pointer disabled:opacity-50"
                        >
                          {u.role === "admin" ? "Üye Yap" : "Yönetici Yap"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ORDERS & SHIPMENT STAGE MANAGEMENT TABLE */}
      <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-stone-border/70 flex items-center justify-between gap-2 bg-ivory/70">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-olive" />
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Sipariş & Kargo Aşaması Yönetimi
            </h2>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cream text-olive">
            {orders.length} sipariş
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                <th className="py-3 px-4">Sipariş No</th>
                <th className="py-3 px-4">Müşteri</th>
                <th className="py-3 px-4">Tutar</th>
                <th className="py-3 px-4">Kargo Aşaması (Canlı Güncelle)</th>
                <th className="py-3 px-4 text-right">Takip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/50">
              {orders.map((ord) => (
                <tr
                  key={ord.orderNumber}
                  className="hover:bg-ivory/70 transition-colors"
                >
                  <td className="py-3.5 px-4 font-bold text-olive">
                    {ord.orderNumber}
                    <div className="text-[11px] font-normal text-muted">
                      {ord.createdAt}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-anthracite">
                      {ord.customerName}
                    </div>
                    <div className="text-xs text-muted">{ord.city}</div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-anthracite">
                    {formatTRY(ord.totalAmount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={ord.stage}
                      disabled={busyKey === `order-${ord.orderNumber}`}
                      onChange={(e) =>
                        handleStageChange(
                          ord.orderNumber,
                          e.target.value as ShipmentStage
                        )
                      }
                      aria-label={`${ord.orderNumber} kargo aşaması`}
                      className="px-3 py-1.5 rounded-xl bg-ivory border border-stone-border text-xs font-semibold text-anthracite focus:outline-none focus:border-olive cursor-pointer"
                    >
                      {STAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href={`/kargo-takip?q=${encodeURIComponent(ord.orderNumber)}`}
                      className="text-xs font-semibold text-olive hover:text-gold underline underline-offset-2"
                    >
                      İncele →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
