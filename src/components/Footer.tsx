import React from "react";
import Link from "next/link";
import { Leaf, ShieldCheck, Lock, Truck, MapPin, Phone, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-olive text-ivory/90 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-ivory/15">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-ivory/15 text-gold-light flex items-center justify-center border border-gold/40">
                <Leaf className="w-6 h-6" />
              </div>
              <div className="leading-none">
                <span className="font-editorial text-4xl font-bold tracking-[0.16em] text-ivory block leading-[0.95]">
                  ATA
                </span>
                <span className="text-[11px] uppercase tracking-[0.22em] text-gold-light block mt-1 font-semibold">
                  Manisa • Akhisar
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-ivory/75">
              Manisa Akhisar&apos;daki kendi bahçelerimizden tek kaynak, soğuk sıkım
              natürel sızma zeytinyağı ve kostiksiz doğal Ege zeytinleri.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-ivory/10 border border-ivory/15">
                <Lock className="w-3 h-3 text-gold" />
                256-Bit SSL
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-ivory/10 border border-ivory/15">
                <ShieldCheck className="w-3 h-3 text-gold" />
                3D Secure
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-ivory/10 border border-ivory/15">
                <Truck className="w-3 h-3 text-gold" />
                Sigortalı Kargo
              </span>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ivory mb-4">
              Mağaza
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li>
                <Link href="/urunler" className="hover:text-gold-light transition-colors">
                  2026 Erken Hasat Zeytinyağı
                </Link>
              </li>
              <li>
                <Link href="/urunler" className="hover:text-gold-light transition-colors">
                  Soğuk Sıkım Natürel Sızma
                </Link>
              </li>
              <li>
                <Link href="/urunler" className="hover:text-gold-light transition-colors">
                  Doğal Fermente Siyah Zeytin
                </Link>
              </li>
              <li>
                <Link href="/urunler" className="hover:text-gold-light transition-colors">
                  Taş Kırma Yeşil Zeytin
                </Link>
              </li>
              <li>
                <Link href="/urunler" className="hover:text-gold-light transition-colors">
                  Gurme Hediye Kutuları
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ivory mb-4">
              Müşteri Hizmetleri
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li>
                <Link href="/giris" className="hover:text-gold-light transition-colors">
                  Üye Girişi / Kayıt Ol
                </Link>
              </li>
              <li>
                <Link href="/hesabim" prefetch={false} className="hover:text-gold-light transition-colors">
                  Hesabım & Siparişlerim
                </Link>
              </li>
              <li>
                <Link href="/kargo-takip" prefetch={false} className="hover:text-gold-light transition-colors">
                  Anlık Kargo Takip
                </Link>
              </li>
              <li>
                <Link href="/tadik-danismani" prefetch={false} className="hover:text-gold-light transition-colors">
                  Hasat & Kalite Danışmanı
                </Link>
              </li>
              <li>
                <Link href="/odeme" prefetch={false} className="hover:text-gold-light transition-colors">
                  Güvenli Hızlı Ödeme
                </Link>
              </li>
              <li>
                <Link href="/parti" className="hover:text-gold-light transition-colors">
                  2026 Hasat & Analiz Raporu
                </Link>
              </li>
              <li>
                <span className="text-ivory/65">Kırılmaya Karşı %100 Telafi Garantisi</span>
              </li>
              <li>
                <span className="text-ivory/65">14 Gün Koşulsuz İade Hakkı</span>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ivory mb-4">
              Üretim & İletişim
            </h3>
            <ul className="space-y-3 text-sm text-ivory/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Akhisar Organize Tarım & Zeytincilik Bölgesi No:18, Akhisar / Manisa</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <span>0850 302 19 84 (Hafta içi 09:00–18:00)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <span>merhaba@atakuzeyege.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/60">
          <p>© 2026 ATA Kuzey Ege Doğal Gıda Ltd. Şti. Tüm hakları saklıdır.</p>
          <div className="flex items-center gap-4">
            <span>Visa</span>
            <span>Mastercard</span>
            <span>Troy</span>
            <span>Kapıda Ödeme</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
