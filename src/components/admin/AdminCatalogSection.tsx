"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
  Star,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MessageSquare,
  ShoppingBag,
  ExternalLink,
  X,
} from "lucide-react";
import { CATEGORY_OPTIONS, formatTRY } from "@/data/products";
import { SmartImage } from "@/components/SmartImage";
import { Product, ProductCategory, ProductReview } from "@/types/store";

interface AdminCatalogSectionProps {
  products: Product[];
  reviews: ProductReview[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

interface EditableVariant {
  id: string;
  label: string;
  shortLabel: string;
  packaging: string;
  price: number;
  stock: number;
  unitPriceNote: string;
}

const DEFAULT_NEW_VARIANTS: EditableVariant[] = [
  {
    id: "",
    label: "500 ml Koyu Cam Şişe",
    shortLabel: "500 ml",
    packaging: "UV Korumalı Cam Şişe",
    price: 540,
    stock: 30,
    unitPriceNote: "1.080 TL / L",
  },
  {
    id: "",
    label: "1 L Koyu Cam Şişe",
    shortLabel: "1 L",
    packaging: "UV Korumalı Cam Şişe",
    price: 990,
    stock: 25,
    unitPriceNote: "990 TL / L",
  },
];

export function AdminCatalogSection({
  products,
  reviews,
  onRefresh,
  onToast,
}: AdminCatalogSectionProps) {
  const [subTab, setSubTab] = useState<"products" | "reviews">("products");
  const [reviewFilter, setReviewFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Edit Product Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<Exclude<ProductCategory, "tumu">>("erken-hasat");
  const [badge, setBadge] = useState("2026 Yeni Hasat");
  const [featured, setFeatured] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/early-harvest-bottle.jpg");
  const [variants, setVariants] = useState<EditableVariant[]>(DEFAULT_NEW_VARIANTS);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  const pendingReviewsCount = reviews.filter((r) => r.status === "pending").length;

  const openCreateForm = () => {
    setEditingId(null);
    setName("");
    setSubtitle("Manisa Akhisar • 0.28% Asit • Soğuk Sıkım");
    setCategory("erken-hasat");
    setBadge("2026 Yeni Hasat");
    setFeatured(false);
    setShortDescription("");
    setFullDescription("");
    setImageUrl("/images/early-harvest-bottle.jpg");
    setVariants(DEFAULT_NEW_VARIANTS.map((v) => ({ ...v })));
    setShowForm(true);
  };

  const openEditForm = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setSubtitle(product.subtitle);
    setCategory(product.category);
    setBadge(product.badge ?? "");
    setFeatured(Boolean(product.featured));
    setShortDescription(product.shortDescription);
    setFullDescription(product.fullDescription);
    setImageUrl(product.images[0]?.url || "/images/early-harvest-bottle.jpg");
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        label: v.label,
        shortLabel: v.shortLabel,
        packaging: v.packaging,
        price: v.price,
        stock: v.stock,
        unitPriceNote: v.unitPriceNote,
      }))
    );
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.ok && data.url) {
        setImageUrl(data.url);
        onToast(`Görsel yüklendi (${data.provider}).`);
      } else {
        onToast(data.error || "Görsel yüklenemedi.");
      }
    } catch {
      onToast("Görsel yükleme sırasında hata oluştu.");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProduct(true);
    try {
      const payload = {
        name: name.trim(),
        subtitle: subtitle.trim(),
        category,
        badge: badge.trim() || undefined,
        featured,
        shortDescription: shortDescription.trim() || name.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim() || name.trim(),
        imageUrl: imageUrl.trim() || "/images/early-harvest-bottle.jpg",
        variants,
      };

      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        onToast(
          editingId
            ? `"${name}" güncellendi ve mağazaya yansıtıldı.`
            : `"${name}" PostgreSQL kataloğuna eklendi.`
        );
        setShowForm(false);
        await onRefresh();
      } else {
        onToast(data.error || "Ürün kaydedilemedi.");
      }
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleActive = async (product: Product) => {
    setBusyId(`active-${product.id}`);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !product.active }),
      });
      if (res.ok) {
        onToast(
          !product.active
            ? `"${product.name}" mağazada yayına alındı.`
            : `"${product.name}" mağazada gizlendi.`
        );
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`"${product.name}" ürününü kalıcı olarak silmek istediğinize emin misiniz?`)) {
      return;
    }
    setBusyId(`del-${product.id}`);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onToast(`"${product.name}" silindi.`);
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleModerateReview = async (
    reviewId: string,
    status: "approved" | "rejected"
  ) => {
    setBusyId(`rev-${reviewId}`);
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        onToast(
          status === "approved"
            ? "Yorum onaylandı ve ürün sayfasında yayınlandı."
            : "Yorum reddedildi."
        );
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setBusyId(`rev-del-${reviewId}`);
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onToast("Yorum silindi.");
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const filteredReviews = reviews.filter((r) =>
    reviewFilter === "all" ? true : r.status === reviewFilter
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-stone-border/80">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("products")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              subTab === "products"
                ? "bg-olive text-ivory shadow-xs"
                : "bg-cream text-anthracite hover:bg-stone-border/60"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Ürün Kataloğu ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("reviews")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              subTab === "reviews"
                ? "bg-olive text-ivory shadow-xs"
                : "bg-cream text-anthracite hover:bg-stone-border/60"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Müşteri Yorumları ({reviews.length})</span>
            {pendingReviewsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                {pendingReviewsCount} Onay Bekliyor
              </span>
            )}
          </button>
        </div>

        {subTab === "products" && (
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f] cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Ürün Ekle</span>
          </button>
        )}
      </div>

      {/* CREATE / EDIT PRODUCT FORM */}
      {subTab === "products" && showForm && (
        <form
          onSubmit={handleSaveProduct}
          className="bg-white rounded-3xl p-6 border-2 border-olive/30 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-border/70">
            <h3 className="font-editorial text-2xl font-semibold text-anthracite">
              {editingId ? "Ürünü Düzenle" : "Yeni Ürün Oluştur (PostgreSQL)"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-full hover:bg-cream text-muted cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Ürün Adı *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Organik Erken Hasat Filtresiz"
                className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Alt Başlık (Özellik Özeti)
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Manisa Akhisar • 0.22% Asit • Yüksek Polifenol"
                className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<ProductCategory, "tumu">)
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
              >
                {CATEGORY_OPTIONS.filter((c) => c.id !== "tumu").map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-anthracite mb-1">
                  Rozet (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="2026 İlk Hasat"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-anthracite cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-olive w-4 h-4"
                  />
                  <span>Öne Çıkan Ürün</span>
                </label>
              </div>
            </div>
          </div>

          {/* Image Upload (Vercel Blob / Cloudinary / DB fallback) */}
          <div className="p-4 rounded-2xl bg-cream/65 border border-stone-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-anthracite">
                <ImageIcon className="w-4 h-4 text-olive" />
                Ürün Görseli (Vercel Blob / Cloudinary Yükleme veya URL)
              </span>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingImg ? "Yükleniyor..." : "Bilgisayardan Yükle"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex items-center gap-3">
              <SmartImage
                src={imageUrl || "/images/early-harvest-bottle.jpg"}
                alt="Önizleme"
                width={64}
                height={64}
                className="w-16 h-16 rounded-xl object-cover border border-stone-border bg-white shrink-0"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/early-harvest-bottle.jpg veya https://..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-stone-border text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Kısa Açıklama
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-ivory border border-stone-border text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1">
                Detaylı Ürün Hikayesi
              </label>
              <textarea
                rows={2}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-ivory border border-stone-border text-xs"
              />
            </div>
          </div>

          {/* Variants Price & Stock Editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-anthracite">
                Ambalaj Varyantları, Fiyat & Stok
              </span>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: "",
                      label: "2 L Özel Teneke",
                      shortLabel: "2 L",
                      packaging: "Işık Geçirmez Teneke",
                      price: 1850,
                      stock: 20,
                      unitPriceNote: "925 TL / L",
                    },
                  ])
                }
                className="text-xs font-semibold text-olive hover:text-gold cursor-pointer"
              >
                + Varyant Ekle
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-ivory border border-stone-border/80 items-center"
                >
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    placeholder="500 ml Şişe"
                    className="col-span-2 sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-white border border-stone-border text-xs"
                  />
                  <input
                    type="text"
                    value={v.shortLabel}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, shortLabel: e.target.value } : item
                        )
                      )
                    }
                    placeholder="500 ml"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-stone-border text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={v.price}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Fiyat (TL)"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-stone-border text-xs font-bold"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Stok"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-stone-border text-xs"
                  />
                  <div className="col-span-2 sm:col-span-2 flex justify-end">
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setVariants((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 text-muted hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-full border border-stone-border text-xs font-semibold text-anthracite cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={savingProduct}
              className="px-6 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-60"
            >
              {savingProduct
                ? "Kaydediliyor..."
                : editingId
                ? "Değişiklikleri Kaydet"
                : "Ürünü Yayınla"}
            </button>
          </div>
        </form>
      )}

      {/* PRODUCTS LIST */}
      {subTab === "products" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((prod) => (
            <div
              key={prod.id}
              className={`bg-white rounded-3xl p-4 border transition-all flex gap-4 ${
                prod.active === false
                  ? "border-stone-border opacity-65"
                  : "border-stone-border/80 hover:border-olive/40"
              }`}
            >
              <SmartImage
                src={prod.images[0]?.url || "/images/early-harvest-bottle.jpg"}
                alt={prod.name}
                width={96}
                height={96}
                className="w-24 h-24 rounded-2xl object-cover bg-cream border border-stone-border/60 shrink-0"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                      {prod.categoryLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        prod.active === false
                          ? "bg-stone-200 text-stone-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {prod.active === false ? "Gizli" : "Yayında"}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-anthracite line-clamp-1 mt-0.5">
                    {prod.name}
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {prod.variants.map((v) => (
                      <span
                        key={v.id}
                        className="px-2 py-0.5 rounded-lg bg-ivory border border-stone-border text-[11px] font-medium text-anthracite"
                      >
                        {v.shortLabel}: <strong className="text-olive">{formatTRY(v.price)}</strong>{" "}
                        <span className="text-muted">({v.stock} ad.)</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-3 mt-2 border-t border-stone-border/50">
                  <button
                    type="button"
                    onClick={() => openEditForm(prod)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold hover:bg-olive hover:text-ivory transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Düzenle</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `active-${prod.id}`}
                    onClick={() => handleToggleActive(prod)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream text-anthracite text-xs font-semibold hover:bg-stone-border/70 cursor-pointer"
                  >
                    {prod.active === false ? (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>Yayınla</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Gizle</span>
                      </>
                    )}
                  </button>
                  <Link
                    href={`/urun/${prod.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs text-muted hover:text-olive"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === `del-${prod.id}`}
                    onClick={() => handleDeleteProduct(prod)}
                    className="ml-auto p-1.5 rounded-full text-muted hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="Ürünü sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REVIEWS MODERATION QUEUE */}
      {subTab === "reviews" && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-editorial text-2xl font-semibold text-anthracite">
              Müşteri Yorumları Moderasyon Kuyruğu
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Tümü (${reviews.length})` },
                  { id: "pending", label: `Bekleyen (${pendingReviewsCount})` },
                  {
                    id: "approved",
                    label: `Onaylı (${reviews.filter((r) => r.status === "approved").length})`,
                  },
                  {
                    id: "rejected",
                    label: `Reddedilen (${reviews.filter((r) => r.status === "rejected").length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    reviewFilter === f.id
                      ? "bg-olive text-ivory"
                      : "bg-ivory border border-stone-border text-anthracite"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <p className="text-center py-8 text-xs text-muted">
              Bu filtrede yorum bulunmuyor.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`p-4 rounded-2xl border ${
                    rev.status === "pending"
                      ? "bg-amber-50/60 border-amber-300"
                      : rev.status === "rejected"
                      ? "bg-red-50/40 border-red-200"
                      : "bg-ivory border-stone-border/80"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-anthracite">
                          {rev.author}
                        </span>
                        <span className="text-xs text-muted">
                          {rev.city} • {rev.date}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-gold text-xs font-bold">
                          <Star className="w-3.5 h-3.5 fill-gold" />
                          {rev.rating}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            rev.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : rev.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-200 text-amber-900"
                          }`}
                        >
                          {rev.status === "approved"
                            ? "Onaylı"
                            : rev.status === "rejected"
                            ? "Reddedildi"
                            : "Onay Bekliyor"}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-olive mt-0.5">
                        Ürün: {rev.productName} ({rev.variantLabel || "Genel"})
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {rev.status !== "approved" && (
                        <button
                          type="button"
                          disabled={busyId === `rev-${rev.id}`}
                          onClick={() => handleModerateReview(rev.id, "approved")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Onayla</span>
                        </button>
                      )}
                      {rev.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={busyId === `rev-${rev.id}`}
                          onClick={() => handleModerateReview(rev.id, "rejected")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reddet</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === `rev-del-${rev.id}`}
                        onClick={() => handleDeleteReview(rev.id)}
                        className="p-1.5 rounded-full text-muted hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label="Yorumu sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-bold text-anthracite mt-2">{rev.title}</p>
                  <p className="text-xs text-anthracite/85 mt-1 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
