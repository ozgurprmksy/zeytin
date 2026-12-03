"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Banknote,
  Truck,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Tag,
  MapPin,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatTRY, PRODUCTS } from "@/data/products";
import {
  getDistrictsByProvince,
  TURKEY_PROVINCES,
} from "@/data/turkeyLocations";
import { calculateBusLogistics } from "@/lib/logistics";
import { SmartImage } from "@/components/SmartImage";
import { OrderRecord, UserAddress } from "@/types/store";

type PaymentMethod = "card" | "wallet" | "cod";

const COD_FEE = 39;

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function validateCardExpiry(expiry: string): { valid: boolean; error?: string } {
  const match = expiry.trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) {
    return {
      valid: false,
      error: "Son kullanma tarihini AA/YY formatında girin (Örn: 08/29).",
    };
  }
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);

  if (month < 1 || month > 12) {
    return {
      valid: false,
      error: "Geçersiz ay girdiniz. Ay değeri 01 ile 12 arasında olmalıdır.",
    };
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return {
      valid: false,
      error:
        "Kartınızın son kullanma tarihi geçmiş. Lütfen geçerli bir son kullanma tarihi girin.",
    };
  }

  if (year > currentYear + 15) {
    return {
      valid: false,
      error: "Geçersiz son kullanma yılı girdiniz.",
    };
  }

  return { valid: true };
}

function maskAddress(address: string, district: string, city: string) {
  const trimmed = address.trim();
  const maskedPart =
    trimmed.length > 16 ? `${trimmed.slice(0, 16)}***` : `${trimmed}***`;
  return `${maskedPart}, ${district} / ${city}`;
}

export default function CheckoutPage() {
  const {
    items,
    subtotal,
    discountAmount,
    shippingFee,
    total,
    promoCode,
    appliedCoupon,
    applyPromoCode,
    removePromoCode,
    clearCart,
    saveOrder,
    addItem,
  } = useCart();

  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();

  // Member info & saved addresses state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/giris?next=/odeme&reason=auth_required");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone);
      fetch(`/api/users/${user.id}/addresses`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.ok && Array.isArray(d.addresses)) {
            setSavedAddresses(d.addresses);
          }
        })
        .catch(() => {});
    }
  }, [user]);
  const [city, setCity] = useState("İstanbul");
  const [district, setDistrict] = useState("Kadıköy");
  const [address, setAddress] = useState("");
  const [giftNote, setGiftNote] = useState("");

  const availableDistricts = getDistrictsByProvince(city);
  const liveLogistics = React.useMemo(
    () => calculateBusLogistics(city),
    [city]
  );

  const handleProvinceChange = (nextProvince: string) => {
    setCity(nextProvince);
    const nextDistricts = getDistrictsByProvince(nextProvince);
    setDistrict(nextDistricts[0] ?? "");
  };

  const applySavedAddress = (addr: UserAddress) => {
    setSelectedAddressId(addr.id);
    if (addr.customerName) setFullName(addr.customerName);
    if (addr.phone) setPhone(addr.phone);
    const matchedProvince =
      TURKEY_PROVINCES.find(
        (p) => p.toLowerCase() === addr.city.toLowerCase()
      ) ?? addr.city;
    setCity(matchedProvince);
    const dists = getDistrictsByProvince(matchedProvince);
    setDistrict(
      dists.includes(addr.district) ? addr.district : dists[0] ?? addr.district
    );
    setAddress(addr.fullAddress);
  };

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [walletProvider, setWalletProvider] = useState<
    "Apple Pay" | "Google Pay" | "BKM Express"
  >("Apple Pay");
  const [codType, setCodType] = useState<"Kapıda Kredi Kartı" | "Kapıda Nakit">(
    "Kapıda Kredi Kartı"
  );
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  // Promo input
  const [promoInput, setPromoInput] = useState("");
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  // Submission & confirmation
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const codExtra = paymentMethod === "cod" ? COD_FEE : 0;
  const grandTotal = total + codExtra;

  const createOrderRecord = (customPaymentLabel?: string): OrderRecord => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `ATA-2026-${randomSuffix}`;
    const nowText = "2 Aralık 2026, Az Önce";
    const resolvedName = fullName.trim() || "Misafir Müşteri";
    const resolvedEmail = email.trim() || "misafir@atakuzeyege.com";
    const resolvedPhone = phone.trim() || "0532 000 19 84";
    const resolvedCity = city.trim() || "İstanbul";
    const resolvedDistrict = district.trim() || "Merkez";
    const resolvedAddress = address.trim() || "Belirtilen Teslimat Adresi";

    const paymentLabel =
      customPaymentLabel ??
      (paymentMethod === "card"
        ? "Kredi Kartı (3D Secure)"
        : paymentMethod === "wallet"
        ? `Dijital Cüzdan (${walletProvider})`
        : `Kapıda Ödeme (${codType})`);

    return {
      orderNumber,
      createdAt: nowText,
      estimatedDelivery: "4 Aralık 2026 (Tahmini 24–48 Saat)",
      customerName: resolvedName,
      email: resolvedEmail,
      phone: resolvedPhone,
      city: `${resolvedCity} / ${resolvedDistrict}`,
      addressMasked: maskAddress(resolvedAddress, resolvedDistrict, resolvedCity),
      paymentMethod: paymentLabel,
      carrier: "Yurtiçi Kargo • Kırılmaz Özel Hat",
      trackingCode: "Hazırlık sonrası atanacak",
      stage: "received",
      totalAmount: grandTotal,
      items: items.map((item) => ({
        name: item.name,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        price: item.price,
        image: item.image,
      })),
      events: [
        {
          stage: "received",
          title: "Siparişiniz Onaylandı",
          location: "ATA Manisa Akhisar Merkez",
          timestamp: nowText,
          description: `${paymentLabel} ile ödemeniz güvenle alındı. Dolum sırasına eklendi.`,
          completed: true,
        },
        {
          stage: "preparing",
          title: "Taze Dolum & Darbe Korumalı Paketleme",
          location: "Akhisar Dolum & Lojistik Tesisi (Manisa)",
          timestamp: "Sırada",
          description:
            "Ürünleriniz hava kanallı özel koruyucu kolilere yerleştirilecek.",
          completed: false,
        },
        {
          stage: "shipped",
          title: "Kargoya Verildi",
          location: "Akhisar Çıkış Şubesi (Manisa)",
          timestamp: "Bekleniyor",
          description: "Kargo takip numarası SMS ve e-posta ile iletilecektir.",
          completed: false,
        },
        {
          stage: "delivered",
          title: "Teslim Edildi",
          location: `${resolvedDistrict} / ${resolvedCity}`,
          timestamp: "Tahmini: 4 Aralık 2026",
          description: "İmza karşılığı hasarsız teslimat.",
          completed: false,
        },
      ],
    };
  };

  const persistOrderToDb = async (
    order: OrderRecord
  ): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> => {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order,
          couponCode: promoCode,
          discountAmount,
          shippingAddress: {
            city: city.trim() || "İstanbul",
            district: district.trim() || "Merkez",
            fullAddress: address.trim() || order.addressMasked,
          },
        }),
      });
      if (res.status === 401) {
        router.replace("/giris?next=/odeme&reason=auth_required");
        return { ok: false, error: "Sipariş için lütfen giriş yapın." };
      }
      const data = await res.json();
      await refreshUser();
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          error: data.error || "Sipariş oluşturulamadı.",
        };
      }
      return { ok: true, order: data.order ?? order };
    } catch {
      return {
        ok: false,
        error: "Sunucu bağlantısı kurulamadı. Lütfen tekrar deneyin.",
      };
    }
  };

  const handleExpressWallet = async (
    provider: "Apple Pay" | "Google Pay" | "BKM Express"
  ) => {
    setFormError(null);
    setIsSubmitting(true);
    const order = createOrderRecord(`Tek Tıkla ${provider}`);
    const saved = await persistOrderToDb(order);
    if (!saved.ok) {
      setFormError(saved.error || "Sipariş oluşturulamadı. Lütfen tekrar deneyin.");
      setIsSubmitting(false);
      return;
    }
    const finalOrder = saved.order ?? order;
    saveOrder(finalOrder);
    clearCart();
    setConfirmedOrder(finalOrder);
    setIsSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !address.trim()) {
      setFormError("Lütfen teslimat için zorunlu alanları doldurun.");
      return;
    }

    if (paymentMethod === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 16) {
        setFormError("Lütfen geçerli bir 16 haneli kart numarası girin.");
        return;
      }
      const expiryCheck = validateCardExpiry(cardExpiry);
      if (!expiryCheck.valid) {
        setFormError(expiryCheck.error || "Kartın son kullanma tarihi geçersiz.");
        return;
      }
      if (cardCvv.length < 3) {
        setFormError("Lütfen 3 veya 4 haneli CVV güvenlik kodunu girin.");
        return;
      }
    }

    setIsSubmitting(true);
    const order = createOrderRecord();
    const saved = await persistOrderToDb(order);
    if (!saved.ok) {
      setFormError(saved.error || "Sipariş oluşturulamadı.");
      setIsSubmitting(false);
      return;
    }
    const finalOrder = saved.order ?? order;
    saveOrder(finalOrder);
    clearCart();
    setConfirmedOrder(finalOrder);
    setIsSubmitting(false);
  };

  const handlePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = await applyPromoCode(promoInput);
    setPromoMsg(res.message);
    if (res.ok) setPromoInput("");
  };

  // ORDER CONFIRMED STATE
  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-stone-border p-7 sm:p-10 shadow-sm text-center">
          <div className="w-16 h-16 rounded-full bg-sage-soft text-olive flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Siparişiniz Güvenle Alındı
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1.5">
            Teşekkürler, {confirmedOrder.customerName}!
          </h1>
          <p className="text-sm sm:text-base text-muted mt-2 max-w-lg mx-auto">
            Manisa Akhisar tesisimizde 2026 hasadından taze dolum ve kırılmaz paketleme
            süreciniz başlatıldı. Sipariş detayları{" "}
            <strong className="text-anthracite">{confirmedOrder.email}</strong>{" "}
            adresine iletildi.
          </p>

          <div className="mt-7 p-5 rounded-2xl bg-ivory border border-stone-border text-left grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-[11px] text-muted block">Sipariş Numarası</span>
              <span className="text-base font-bold text-olive">
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted block">Ödeme Yöntemi</span>
              <span className="text-sm font-semibold text-anthracite">
                {confirmedOrder.paymentMethod}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted block">Toplam Tutar</span>
              <span className="text-base font-bold text-olive">
                {formatTRY(confirmedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={`/kargo-takip?q=${encodeURIComponent(
                confirmedOrder.orderNumber
              )}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors shadow-sm"
            >
              <Truck className="w-4 h-4" />
              <span>Kargonuzu Canlı Takip Edin</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-stone-border bg-white text-anthracite text-sm font-semibold hover:border-olive transition-colors"
            >
              Mağazaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // EMPTY CART STATE
  if (items.length === 0) {
    const flagship = PRODUCTS[0];
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-3xl border border-stone-border p-8 sm:p-10">
          <div className="w-16 h-16 rounded-full bg-cream text-olive flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-anthracite">
            Ödeme için sepetinizde ürün bulunmuyor
          </h1>
          <p className="text-sm text-muted mt-2 mb-7">
            2026 erken hasat soğuk sıkım zeytinyağlarımızı veya doğal zeytinlerimizi
            sepetinize ekleyerek üyeliksiz hızlı ödeme deneyimini test edebilirsiniz.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                addItem(
                  {
                    productId: flagship.id,
                    slug: flagship.slug,
                    name: flagship.name,
                    image: flagship.images[0].url,
                    variantId: flagship.variants[1].id,
                    variantLabel: flagship.variants[1].label,
                    price: flagship.variants[1].price,
                    quantity: 1,
                  },
                  false
                )
              }
              className="px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors cursor-pointer"
            >
              Örnek Ürün Ekle (1 L Erken Hasat)
            </button>
            <Link
              href="/urunler"
              className="px-6 py-3 rounded-full border border-stone-border text-anthracite text-sm font-semibold hover:border-olive transition-colors"
            >
              Ürünlere Göz At
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            <UserCheck className="w-3.5 h-3.5" />
            Doğrulanmış Üye Hızlı Ödeme
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
            Güvenli Sipariş Tamamlama
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-olive font-medium">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage-soft">
            <Lock className="w-3.5 h-3.5" /> 256-Bit SSL
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage-soft">
            <ShieldCheck className="w-3.5 h-3.5" /> 3D Secure Korumalı
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Express Wallet + Guest Form + Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* One-Click Express Digital Wallet Bar */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold" />
                <h2 className="font-sans text-sm font-bold text-anthracite">
                  Tek Tıkla Hızlı Ödeme (Kayıt Gerektirmez)
                </h2>
              </div>
              <span className="text-[11px] text-muted">Anında Onay</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(["Apple Pay", "Google Pay", "BKM Express"] as const).map(
                (provider) => (
                  <button
                    key={provider}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleExpressWallet(provider)}
                    className="py-3 px-4 rounded-2xl border border-stone-border bg-ivory hover:bg-olive hover:text-ivory hover:border-olive text-sm font-semibold text-anthracite transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Smartphone className="w-4 h-4 text-gold" />
                    <span>{provider}</span>
                  </button>
                )
              )}
            </div>
          </section>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-stone-border w-full" />
            <span className="bg-ivory px-3 text-xs text-muted whitespace-nowrap">
              veya üyeliksiz teslimat bilgileriyle devam edin
            </span>
            <div className="border-t border-stone-border w-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Delivery Information */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                  1. Teslimat Bilgileri
                </h2>
                {user && (
                  <span className="text-[11px] px-3 py-1 rounded-full bg-sage-soft text-olive font-semibold">
                    {user.fullName} hesabıyla doğrulandı
                  </span>
                )}
              </div>

              {/* Quick-Select Saved Addresses from Customer Address Book */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2 pb-2 border-b border-stone-border/60">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-olive">
                      <MapPin className="w-3.5 h-3.5 text-gold" />
                      Kayıtlı Adreslerimden Seç
                    </span>
                    {user && (
                      <Link
                        href={`/panel/${user.id}#adres-defterim`}
                        className="text-[11px] text-muted hover:text-olive underline"
                      >
                        Adresleri Yönet
                      </Link>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedAddresses.slice(0, 4).map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                            active
                              ? "border-olive bg-sage-soft/55"
                              : "border-stone-border bg-ivory hover:border-olive/50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-anthracite">
                              {addr.title}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-olive/10 text-olive font-semibold">
                                Varsayılan
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted mt-0.5">
                            {addr.district} / {addr.city}
                          </div>
                          <div className="text-[11px] text-anthracite/80 line-clamp-1 mt-0.5">
                            {addr.fullAddress}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-anthracite mb-1.5">
                    Ad Soyad *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Örn: Selin Karahan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-anthracite mb-1.5">
                    Telefon Numarası (Kargo SMS için) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-anthracite mb-1.5">
                    E-posta *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-anthracite mb-1.5">
                    İl * (81 İl)
                  </label>
                  <select
                    required
                    value={city}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white cursor-pointer"
                  >
                    {TURKEY_PROVINCES.map((province) => (
                      <option key={province} value={province}>
                        {province}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-anthracite mb-1.5">
                    İlçe * ({availableDistricts.length} İlçe)
                  </label>
                  <select
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white cursor-pointer"
                  >
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Distance & Bus Travel ETA Card */}
              <div className="p-4 rounded-2xl bg-sage-soft/65 border border-olive/20 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-olive">
                    <Truck className="w-4 h-4 text-gold" />
                    Mesafe & Otobüs Yolculuğu Teslimat Hesabı
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-olive font-bold border border-olive/15">
                    {liveLogistics.origin} → {city} (~{liveLogistics.distanceKm} km)
                  </span>
                </div>
                <p className="text-anthracite/85 leading-relaxed">
                  Hazırlanma süresi: <strong>3 saat</strong> (otomatik kargoya
                  çıkış) • Otobüs yolculuğu:{" "}
                  <strong>~{liveLogistics.busDurationLabel}</strong>{" "}
                  ({liveLogistics.restStopsCount} mola dahil) + 2 saat şehir içi
                  dağıtım.
                </p>
                <p className="text-olive font-semibold">
                  Tahmini Ulaşma: {liveLogistics.estimatedArrivalLabel}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-anthracite mb-1.5">
                  Açık Teslimat Adresi *
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Mahalle, sokak, bina no, daire no..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-anthracite mb-1.5">
                  Sipariş / Hediye Notu (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Karton hediye kartına yazılmasını istediğiniz mesaj..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </section>

            {/* Payment Method Section */}
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-anthracite">
                2. Ödeme Yöntemi
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: "card" as PaymentMethod,
                    icon: CreditCard,
                    title: "Kredi / Banka Kartı",
                    sub: "3D Secure • Taksit İmkanı",
                  },
                  {
                    id: "wallet" as PaymentMethod,
                    icon: Smartphone,
                    title: "Dijital Cüzdan",
                    sub: "Apple / Google / BKM",
                  },
                  {
                    id: "cod" as PaymentMethod,
                    icon: Banknote,
                    title: "Kapıda Ödeme",
                    sub: `Nakit veya Kart (+${COD_FEE} TL)`,
                  },
                ].map((opt) => {
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        active
                          ? "border-olive bg-sage-soft/55"
                          : "border-stone-border bg-ivory hover:border-olive/40"
                      }`}
                    >
                      <opt.icon
                        className={`w-5 h-5 mb-2 ${
                          active ? "text-olive" : "text-muted"
                        }`}
                      />
                      <div className="text-sm font-bold text-anthracite">
                        {opt.title}
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Card Details */}
              {paymentMethod === "card" && (
                <div className="p-4 rounded-2xl bg-ivory border border-stone-border/80 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-anthracite mb-1.5">
                      Kart Üzerindeki İsim *
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="AD SOYAD"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm uppercase focus:outline-none focus:border-olive"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-anthracite mb-1.5">
                      Kart Numarası *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(formatCardNumber(e.target.value))
                      }
                      placeholder="4543 6000 0000 0000"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm tracking-wider focus:outline-none focus:border-olive"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-anthracite mb-1.5">
                        Son Kullanma (AA/YY) *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) =>
                          setCardExpiry(formatExpiry(e.target.value))
                        }
                        placeholder="08/29"
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm focus:outline-none ${
                          cardExpiry.length === 5 &&
                          !validateCardExpiry(cardExpiry).valid
                            ? "border-red-500 text-red-700 focus:border-red-600"
                            : "border-stone-border focus:border-olive"
                        }`}
                      />
                      {cardExpiry.length === 5 &&
                        !validateCardExpiry(cardExpiry).valid && (
                          <p className="text-[11px] font-medium text-red-700 mt-1">
                            {validateCardExpiry(cardExpiry).error}
                          </p>
                        )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-anthracite mb-1.5">
                        CVV Güvenlik Kodu *
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) =>
                          setCardCvv(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="***"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-olive shrink-0" />
                    Kart bilgileriniz saklanmaz; ödeme 256-Bit SSL ve banka 3D
                    Secure ekranı üzerinden şifrelenerek gerçekleşir.
                  </p>
                </div>
              )}

              {/* Digital Wallet Details */}
              {paymentMethod === "wallet" && (
                <div className="p-4 rounded-2xl bg-ivory border border-stone-border/80 space-y-3">
                  <p className="text-xs text-muted">
                    Ödeme onayında yönlendirilecek dijital cüzdanı seçin:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(["Apple Pay", "Google Pay", "BKM Express"] as const).map(
                      (wp) => (
                        <button
                          key={wp}
                          type="button"
                          onClick={() => setWalletProvider(wp)}
                          className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                            walletProvider === wp
                              ? "bg-olive text-ivory"
                              : "bg-white border border-stone-border text-anthracite"
                          }`}
                        >
                          {wp}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Cash on Delivery Details */}
              {paymentMethod === "cod" && (
                <div className="p-4 rounded-2xl bg-ivory border border-stone-border/80 space-y-3">
                  <p className="text-xs text-anthracite/85">
                    Kargonuzu teslim alırken kapıda nakit veya temassız kredi
                    kartı ile ödeme yapabilirsiniz. Kargo firması tahsilat hizmet
                    bedeli <strong>{formatTRY(COD_FEE)}</strong> olarak eklenir.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(["Kapıda Kredi Kartı", "Kapıda Nakit"] as const).map(
                      (option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setCodType(option)}
                          className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                            codType === option
                              ? "bg-olive text-ivory"
                              : "bg-white border border-stone-border text-anthracite"
                          }`}
                        >
                          {option}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {formError && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 rounded-full bg-olive text-ivory text-sm sm:text-base font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              >
                <Lock className="w-4 h-4 text-gold-light" />
                <span>
                  {isSubmitting
                    ? "Siparişiniz Güvenle Onaylanıyor..."
                    : `Siparişi Tamamla • ${formatTRY(grandTotal)}`}
                </span>
              </button>
            </section>
          </form>
        </div>

        {/* RIGHT COLUMN: Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-5">
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Sipariş Özeti
            </h2>

            <ul className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId}`}
                  className="flex items-center gap-3 pb-3 border-b border-stone-border/50 last:border-b-0 last:pb-0"
                >
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-cream shrink-0 border border-stone-border/60">
                    <SmartImage
                      src={item.image}
                      alt={item.name}
                      width={56}
                      height={56}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-olive text-ivory text-[10px] font-bold flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-anthracite line-clamp-1">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-muted">
                      {item.variantLabel}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-olive shrink-0">
                    {formatTRY(item.price * item.quantity)}
                  </div>
                </li>
              ))}
            </ul>

            {/* Promo code */}
            <div className="pt-2 border-t border-stone-border/60">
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
                      setPromoMsg(null);
                    }}
                    className="underline text-muted hover:text-anthracite cursor-pointer"
                  >
                    Kaldır
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="İndirim kodu (Örn: EGE10)"
                    className="flex-1 px-3 py-2 rounded-xl bg-ivory border border-stone-border text-xs focus:outline-none focus:border-olive"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-cream text-olive text-xs font-semibold hover:bg-stone-border/60 cursor-pointer"
                  >
                    Uygula
                  </button>
                </form>
              )}
              {promoMsg && !promoCode && (
                <p className="text-[11px] text-red-700 mt-1.5">{promoMsg}</p>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2 text-sm pt-2 border-t border-stone-border/60">
              <div className="flex justify-between text-muted">
                <span>Ürünler Ara Toplam</span>
                <span>{formatTRY(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sage font-medium">
                  <span>Hasat İndirimi ({promoCode})</span>
                  <span>-{formatTRY(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Sigortalı Kırılmaz Kargo</span>
                <span className={shippingFee === 0 ? "text-olive font-semibold" : ""}>
                  {shippingFee === 0 ? "Ücretsiz" : formatTRY(shippingFee)}
                </span>
              </div>
              {codExtra > 0 && (
                <div className="flex justify-between text-muted">
                  <span>Kapıda Ödeme Hizmet Bedeli</span>
                  <span>{formatTRY(codExtra)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline text-base font-bold text-anthracite pt-3 border-t border-stone-border">
                <span>Ödenecek Tutar</span>
                <span className="text-2xl text-olive">
                  {formatTRY(grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Security & Guarantee Card */}
          <div className="bg-cream/80 rounded-3xl p-5 border border-stone-border/80 space-y-3 text-xs text-anthracite/85">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
              <span>
                <strong>%100 Kırılma & Sızma Garantisi:</strong> Cam şişeler özel
                hava kanallı koruyucularla kargolanır; hasar durumunda anında
                ücretsiz yenisi gönderilir.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
              <span>
                <strong>Aynı Gün Çıkış:</strong> Saat 15:00&apos;e kadar verilen
                siparişler bugün Manisa Akhisar&apos;dan yola çıkar.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
