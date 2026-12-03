"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Sparkles,
  Zap,
  Activity,
  MessageSquare,
  Gauge,
  ArrowUpRight,
  Clock,
  Truck,
  X,
  ShoppingBag,
  Tag,
  Bell,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatTRY } from "@/data/products";
import {
  getDistrictsByProvince,
  TURKEY_PROVINCES,
} from "@/data/turkeyLocations";
import { formatMinutesTr } from "@/lib/logistics";
import {
  CouponRecord,
  NotificationLogItem,
  OrderRecord,
  Product,
  ProductReview,
  ShipmentStage,
  StockAlertItem,
} from "@/types/store";
import type {
  AdminAddressItem,
  AdminInventoryItem,
  AdminInvoiceItem,
  MonthlyReportRow,
  TopProductRow,
} from "@/app/api/admin/overview/route";
import { AdminInventorySection } from "@/components/admin/AdminInventorySection";
import { InvoicePreviewModal } from "@/components/admin/InvoicePreviewModal";
import { AdminCatalogSection } from "@/components/admin/AdminCatalogSection";
import { AdminCouponsSection } from "@/components/admin/AdminCouponsSection";
import { AdminNotificationsSection } from "@/components/admin/AdminNotificationsSection";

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
    totalProducts?: number;
    pendingReviewsCount?: number;
    activeCouponsCount?: number;
    pendingStockAlertsCount?: number;
    notificationsCount?: number;
  };
  users: AdminUserRow[];
  orders: OrderRecord[];
  inventory: AdminInventoryItem[];
  lowStockItems: AdminInventoryItem[];
  topProducts: TopProductRow[];
  invoices: AdminInvoiceItem[];
  addresses: AdminAddressItem[];
  monthlyReport: MonthlyReportRow[];
  products: Product[];
  reviews: ProductReview[];
  coupons: CouponRecord[];
  notifications: NotificationLogItem[];
  stockAlerts: StockAlertItem[];
}

type AdminTab =
  | "reports"
  | "catalog"
  | "inventory"
  | "orders"
  | "coupons"
  | "notifications"
  | "invoices"
  | "users"
  | "addresses";

const STAGE_OPTIONS: {
  value: ShipmentStage;
  label: string;
  pillClass: string;
}[] = [
  {
    value: "received",
    label: "Sipariş Alındı",
    pillClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  {
    value: "preparing",
    label: "Hazırlanıyor",
    pillClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "shipped",
    label: "Kargoya Verildi",
    pillClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  {
    value: "delivered",
    label: "Teslim Edildi",
    pillClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
];

const INVOICE_STATUS_OPTIONS: {
  value: AdminInvoiceItem["status"];
  label: string;
}[] = [
  { value: "issued", label: "Kesildi" },
  { value: "sent", label: "E-Fatura Gönderildi" },
  { value: "cancelled", label: "İptal Edildi" },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Günaydın";
  if (hour < 18) return "İyi Günler";
  return "İyi Akşamlar";
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const isLoggingOutRef = useRef(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("reports");
  const [inventoryCriticalPreset, setInventoryCriticalPreset] = useState(false);
  const [chartMetric, setChartMetric] = useState<"revenue" | "orders">(
    "revenue"
  );
  const [globalSearch, setGlobalSearch] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Module filters & modals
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
  const [addrDistrict, setAddrDistrict] = useState("Kadıköy");
  const [addrFull, setAddrFull] = useState("");
  const adminAvailableDistricts = getDistrictsByProvince(addrCity);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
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
            products: Array.isArray(json.products) ? json.products : [],
            reviews: Array.isArray(json.reviews) ? json.reviews : [],
            coupons: Array.isArray(json.coupons) ? json.coupons : [],
            notifications: Array.isArray(json.notifications) ? json.notifications : [],
            stockAlerts: Array.isArray(json.stockAlerts) ? json.stockAlerts : [],
          });
          setLastUpdated(
            new Intl.DateTimeFormat("tr-TR", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }).format(new Date())
          );
          setForbidden(false);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (isLoggingOutRef.current) return;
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
      loadOverview(true);
    }
  }, [authLoading, user, router, loadOverview]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Global Quick-Jump Search across all modules
  const globalMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || !data) return null;
    return {
      orders: data.orders
        .filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.city.toLowerCase().includes(q)
        )
        .slice(0, 3),
      users: data.users
        .filter(
          (u) =>
            u.fullName.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q)
        )
        .slice(0, 3),
      inventory: data.inventory
        .filter(
          (i) =>
            i.productName.toLowerCase().includes(q) ||
            i.variantLabel.toLowerCase().includes(q)
        )
        .slice(0, 3),
      invoices: data.invoices
        .filter(
          (inv) =>
            inv.invoiceNumber.toLowerCase().includes(q) ||
            inv.customerName.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [globalSearch, data]);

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
        await loadOverview(true);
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
        await loadOverview(true);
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
        showToast(`${orderNumber} kargo aşaması güncellendi.`);
        await loadOverview(true);
      } else {
        showToast(json.error || "Sipariş durumu güncellenemedi.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleEarlyShipOrder = async (orderNumber: string) => {
    setBusyKey(`early-${orderNumber}`);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ shipNowEarly: true }),
        }
      );
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(
          `${orderNumber} erken hazırlandı olarak işaretlenip kargoya verildi! Varış süresi otobüs mesafesine göre güncellendi.`
        );
        await loadOverview(true);
      } else {
        showToast(json.error || "Erken kargo çıkışı yapılamadı.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handlePrepTimeChange = async (
    orderNumber: string,
    prepMinutes: number
  ) => {
    setBusyKey(`prep-${orderNumber}`);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prepMinutes }),
        }
      );
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(
          `${orderNumber} hazırlanma süresi ${formatMinutesTr(
            prepMinutes
          )} olarak güncellendi.`
        );
        await loadOverview(true);
      } else {
        showToast(json.error || "Hazırlanma süresi güncellenemedi.");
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
        await loadOverview(true);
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
        showToast(
          `${item.productName} (${item.variantLabel}) +${delta} stok eklendi.`
        );
        await loadOverview(true);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkRestockOverview = async () => {
    if (!data || data.lowStockItems.length === 0) return;
    setBusyKey("bulk-restock");
    try {
      await Promise.all(
        data.lowStockItems.map((item) =>
          fetch(`/api/admin/inventory/${encodeURIComponent(item.variantId)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deltaStock: 20 }),
          })
        )
      );
      showToast(
        `${data.lowStockItems.length} kritik ürünün tamamına +20 stok eklendi!`
      );
      await loadOverview(true);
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
        await loadOverview(true);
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
        await loadOverview(true);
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
      "\uFEFF" + [headers, ...rows].map((row) => row.join(";")).join("\n");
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
    isLoggingOutRef.current = true;
    await logout();
    router.replace("/giris");
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-olive text-gold-light flex items-center justify-center mx-auto animate-pulse">
          <Shield className="w-6 h-6" />
        </div>
        <p className="text-sm font-medium text-muted">
          ATA Yönetici Kontrol Merkezi hazırlanıyor...
        </p>
      </div>
    );
  }

  if (forbidden || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-stone-border space-y-4 shadow-sm">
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
    products,
    reviews,
    coupons,
    notifications,
    stockAlerts,
  } = data;

  const maxChartValue = Math.max(
    ...monthlyReport.map((m) =>
      chartMetric === "revenue" ? m.revenue : m.orders
    ),
    1
  );

  const stageCounts: Record<ShipmentStage, number> = {
    received: orders.filter((o) => o.stage === "received").length,
    preparing: orders.filter((o) => o.stage === "preparing").length,
    shipped: orders.filter((o) => o.stage === "shipped").length,
    delivered: orders.filter((o) => o.stage === "delivered").length,
  };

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

  const NAV_ITEMS: {
    id: AdminTab;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    alert?: boolean;
  }[] = [
    {
      id: "reports",
      label: "Genel Bakış & Raporlar",
      desc: "Aylık grafik & en çok satanlar",
      icon: BarChart3,
    },
    {
      id: "catalog",
      label: "Ürünler & Yorumlar",
      desc: "Dinamik katalog, görsel & onay",
      icon: ShoppingBag,
      badge:
        (stats.pendingReviewsCount ?? 0) > 0
          ? `${stats.pendingReviewsCount} yorum`
          : products.length,
      alert: (stats.pendingReviewsCount ?? 0) > 0,
    },
    {
      id: "inventory",
      label: "Stok & Kritik Uyarılar",
      desc: "Canlı adet ve eşik yönetimi",
      icon: Boxes,
      badge: stats.lowStockCount > 0 ? `${stats.lowStockCount} kritik` : inventory.length,
      alert: stats.lowStockCount > 0,
    },
    {
      id: "orders",
      label: "Sipariş Listesi",
      desc: "Kargo aşamaları ve takip",
      icon: Package,
      badge: stats.totalOrders,
    },
    {
      id: "coupons",
      label: "Kuponlar & Stok Alarmı",
      desc: "Kampanya kodları & bekleme listesi",
      icon: Tag,
      badge: coupons.length,
    },
    {
      id: "notifications",
      label: "E-Posta & SMS Bildirim",
      desc: "Resend & Netgsm canlı loglar",
      icon: Bell,
      badge: notifications.length,
    },
    {
      id: "invoices",
      label: "Fatura Merkezi",
      desc: "E-Arşiv, %1 KDV & yazdırma",
      icon: FileText,
      badge: stats.totalInvoices,
    },
    {
      id: "users",
      label: "Kullanıcı Merkezi",
      desc: "Üyeler, roller ve günlük kota",
      icon: Users,
      badge: stats.totalUsers,
    },
    {
      id: "addresses",
      label: "Adres Rehberi",
      desc: "Teslimat ve fatura adresleri",
      icon: MapPin,
      badge: stats.totalAddresses,
    },
  ];

  const hasGlobalHits =
    globalMatches &&
    (globalMatches.orders.length > 0 ||
      globalMatches.users.length > 0 ||
      globalMatches.inventory.length > 0 ||
      globalMatches.invoices.length > 0);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* ENERGETIC COMMAND HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1F311E] via-[#2E462C] to-[#3E5D34] text-ivory p-6 sm:p-8 shadow-lg">
        {/* Decorative warm sunlight glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gold/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-gold-light text-xs font-bold backdrop-blur-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Sistem Canlı • PostgreSQL & Gemini AI
              </span>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1 text-[11px] text-ivory/75">
                  <Clock className="w-3 h-3 text-gold-light" />
                  Son güncelleme: {lastUpdated}
                </span>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-tight">
              {getGreeting()},{" "}
              <span className="text-gold-light">
                {user?.fullName.split(" ")[0] || "Yönetici"}
              </span>{" "}
              — ATA Kontrol Merkezi
            </h1>

            <p className="text-xs sm:text-sm text-ivory/80 max-w-2xl">
              Mağaza operasyonlarınız tek bakışta elinizin altında:{" "}
              <strong className="text-white">{stats.lowStockCount} kritik stok</strong>,{" "}
              <strong className="text-white">{stats.totalOrders} aktif sipariş</strong> ve{" "}
              <strong className="text-white">{stats.totalUsers} kayıtlı kullanıcı</strong>{" "}
              canlı olarak senkronize.
            </p>
          </div>

          {/* Fast Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {stats.lowStockCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setInventoryCriticalPreset(true);
                  setActiveTab("inventory");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-400 text-anthracite text-xs font-bold hover:bg-amber-300 transition-all shadow-sm cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Kritik Stokları Çöz ({stats.lowStockCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportMonthlyCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-ivory text-xs font-semibold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gold-light" />
              <span>CSV Rapor</span>
            </button>

            <button
              type="button"
              onClick={() => loadOverview(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-ivory text-xs font-semibold transition-all cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-gold-light ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>Yenile</span>
            </button>

            {user && (
              <Link
                href={`/panel/${user.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white text-olive text-xs font-bold hover:bg-gold-light transition-colors"
              >
                <span>Kişisel Sayfam</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-red-500/80 text-ivory transition-colors cursor-pointer"
              title="Güvenli Çıkış"
              aria-label="Güvenli Çıkış"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Global Instant Search Bar inside Hero */}
        <div className="relative z-20 mt-6 max-w-2xl">
          <div className="relative">
            <Search className="w-4 h-4 text-ivory/70 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Hızlı Ara: Sipariş no, fatura, kullanıcı, ürün veya şehir yazın..."
              className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white/14 border border-white/25 text-sm text-ivory placeholder:text-ivory/65 backdrop-blur-sm focus:outline-none focus:bg-white focus:text-anthracite focus:placeholder:text-muted transition-all"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory/70 hover:text-anthracite cursor-pointer"
                aria-label="Aramayı temizle"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Instant Search Dropdown */}
          {globalSearch.trim() && (
            <div className="mt-2 bg-white text-anthracite rounded-2xl border border-stone-border shadow-xl p-4 space-y-3 text-xs">
              {!hasGlobalHits ? (
                <p className="text-muted text-center py-2">
                  &ldquo;{globalSearch}&rdquo; için eşleşen kayıt bulunamadı.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {globalMatches.orders.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                        Siparişler
                      </span>
                      {globalMatches.orders.map((o) => (
                        <button
                          key={o.orderNumber}
                          type="button"
                          onClick={() => {
                            setOrderSearch(o.orderNumber);
                            setActiveTab("orders");
                            setGlobalSearch("");
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-ivory flex justify-between cursor-pointer"
                        >
                          <span className="font-bold text-olive">
                            {o.orderNumber}
                          </span>
                          <span className="text-muted">{o.customerName}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {globalMatches.users.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                        Kullanıcılar
                      </span>
                      {globalMatches.users.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setUserSearch(u.fullName);
                            setActiveTab("users");
                            setGlobalSearch("");
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-ivory flex justify-between cursor-pointer"
                        >
                          <span className="font-bold text-anthracite">
                            {u.fullName}
                          </span>
                          <span className="text-muted truncate max-w-[140px]">
                            {u.email}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {globalMatches.inventory.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                        Stok / Ürünler
                      </span>
                      {globalMatches.inventory.map((i) => (
                        <button
                          key={i.variantId}
                          type="button"
                          onClick={() => {
                            setInventoryCriticalPreset(false);
                            setActiveTab("inventory");
                            setGlobalSearch("");
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-ivory flex justify-between cursor-pointer"
                        >
                          <span className="font-semibold truncate max-w-[170px]">
                            {i.productName}
                          </span>
                          <span className="font-bold text-olive">
                            {i.stock} ad.
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {globalMatches.invoices.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                        Faturalar
                      </span>
                      {globalMatches.invoices.map((inv) => (
                        <button
                          key={inv.invoiceNumber}
                          type="button"
                          onClick={() => {
                            setPreviewInvoice(inv);
                            setActiveTab("invoices");
                            setGlobalSearch("");
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-ivory flex justify-between cursor-pointer"
                        >
                          <span className="font-bold text-olive">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-muted">
                            {formatTRY(inv.totalAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* FLOATING TOAST */}
      {toast && (
        <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-sm font-semibold shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* INTERACTIVE CLICKABLE KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {[
          {
            tab: "reports" as AdminTab,
            icon: TrendingUp,
            label: "6 Aylık Ciro",
            value: formatTRY(stats.sixMonthRevenue),
            sub: `Canlı DB: ${formatTRY(stats.totalRevenue)}`,
            accent: "border-t-emerald-600",
            iconBg: "bg-emerald-50 text-emerald-700",
          },
          {
            tab: "orders" as AdminTab,
            icon: Package,
            label: "Sipariş Listesi",
            value: String(stats.totalOrders),
            sub: `${stageCounts.shipped} kargoda`,
            accent: "border-t-sky-600",
            iconBg: "bg-sky-50 text-sky-700",
          },
          {
            tab: "inventory" as AdminTab,
            critical: true,
            icon: AlertTriangle,
            label: "Güncellenecek Stok",
            value: String(stats.lowStockCount),
            sub:
              stats.lowStockCount > 0
                ? "Hemen yenile →"
                : "Tüm stok sağlıklı",
            accent:
              stats.lowStockCount > 0
                ? "border-t-amber-500 bg-amber-50/50"
                : "border-t-emerald-500",
            iconBg:
              stats.lowStockCount > 0
                ? "bg-amber-100 text-amber-800"
                : "bg-emerald-50 text-emerald-700",
          },
          {
            tab: "invoices" as AdminTab,
            icon: FileText,
            label: "E-Arşiv Fatura",
            value: String(stats.totalInvoices),
            sub: "%1 Temel Gıda KDV",
            accent: "border-t-gold",
            iconBg: "bg-gold-light text-olive",
          },
          {
            tab: "users" as AdminTab,
            icon: Users,
            label: "Kullanıcılar",
            value: String(stats.totalUsers),
            sub: `${stats.todayUsageCount} kota kullanımı`,
            accent: "border-t-olive",
            iconBg: "bg-sage-soft text-olive",
          },
          {
            tab: "addresses" as AdminTab,
            icon: MapPin,
            label: "Adres Rehberi",
            value: String(stats.totalAddresses),
            sub: "Teslimat & fatura",
            accent: "border-t-teal-600",
            iconBg: "bg-teal-50 text-teal-700",
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => {
              if (card.critical) setInventoryCriticalPreset(true);
              else if (card.tab === "inventory") setInventoryCriticalPreset(false);
              setActiveTab(card.tab);
            }}
            className={`text-left rounded-2xl p-4 border border-stone-border/80 border-t-4 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer group ${card.accent}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.iconBg}`}
              >
                <card.icon className="w-4 h-4" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted opacity-40 group-hover:opacity-100 group-hover:text-olive transition-all" />
            </div>
            <div className="text-[11px] font-medium text-muted">
              {card.label}
            </div>
            <div className="font-editorial text-2xl sm:text-[28px] font-bold text-anthracite leading-tight mt-0.5">
              {card.value}
            </div>
            <div className="text-[11px] font-semibold text-olive/80 mt-0.5 truncate">
              {card.sub}
            </div>
          </button>
        ))}
      </div>

      {/* WORKSPACE LAYOUT: STICKY SIDEBAR RAIL + ACTIVE MODULE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile Horizontal Tabs */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "inventory") setInventoryCriticalPreset(false);
                  setActiveTab(item.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? "bg-olive text-ivory shadow-xs"
                    : "bg-white border border-stone-border text-anthracite"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      item.alert
                        ? "bg-amber-200 text-amber-950"
                        : active
                        ? "bg-white/20 text-ivory"
                        : "bg-cream text-olive"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24 space-y-4">
          <nav className="bg-white rounded-3xl p-3 border border-stone-border/80 shadow-xs space-y-1">
            <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-[0.18em] font-bold text-gold">
              Yönetim Modülleri
            </div>
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === "inventory")
                      setInventoryCriticalPreset(false);
                    setActiveTab(item.id);
                  }}
                  className={`w-full text-left flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl transition-all cursor-pointer ${
                    active
                      ? "bg-olive text-ivory shadow-sm"
                      : "text-anthracite hover:bg-cream/80"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-white/15 text-gold-light"
                          : "bg-ivory text-olive border border-stone-border/70"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {item.label}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? "text-ivory/75" : "text-muted"
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.alert
                          ? "bg-amber-400 text-anthracite"
                          : active
                          ? "bg-white/20 text-ivory"
                          : "bg-sage-soft text-olive"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Live System Pulse Card */}
          <div className="bg-gradient-to-br from-ivory to-cream/80 rounded-3xl p-5 border border-stone-border/80 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-olive">
                <Activity className="w-4 h-4 text-gold" />
                Bugünkü Platform Nabzı
              </span>
              <Sparkles className="w-4 h-4 text-gold" />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-stone-border/60">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Gauge className="w-3.5 h-3.5 text-olive" />
                  Kota Kullanımı
                </span>
                <strong className="text-olive">
                  {stats.todayUsageCount} işlem
                </strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-stone-border/60">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <MessageSquare className="w-3.5 h-3.5 text-olive" />
                  Gemini Chatbot
                </span>
                <strong className="text-olive">
                  {stats.totalChatQuestions} soru
                </strong>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-stone-border/60">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Truck className="w-3.5 h-3.5 text-olive" />
                  Teslim Edilen
                </span>
                <strong className="text-emerald-700">
                  {stageCounts.delivered} / {stats.totalOrders}
                </strong>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 space-y-6 min-w-0">
          {/* TAB 1: REPORTS, PIPELINE, TOP SELLING & LOW STOCK */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              {/* Order Fulfillment Pipeline Bar */}
              <section className="bg-white rounded-3xl p-5 border border-stone-border/80 shadow-xs">
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-gold" />
                    <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-olive">
                      Canlı Sipariş Akış Hattı (Tıklayarak Filtrele)
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderStageFilter("all");
                      setActiveTab("orders");
                    }}
                    className="text-xs font-semibold text-olive hover:text-gold cursor-pointer"
                  >
                    Tüm Siparişler →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {STAGE_OPTIONS.map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => {
                        setOrderStageFilter(st.value);
                        setActiveTab("orders");
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all hover:scale-[1.01] cursor-pointer ${st.pillClass}`}
                    >
                      <div className="text-[11px] font-semibold opacity-85">
                        {st.label}
                      </div>
                      <div className="font-editorial text-3xl font-bold leading-none mt-1">
                        {stageCounts[st.value]}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Urgent Low Stock Strip with 1-Click Bulk Restock */}
              {lowStockItems.length > 0 && (
                <section className="rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-amber-50 via-orange-50/60 to-amber-50 border border-amber-300 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-editorial text-2xl font-semibold text-amber-950 leading-none">
                          Güncellenmesi Gereken Stoklar ({lowStockItems.length})
                        </h2>
                        <p className="text-xs text-amber-900/80 mt-0.5">
                          Kritik eşiğin altındaki ambalajları tek tıkla
                          yenileyebilirsiniz.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyKey === "bulk-restock"}
                        onClick={handleBulkRestockOverview}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>
                          {busyKey === "bulk-restock"
                            ? "Güncelleniyor..."
                            : "Hepsine +20 Ekle"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInventoryCriticalPreset(true);
                          setActiveTab("inventory");
                        }}
                        className="text-xs font-bold text-olive underline underline-offset-2 cursor-pointer"
                      >
                        Stok Detayı →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {lowStockItems.map((item) => (
                      <div
                        key={item.variantId}
                        className="bg-white rounded-2xl p-4 border border-amber-200 flex flex-col justify-between gap-3 shadow-xs"
                      >
                        <div>
                          <div className="text-xs font-bold text-anthracite line-clamp-1">
                            {item.productName}
                          </div>
                          <div className="text-[11px] text-muted">
                            {item.variantLabel}
                          </div>
                          <div className="mt-2 flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-amber-700">
                              {item.stock} ad.
                            </span>
                            <span className="text-[11px] text-muted">
                              Eşik: {item.minThreshold}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={busyKey === `restock-${item.variantId}`}
                            onClick={() =>
                              handleQuickRestockFromOverview(item, 15)
                            }
                            className="flex-1 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-50"
                          >
                            +15 Ekle
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `restock-${item.variantId}`}
                            onClick={() =>
                              handleQuickRestockFromOverview(item, 30)
                            }
                            className="flex-1 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-700 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                          >
                            +30
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Charts + Top Selling Products */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Monthly Reporting Interactive Chart */}
                <section className="xl:col-span-7 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-bold text-gold">
                        Finansal & Satış Analitiği
                      </span>
                      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite">
                        Aylık Raporlama (Son 6 Ay)
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 p-1 rounded-full bg-cream border border-stone-border/80">
                      <button
                        type="button"
                        onClick={() => setChartMetric("revenue")}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                          chartMetric === "revenue"
                            ? "bg-olive text-ivory shadow-xs"
                            : "text-muted hover:text-anthracite"
                        }`}
                      >
                        Ciro (TL)
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMetric("orders")}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                          chartMetric === "orders"
                            ? "bg-olive text-ivory shadow-xs"
                            : "text-muted hover:text-anthracite"
                        }`}
                      >
                        Sipariş Adedi
                      </button>
                    </div>
                  </div>

                  {/* Energetic Gradient Bar Chart */}
                  <div className="grid grid-cols-6 gap-2.5 items-end h-48 pt-5 px-3 bg-gradient-to-b from-ivory to-cream/50 rounded-2xl border border-stone-border/60 pb-3">
                    {monthlyReport.map((row, idx) => {
                      const val =
                        chartMetric === "revenue" ? row.revenue : row.orders;
                      const pct = Math.max(
                        14,
                        Math.round((val / maxChartValue) * 100)
                      );
                      const isPeak = val === maxChartValue;
                      return (
                        <div
                          key={row.month}
                          className="group flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <span
                            className={`text-[10px] font-bold transition-transform group-hover:scale-110 ${
                              isPeak ? "text-gold" : "text-olive"
                            }`}
                          >
                            {chartMetric === "revenue"
                              ? `${Math.round(row.revenue / 1000)}K`
                              : `${row.orders}`}
                          </span>
                          <div className="w-full max-w-[46px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-xl transition-all duration-300 group-hover:brightness-110 ${
                                isPeak || idx === monthlyReport.length - 1
                                  ? "bg-gradient-to-t from-olive via-[#4a6a3f] to-gold shadow-xs"
                                  : "bg-gradient-to-t from-olive to-[#5b7a4c]"
                              }`}
                              style={{ height: `${pct}%` }}
                              title={`${row.month}: ${formatTRY(
                                row.revenue
                              )} (${row.orders} sipariş)`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-muted text-center truncate w-full">
                            {row.month.split(" ")[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Monthly Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-border/70 text-muted">
                          <th className="py-2.5 pr-3">Dönem</th>
                          <th className="py-2.5 px-2 text-right">Sipariş</th>
                          <th className="py-2.5 px-2 text-right">Ciro</th>
                          <th className="py-2.5 px-2 text-right">Ort. Sepet</th>
                          <th className="py-2.5 pl-2 text-right">Büyüme</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-border/50">
                        {monthlyReport.map((m) => (
                          <tr key={m.month} className="hover:bg-ivory/70">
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
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  m.growthPercent >= 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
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

                {/* Top Selling Products */}
                <section className="xl:col-span-5 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-bold text-gold">
                        Yıldız Ürünler
                      </span>
                      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite">
                        En Çok Satanlar
                      </h2>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-gold-light text-gold flex items-center justify-center">
                      <Award className="w-5 h-5" />
                    </div>
                  </div>

                  <ol className="space-y-3">
                    {topProducts.map((prod, idx) => (
                      <li
                        key={prod.productId}
                        className={`p-3.5 rounded-2xl border transition-all hover:shadow-xs ${
                          idx === 0
                            ? "bg-gradient-to-r from-gold-light/85 to-ivory border-gold/50"
                            : "bg-ivory border-stone-border/70"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                idx === 0
                                  ? "bg-gold text-white shadow-xs"
                                  : idx === 1
                                  ? "bg-olive text-ivory"
                                  : "bg-cream text-olive"
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-anthracite truncate">
                                {prod.productName}
                              </div>
                              <div className="text-[11px] text-muted">
                                {prod.categoryLabel} • Kalan Stok:{" "}
                                <strong className="text-anthracite">
                                  {prod.totalStock}
                                </strong>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-sm font-bold text-olive">
                              {prod.unitsSold} adet
                            </div>
                            <div className="text-[11px] font-medium text-gold">
                              {formatTRY(prod.revenue)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 w-full h-2 rounded-full bg-white overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0
                                ? "bg-gradient-to-r from-gold to-amber-500"
                                : "bg-gradient-to-r from-olive to-emerald-600"
                            }`}
                            style={{ width: `${Math.max(10, prod.sharePercent)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: INVENTORY */}
          {activeTab === "inventory" && (
            <AdminInventorySection
              inventory={inventory}
              onRefresh={() => loadOverview(true)}
              onToast={showToast}
              defaultOnlyCritical={inventoryCriticalPreset}
            />
          )}

          {/* TAB 3: ORDERS */}
          {activeTab === "orders" && (
            <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-stone-border/70 bg-gradient-to-r from-ivory via-cream/60 to-ivory flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite leading-tight">
                      Sipariş Listesi & Kargo Yönetimi
                    </h2>
                    <p className="text-xs text-muted">
                      Kargo aşamasını değiştirdiğiniz anda müşterinin canlı
                      takip ekranı güncellenir.
                    </p>
                  </div>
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
                    <option value="all">Tüm Aşamalar ({orders.length})</option>
                    {STAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({stageCounts[opt.value]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/35">
                      <th className="py-3 px-4">Sipariş No</th>
                      <th className="py-3 px-4">Müşteri & Güzergah</th>
                      <th className="py-3 px-4">Tutar</th>
                      <th className="py-3 px-4">Hazırlık (Oto 3 sa) & Aşama</th>
                      <th className="py-3 px-4 text-right">Hızlı İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/50">
                    {filteredOrders.map((ord) => {
                      const canEarlyShip =
                        ord.stage === "received" || ord.stage === "preparing";
                      return (
                        <tr
                          key={ord.orderNumber}
                          className="hover:bg-ivory/80 transition-colors"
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
                              {ord.city} • ~{ord.distanceKm ?? 430} km (otobüs ~
                              {formatMinutesTr(ord.busTravelMinutes ?? 360)})
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-anthracite">
                            {formatTRY(ord.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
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
                                className="px-2.5 py-1.5 rounded-xl bg-ivory border border-stone-border text-xs font-semibold text-anthracite focus:outline-none focus:border-olive cursor-pointer"
                              >
                                {STAGE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>

                              {canEarlyShip && (
                                <select
                                  value={ord.prepMinutes ?? 180}
                                  disabled={busyKey === `prep-${ord.orderNumber}`}
                                  onChange={(e) =>
                                    handlePrepTimeChange(
                                      ord.orderNumber,
                                      Number(e.target.value)
                                    )
                                  }
                                  aria-label={`${ord.orderNumber} hazırlık süresi`}
                                  className="px-2 py-1.5 rounded-xl bg-white border border-stone-border text-[11px] font-semibold text-olive focus:outline-none focus:border-olive cursor-pointer"
                                >
                                  <option value={30}>30 dk hazırlık</option>
                                  <option value={60}>1 saat hazırlık</option>
                                  <option value={120}>2 saat hazırlık</option>
                                  <option value={180}>3 saat (Oto)</option>
                                </select>
                              )}
                            </div>
                            {ord.earlyShippedByAdmin && (
                              <span className="inline-block text-[10px] font-bold text-emerald-700">
                                ⚡ Yönetici erken çıkışı
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {canEarlyShip && (
                                <button
                                  type="button"
                                  disabled={
                                    busyKey === `early-${ord.orderNumber}`
                                  }
                                  onClick={() =>
                                    handleEarlyShipOrder(ord.orderNumber)
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-colors cursor-pointer disabled:opacity-50"
                                  title="3 saat dolmadan hemen kargoya ver"
                                >
                                  <Zap className="w-3 h-3" />
                                  <span>Erken Kargola</span>
                                </button>
                              )}
                              <Link
                                href={`/kargo-takip?q=${encodeURIComponent(
                                  ord.orderNumber
                                )}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold hover:bg-olive hover:text-ivory transition-colors"
                              >
                                <span>Takip</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 4: INVOICES */}
          {activeTab === "invoices" && (
            <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-stone-border/70 bg-gradient-to-r from-ivory via-cream/60 to-ivory flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gold-light text-olive flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite leading-tight">
                      Fatura Merkezi (E-Arşiv / E-Fatura)
                    </h2>
                    <p className="text-xs text-muted">
                      Tüm sipariş faturalarını yönetin, durum güncelleyin ve PDF
                      olarak yazdırın.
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
                    <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/35">
                      <th className="py-3 px-4">Fatura / Sipariş No</th>
                      <th className="py-3 px-4">Alıcı</th>
                      <th className="py-3 px-4">Matrah + KDV (%1)</th>
                      <th className="py-3 px-4">Toplam</th>
                      <th className="py-3 px-4">Durum</th>
                      <th className="py-3 px-4 text-right">Belge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/50">
                    {filteredInvoices.map((inv) => (
                      <tr
                        key={inv.invoiceNumber}
                        className="hover:bg-ivory/80 transition-colors"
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer shadow-xs"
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

          {/* TAB 5: USERS CENTER (UPGRADED WITH AVATARS & INLINE QUOTA BARS) */}
          {activeTab === "users" && (
            <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-stone-border/70 bg-gradient-to-r from-ivory via-cream/60 to-ivory flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-olive text-gold-light flex items-center justify-center shrink-0">
                    <UserCog className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite leading-tight">
                      Kullanıcı Merkezi & Kota Kontrolü
                    </h2>
                    <p className="text-xs text-muted">
                      Her üyenin günlük kotasını görsel olarak izleyin, tek
                      tıkla sıfırlayın veya kişisel sayfasını açın.
                    </p>
                  </div>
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
                    <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/35">
                      <th className="py-3 px-4">Kullanıcı</th>
                      <th className="py-3 px-4">Rol</th>
                      <th className="py-3 px-4">Günlük Kota Durumu</th>
                      <th className="py-3 px-4">Aktivite</th>
                      <th className="py-3 px-4 text-right">Hızlı Yönetim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/50">
                    {filteredUsers.map((u) => {
                      const quotaPct = Math.min(
                        100,
                        Math.round(
                          (u.todayUsed / Math.max(1, u.quotaLimit)) * 100
                        )
                      );
                      const isFull = u.todayUsed >= u.quotaLimit;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-ivory/80 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                                  u.role === "admin"
                                    ? "bg-gold text-white"
                                    : "bg-sage-soft text-olive"
                                }`}
                              >
                                {u.fullName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-bold text-anthracite">
                                  {u.fullName}{" "}
                                  <span className="text-[11px] font-normal text-muted">
                                    #{u.id}
                                  </span>
                                </div>
                                <div className="text-xs text-muted">
                                  {u.email} {u.phone ? `• ${u.phone}` : ""}
                                </div>
                              </div>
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

                          <td className="py-3.5 px-4 min-w-[140px]">
                            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                              <span
                                className={
                                  isFull ? "text-amber-700" : "text-olive"
                                }
                              >
                                {u.todayUsed} / {u.quotaLimit} hak
                              </span>
                              <span className="text-muted">%{quotaPct}</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-cream overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isFull
                                    ? "bg-amber-600"
                                    : "bg-gradient-to-r from-olive to-emerald-600"
                                }`}
                                style={{ width: `${Math.max(4, quotaPct)}%` }}
                              />
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-muted">
                            <div>
                              <strong className="text-anthracite">
                                {u.orderCount}
                              </strong>{" "}
                              sipariş
                            </div>
                            <div>
                              <strong className="text-anthracite">
                                {u.chatCount}
                              </strong>{" "}
                              chatbot sorusu
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <Link
                                href={`/panel/${u.id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-ivory border border-stone-border text-xs font-semibold text-anthracite hover:border-olive hover:text-olive"
                              >
                                <span>Sayfası</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                              <button
                                type="button"
                                disabled={busyKey === `reset-${u.id}`}
                                onClick={() => handleResetQuota(u)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-700 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Kota Sıfırla</span>
                              </button>
                              {u.id !== user?.id && (
                                <button
                                  type="button"
                                  disabled={busyKey === `role-${u.id}`}
                                  onClick={() => handleToggleRole(u)}
                                  className="inline-flex items-center px-3 py-1.5 rounded-full border border-stone-border bg-white text-xs font-semibold text-anthracite hover:border-olive cursor-pointer disabled:opacity-50"
                                >
                                  {u.role === "admin"
                                    ? "Üye Yap"
                                    : "Yönetici Yap"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "catalog" && (
            <AdminCatalogSection
              products={products}
              reviews={reviews}
              onRefresh={() => loadOverview(true)}
              onToast={showToast}
            />
          )}

          {activeTab === "coupons" && (
            <AdminCouponsSection
              coupons={coupons}
              stockAlerts={stockAlerts}
              onRefresh={() => loadOverview(true)}
              onToast={showToast}
            />
          )}

          {activeTab === "notifications" && (
            <AdminNotificationsSection notifications={notifications} />
          )}

          {/* TAB 6: ADDRESSES */}
          {activeTab === "addresses" && (
            <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-stone-border/70 bg-gradient-to-r from-ivory via-cream/60 to-ivory flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite leading-tight">
                      Adres Rehberi (Teslimat & Fatura)
                    </h2>
                    <p className="text-xs text-muted">
                      Siparişlerden kaydedilen ve manuel eklenen tüm müşteri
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {showAddAddress ? "Formu Kapat" : "Yeni Adres Ekle"}
                    </span>
                  </button>
                </div>
              </div>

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
                  <select
                    required
                    value={addrCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setAddrCity(nextCity);
                      setAddrDistrict(getDistrictsByProvince(nextCity)[0] ?? "");
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive cursor-pointer"
                  >
                    {TURKEY_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={addrDistrict}
                    onChange={(e) => setAddrDistrict(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-xs focus:outline-none focus:border-olive cursor-pointer"
                  >
                    {adminAvailableDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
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
                    <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/35">
                      <th className="py-3 px-4">Müşteri</th>
                      <th className="py-3 px-4">Başlık</th>
                      <th className="py-3 px-4">İl / İlçe</th>
                      <th className="py-3 px-4">Açık Adres</th>
                      <th className="py-3 px-4 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/50">
                    {filteredAddresses.map((a) => (
                      <tr
                        key={a.id}
                        className="hover:bg-ivory/80 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-anthracite">
                            {a.customerName}
                          </div>
                          <div className="text-xs text-muted">
                            {a.phone} • {a.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
                            {a.title}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-anthracite">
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
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-border text-xs text-muted hover:text-red-700 hover:border-red-300 cursor-pointer disabled:opacity-50"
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
        </div>
      </div>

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
