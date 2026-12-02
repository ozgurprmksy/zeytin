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
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-ivory/10 text-gold-light flex items-center justify-center border border-ivory/20">
                <Leaf className="w-5 h-5" />
              </div>
              <div className="leading-none">
                <span className="font-editorial text-2xl font-semibold tracking-[0.14em] text-ivory block">
                  OLEA
                </span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-ivory/65 block mt-0.5">
                  Kuzey Ege • Ayvalık
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-ivory/75">
              Kazdağları eteklerindeki kendi bahçelerimizden tek kaynak, soğuk sıkım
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
                <Link href="/#urunler" className="hover:text-gold-light transition-colors">
                  2026 Erken Hasat Zeytinyağı
                </Link>
              </li>
              <li>
                <Link href="/#urunler" className="hover:text-gold-light transition-colors">
                  Soğuk Sıkım Natürel Sızma
                </Link>
              </li>
              <li>
                <Link href="/#urunler" className="hover:text-gold-light transition-colors">
                  Doğal Fermente Siyah Zeytin
                </Link>
              </li>
              <li>
                <Link href="/#urunler" className="hover:text-gold-light transition-colors">
                  Taş Kırma Yeşil Zeytin
                </Link>
              </li>
              <li>
                <Link href="/#urunler" className="hover:text-gold-light transition-colors">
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
                <Link href="/hesabim" className="hover:text-gold-light transition-colors">
                  Hesabım & Siparişlerim
                </Link>
              </li>
              <li>
                <Link href="/kargo-takip" className="hover:text-gold-light transition-colors">
                  Anlık Kargo Takip
                </Link>
              </li>
              <li>
                <Link href="/tadik-danismani" className="hover:text-gold-light transition-colors">
                  Hasat & Kalite Danışmanı
                </Link>
              </li>
              <li>
                <Link href="/odeme" className="hover:text-gold-light transition-colors">
                  Güvenli Hızlı Ödeme
                </Link>
              </li>
              <li>
                <Link href="/#hasat-hikayesi" className="hover:text-gold-light transition-colors">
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
                <span>Küçükköy Bahçeler Mevkii No:18, Ayvalık / Balıkesir</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <span>0850 302 19 84 (Hafta içi 09:00–18:00)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <span>merhaba@oleakuzeyege.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/60">
          <p>© 2026 OLEA Kuzey Ege Doğal Gıda Ltd. Şti. Tüm hakları saklıdır.</p>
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
