"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  BookOpen,
  Droplets,
  ThermometerSnowflake,
  ShieldCheck,
  ArrowRight,
  AlertTriangle,
  Gauge,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { OliveOilChatbot } from "@/components/OliveOilChatbot";
import { formatTRY } from "@/data/products";

type UsagePurpose = "raw-breakfast" | "cooking" | "polyphenol" | "olive-pairing";
type TasteProfile = "mild" | "balanced" | "intense";
type HouseholdSize = "single" | "couple" | "family";

interface AdvisorResult {
  summaryTitle: string;
  recommendedProduct: {
    slug: string;
    name: string;
    subtitle: string;
    image: string;
    variantLabel: string;
    price: number;
    acidity: string;
    extractionMethod: string;
  };
  educationalInsights: {
    title: string;
    content: string;
  }[];
}

export default function OliveAdvisorPage() {
  const router = useRouter();
  const { user, quota, loading, refreshUser } = useAuth();

  const [usagePurpose, setUsagePurpose] = useState<UsagePurpose>("raw-breakfast");
  const [tasteProfile, setTasteProfile] = useState<TasteProfile>("balanced");
  const [householdSize, setHouseholdSize] = useState<HouseholdSize>("couple");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaReached, setQuotaReached] = useState(false);
  const [result, setResult] = useState<AdvisorResult | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/giris?next=/tadik-danismani&reason=auth_required");
    }
  }, [loading, user, router]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setQuotaReached(false);
    setSubmitting(true);

    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usagePurpose, tasteProfile, householdSize }),
      });

      if (res.status === 401) {
        router.replace("/giris?next=/tadik-danismani&reason=auth_required");
        return;
      }

      const data = await res.json();
      await refreshUser();

      if (res.status === 429) {
        setQuotaReached(true);
        setError(
          data.error ||
            "Günlük kullanım kotanız doldu. Yarın tekrar deneyebilirsiniz."
        );
        return;
      }

      if (!res.ok || !data.ok) {
        setError(data.error || "Analiz oluşturulamadı.");
        return;
      }

      setResult(data.analysis);
    } catch {
      setError("Sunucu ile bağlantı kurulamadı.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted">
        Oturum doğrulanıyor...
      </div>
    );
  }

  const remaining = quota?.remaining ?? 0;
  const limit = quota?.limit ?? 5;
  const used = quota?.used ?? 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Header + Live Quota Pill */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft text-olive text-xs font-semibold mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            Zeytinyağı Okuryazarlığı & Kişisel Hasat Danışmanı
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-anthracite leading-tight">
            Doğru Zeytin & Zeytinyağı Seçim Rehberi
          </h1>
          <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
            Kullanım alışkanlığınıza göre en uygun asit oranı, sıkım tekniği ve
            ambalaj önerisini bilimsel gerekçeleriyle öğrenin.
          </p>
        </div>

        {/* Live Remaining Quota Badge */}
        <Link
          href="/hesabim"
          className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-white border border-stone-border hover:border-olive transition-colors shadow-xs shrink-0"
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              remaining === 0
                ? "bg-red-50 text-red-700"
                : "bg-sage-soft text-olive"
            }`}
          >
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-muted">Günlük Kullanım Kotanız</div>
            <div className="text-sm font-bold text-anthracite">
              Kalan Hak:{" "}
              <span className={remaining === 0 ? "text-red-700" : "text-olive"}>
                {remaining} / {limit}
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Main Interactive Advisor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-6 shadow-xs"
        >
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-olive mb-2.5">
              1. Temel Kullanım Amacınız
            </label>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  id: "raw-breakfast" as UsagePurpose,
                  title: "Kahvaltı & Çiğ Tüketim",
                  desc: "Ekmek banma, salata ve soğuk mezeler",
                },
                {
                  id: "cooking" as UsagePurpose,
                  title: "Zeytinyağlı & Günlük Yemek",
                  desc: "Tencere yemekleri, fırın sebze ve yumuşak içim",
                },
                {
                  id: "polyphenol" as UsagePurpose,
                  title: "Yüksek Polifenol Sağlık Desteği",
                  desc: "Maksimum antioksidan ve yoğun erken hasat",
                },
                {
                  id: "olive-pairing" as UsagePurpose,
                  title: "Doğal Sofralık Zeytin",
                  desc: "Kostiksiz sele siyah veya taş kırma yeşil zeytin",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUsagePurpose(opt.id)}
                  className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                    usagePurpose === opt.id
                      ? "border-olive bg-sage-soft/55"
                      : "border-stone-border bg-ivory hover:border-olive/40"
                  }`}
                >
                  <div className="text-sm font-bold text-anthracite">
                    {opt.title}
                  </div>
                  <div className="text-xs text-muted mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-olive mb-2.5">
              2. Tercih Ettiğiniz Aroma Yoğunluğu
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "mild" as TasteProfile, label: "Yumuşak" },
                { id: "balanced" as TasteProfile, label: "Dengeli" },
                { id: "intense" as TasteProfile, label: "Yoğun" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTasteProfile(opt.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    tasteProfile === opt.id
                      ? "bg-olive text-ivory border-olive"
                      : "bg-ivory text-anthracite border-stone-border hover:border-olive/40"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-olive mb-2.5">
              3. Hane Tüketim Sıklığı
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "single" as HouseholdSize, label: "1 Kişi (500 ml)" },
                { id: "couple" as HouseholdSize, label: "2–3 Kişi (1 L)" },
                { id: "family" as HouseholdSize, label: "Aile (5 L)" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHouseholdSize(opt.id)}
                  className={`py-2.5 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    householdSize === opt.id
                      ? "bg-olive text-ivory border-olive"
                      : "bg-ivory text-anthracite border-stone-border hover:border-olive/40"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quota Warning or Error */}
          {(error || remaining === 0) && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  {error ||
                    `Günlük kullanım kotanız (${used}/${limit}) doldu. Kotanız her gün gece yarısı (UTC 00:00) otomatik yenilenir.`}
                </span>
              </div>
              <Link
                href="/hesabim"
                className="inline-flex items-center gap-1 font-bold text-olive underline underline-offset-2"
              >
                <span>Hesabım panelinden kota detaylarını incele →</span>
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || remaining === 0 || quotaReached}
            className="w-full py-3.5 px-5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4 text-gold-light" />
            <span>
              {submitting
                ? "Analiz Hazırlanıyor..."
                : remaining === 0
                ? "Günlük Kota Doldu (0/5)"
                : "Kişisel Analiz Oluştur (1 Hak Kullanır)"}
            </span>
          </button>
        </form>

        {/* Right: Personalized Result or Educational Overview */}
        <div className="lg:col-span-7 space-y-6">
          {result ? (
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-olive/30 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-border/70">
                <div className="flex items-center gap-2 text-olive">
                  <CheckCircle2 className="w-5 h-5" />
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite">
                    {result.summaryTitle}
                  </h2>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sage-soft text-olive">
                  Kalan: {remaining}/{limit}
                </span>
              </div>

              {/* Recommended Product Card */}
              <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-ivory border border-stone-border/80 items-center">
                <img
                  src={result.recommendedProduct.image}
                  alt={result.recommendedProduct.name}
                  className="w-28 h-28 rounded-2xl object-cover bg-cream border border-stone-border/60 shrink-0"
                />
                <div className="flex-1 text-center sm:text-left">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gold">
                    Önerilen Hasat & Ambalaj
                  </span>
                  <h3 className="font-editorial text-2xl font-semibold text-anthracite mt-0.5">
                    {result.recommendedProduct.name}
                  </h3>
                  <p className="text-xs text-muted mt-0.5">
                    {result.recommendedProduct.variantLabel} •{" "}
                    {result.recommendedProduct.acidity}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                    <span className="text-lg font-bold text-olive">
                      {formatTRY(result.recommendedProduct.price)}
                    </span>
                    <Link
                      href={`/urun/${result.recommendedProduct.slug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark transition-colors"
                    >
                      <span>Ürünü İncele</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Educational Insights */}
              <div className="space-y-3">
                <h3 className="font-sans text-xs font-bold uppercase tracking-[0.16em] text-gold">
                  Bilimsel Gerekçeler & Okuryazarlık Notları
                </h3>
                {result.educationalInsights.map((ins) => (
                  <div
                    key={ins.title}
                    className="p-4 rounded-2xl bg-cream/65 border border-stone-border/70"
                  >
                    <h4 className="text-sm font-bold text-anthracite">
                      {ins.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-anthracite/80 mt-1 leading-relaxed">
                      {ins.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 space-y-5">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                  Zeytinyağı Etiket Okuryazarlığı
                </span>
                <h2 className="font-editorial text-3xl font-semibold text-anthracite mt-1">
                  Gerçek Natürel Sızmayı Nasıl Ayırt Edersiniz?
                </h2>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">
                  Sol taraftaki formu doldurup kişisel analiz alabilir veya
                  aşağıdaki temel kalite ölçütlerini inceleyebilirsiniz.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Droplets,
                    title: "Serbest Yağ Asitliği (≤ %0.8)",
                    desc: "Asit oranı tadı değil meyvenin ne kadar sağlıklı ve taze işlendiğini ölçer. %0.20–%0.40 arası üst düzey erken hasat işaretidir.",
                  },
                  {
                    icon: ThermometerSnowflake,
                    title: "Soğuk Sıkım (≤ 27°C)",
                    desc: "Hamur sıcaklığı 27°C altında tutulduğunda aroma ve antioksidan polifenoller yanmadan korunur.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Kostiksiz Fermantasyon",
                    desc: "Sofralık zeytinlerde kostik yerine kaya tuzu ve zamanla doğal tatlandırma hem besin değerini hem et dokusunu korur.",
                  },
                  {
                    icon: Clock,
                    title: "Hasat Yılı & Koyu Cam",
                    desc: "Zeytinyağı şarap gibi yıllanmaz; en güncel hasat yılı tercih edilmeli, UV korumalı koyu cam veya gıda tenekesinde saklanmalıdır.",
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="p-4 rounded-2xl bg-ivory border border-stone-border/70 space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-sage-soft text-olive flex items-center justify-center">
                      <card.icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-sans text-sm font-bold text-anthracite">
                      {card.title}
                    </h3>
                    <p className="text-xs text-muted leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* INTERACTIVE ORIGINAL OLIVE OIL CHATBOT UNDER HASAT & KALITE DANISMANI */}
      <section className="space-y-3 pt-6 border-t border-stone-border/70">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Hasat & Kalite Danışmanı • Canlı Asistan
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite mt-0.5">
            Orijinal Zeytinyağı Nasıl Elde Edilir? Chatbot&apos;a Sorun
          </h2>
        </div>
        <OliveOilChatbot targetUserId={user.id} />
      </section>
    </div>
  );
}
