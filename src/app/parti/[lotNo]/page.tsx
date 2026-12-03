import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  QrCode,
  MapPin,
  Calendar,
  ThermometerSnowflake,
  Clock,
  ShieldCheck,
  FileDown,
  CheckCircle2,
  Droplets,
  Award,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import {
  generateLotQrSvg,
  getHarvestLotByCode,
} from "@/lib/harvestLots";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ lotNo: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lotNo } = await params;
  const lot = await getHarvestLotByCode(lotNo);
  if (!lot) {
    return { title: "Parti Bulunamadı | ATA Kuzey Ege" };
  }
  return {
    title: `Parti ${lot.lotNo} — ${lot.productName} | Hasat & Lab Raporu`,
    description: `${lot.groveName} (${lot.groveRegion}) hasat günü ${lot.harvestDate}, ${lot.extractionTempC}°C soğuk sıkım, %${lot.acidityPercent} asitlik ve ISO/IEC 17025 analiz raporu.`,
  };
}

export default async function HarvestLotDetailPage({ params }: PageProps) {
  const { lotNo } = await params;
  const lot = await getHarvestLotByCode(lotNo);

  if (!lot) {
    notFound();
  }

  const qrSvg = await generateLotQrSvg(lot.lotNo);
  const mapDelta = 0.08;
  const osmBbox = `${lot.longitude - mapDelta},${lot.latitude - mapDelta},${lot.longitude + mapDelta},${lot.latitude + mapDelta}`;

  const labRows = [
    {
      param: "Serbest Yağ Asitliği (% Oleik Asit)",
      value: `%${lot.acidityPercent.toFixed(2)}`,
      limit: "≤ %0.80 (Natürel Sızma)",
      pass: lot.acidityPercent <= 0.8,
    },
    {
      param: "Peroksit Sayısı (meq O₂/kg)",
      value: `${lot.peroxideMeq.toFixed(1)} meq`,
      limit: "≤ 20.0 meq O₂/kg",
      pass: lot.peroxideMeq <= 20,
    },
    {
      param: "Toplam Polifenol (Doğal Antioksidan)",
      value: `${lot.polyphenolMgKg} mg/kg`,
      limit: "≥ 250 mg/kg (Yüksek Sağlık Beyanı)",
      pass: lot.polyphenolMgKg >= 250,
    },
    {
      param: "UV Özgül Soğurma (K232)",
      value: lot.k232.toFixed(2),
      limit: "≤ 2.50",
      pass: lot.k232 <= 2.5,
    },
    {
      param: "UV Özgül Soğurma (K270)",
      value: lot.k270.toFixed(2),
      limit: "≤ 0.22",
      pass: lot.k270 <= 0.22,
    },
    {
      param: "Delta K (ΔK)",
      value: lot.deltaK.toFixed(3),
      limit: "≤ 0.010",
      pass: lot.deltaK <= 0.01,
    },
  ];

  const tempPercent = Math.min(100, Math.round((lot.extractionTempC / 27) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/parti"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted hover:text-olive"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tüm 2026 Hasat Partileri</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/lots/${encodeURIComponent(lot.lotNo)}/pdf`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark shadow-sm"
          >
            <FileDown className="w-4 h-4 text-gold-light" />
            <span>PDF Laboratuvar Raporunu İndir</span>
          </a>
          <Link
            href={`/urun/${lot.productSlug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bu Ürünü İncele</span>
          </Link>
        </div>
      </div>

      {/* Hero Dossier Header + Scannable QR */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-9 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive text-ivory text-xs font-bold tracking-wider">
              <QrCode className="w-3.5 h-3.5 text-gold-light" />
              LOT: {lot.lotNo}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Akredite Lab Onaylı • {lot.labCertNo}
            </span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-anthracite leading-tight">
            {lot.productName}
          </h1>

          <p className="text-sm text-muted leading-relaxed max-w-3xl">
            {lot.tastingNotes}
          </p>

          {/* Key 4 Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-ivory border border-stone-border/70">
              <div className="text-[11px] text-muted flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-gold" />
                Hasat Günü
              </div>
              <div className="text-xs sm:text-sm font-bold text-anthracite mt-1">
                {lot.harvestDate}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-ivory border border-stone-border/70">
              <div className="text-[11px] text-muted flex items-center gap-1">
                <ThermometerSnowflake className="w-3.5 h-3.5 text-gold" />
                Sıkım Sıcaklığı
              </div>
              <div className="text-base sm:text-lg font-bold text-olive mt-0.5">
                {lot.extractionTempC}°C
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-ivory border border-stone-border/70">
              <div className="text-[11px] text-muted flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-gold" />
                Serbest Asitlik
              </div>
              <div className="text-base sm:text-lg font-bold text-olive mt-0.5">
                %{lot.acidityPercent.toFixed(2)}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-ivory border border-stone-border/70">
              <div className="text-[11px] text-muted flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-gold" />
                Hasat → Sıkım
              </div>
              <div className="text-base sm:text-lg font-bold text-olive mt-0.5">
                {lot.harvestToPressHours} Saat
              </div>
            </div>
          </div>
        </div>

        {/* Scannable QR Card */}
        <div className="lg:col-span-3 flex flex-col items-center justify-center p-4 rounded-2xl bg-ivory border border-stone-border/80 text-center space-y-2">
          <div
            className="w-36 h-36 bg-white p-2 rounded-xl border border-stone-border shadow-xs [&>svg]:w-full [&>svg]:h-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="text-[11px] font-bold text-olive tracking-wider">
            {lot.lotNo}
          </div>
          <p className="text-[10px] text-muted">
            Şişe arka etiketindeki QR kod bu sayfaya doğrudan bağlanır.
          </p>
        </div>
      </section>

      {/* Grove Location + Extraction Cold-Press Proof */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ayvalık / Kazdağları Bahçe Konumu */}
        <section className="lg:col-span-6 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-olive" />
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Bahçe Konumu & Menşei
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-ivory border border-stone-border/60">
              <span className="text-muted block">Bahçe / Parsel</span>
              <strong className="text-anthracite">{lot.groveName}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-ivory border border-stone-border/60">
              <span className="text-muted block">Bölge</span>
              <strong className="text-anthracite">{lot.groveRegion}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-ivory border border-stone-border/60">
              <span className="text-muted block">Zeytin Çeşidi</span>
              <strong className="text-anthracite">{lot.oliveVariety}</strong>
            </div>
            <div className="p-3 rounded-2xl bg-ivory border border-stone-border/60">
              <span className="text-muted block">GPS Koordinatları</span>
              <strong className="text-olive">
                {lot.latitude.toFixed(4)}°K, {lot.longitude.toFixed(4)}°D
              </strong>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-stone-border h-56 bg-cream">
            <iframe
              title={`${lot.groveName} Haritası`}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${osmBbox}&layer=mapnik&marker=${lot.latitude},${lot.longitude}`}
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </section>

        {/* Cold-Press & Tank Timeline */}
        <section className="lg:col-span-6 bg-white rounded-3xl p-6 border border-stone-border/80 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gold" />
            <h2 className="font-editorial text-2xl font-semibold text-anthracite">
              Soğuk Sıkım & Üretim Günlüğü
            </h2>
          </div>

          {/* Cold-Press Temperature Gauge */}
          <div className="p-4 rounded-2xl bg-sage-soft/60 border border-olive/20 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-olive">
                Gerçek Soğuk Sıkım Doğrulaması
              </span>
              <span className="font-bold text-anthracite">
                {lot.extractionTempC}°C / 27°C Yasal Sınır
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-white overflow-hidden border border-olive/15">
              <div
                className="h-full bg-olive rounded-full"
                style={{ width: `${tempPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-anthracite/80">
              Malaksasyon hamur sıcaklığı {lot.extractionTempC}°C&apos;de sabit tutularak{" "}
              <strong>{lot.polyphenolMgKg} mg/kg</strong> polifenol ve taze meyve
              aromaları eksiksiz korundu.
            </p>
          </div>

          <ol className="space-y-3 text-xs sm:text-sm">
            {[
              {
                step: "1. Hasat",
                time: lot.harvestDate,
                desc: `${lot.groveName} bahçesinden sabah serinliğinde delikli kasalara elle toplandı.`,
              },
              {
                step: "2. Sıkım / İşleme",
                time: lot.pressDate,
                desc: `Hasattan yalnızca ${lot.harvestToPressHours} saat sonra ${lot.extractionTempC}°C sıcaklıkta işlendi.`,
              },
              {
                step: "3. Dinlendirme",
                time: lot.tankCode,
                desc: "Oksijen ve ışıktan tamamen izole, azot gazı korumalı paslanmaz krom tanklarda muhafaza edildi.",
              },
              {
                step: "4. Şişeleme",
                time: lot.bottlingDate,
                desc: `Toplam ${lot.bottleCount} adet numaralı UV korumalı ambalajda dolumu tamamlandı.`,
              },
            ].map((item) => (
              <li
                key={item.step}
                className="flex gap-3 p-3.5 rounded-2xl bg-ivory border border-stone-border/60"
              >
                <CheckCircle2 className="w-4 h-4 text-olive shrink-0 mt-0.5" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-anthracite">{item.step}</strong>
                    <span className="text-[11px] font-semibold text-gold">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-0.5">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Accredited Laboratory Analysis Certificate Table */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-border/70">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              <Award className="w-4 h-4" />
              Akredite Laboratuvar Analiz Sertifikası
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite mt-1">
              {lot.labName}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Rapor No: <strong>{lot.labCertNo}</strong> • Türk Gıda Kodeksi
              Zeytinyağı Tebliği (2017/26) uyumluluk testleri
            </p>
          </div>
          <a
            href={`/api/lots/${encodeURIComponent(lot.lotNo)}/pdf`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark"
          >
            <FileDown className="w-4 h-4 text-gold-light" />
            <span>Resmi PDF Raporu İndir</span>
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-border text-[11px] uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Analiz Parametresi</th>
                <th className="py-3 pr-4">Parti Sonucu</th>
                <th className="py-3 pr-4">Kodeks Sınırı</th>
                <th className="py-3 text-right">Uygunluk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/60">
              {labRows.map((row) => (
                <tr key={row.param} className="hover:bg-ivory/70">
                  <td className="py-3.5 pr-4 font-semibold text-anthracite">
                    {row.param}
                  </td>
                  <td className="py-3.5 pr-4 font-bold text-olive text-base">
                    {row.value}
                  </td>
                  <td className="py-3.5 pr-4 text-muted">{row.limit}</td>
                  <td className="py-3.5 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {row.pass ? "Uygun" : "İnceleme"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
