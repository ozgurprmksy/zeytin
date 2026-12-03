"use client";

import React, { useState } from "react";
import {
  Tag,
  Plus,
  Trash2,
  BellRing,
  CheckCircle2,
  Clock,
  Power,
} from "lucide-react";
import { formatTRY } from "@/data/products";
import { CouponRecord, StockAlertItem } from "@/types/store";

interface AdminCouponsSectionProps {
  coupons: CouponRecord[];
  stockAlerts: StockAlertItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminCouponsSection({
  coupons,
  stockAlerts,
  onRefresh,
  onToast,
}: AdminCouponsSectionProps) {
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderAmount, setMinOrderAmount] = useState(500);
  const [maxUses, setMaxUses] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim(),
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount),
          maxUses: maxUses.trim() ? Number(maxUses) : null,
          startsAt: startsAt || null,
          expiresAt: expiresAt || null,
          active: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        onToast(`${data.coupon.code} kampanya kuponu oluşturuldu!`);
        setCode("");
        setDescription("");
        setMaxUses("");
        setStartsAt("");
        setExpiresAt("");
        await onRefresh();
      } else {
        onToast(data.error || "Kupon oluşturulamadı.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCoupon = async (coupon: CouponRecord) => {
    const res = await fetch(`/api/admin/coupons/${encodeURIComponent(coupon.code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !coupon.active }),
    });
    if (res.ok) {
      onToast(
        `${coupon.code} kuponu ${!coupon.active ? "aktif edildi" : "pasife alındı"}.`
      );
      await onRefresh();
    }
  };

  const handleDeleteCoupon = async (couponCode: string) => {
    const res = await fetch(`/api/admin/coupons/${encodeURIComponent(couponCode)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onToast(`${couponCode} kuponu silindi.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Campaign Coupon Form */}
      <form
        onSubmit={handleCreateCoupon}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-gold" />
          <h3 className="font-editorial text-2xl font-semibold text-anthracite">
            Yeni Kampanya Kuponu Oluştur
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              Kupon Kodu *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Örn: ZEYTIN20"
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm font-bold uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              İndirim Türü
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percent" | "fixed")
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
            >
              <option value="percent">Yüzde İndirim (%)</option>
              <option value="fixed">Sabit Tutar (TL)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              İndirim Değeri ({discountType === "percent" ? "%" : "TL"}) *
            </label>
            <input
              type="number"
              required
              min={1}
              max={discountType === "percent" ? 90 : 10000}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              Alt Sepet Limiti (TL)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-anthracite mb-1">
              Kampanya Açıklaması
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Örn: Kış hasadı 500 TL üzeri %15 indirim"
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              Bitiş Tarihi (Opsiyonel)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1">
              Max Kullanım (Opsiyonel)
            </label>
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Sınırsız"
              className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? "Oluşturuluyor..." : "Kuponu Kaydet ve Aktifleştir"}</span>
          </button>
        </div>
      </form>

      {/* Active & Past Coupons List */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
        <h3 className="font-editorial text-2xl font-semibold text-anthracite">
          Tanımlı Kampanya Kuponları ({coupons.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {coupons.map((c) => (
            <div
              key={c.code}
              className={`p-4 rounded-2xl border space-y-2.5 ${
                c.active
                  ? "bg-ivory border-olive/30"
                  : "bg-stone-50 border-stone-border opacity-70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-olive text-ivory text-xs font-bold tracking-wider">
                    {c.code}
                  </span>
                  <span className="ml-2 text-xs font-bold text-gold">
                    {c.discountType === "percent"
                      ? `%${c.discountValue} İndirim`
                      : `${formatTRY(c.discountValue)} İndirim`}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    c.active
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {c.active ? "Aktif" : "Pasif"}
                </span>
              </div>

              <p className="text-xs text-anthracite/85">{c.description}</p>

              <div className="text-[11px] text-muted space-y-0.5">
                <div>
                  Alt Limit:{" "}
                  <strong className="text-anthracite">
                    {c.minOrderAmount > 0 ? formatTRY(c.minOrderAmount) : "Yok"}
                  </strong>{" "}
                  • Kullanım:{" "}
                  <strong className="text-anthracite">
                    {c.usedCount}
                    {c.maxUses ? ` / ${c.maxUses}` : ""}
                  </strong>
                </div>
                {c.expiresAt && (
                  <div>
                    Son Tarih:{" "}
                    {new Intl.DateTimeFormat("tr-TR").format(new Date(c.expiresAt))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-border/60">
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-olive hover:text-gold cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{c.active ? "Pasife Al" : "Aktifleştir"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(c.code)}
                  className="p-1 text-muted hover:text-red-700 cursor-pointer"
                  aria-label="Kuponu sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Back-in-Stock Waitlist */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-600" />
            <h3 className="font-editorial text-2xl font-semibold text-anthracite">
              Stok Gelince Haber Ver Bekleme Listesi ({stockAlerts.length})
            </h3>
          </div>
          <span className="text-xs text-muted">
            Stok Takibi sekmesinden stok eklediğinizde bekleyenlere otomatik e-posta & SMS gönderilir.
          </span>
        </div>

        {stockAlerts.length === 0 ? (
          <p className="text-xs text-muted py-4 text-center">
            Henüz stok bildirimi bekleyen müşteri bulunmuyor.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border text-muted uppercase text-[10px]">
                  <th className="py-2.5 pr-3">Ürün / Varyant</th>
                  <th className="py-2.5 pr-3">Müşteri E-posta</th>
                  <th className="py-2.5 pr-3">Telefon</th>
                  <th className="py-2.5">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/60">
                {stockAlerts.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-semibold text-anthracite">
                      {item.productName}{" "}
                      <span className="text-muted font-normal">
                        ({item.variantLabel})
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">{item.email}</td>
                    <td className="py-2.5 pr-3 text-muted">{item.phone || "—"}</td>
                    <td className="py-2.5">
                      {item.notifiedAt ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Bildirildi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">
                          <Clock className="w-3 h-3" />
                          Stok Bekliyor
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
