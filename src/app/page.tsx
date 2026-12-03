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
  Truck,
  CheckCircle2,
} from "lucide-react";
import { ProductShowcase } from "@/components/ProductShowcase";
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
    name: "ATA Kuzey Ege",
    url: baseUrl,
    logo: `${baseUrl}/images/early-harvest-bottle.jpg`,
    description:
      "Ayvalık ve Kazdağları bahçelerinden 22°C soğuk sıkım natürel sızma zeytinyağı ve doğal fermente zeytin üreticisi.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ayvalık",
      addressRegion: "Balıkesir",
      addressCountry: "TR",
    },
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
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-stone-border/70">
        {/* Background Editorial Photography */}
        <div className="absolute inset-0">
          <SmartImage
            src="/images/hero-olive-oil.jpg"
            alt="Kuzey Ege erken hasat soğuk sıkım natürel sızma zeytinyağı"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right sm:object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory via-ivory/92 sm:via-ivory/82 to-ivory/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-ivory/85 via-transparent to-transparent sm:hidden" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-stone-border text-olive text-xs font-semibold tracking-wide shadow-xs mb-6">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span>2026 Ekim İlk Hasat • Ayvalık & Kazdağları</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[64px] font-semibold text-anthracite leading-[1.06] tracking-tight">
              Doğanın En Saf Altını,{" "}
              <span className="text-olive">Tek Bahçe</span> Soğuk Sıkım.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-anthracite/80 leading-relaxed max-w-xl">
              Kazdağları eteklerinde elle toplanan zeytinleri 4 saat içinde 22°C&apos;de
              sıkıyor, laboratuvar analiz sertifikası ve kırılmaz özel ambalajla
              doğrudan sofranıza ulaştırıyoruz.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <a
                href="#urunler"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-olive text-ivory text-sm sm:text-base font-semibold hover:bg-olive-dark transition-all shadow-md"
              >
                <span>2026 Hasadını Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/kargo-takip"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/90 backdrop-blur-sm border border-stone-border text-anthracite text-sm sm:text-base font-semibold hover:border-olive hover:text-olive transition-all"
              >
                <Truck className="w-4 h-4 text-gold" />
                <span>Kargo Takip</span>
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
                  4.9 / 5
                </div>
                <div className="text-xs text-muted mt-0.5">
                  540+ Doğrulanmış Yorum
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
              title: "Laboratuvar Analizli",
              desc: "Her şişede asit ve peroksit değerlerini doğrulayan hasat kartı.",
            },
            {
              icon: Droplets,
              title: "Kostiksiz Doğal Zeytin",
              desc: "Sadece deniz tuzu, kaynak suyu ve sabırla 8 ay doğal fermantasyon.",
            },
            {
              icon: ShieldCheck,
              title: "Kırılmaz Sigortalı Kargo",
              desc: "Özel hava kanallı koli ile 24–48 saatte güvenli ve hasarsız teslimat.",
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

      {/* FILTERABLE PRODUCT SHOWCASE */}
      <ProductShowcase products={products} />

      {/* ARTISANAL HARVEST STORY & LAB REPORT */}
      <section
        id="hasat-hikayesi"
        className="scroll-mt-24 py-14 sm:py-20 bg-cream/65 border-y border-stone-border/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Grove Image */}
            <div className="lg:col-span-6 space-y-4">
              <div className="relative rounded-3xl overflow-hidden border border-stone-border shadow-md aspect-[16/11]">
                <SmartImage
                  src="/images/harvest-grove.jpg"
                  alt="Ayvalık ve Kazdağları eteklerinde elle zeytin hasadı"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-ivory/95 backdrop-blur-sm px-4 py-3 rounded-2xl border border-stone-border shadow-sm">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-gold font-semibold">
                    Coğrafi İşaretli Menşei
                  </div>
                  <div className="text-sm font-semibold text-anthracite mt-0.5">
                    39°19&apos;K 26°41&apos;D • Ayvalık & Kazdağları Etekleri
                  </div>
                </div>
              </div>

              {/* Lab Analysis Summary Card */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Oleik Asit", value: "%0.24", note: "Sınır: ≤ %0.80" },
                  { label: "Peroksit", value: "5.2 meq", note: "Sınır: ≤ 20" },
                  { label: "Polifenol", value: "415 mg/kg", note: "Yüksek Antioksidan" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="bg-white rounded-2xl p-3.5 border border-stone-border/80 text-center"
                  >
                    <div className="text-[11px] text-muted">{metric.label}</div>
                    <div className="font-editorial text-2xl font-bold text-olive mt-0.5">
                      {metric.value}
                    </div>
                    <div className="text-[10px] text-gold font-medium mt-0.5">
                      {metric.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Process Narrative */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  Bahçeden Sofraya Şeffaflık
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-anthracite mt-2 leading-tight">
                  Her Damlasında İzlenebilir Doğal Üretim
                </h2>
                <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed">
                  Endüstriyel harmanlama veya yüksek ısılı rafinasyon yapmıyoruz.
                  Sadece kendi aile bahçelerimizden hasat edilen zeytinleri aynı gün
                  işleyip iklimlendirilmiş krom tanklarda saklıyoruz.
                </p>
              </div>

              <ol className="space-y-4">
                {[
                  {
                    step: "01",
                    title: "Sabah Serinliğinde Elle Hasat",
                    desc: "Zeytinler zedelenmeden, yere düşen meyveler ayrıştırılarak delikli kasalarda toplanır.",
                  },
                  {
                    step: "02",
                    title: "4 Saat İçinde 22°C Soğuk Sıkım",
                    desc: "Oksidasyonu önlemek için hasat günü iki fazlı kontinü sistemde düşük ısıda sıkılır.",
                  },
                  {
                    step: "03",
                    title: "Azot Korumalı Tanklardan Siparişe Özel Dolum",
                    desc: "Zeytinyağımız oksijen ve ışıktan uzak tanklarda dinlenir, siparişinizle birlikte taze doldurulur.",
                  },
                ].map((item) => (
                  <li
                    key={item.step}
                    className="flex gap-4 p-4 rounded-2xl bg-ivory border border-stone-border/80"
                  >
                    <span className="font-editorial text-2xl font-bold text-gold leading-none pt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="font-sans text-sm sm:text-base font-bold text-anthracite">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* VERIFIED REVIEWS HIGHLIGHT */}
      <section id="yorumlar" className="scroll-mt-24 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Gerçek Sofralardan Deneyimler
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1.5">
                Doğrulanmış Müşteri Yorumları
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

      {/* QUICK CARGO TRACKING BANNER */}
      <QuickTrackBanner />
    </div>
  );
}
