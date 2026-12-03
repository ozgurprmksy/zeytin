import React from "react";
import Link from "next/link";
import {
  QrCode,
  MapPin,
  ThermometerSnowflake,
  FileDown,
  ArrowRight,
  ShieldCheck,
  Award,
} from "lucide-react";
import { getAllHarvestLots } from "@/lib/harvestLots";
import { LotSearchForm } from "@/components/LotSearchForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "QR Kodlu Parti & Hasat İzlenebilirliği | ATA Kuzey Ege",
  description:
    "Şişe üzerindeki parti numarası ile hasat günü, Manisa Akhisar bahçe konumu, soğuk sıkım sıcaklığı ve PDF laboratuvar analiz raporunu sorgulayın.",
};

export default async function HarvestLotsDirectoryPage() {
  const lots = await getAllHarvestLots();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="bg-gradient-to-br from-olive via-[#283627] to-[#1e271d] text-ivory rounded-3xl p-7 sm:p-10 shadow-md relative overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-gold-light text-xs font-semibold">
            <QrCode className="w-3.5 h-3.5" />
            Dalından Sofraya %100 İzlenebilirlik
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-tight">
            QR Kodlu Parti & Hasat Sorgulama
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
            ATA şişe veya tenekenizin arka etiketindeki parti numarasını (ör.{" "}
            <strong className="text-gold-light">ATA-2026-E01</strong>) girerek
            hasat gününü, Manisa Akhisar bahçe konumunu, sıkım sıcaklığını ve akredite
            PDF laboratuvar analiz raporunu anında görüntüleyin.
          </p>

          <LotSearchForm />
        </div>
      </div>

      {/* All 2026 Active Harvest Lots */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              2026 Sezonu Aktif Partileri
            </span>
            <h2 className="font-editorial text-3xl font-semibold text-anthracite mt-1">
              Kayıtlı Hasat Lotları ({lots.length})
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-olive">
            <ShieldCheck className="w-4 h-4 text-gold" />
            ISO/IEC 17025 Akredite Analizli
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {lots.map((lot) => (
            <article
              key={lot.lotNo}
              className="bg-white rounded-3xl p-5 border border-stone-border/80 flex flex-col justify-between gap-4 hover:border-olive/45 transition-all shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-olive text-ivory text-xs font-bold tracking-wider">
                    {lot.lotNo}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-gold">
                    <Award className="w-3.5 h-3.5" />%{lot.acidityPercent.toFixed(2)} Asit
                  </span>
                </div>

                <h3 className="font-editorial text-2xl font-semibold text-anthracite leading-snug">
                  {lot.productName}
                </h3>

                <div className="space-y-1.5 text-xs text-muted">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-olive shrink-0" />
                    <span className="text-anthracite/85">{lot.groveName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ThermometerSnowflake className="w-3.5 h-3.5 text-olive shrink-0" />
                    <span>
                      Sıkım: <strong className="text-anthracite">{lot.extractionTempC}°C</strong> • Polifenol:{" "}
                      <strong className="text-anthracite">{lot.polyphenolMgKg} mg/kg</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-border/60 flex items-center justify-between gap-2">
                <Link
                  href={`/parti/${lot.lotNo}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sage-soft text-olive text-xs font-semibold hover:bg-olive hover:text-ivory transition-colors"
                >
                  <span>Parti Karnesini Aç</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={`/api/lots/${lot.lotNo}/pdf`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-olive"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>PDF Rapor</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
