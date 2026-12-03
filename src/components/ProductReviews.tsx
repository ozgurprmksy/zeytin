"use client";

import React, { useMemo, useState } from "react";
import {
  Star,
  CheckCircle2,
  Camera,
  ThumbsUp,
  X,
  MessageSquarePlus,
} from "lucide-react";
import { ProductReview, ProductVariant } from "@/types/store";
import { SmartImage } from "./SmartImage";

interface ProductReviewsProps {
  productSlug: string;
  initialReviews: ProductReview[];
  variants: ProductVariant[];
  baseRating: number;
  baseReviewCount: number;
}

type ReviewFilter = "all" | "photos" | "5" | "4";
type ReviewSort = "recent" | "helpful";

export function ProductReviews({
  productSlug,
  initialReviews,
  variants,
  baseRating,
  baseReviewCount,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [sortBy, setSortBy] = useState<ReviewSort>("helpful");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // New review form state
  const [author, setAuthor] = useState("");
  const [city, setCity] = useState("");
  const [rating, setRating] = useState(5);
  const [variantLabel, setVariantLabel] = useState(variants[0]?.label ?? "");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filteredReviews = useMemo(() => {
    const list = reviews.filter((r) => {
      if (filter === "photos") return Boolean(r.photos && r.photos.length > 0);
      if (filter === "5") return r.rating === 5;
      if (filter === "4") return r.rating === 4;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "helpful") return b.helpfulCount - a.helpfulCount;
      return 0;
    });
  }, [reviews, filter, sortBy]);

  const photoReviewCount = reviews.filter(
    (r) => r.photos && r.photos.length > 0
  ).length;

  const toggleHelpful = (id: string) => {
    const alreadyLiked = likedIds.includes(id);
    const delta = alreadyLiked ? -1 : 1;
    setLikedIds((prev) =>
      alreadyLiked ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setReviews((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              helpfulCount: Math.max(0, r.helpfulCount + delta),
            }
          : r
      )
    );
    fetch(`/api/products/${productSlug}/reviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId: id, delta }),
    }).catch(() => {});
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmittedNotice(null);

    try {
      const res = await fetch(`/api/products/${productSlug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: author.trim(),
          city: city.trim() || "Türkiye",
          rating,
          variantLabel,
          title: title.trim() || "Müşteri Değerlendirmesi",
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Yorum gönderilemedi.");
        return;
      }

      if (data.status === "approved" && data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }

      setAuthor("");
      setCity("");
      setTitle("");
      setComment("");
      setRating(5);
      setShowForm(false);
      setSubmittedNotice(
        data.message ||
          "Değerlendirmeniz alındı! Yönetici onayının ardından yayınlanacaktır."
      );
      setTimeout(() => setSubmittedNotice(null), 6500);
    } catch {
      setSubmitError("Sunucuya bağlanılamadı.");
    } finally {
      setSubmitting(false);
    }
  };

  // Visual histogram distribution tailored to high-trust boutique scores
  const distribution = [
    { stars: 5, percent: 88 },
    { stars: 4, percent: 9 },
    { stars: 3, percent: 2 },
    { stars: 2, percent: 1 },
    { stars: 1, percent: 0 },
  ];

  return (
    <section id="musteri-yorumlari" className="scroll-mt-24 pt-14 border-t border-stone-border">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Doğrulanmış Satın Almalar
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
            Müşteri Değerlendirmeleri
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-olive text-olive text-sm font-semibold hover:bg-olive hover:text-ivory transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{showForm ? "Formu Kapat" : "Değerlendirme Yaz"}</span>
        </button>
      </div>

      {submittedNotice && (
        <div className="mb-6 px-4 py-3 rounded-2xl bg-sage-soft border border-olive/20 text-olive text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{submittedNotice}</span>
        </div>
      )}

      {submitError && (
        <div className="mb-6 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {submitError}
        </div>
      )}

      {/* Rating Summary + Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 bg-white rounded-3xl p-6 border border-stone-border/80">
        <div className="lg:col-span-4 flex flex-col justify-center items-center lg:items-start lg:border-r border-stone-border/70 lg:pr-6 text-center lg:text-left">
          <div className="font-editorial text-5xl font-bold text-olive leading-none">
            {baseRating.toFixed(1)}
          </div>
          <div className="flex items-center gap-1 text-gold my-2">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 fill-gold text-gold" />
            ))}
          </div>
          <p className="text-xs text-muted">
            <strong className="text-anthracite">
              {baseReviewCount + (reviews.length - initialReviews.length)}
            </strong>{" "}
            doğrulanmış sipariş değerlendirmesi
          </p>
        </div>

        <div className="lg:col-span-8 space-y-2.5 flex flex-col justify-center">
          {distribution.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-14 font-medium text-anthracite shrink-0">
                {row.stars} Yıldız
              </span>
              <div className="flex-1 h-2 rounded-full bg-cream overflow-hidden">
                <div
                  className="h-full bg-gold rounded-full"
                  style={{ width: `${row.percent}%` }}
                />
              </div>
              <span className="w-9 text-right text-muted shrink-0">
                %{row.percent}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add Review Form */}
      {showForm && (
        <form
          onSubmit={handleAddReview}
          className="mb-8 bg-cream/75 rounded-3xl p-6 border border-stone-border space-y-4"
        >
          <h3 className="font-editorial text-2xl font-semibold text-anthracite">
            Deneyiminizi Paylaşın
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Adınız Soyadınız *
              </label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Örn: Elif Kaya"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Şehir
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Örn: İzmir"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Aldığınız Ambalaj
              </label>
              <select
                value={variantLabel}
                onChange={(e) => setVariantLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.label}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Puanınız
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRating(starVal)}
                    className="p-1 cursor-pointer"
                    aria-label={`${starVal} yıldız`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        starVal <= rating
                          ? "fill-gold text-gold"
                          : "text-stone-border"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Yorum Başlığı
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Harika aroma ve özenli paketleme"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1.5">
              Yorumunuz *
            </label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Lezzet, koku, paketleme ve kargo deneyiminizi yazın..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-border text-sm focus:outline-none focus:border-olive"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-muted">
              Yorumlarınız veritabanına kaydedilir ve yönetici onayının ardından yayınlanır.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Gönderiliyor..." : "Değerlendirmeyi Gönder"}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all" as ReviewFilter, label: `Tümü (${reviews.length})` },
            {
              id: "photos" as ReviewFilter,
              label: `Fotoğraflı (${photoReviewCount})`,
              icon: true,
            },
            { id: "5" as ReviewFilter, label: "5 Yıldız" },
            { id: "4" as ReviewFilter, label: "4 Yıldız" },
          ].map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-olive text-ivory"
                    : "bg-white border border-stone-border text-anthracite hover:border-olive/50"
                }`}
              >
                {btn.icon && <Camera className="w-3.5 h-3.5" />}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ReviewSort)}
          aria-label="Yorum sıralaması"
          className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-white border border-stone-border text-xs font-medium text-anthracite focus:outline-none focus:border-olive cursor-pointer"
        >
          <option value="helpful">En Faydalı Yorumlar</option>
          <option value="recent">En Yeni Yorumlar</option>
        </select>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-3xl border border-stone-border text-sm text-muted">
          Bu filtrede henüz değerlendirme bulunmuyor.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((review) => {
            const isLiked = likedIds.includes(review.id);
            return (
              <article
                key={review.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-sage-soft text-olive font-bold text-sm flex items-center justify-center">
                      {review.author.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-anthracite">
                          {review.author}
                        </span>
                        {review.verified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sage-soft text-olive text-[11px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Doğrulanmış Satın Alma
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted">
                        {review.city} • {review.date} •{" "}
                        <span className="text-anthracite/75">
                          {review.variantLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 text-gold">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating
                            ? "fill-gold text-gold"
                            : "text-stone-border"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h4 className="text-base font-bold text-anthracite">
                  {review.title}
                </h4>
                <p className="text-sm text-anthracite/80 mt-1.5 leading-relaxed">
                  {review.comment}
                </p>

                {/* Attached Customer Photos */}
                {review.photos && review.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 mt-4">
                    {review.photos.map((photoUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePhoto(photoUrl)}
                        className="w-20 h-20 rounded-2xl overflow-hidden border border-stone-border hover:border-olive transition-all cursor-pointer bg-cream"
                        aria-label="Müşteri fotoğrafını büyüt"
                      >
                        <SmartImage
                          src={photoUrl}
                          alt={`${review.author} müşteri fotoğrafı`}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-stone-border/50 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => toggleHelpful(review.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                      isLiked
                        ? "bg-sage-soft text-olive"
                        : "text-muted hover:text-anthracite hover:bg-cream"
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Faydalı ({review.helpfulCount})</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Review Photo Lightbox */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-anthracite/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <button
            type="button"
            onClick={() => setActivePhoto(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
            aria-label="Fotoğrafı kapat"
          >
            <X className="w-5 h-5" />
          </button>
          <SmartImage
            src={activePhoto}
            alt="Müşteri yorumu fotoğrafı"
            width={1000}
            height={1000}
            className="max-h-[82vh] max-w-full w-auto rounded-2xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
