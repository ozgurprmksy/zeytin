# OLEA Kuzey Ege — Doğal Zeytin & Zeytinyağı E-Ticaret Platformu

Vercel üzerinde yayınlanmaya hazır, **Next.js (App Router) + TypeScript + Tailwind CSS** ile geliştirilmiş modern, mobil öncelikli (mobile-first) doğal zeytin ve zeytinyağı e-ticaret web uygulaması.

## Öne Çıkan Özellikler

- **Tasarım Dili:** Zeytin yeşili (`#2E3D2D`), sıcak kırık beyaz/krem (`#FAF8F3` / `#F2EDE2`), altın sarısı (`#B88A3B`) vurgular ve yüksek kontrastlı antrasit tipografi (`Cormorant Garamond` + `Plus Jakarta Sans`).
- **Ana Sayfa & Ürün Vitrini (`/`):**
  - Özel üretilmiş yüksek çözünürlüklü editorial hero alanı ve 2026 hasat metrikleri
  - Kategoriye göre anlık filtreleme (`Erken Hasat`, `Soğuk Sıkım`, `Siyah Zeytin`, `Yeşil Zeytin`, `Hediye Setleri`), arama ve sıralama
  - Kart üzerinden doğrudan ambalaj/boyut (`500 ml`, `1 L`, `5 L Teneke`) seçip sepete ekleme
  - Hasat & üretim hikayesi ve laboratuvar analiz özeti
- **Gelişmiş Ürün Detay Sayfası (`/urun/[slug]`):**
  - Yakınlaştırılabilir (zoom) + tam ekran lightbox destekli çoklu ürün galerisi
  - Yapılandırılmış teknik bilgi kartları (hasat yılı, asit oranı, sıkım tekniği, yöre/menşei, polifenol değeri) ve sekmeli tadım/kullanım/kargo bilgileri
  - Doğrulanmış satın alma rozetli yıldızlı puanlama, fotoğraflı müşteri yorumları, filtreleme (`Tümü`, `Fotoğraflı`, `5 Yıldız`, `4 Yıldız`) ve yeni yorum ekleme formu
- **Yan Sepet (Drawer Cart) & Üyeliksiz Hızlı Ödeme (`/odeme`):**
  - Sayfadan ayrılmadan açılan yan sepet, ücretsiz kargo ilerleme çubuğu ve indirim kodu (`EGE10` ile %10 indirim)
  - Üyeliksiz (Misafir) alışveriş akışı, tek tıkla dijital cüzdanlar (`Apple Pay`, `Google Pay`, `BKM Express`), 3D Secure kredi kartı ve kapıda ödeme seçenekleri
- **Güvenli Kargo Takip Sistemi (`/kargo-takip` & `/api/track`):**
  - Sipariş numarası, telefon veya e-posta ile anlık sorgulama
  - 4 aşamalı görsel takip çubuğu (`Sipariş Alındı → Hazırlanıyor → Kargoya Verildi → Teslim Edildi`), KVKK uyumlu maskelenmiş adres görünümü ve hareket geçmişi
  - Ödeme ekranında oluşturulan yeni siparişler anında takip edilebilir.

## Demo Verileri

- **İndirim Kodu:** `EGE10` (%10 hasat indirimi)
- **Demo Sipariş Kodları:**
  - `OLEA-2026-8412` (Kargoya Verildi)
  - `OLEA-2026-7930` (Hazırlanıyor)
  - `OLEA-2026-6105` (Teslim Edildi)

## Yerel Çalıştırma

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

## Vercel'e Yayınlama (Deploy)

1. Projeyi GitHub / GitLab / Bitbucket deponuza yükleyin.
2. [Vercel](https://vercel.com) panelinden **Add New Project** ile depoyu seçin.
3. Framework otomatik olarak **Next.js** algılanır; ek ortam değişkeni gerekmeden doğrudan **Deploy** edin.
