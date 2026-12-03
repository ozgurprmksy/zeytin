"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  Save,
  CheckCircle2,
  BookOpen,
  Shield,
  User,
  MapPin,
  Heart,
  Plus,
  Trash2,
  MailCheck,
  ExternalLink,
  Star,
  Award,
  Tag,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { OliveOilChatbot } from "@/components/OliveOilChatbot";
import { SmartImage } from "@/components/SmartImage";
import { formatTRY } from "@/data/products";
import {
  getDistrictsByProvince,
  TURKEY_PROVINCES,
} from "@/data/turkeyLocations";
import {
  OrderRecord,
  Product,
  ShipmentStage,
  UserAddress,
} from "@/types/store";
import type { UserQuotaStatus } from "@/lib/quota";

interface UserPanelData {
  profile: {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    role: "user" | "admin";
    emailVerified: boolean;
    createdAt: string;
  };
  orders: OrderRecord[];
  quota: UserQuotaStatus;
  addresses: UserAddress[];
  favorites: Product[];
  quizBadge: {
    id: number;
    score: number;
    totalQuestions: number;
    badgeTitle: string;
    badgeLevel: string;
    couponCode: string | null;
    discountPercent: number;
    completedAt: string;
  } | null;
}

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

export default function PersonalUserPanelPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser, toggleFavorite } = useAuth();

  const targetId = Number(params.id);
  const isLoggingOutRef = useRef(false);
  const [panelData, setPanelData] = useState<UserPanelData | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Editable profile fields
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Email verification resend state
  const [sendingVerify, setSendingVerify] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [verifyPreviewUrl, setVerifyPreviewUrl] = useState<string | null>(null);

  // Address book form state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrTitle, setAddrTitle] = useState("Ev Adresi");
  const [addrCity, setAddrCity] = useState("İstanbul");
  const [addrDistrict, setAddrDistrict] = useState("Kadıköy");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrFull, setAddrFull] = useState("");
  const [addrDefault, setAddrDefault] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const availableDistricts = getDistrictsByProvince(addrCity);

  const loadPanel = useCallback(async () => {
    if (!Number.isInteger(targetId) || targetId <= 0) {
      setAccessError("Geçersiz kullanıcı panel adresi.");
      setPageLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/users/${targetId}`, { cache: "no-store" });
      if (res.status === 401) {
        router.replace(`/giris?next=/panel/${targetId}&reason=auth_required`);
        return;
      }
      if (res.status === 403) {
        if (user) {
          router.replace(`/panel/${user.id}`);
          return;
        }
        setAccessError("Yalnızca kendi kişisel yönetim sayfanıza erişebilirsiniz.");
        setPageLoading(false);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAccessError(data.error || "Kullanıcı paneli yüklenemedi.");
        setPageLoading(false);
        return;
      }

      setPanelData({
        profile: data.profile,
        orders: data.orders,
        quota: data.quota,
        addresses: Array.isArray(data.addresses) ? data.addresses : [],
        favorites: Array.isArray(data.favorites) ? data.favorites : [],
        quizBadge: data.quizBadge ?? null,
      });
      setEditName(data.profile.fullName);
      setEditPhone(data.profile.phone);
      setAddrPhone((prev) => prev || data.profile.phone || "");
      setAccessError(null);
    } catch {
      setAccessError("Sunucu bağlantısı kurulamadı.");
    } finally {
      setPageLoading(false);
    }
  }, [targetId, router, user]);

  useEffect(() => {
    if (isLoggingOutRef.current) return;
    if (!authLoading && !user) {
      router.replace(`/giris?next=/panel/${targetId}&reason=auth_required`);
      return;
    }
    if (!authLoading && user) {
      loadPanel();
    }
  }, [authLoading, user, targetId, router, loadPanel]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/users/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: editName, phone: editPhone }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setPanelData((prev) =>
          prev ? { ...prev, profile: data.profile } : prev
        );
        await refreshUser();
        setSaveFeedback("Profil bilgileriniz veritabanında güncellendi.");
        setTimeout(() => setSaveFeedback(null), 3500);
      } else {
        setSaveFeedback(data.error || "Güncelleme başarısız.");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    await logout();
    router.replace("/giris");
  };

  const handleSendVerification = async () => {
    setSendingVerify(true);
    setVerifyFeedback(null);
    setVerifyPreviewUrl(null);
    try {
      const res = await fetch("/api/auth/send-verification", { method: "POST" });
      const data = await res.json();
      setVerifyFeedback(data.message || data.error || "Doğrulama e-postası gönderildi.");
      if (data.previewUrl) setVerifyPreviewUrl(data.previewUrl);
    } finally {
      setSendingVerify(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrFull.trim()) return;
    setSavingAddress(true);
    try {
      const res = await fetch(`/api/users/${targetId}/addresses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: addrTitle,
          city: addrCity,
          district: addrDistrict,
          phone: addrPhone || panelData?.profile.phone || "",
          fullAddress: addrFull,
          isDefault: addrDefault,
        }),
      });
      if (res.ok) {
        setAddrFull("");
        setShowAddAddress(false);
        await loadPanel();
      }
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId: number) => {
    await fetch(`/api/users/${targetId}/addresses/${addressId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await loadPanel();
  };

  const handleDeleteAddress = async (addressId: number) => {
    await fetch(`/api/users/${targetId}/addresses/${addressId}`, {
      method: "DELETE",
    });
    await loadPanel();
  };

  const handleRemoveFavorite = async (productId: string) => {
    await toggleFavorite(productId);
    await loadPanel();
  };

  if (authLoading || pageLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-muted">
        Kişisel yönetim sayfanız yükleniyor...
      </div>
    );
  }

  if (accessError || !panelData) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl p-8 border border-stone-border space-y-4">
          <h1 className="font-editorial text-3xl font-semibold text-anthracite">
            Erişim Engellendi
          </h1>
          <p className="text-sm text-muted">
            {accessError || "Bu sayfayı görüntüleme yetkiniz bulunmuyor."}
          </p>
          {user && (
            <Link
              href={`/panel/${user.id}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold"
            >
              Kendi Yönetim Sayfama Git
            </Link>
          )}
        </div>
      </div>
    );
  }

  const { profile, orders, quota, addresses, favorites, quizBadge } = panelData;
  const isAdminInspectingOther = Boolean(
    user && user.role === "admin" && user.id !== profile.id
  );
  const isAdminUser = user?.role === "admin";
  const isUnlimitedQuota = Boolean(
    isAdminUser || profile.role === "admin" || quota.unlimited
  );
  const percentUsed = isUnlimitedQuota
    ? 0
    : Math.min(100, Math.round((quota.used / Math.max(1, quota.limit)) * 100));
  const isLimitReached = !isUnlimitedQuota && quota.remaining === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Admin Inspect Banner */}
      {isAdminInspectingOther && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gold-light border border-gold/40 text-xs sm:text-sm text-anthracite">
          <span className="inline-flex items-center gap-2 font-medium">
            <Shield className="w-4 h-4 text-olive" />
            Yönetici görünümü: <strong>#{profile.id} {profile.fullName}</strong>{" "}
            kullanıcısının kişisel sayfasını inceliyorsunuz.
          </span>
          <Link
            href="/yonetim"
            className="font-bold text-olive underline underline-offset-2"
          >
            ← Yönetici Paneline Dön
          </Link>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Kişisel Yönetim Sayfası • Üye #{profile.id}
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
            Hoş geldiniz, {profile.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Kişisel sayfanız: <code className="text-olive font-semibold">/panel/{profile.id}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.role === "admin" && (
            <Link
              href="/yonetim"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f] transition-colors"
            >
              <Shield className="w-4 h-4" />
              <span>Yönetici Paneli</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-border bg-white text-xs sm:text-sm font-semibold text-anthracite hover:border-red-300 hover:text-red-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Güvenli Çıkış</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: HASAT & KALİTE DANIŞMANI (ORİJİNAL ZEYTİNYAĞI CHATBOTU) */}
      <section
        id="hasat-kalite-danismani"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              <BookOpen className="w-3.5 h-3.5" />
              Hasat & Kalite Danışmanı
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite mt-0.5">
              Orijinal Zeytinyağı Nasıl Elde Edilir? Uzmana Sorun
            </h2>
          </div>
          <Link
            href="/tadik-danismani"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-olive hover:text-gold underline underline-offset-4"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Detaylı Hasat Seçim Rehberine Git →</span>
          </Link>
        </div>

        <OliveOilChatbot
          targetUserId={profile.id}
          readOnly={false}
          onQuotaChanged={loadPanel}
        />
      </section>

      {/* SECTION 2: DAILY QUOTA TRACKING PANEL */}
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
                    Günlük Chatbot Soru Kotanız
                  </h2>
                  <p className="text-xs text-muted">
                    Kota yalnızca Hasat & Kalite Danışmanı Chatbot sorularında
                    geçerlidir; sipariş ve kargo takibi sınırsızdır.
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
                {isUnlimitedQuota
                  ? "Yönetici • Sınırsız Erişim"
                  : `Kalan Hak: ${quota.remaining} / ${quota.limit}`}
              </span>
            </div>

            {isUnlimitedQuota ? (
              <div className="p-3.5 rounded-2xl bg-sage-soft/75 border border-olive/20 text-xs text-olive font-medium">
                Yönetici hesabınız tüm kısıtlamalardan muaftır. Hasat & Kalite
                Danışmanı ve Etiket Analiz aracını sınırsız kullanabilirsiniz.
              </div>
            ) : (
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
                    Bugün kullanılan:{" "}
                    <strong className="text-anthracite">{quota.used}</strong> /{" "}
                    {quota.limit} hak
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-gold" />
                    Yenilenme: {formatLocalTime(quota.resetsAt)}
                  </span>
                </div>
              </div>
            )}

            {isLimitReached && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Günlük işlem kotanız doldu. Kotanız gece yarısı otomatik olarak
                  yenilenecektir.
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-ivory rounded-2xl p-4 border border-stone-border/70 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-anthracite">
                <Activity className="w-3.5 h-3.5 text-gold" />
                Bugünkü Kota Hareketleri
              </span>
              <span className="text-[11px] text-muted">PostgreSQL Canlı</span>
            </div>

            {quota.recentLogs.length > 0 ? (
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
                Bugün henüz kullanım hakkı harcanmadı. Tüm{" "}
                <strong>{quota.limit}</strong> hakkınız kullanıma hazır.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2.5: OLIVE OIL LITERACY QUIZ BADGE & PERSONAL COUPON (Hidden for Admins) */}
      {!isAdminUser && profile.role !== "admin" && (
        <section className="bg-gradient-to-r from-olive via-[#283627] to-[#1f291e] text-ivory rounded-3xl p-6 border border-olive/30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        {quizBadge ? (
          <>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gold/25 border border-gold/40 text-gold-light flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-[0.18em] text-gold-light font-bold">
                  Zeytinyağı Okuryazarlığı Rozetiniz
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
                  {quizBadge.badgeTitle}{" "}
                  <span className="text-sm font-sans font-normal text-ivory/80">
                    ({quizBadge.score}/{quizBadge.totalQuestions} Doğru)
                  </span>
                </h2>
                {quizBadge.couponCode && (
                  <p className="text-xs text-ivory/85 mt-1">
                    Size özel <strong>%{quizBadge.discountPercent}</strong> indirim
                    kodunuz sepet ve ödeme ekranında anında geçerlidir.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {quizBadge.couponCode && (
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-olive text-sm font-bold tracking-wider">
                  <Tag className="w-4 h-4 text-gold" />
                  {quizBadge.couponCode}
                </span>
              )}
              <Link
                href="/okuryazarlik-testi"
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-ivory text-xs font-semibold"
              >
                Testi Tekrar Çöz
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gold/25 border border-gold/40 text-gold-light flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-[0.18em] text-gold-light font-bold">
                  Etkileşimli Bilgi Testi
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
                  5 Soruda Okuryazarlık Rozeti & %15 Kupon Kazanın
                </h2>
                <p className="text-xs text-ivory/80 mt-1">
                  Soğuk sıkım, asit oranı ve saklama bilginizi test edin; size özel
                  kampanya kodunuz hesabınıza otomatik tanımlansın.
                </p>
              </div>
            </div>
            <Link
              href="/okuryazarlik-testi"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f] shrink-0"
            >
              <span>Testi Başlat</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </>
        )}
      </section>
      )}

      {/* SECTION 3: PERSONAL PROFILE MANAGEMENT & ORDERS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Editable Profile Management Card */}
        <aside className="lg:col-span-5 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b border-stone-border/60">
            <div className="w-12 h-12 rounded-full bg-olive text-ivory font-editorial text-2xl font-semibold flex items-center justify-center shrink-0">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-anthracite truncate">
                  {profile.fullName}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sage-soft text-olive text-[10px] font-bold uppercase">
                  {profile.role === "admin" ? "Yönetici" : "Üye"}
                </span>
              </div>
              <div className="text-xs text-muted truncate">{profile.email}</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {profile.emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                    <MailCheck className="w-3 h-3" />
                    E-posta Doğrulandı
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                      E-posta Doğrulanmadı
                    </span>
                    {!isAdminInspectingOther && (
                      <button
                        type="button"
                        disabled={sendingVerify}
                        onClick={handleSendVerification}
                        className="text-[11px] font-semibold text-olive hover:text-gold underline underline-offset-2 cursor-pointer disabled:opacity-60"
                      >
                        {sendingVerify ? "Gönderiliyor..." : "Doğrula"}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {verifyFeedback && (
            <div className="p-3 rounded-2xl bg-sage-soft border border-olive/20 text-xs text-olive space-y-2">
              <p className="font-medium">{verifyFeedback}</p>
              {verifyPreviewUrl && (
                <Link
                  href={verifyPreviewUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-olive text-ivory text-[11px] font-semibold"
                >
                  <span>E-postamı Şimdi Doğrula</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Ad Soyad
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                E-posta (Sabit)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-cream/60 border border-stone-border text-sm text-muted"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Telefon
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            {saveFeedback && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-olive bg-sage-soft px-3 py-2 rounded-xl">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveFeedback}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 px-4 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? "Kaydediliyor..." : "Bilgilerimi Güncelle"}</span>
            </button>
          </form>
        </aside>

        {/* Personal Orders */}
        <section className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-border/80">
          <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-stone-border/70">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-olive" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Siparişlerim
              </h2>
            </div>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-cream text-olive">
              {orders.length} sipariş
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-10 px-4">
              <div className="w-14 h-14 rounded-full bg-cream text-olive/70 flex items-center justify-center mx-auto mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-anthracite">
                Henüz bir siparişiniz yok
              </h3>
              <p className="text-sm text-muted mt-1 mb-5 max-w-md mx-auto">
                2026 erken hasat soğuk sıkım zeytinyağlarımızdan sipariş
                verdiğinizde tüm geçmişiniz burada otomatik listelenecektir.
              </p>
              <Link
                href="/urunler"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors"
              >
                <span>Ürünleri İncele</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {orders.map((order) => (
                <article
                  key={order.orderNumber}
                  className="p-4 rounded-2xl bg-ivory border border-stone-border/80 space-y-2.5"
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
                      prefetch={false}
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

      {/* SECTION 4: CUSTOMER ADDRESS BOOK & FAVORITES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Address Book */}
        <section
          id="adres-defterim"
          className="scroll-mt-24 lg:col-span-6 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-border/70">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-olive" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Adres Defterim
              </h2>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-cream text-olive">
                {addresses.length}
              </span>
            </div>
            {!isAdminInspectingOther && (
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddAddress ? "Vazgeç" : "Yeni Adres Ekle"}</span>
              </button>
            )}
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="p-4 rounded-2xl bg-cream/70 border border-stone-border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-anthracite mb-1">
                    Adres Başlığı *
                  </label>
                  <input
                    type="text"
                    required
                    value={addrTitle}
                    onChange={(e) => setAddrTitle(e.target.value)}
                    placeholder="Ev, İş, Yazlık..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-anthracite mb-1">
                    Telefon
                  </label>
                  <input
                    type="tel"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-anthracite mb-1">
                    İl (81 İl) *
                  </label>
                  <select
                    value={addrCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setAddrCity(nextCity);
                      setAddrDistrict(getDistrictsByProvince(nextCity)[0] ?? "");
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                  >
                    {TURKEY_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-anthracite mb-1">
                    İlçe *
                  </label>
                  <select
                    value={addrDistrict}
                    onChange={(e) => setAddrDistrict(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                  >
                    {availableDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-anthracite mb-1">
                  Açık Adres *
                </label>
                <textarea
                  rows={2}
                  required
                  value={addrFull}
                  onChange={(e) => setAddrFull(e.target.value)}
                  placeholder="Mahalle, sokak, bina no, daire no..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-stone-border text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-anthracite cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrDefault}
                    onChange={(e) => setAddrDefault(e.target.checked)}
                    className="accent-olive"
                  />
                  <span>Varsayılan teslimat adresi yap</span>
                </label>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-60"
                >
                  {savingAddress ? "Kaydediliyor..." : "Adresi Kaydet"}
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted">
              Henüz kayıtlı teslimat adresiniz yok. Adres ekleyerek ödeme ekranında tek tıkla doldurabilirsiniz.
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`p-4 rounded-2xl border ${
                    addr.isDefault
                      ? "bg-sage-soft/40 border-olive/35"
                      : "bg-ivory border-stone-border/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-anthracite">
                          {addr.title}
                        </span>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 rounded-full bg-olive text-ivory text-[10px] font-semibold">
                            Varsayılan
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-olive mt-1">
                        {addr.district} / {addr.city}
                      </p>
                      <p className="text-xs text-anthracite/80 mt-0.5">
                        {addr.fullAddress}
                      </p>
                      {addr.phone && (
                        <p className="text-[11px] text-muted mt-1">{addr.phone}</p>
                      )}
                    </div>

                    {!isAdminInspectingOther && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="px-2.5 py-1 rounded-full bg-white border border-stone-border text-[11px] font-semibold text-olive hover:border-olive cursor-pointer"
                          >
                            Varsayılan Yap
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          aria-label="Adresi sil"
                          className="p-1.5 rounded-full text-muted hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Favorites List */}
        <section
          id="favorilerim"
          className="scroll-mt-24 lg:col-span-6 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5"
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-border/70">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                Favori Ürünlerim
              </h2>
            </div>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-rose-50 text-rose-700">
              {favorites.length} ürün
            </span>
          </div>

          {favorites.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-xs text-muted">
                Beğendiğiniz zeytin ve zeytinyağlarındaki kalp ikonuna tıklayarak favori listenizi oluşturabilirsiniz.
              </p>
              <Link
                href="/urunler"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark"
              >
                <span>Koleksiyonu Keşfet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {favorites.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-ivory border border-stone-border/80"
                >
                  <Link
                    href={`/urun/${prod.slug}`}
                    className="w-16 h-16 rounded-xl overflow-hidden bg-cream shrink-0 border border-stone-border/60"
                  >
                    <SmartImage
                      src={prod.images[0]?.url || "/images/early-harvest-bottle.jpg"}
                      alt={prod.name}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/urun/${prod.slug}`}
                      className="text-sm font-bold text-anthracite hover:text-olive line-clamp-1"
                    >
                      {prod.name}
                    </Link>
                    <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
                      <span className="inline-flex items-center gap-0.5 text-gold font-semibold">
                        <Star className="w-3 h-3 fill-gold" />
                        {prod.rating.toFixed(1)}
                      </span>
                      <span>•</span>
                      <span className="font-bold text-olive">
                        {formatTRY(prod.variants[0]?.price ?? 0)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/urun/${prod.slug}`}
                      className="px-3 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark"
                    >
                      İncele
                    </Link>
                    {!isAdminInspectingOther && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(prod.id)}
                        aria-label="Favoriden çıkar"
                        className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
