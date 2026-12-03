import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Droplets,
  ShieldCheck,
  Sparkles,
  Star,
  ThermometerSnowflake,
  CheckCircle2,
  Play,
  MapPin,
  Phone,
  Mail,
  Clock,
} from "lucide-react";
import { OliveOilEducationHub } from "@/components/OliveOilEducationHub";
import { HeroSecondaryCta } from "@/components/HeroSecondaryCta";
import { QuickTrackBanner } from "@/components/QuickTrackBanner";
import { SmartImage } from "@/components/SmartImage";
import { getAllProductsFromDb } from "@/lib/catalogDb";
import { getAppBaseUrl } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getAllProductsFromDb({ includeInactive: false });
  const baseUrl = getAppBaseUrl();
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ATA Kuzey Ege — Manisa Akhisar",
    url: baseUrl,
    logo: `${baseUrl}/images/early-harvest-bottle.jpg`,
    description:
      "Manisa Akhisar bahçelerinden 22°C soğuk sıkım natürel sızma zeytinyağı ve kostiksiz doğal fermente zeytin üreticisi.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Akhisar Organize Tarım & Zeytincilik Bölgesi No:18",
      addressLocality: "Akhisar",
      addressRegion: "Manisa",
      addressCountry: "TR",
    },
    telephone: "+90-850-302-19-84",
  };

  const featuredReviews = products
    .flatMap((p) =>
      p.reviews.slice(0, 1).map((r) => ({
        ...r,
        productName: p.name,
        productSlug: p.slug,
      }))
    )
    .slice(0, 3);

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      {/* HERO SECTION (INFORMATIONAL & AKHİSAR ORIGIN) */}
      <section className="relative overflow-hidden border-b border-stone-border/70">
        <div className="absolute inset-0">
          <SmartImage
            src="/images/hero-olive-oil.jpg"
            alt="Manisa Akhisar 2026 erken hasat soğuk sıkım natürel sızma zeytinyağı"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right sm:object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory via-ivory/94 sm:via-ivory/84 to-ivory/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-ivory/85 via-transparent to-transparent sm:hidden" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/92 border border-stone-border text-olive text-xs font-semibold tracking-wide shadow-xs mb-6">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span>2026 Ekim İlk Hasat • Manisa Akhisar</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[62px] font-semibold text-anthracite leading-[1.06] tracking-tight">
              Gerçek Zeytinyağını Tanıyın:{" "}
              <span className="text-olive">Akhisar&apos;dan</span> 22°C Soğuk Sıkım Rehberi.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-anthracite/80 leading-relaxed max-w-xl">
              Manisa Akhisar&apos;ın bereketli zeytinliklerinde elle toplanan
              zeytinlerin 4 saat içinde 22°C&apos;de nasıl sıkıldığını, asit ve
              polifenol değerlerinin ne anlama geldiğini ve doğru zeytinyağını
              nasıl seçeceğinizi video, görsel ve infografiklerle keşfedin.
            </p>

            {/* Primary Informational CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <a
                href="#video-rehber"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-olive text-ivory text-sm sm:text-base font-semibold hover:bg-olive-dark transition-all shadow-md"
              >
                <Play className="w-4 h-4 fill-gold text-gold" />
                <span>Üretim Belgeselini İzle</span>
              </a>
              <HeroSecondaryCta />
              <Link
                href="/urunler"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-4 rounded-full text-olive text-sm font-semibold hover:text-gold transition-colors underline underline-offset-4"
              >
                <span>Ürünleri İncele</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Trust Micro-Metrics */}
            <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-6 max-w-lg pt-6 border-t border-anthracite/10">
              <div>
                <div className="font-editorial text-2xl sm:text-3xl font-bold text-olive">
                  %0.24
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Serbest Yağ Asitliği
                </div>
              </div>
              <div>
                <div className="font-editorial text-2xl sm:text-3xl font-bold text-olive">
                  22°C
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Gerçek Soğuk Sıkım
                </div>
              </div>
              <div>
                <div className="font-editorial text-2xl sm:text-3xl font-bold text-olive">
                  415 mg/kg
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Doğal Polifenol Değeri
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST & QUALITY STRIP */}
      <section className="bg-cream/70 border-b border-stone-border/70 py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: ThermometerSnowflake,
              title: "22°C Soğuk Sıkım",
              desc: "Polifenol ve taze meyve aromaları ısıya maruz kalmadan korunur.",
            },
            {
              icon: Award,
              title: "QR Laboratuvar Analizli",
              desc: "Her şişede asit, peroksit ve UV değerlerini doğrulayan parti raporu.",
            },
            {
              icon: Droplets,
              title: "Akhisar Kostiksiz Zeytin",
              desc: "Manisa Akhisar Domat & Gemlik zeytinlerinde %100 doğal fermantasyon.",
            },
            {
              icon: ShieldCheck,
              title: "Akhisar'dan Direkt Çıkış",
              desc: "Manisa Akhisar tesisimizden taze dolum ve sigortalı kırılmaz kargo.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-ivory/90 border border-stone-border/70"
            >
              <div className="w-10 h-10 rounded-xl bg-sage-soft text-olive flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-sans text-sm font-bold text-anthracite">
                  {item.title}
                </h3>
                <p className="text-xs text-muted mt-0.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE VIDEO DOCUMENTARY + VISUAL INFOGRAPHICS HUB */}
      <OliveOilEducationHub />

      {/* VERIFIED REVIEWS HIGHLIGHT */}
      <section id="yorumlar" className="scroll-mt-24 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Gerçek Sofralardan Deneyimler
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1.5">
                Doğrulanmış Tüketici Yorumları
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-stone-border text-sm">
              <div className="flex items-center text-gold">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-gold text-gold" />
                ))}
              </div>
              <span className="font-bold text-anthracite">4.9 / 5</span>
              <span className="text-xs text-muted">(545 değerlendirme)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredReviews.map((review) => (
              <article
                key={review.id}
                className="bg-white rounded-3xl p-6 border border-stone-border/80 flex flex-col justify-between shadow-[0_2px_10px_rgba(30,32,29,0.03)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-0.5 text-gold">
                      {[...Array(review.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-gold text-gold" />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-olive bg-sage-soft px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Doğrulanmış Alım
                    </span>
                  </div>

                  <h3 className="font-sans text-base font-bold text-anthracite">
                    &ldquo;{review.title}&rdquo;
                  </h3>
                  <p className="text-sm text-muted mt-2 leading-relaxed">
                    {review.comment}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-border/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-anthracite">
                      {review.author}
                    </div>
                    <div className="text-xs text-muted">
                      {review.city} • {review.date}
                    </div>
                  </div>
                  <Link
                    href={`/urun/${review.productSlug}`}
                    className="text-xs font-semibold text-olive hover:text-gold transition-colors underline underline-offset-2 shrink-0"
                  >
                    Ürüne Git
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MANİSA AKHİSAR PRODUCTION & CONTACT LOCATION CARD */}
      <section
        id="iletisim"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14"
      >
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Üretim Tesisi & İletişim Merkezi
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite">
              Manisa / Akhisar Sıkım & Dolum Tesisimiz
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Tüm hasat, 22°C soğuk sıkım, laboratuvar kontrol ve kargo çıkış
              operasyonlarımız Manisa Akhisar tesisimizden yürütülmektedir.
              Tesisimizi ziyaret etmek veya toptan/bireysel bilgi almak için bize
              ulaşabilirsiniz.
            </p>
            <div className="space-y-2.5 text-sm text-anthracite pt-1">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                <span>
                  <strong>Adres:</strong> Akhisar Organize Tarım & Zeytincilik
                  Bölgesi No:18, 45200 Akhisar / Manisa
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <span>
                  <strong>Telefon:</strong> 0850 302 19 84
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <span>
                  <strong>E-posta:</strong> merhaba@atakuzeyege.com
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-gold shrink-0" />
                <span>
                  <strong>Çalışma Saatleri:</strong> Pazartesi – Cumartesi, 09:00 –
                  18:00
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-stone-border h-64 sm:h-72 bg-cream">
            <iframe
              title="ATA Manisa Akhisar Üretim ve İletişim Konumu"
              src="https://www.openstreetmap.org/export/embed.html?bbox=27.76,38.86,27.92,38.98&layer=mapnik&marker=38.9185,27.8401"
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* QUICK CARGO TRACKING BANNER */}
      <QuickTrackBanner />
    </div>
  );
}
