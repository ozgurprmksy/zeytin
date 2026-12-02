"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Users,
  Package,
  TrendingUp,
  RotateCcw,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  LogOut,
  UserCog,
  Boxes,
  FileText,
  MapPin,
  BarChart3,
  Award,
  AlertTriangle,
  Download,
  Printer,
  Plus,
  Trash2,
  Search,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatTRY } from "@/data/products";
import { OrderRecord, ShipmentStage } from "@/types/store";
import type {
  AdminAddressItem,
  AdminInventoryItem,
  AdminInvoiceItem,
  MonthlyReportRow,
  TopProductRow,
} from "@/app/api/admin/overview/route";
import { AdminInventorySection } from "@/components/admin/AdminInventorySection";
import { InvoicePreviewModal } from "@/components/admin/InvoicePreviewModal";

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
    sixMonthRevenue: number;
    todayUsageCount: number;
    totalChatQuestions: number;
    dailyQuotaLimit: number;
    lowStockCount: number;
    totalInvoices: number;
    totalAddresses: number;
  };
  users: AdminUserRow[];
  orders: OrderRecord[];
  inventory: AdminInventoryItem[];
  lowStockItems: AdminInventoryItem[];
  topProducts: TopProductRow[];
  invoices: AdminInvoiceItem[];
  addresses: AdminAddressItem[];
  monthlyReport: MonthlyReportRow[];
}

type AdminTab =
  | "reports"
  | "inventory"
  | "orders"
  | "invoices"
  | "users"
  | "addresses";

const STAGE_OPTIONS: { value: ShipmentStage; label: string }[] = [
  { value: "received", label: "Sipariş Alındı" },
  { value: "preparing", label: "Hazırlanıyor" },
  { value: "shipped", label: "Kargoya Verildi" },
  { value: "delivered", label: "Teslim Edildi" },
];

const INVOICE_STATUS_OPTIONS: {
  value: AdminInvoiceItem["status"];
  label: string;
}[] = [
  { value: "issued", label: "Kesildi" },
  { value: "sent", label: "E-Fatura Gönderildi" },
  { value: "cancelled", label: "İptal Edildi" },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>("reports");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Filters & modals
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStageFilter, setOrderStageFilter] = useState<string>("all");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [previewInvoice, setPreviewInvoice] = useState<AdminInvoiceItem | null>(
    null
  );
  const [userSearch, setUserSearch] = useState("");
  const [addressSearch, setAddressSearch] = useState("");

  // Add address form state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrCustomer, setAddrCustomer] = useState("");
  const [addrEmail, setAddrEmail] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrTitle, setAddrTitle] = useState("Teslimat Adresi");
  const [addrCity, setAddrCity] = useState("İstanbul");
  const [addrDistrict, setAddrDistrict] = useState("");
  const [addrFull, setAddrFull] = useState("");

  const loadOverview = useCallback(async () => {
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
          inventory: json.inventory,
          lowStockItems: json.lowStockItems,
          topProducts: json.topProducts,
          invoices: json.invoices,
          addresses: json.addresses,
          monthlyReport: json.monthlyReport,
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

  const handleInvoiceStatus = async (
    invoiceNumber: string,
    status: AdminInvoiceItem["status"]
  ) => {
    setBusyKey(`inv-${invoiceNumber}`);
    try {
      const res = await fetch(
        `/api/admin/invoices/${encodeURIComponent(invoiceNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`${invoiceNumber} fatura durumu güncellendi.`);
        await loadOverview();
      } else {
        showToast(json.error || "Fatura güncellenemedi.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickRestockFromOverview = async (
    item: AdminInventoryItem,
    delta: number
  ) => {
    setBusyKey(`restock-${item.variantId}`);
    try {
      const res = await fetch(
        `/api/admin/inventory/${encodeURIComponent(item.variantId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deltaStock: delta }),
        }
      );
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`${item.productName} (${item.variantLabel}) +${delta} stok eklendi.`);
        await loadOverview();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("add-address");
    try {
      const res = await fetch("/api/admin/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: addrCustomer,
          email: addrEmail,
          phone: addrPhone,
          title: addrTitle,
          city: addrCity,
          district: addrDistrict,
          fullAddress: addrFull,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setAddrCustomer("");
        setAddrEmail("");
        setAddrPhone("");
        setAddrDistrict("");
        setAddrFull("");
        setShowAddAddress(false);
        showToast("Yeni adres kaydı veritabanına eklendi.");
        await loadOverview();
      } else {
        showToast(json.error || "Adres eklenemedi.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteAddress = async (id: number) => {
    setBusyKey(`del-addr-${id}`);
    try {
      const res = await fetch(`/api/admin/addresses/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("Adres kaydı silindi.");
        await loadOverview();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportMonthlyCsv = () => {
    if (!data) return;
    const headers = [
      "Ay",
      "Siparis Adedi",
      "Ciro (TL)",
      "Ortalama Sepet (TL)",
      "KDV %1 (TL)",
      "Buyume (%)",
    ];
    const rows = data.monthlyReport.map((m) => [
      m.month,
      m.orders,
      m.revenue,
      m.avgOrderValue,
      m.vatTotal,
      `${m.growthPercent}%`,
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows].map((row) => row.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ata-aylik-satis-raporu-2026.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Aylık rapor CSV olarak indirildi.");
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

  const {
    stats,
    users,
    orders,
    inventory,
    lowStockItems,
    topProducts,
    invoices,
    addresses,
    monthlyReport,
  } = data;

  const maxMonthlyRevenue = Math.max(
    ...monthlyReport.map((m) => m.revenue),
    1
  );

  const filteredOrders = orders.filter((o) => {
    if (orderStageFilter !== "all" && o.stage !== orderStageFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.city.toLowerCase().includes(q)
    );
  });

  const filteredInvoices = invoices.filter((inv) => {
    const q = invoiceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.orderNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q)
    );
  });

  const filteredAddresses = addresses.filter((a) => {
    const q = addressSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.customerName.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.district.toLowerCase().includes(q) ||
      a.fullAddress.toLowerCase().includes(q)
    );
  });

  const TABS: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    alert?: boolean;
  }[] = [
    { id: "reports", label: "Aylık Rapor & En Çok Satan", icon: BarChart3 },
    {
      id: "inventory",
      label: "Stok Takibi",
      icon: Boxes,
      badge: stats.lowStockCount > 0 ? `${stats.lowStockCount} kritik` : inventory.length,
      alert: stats.lowStockCount > 0,
    },
    { id: "orders", label: "Sipariş Listesi", icon: Package, badge: stats.totalOrders },
    { id: "invoices", label: "Fatura", icon: FileText, badge: stats.totalInvoices },
    { id: "users", label: "Kullanıcı Listesi", icon: Users, badge: stats.totalUsers },
    { id: "addresses", label: "Adres Listesi", icon: MapPin, badge: stats.totalAddresses },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-light border border-gold/40 text-olive text-xs font-bold mb-2">
            <Shield className="w-3.5 h-3.5 text-gold" />
            ATA Sistem Yönetimi • Kapsamlı ERP & E-Ticaret Paneli
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite">
            Yönetici Kontrol Merkezi
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Stok takibi, kritik stok uyarıları, e-fatura, sipariş, kullanıcı,
            adres listesi ve aylık satış raporlarını tek ekrandan yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* Toast */}
      {toast && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-sage-soft border border-olive/25 text-olive text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          {
            icon: TrendingUp,
            label: "6 Aylık Ciro",
            value: formatTRY(stats.sixMonthRevenue),
            sub: `Canlı DB: ${formatTRY(stats.totalRevenue)}`,
            highlight: false,
          },
          {
            icon: Package,
            label: "Sipariş Listesi",
            value: String(stats.totalOrders),
            sub: "Aktif kayıtlar",
            highlight: false,
          },
          {
            icon: AlertTriangle,
            label: "Güncellenecek Stok",
            value: String(stats.lowStockCount),
            sub: "Kritik eşik altı",
            highlight: stats.lowStockCount > 0,
          },
          {
            icon: FileText,
            label: "Kesilen Fatura",
            value: String(stats.totalInvoices),
            sub: "E-Arşiv / %1 KDV",
            highlight: false,
          },
          {
            icon: Users,
            label: "Kullanıcılar",
            value: String(stats.totalUsers),
            sub: `Kota: ${stats.todayUsageCount} bugün`,
            highlight: false,
          },
          {
            icon: MapPin,
            label: "Kayıtlı Adres",
            value: String(stats.totalAddresses),
            sub: "Teslimat rehberi",
            highlight: false,
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl p-4 border space-y-1.5 shadow-xs ${
              card.highlight
                ? "bg-amber-50 border-amber-300"
                : "bg-white border-stone-border/80"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                card.highlight
                  ? "bg-amber-200/80 text-amber-900"
                  : "bg-sage-soft text-olive"
              }`}
            >
              <card.icon className="w-4 h-4" />
            </div>
            <div className="text-[11px] text-muted">{card.label}</div>
            <div className="font-editorial text-2xl sm:text-[26px] font-bold text-anthracite leading-none">
              {card.value}
            </div>
            <div
              className={`text-[10px] font-semibold ${
                card.highlight ? "text-amber-800" : "text-gold"
              }`}
            >
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-stone-border/80">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer border-b-2 ${
                active
                  ? "bg-white text-olive border-olive shadow-xs"
                  : "text-muted border-transparent hover:text-anthracite hover:bg-cream/60"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    tab.alert
                      ? "bg-amber-100 text-amber-900"
                      : active
                      ? "bg-sage-soft text-olive"
                      : "bg-cream text-muted"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MONTHLY REPORTS, TOP SELLING PRODUCTS & LOW STOCK ALERTS */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          {/* Urgent Restock Strip */}
          {lowStockItems.length > 0 && (
            <section className="bg-amber-50/85 rounded-3xl p-5 sm:p-6 border border-amber-300 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-amber-950 leading-none">
                      Güncellenmesi Gereken Stoklar ({lowStockItems.length} Ürün)
                    </h2>
                    <p className="text-xs text-amber-900/80 mt-0.5">
                      Kritik eşiğin altına düşen ambalajları tek tıkla yenileyin.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("inventory")}
                  className="text-xs font-bold text-olive underline underline-offset-2 cursor-pointer"
                >
                  Tüm Stok Yönetimine Git →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {lowStockItems.map((item) => (
                  <div
                    key={item.variantId}
                    className="bg-white rounded-2xl p-4 border border-amber-200 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-anthracite line-clamp-1">
                        {item.productName}
                      </div>
                      <div className="text-[11px] text-muted">
                        {item.variantLabel}
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl font-bold text-amber-700">
                          {item.stock} adet
                        </span>
                        <span className="text-[11px] text-muted">
                          (Eşik: {item.minThreshold})
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyKey === `restock-${item.variantId}`}
                        onClick={() => handleQuickRestockFromOverview(item, 15)}
                        className="flex-1 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-50"
                      >
                        +15 Ekle
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `restock-${item.variantId}`}
                        onClick={() => handleQuickRestockFromOverview(item, 30)}
                        className="flex-1 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold hover:bg-cream cursor-pointer disabled:opacity-50"
                      >
                        +30 Ekle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Monthly Reporting Chart + Table */}
            <section className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-gold">
                    Finansal & Satış Analitiği
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite">
                    Aylık Raporlama (Son 6 Ay)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleExportMonthlyCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-cream text-olive text-xs font-semibold hover:bg-stone-border/70 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Rapor İndir</span>
                </button>
              </div>

              {/* Clean CSS Bar Chart */}
              <div className="grid grid-cols-6 gap-2.5 items-end h-44 pt-4 px-2 bg-ivory rounded-2xl border border-stone-border/60 pb-3">
                {monthlyReport.map((row) => {
                  const pct = Math.max(
                    12,
                    Math.round((row.revenue / maxMonthlyRevenue) * 100)
                  );
                  return (
                    <div
                      key={row.month}
                      className="flex flex-col items-center justify-end h-full gap-1.5"
                    >
                      <span className="text-[10px] font-bold text-olive">
                        {Math.round(row.revenue / 1000)}K
                      </span>
                      <div className="w-full max-w-[44px] flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-xl bg-olive hover:bg-gold transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${row.month}: ${formatTRY(row.revenue)}`}
                        />
                      </div>
                      <span className="text-[10px] text-muted text-center truncate w-full">
                        {row.month.split(" ")[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Monthly Breakdown Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-border/70 text-muted">
                      <th className="py-2.5 pr-3">Dönem</th>
                      <th className="py-2.5 px-2 text-right">Sipariş</th>
                      <th className="py-2.5 px-2 text-right">Ciro</th>
                      <th className="py-2.5 px-2 text-right">Ort. Sepet</th>
                      <th className="py-2.5 pl-2 text-right">Değişim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/50">
                    {monthlyReport.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2.5 pr-3 font-semibold text-anthracite">
                          {m.month}
                        </td>
                        <td className="py-2.5 px-2 text-right text-muted">
                          {m.orders}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-olive">
                          {formatTRY(m.revenue)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-muted">
                          {formatTRY(m.avgOrderValue)}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <span
                            className={`font-bold ${
                              m.growthPercent >= 0
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            {m.growthPercent >= 0 ? "+" : ""}
                            {m.growthPercent}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Top Selling Products Leaderboard */}
            <section className="lg:col-span-5 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-gold">
                    Ürün Performansı
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite">
                    En Çok Satan Ürünler
                  </h2>
                </div>
                <Award className="w-6 h-6 text-gold shrink-0" />
              </div>

              <ol className="space-y-4">
                {topProducts.map((prod, idx) => (
                  <li
                    key={prod.productId}
                    className={`p-3.5 rounded-2xl border ${
                      idx === 0
                        ? "bg-gold-light/65 border-gold/40"
                        : "bg-ivory border-stone-border/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                            idx === 0
                              ? "bg-gold text-white"
                              : "bg-olive text-ivory"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-anthracite truncate">
                            {prod.productName}
                          </div>
                          <div className="text-[11px] text-muted">
                            {prod.categoryLabel} • Kalan Stok: {prod.totalStock}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-olive">
                          {prod.unitsSold} adet
                        </div>
                        <div className="text-[11px] text-muted">
                          {formatTRY(prod.revenue)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 w-full h-1.5 rounded-full bg-white overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          idx === 0 ? "bg-gold" : "bg-olive"
                        }`}
                        style={{ width: `${Math.max(8, prod.sharePercent)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY & LOW STOCK MANAGEMENT */}
      {activeTab === "inventory" && (
        <AdminInventorySection
          inventory={inventory}
          onRefresh={loadOverview}
          onToast={showToast}
        />
      )}

      {/* TAB 3: ORDERS LIST */}
      {activeTab === "orders" && (
        <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-stone-border/70 bg-ivory/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-olive" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Sipariş Listesi & Kargo Yönetimi
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Sipariş no, müşteri, il..."
                  className="pl-8 pr-3 py-2 rounded-full bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
                />
              </div>

              <select
                value={orderStageFilter}
                onChange={(e) => setOrderStageFilter(e.target.value)}
                aria-label="Sipariş aşama filtresi"
                className="px-3 py-2 rounded-full bg-white border border-stone-border text-xs font-semibold text-anthracite focus:outline-none focus:border-olive cursor-pointer"
              >
                <option value="all">Tüm Aşamalar</option>
                {STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                  <th className="py-3 px-4">Sipariş No</th>
                  <th className="py-3 px-4">Müşteri & Şehir</th>
                  <th className="py-3 px-4">Ürünler</th>
                  <th className="py-3 px-4">Tutar</th>
                  <th className="py-3 px-4">Kargo Aşaması</th>
                  <th className="py-3 px-4 text-right">Takip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/50">
                {filteredOrders.map((ord) => (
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
                      <div className="text-xs text-muted">
                        {ord.city} • {ord.phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted max-w-xs truncate">
                      {ord.items
                        .map((i) => `${i.name} (${i.quantity}x)`)
                        .join(", ")}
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
      )}

      {/* TAB 4: INVOICES MANAGEMENT */}
      {activeTab === "invoices" && (
        <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-stone-border/70 bg-ivory/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-olive" />
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
                  Fatura Yönetimi (E-Arşiv / E-Fatura)
                </h2>
                <p className="text-xs text-muted">
                  Her yeni sipariş otomatik faturalandırılır (%1 temel gıda KDV).
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Fatura no, sipariş, müşteri..."
                className="pl-8 pr-3 py-2 rounded-full bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                  <th className="py-3 px-4">Fatura / Sipariş No</th>
                  <th className="py-3 px-4">Alıcı</th>
                  <th className="py-3 px-4">Matrah + KDV (%1)</th>
                  <th className="py-3 px-4">Genel Toplam</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4 text-right">Belge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/50">
                {filteredInvoices.map((inv) => (
                  <tr
                    key={inv.invoiceNumber}
                    className="hover:bg-ivory/70 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-olive">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-[11px] text-muted">
                        Sipariş: {inv.orderNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-anthracite">
                        {inv.customerName}
                      </div>
                      <div className="text-xs text-muted">{inv.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted">
                      {formatTRY(inv.subtotal)} +{" "}
                      <strong className="text-anthracite">
                        {formatTRY(inv.taxAmount)}
                      </strong>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-anthracite">
                      {formatTRY(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={inv.status}
                        disabled={busyKey === `inv-${inv.invoiceNumber}`}
                        onChange={(e) =>
                          handleInvoiceStatus(
                            inv.invoiceNumber,
                            e.target.value as AdminInvoiceItem["status"]
                          )
                        }
                        aria-label={`${inv.invoiceNumber} fatura durumu`}
                        className="px-3 py-1.5 rounded-xl bg-ivory border border-stone-border text-xs font-semibold text-anthracite focus:outline-none focus:border-olive cursor-pointer"
                      >
                        {INVOICE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Önizle / Yazdır</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: USERS LIST */}
      {activeTab === "users" && (
        <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-stone-border/70 bg-ivory/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-olive" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Kullanıcı Listesi & Kota Yönetimi
              </h2>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Ad, e-posta, telefon ara..."
                className="pl-8 pr-3 py-2 rounded-full bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                  <th className="py-3 px-4">Kullanıcı</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Günlük Kota</th>
                  <th className="py-3 px-4">Sipariş / Chatbot</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/50">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-ivory/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-anthracite">
                        #{u.id} • {u.fullName}
                      </div>
                      <div className="text-xs text-muted">
                        {u.email} {u.phone ? `• ${u.phone}` : ""}
                      </div>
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
      )}

      {/* TAB 6: ADDRESSES LIST */}
      {activeTab === "addresses" && (
        <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-stone-border/70 bg-ivory/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-olive" />
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
                  Adres Listesi (Teslimat & Fatura Rehberi)
                </h2>
                <p className="text-xs text-muted">
                  Siparişlerden otomatik kaydedilen ve manuel eklenen müşteri
                  adresleri.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addressSearch}
                  onChange={(e) => setAddressSearch(e.target.value)}
                  placeholder="İl, ilçe, müşteri ara..."
                  className="pl-8 pr-3 py-2 rounded-full bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddAddress ? "Formu Kapat" : "Yeni Adres Ekle"}</span>
              </button>
            </div>
          </div>

          {/* Inline Add Address Form */}
          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="p-6 bg-cream/55 border-b border-stone-border grid grid-cols-1 sm:grid-cols-3 gap-3.5"
            >
              <input
                type="text"
                required
                value={addrCustomer}
                onChange={(e) => setAddrCustomer(e.target.value)}
                placeholder="Müşteri Ad Soyad *"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="email"
                value={addrEmail}
                onChange={(e) => setAddrEmail(e.target.value)}
                placeholder="E-posta"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="tel"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Telefon"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="text"
                value={addrTitle}
                onChange={(e) => setAddrTitle(e.target.value)}
                placeholder="Adres Başlığı (Ev / İş)"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="İl *"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="text"
                value={addrDistrict}
                onChange={(e) => setAddrDistrict(e.target.value)}
                placeholder="İlçe"
                className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <input
                type="text"
                required
                value={addrFull}
                onChange={(e) => setAddrFull(e.target.value)}
                placeholder="Açık Adres *"
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive"
              />
              <button
                type="submit"
                disabled={busyKey === "add-address"}
                className="px-5 py-2.5 rounded-xl bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-60"
              >
                Adresi Kaydet
              </button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
                  <th className="py-3 px-4">Müşteri</th>
                  <th className="py-3 px-4">Başlık</th>
                  <th className="py-3 px-4">İl / İlçe</th>
                  <th className="py-3 px-4">Açık Adres</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/50">
                {filteredAddresses.map((a) => (
                  <tr key={a.id} className="hover:bg-ivory/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-anthracite">
                        {a.customerName}
                      </div>
                      <div className="text-xs text-muted">
                        {a.phone} • {a.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-sage-soft text-olive text-[11px] font-semibold">
                        {a.title}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-anthracite">
                      {a.city} / {a.district}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted max-w-md">
                      {a.fullAddress}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyKey === `del-addr-${a.id}`}
                        onClick={() => handleDeleteAddress(a.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-stone-border text-xs text-muted hover:text-red-700 hover:border-red-300 cursor-pointer disabled:opacity-50"
                        aria-label="Adresi sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Sil</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Printable Invoice Modal */}
      <InvoicePreviewModal
        invoice={previewInvoice}
        order={
          previewInvoice
            ? orders.find((o) => o.orderNumber === previewInvoice.orderNumber)
            : undefined
        }
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
}
