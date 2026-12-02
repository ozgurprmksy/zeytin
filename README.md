# ATA Kuzey Ege — Doğal Zeytin & Zeytinyağı E-Ticaret ve Okuryazarlık Platformu

Canlı adres: **https://kurszeytin.vercel.app**

**Next.js (App Router) + TypeScript + Tailwind CSS + PostgreSQL** ile geliştirilmiş; Kuzey Ege doğal zeytin ve zeytinyağı ticaretini, tüketici **zeytinyağı okuryazarlığı** ve güvenli üye/kota yönetimiyle birleştiren full-stack web uygulamasıdır.

---

## Hedeflenen Problem ve Öğrenme Çıktısı (Eğitsel Değer)

### Hangi Problemi Çözüyor?
Türkiye'de zeytin ve zeytinyağı tüketicilerinin karşılaştığı en büyük sorun **etiket okuryazarlığı eksikliği ve gıda güveni problemidir**. Tüketiciler çoğu zaman:
- *Serbest yağ asitliğinin (%0.2–%0.8)* ne anlama geldiğini,
- *Soğuk sıkım (≤27°C)* ile yüksek ısılı endüstriyel sıkım arasındaki *polifenol / antioksidan* farkını,
- *Kostiksiz doğal fermantasyon* zeytin ile kimyasal hızlandırıcılı ürün arasındaki farkı,
- Hangi yağın çiğ kahvaltı, hangisinin zeytinyağlı yemek için daha uygun olduğunu ve nasıl saklanması gerektiğini bilmekte zorlanır.

### Hedeflenen Öğrenme Çıktısı
Bu platformu kullanan bir ziyaretçi veya öğrenci/tüketici:
1. Ürün kartlarındaki **laboratuvar analiz metriklerini** (oleik asit, peroksit, polifenol, hasat yılı, sıkım sıcaklığı) okuyarak gerçek natürel sızma zeytinyağını ayırt etmeyi öğrenir.
2. **Hasat & Kalite Danışmanı (`/tadik-danismani`)** aracılığıyla kendi kullanım amacına (kahvaltı, yemek, polifenol desteği, sofralık zeytin) göre bilimsel gerekçeli öneriler ve saklama/etiket okuma bilgisi edinir.
3. Uçtan uca güvenli e-ticaret, kimlik doğrulama, yetkilendirme ve kullanıcı bazlı kota takibi deneyimini canlı olarak gözlemler.

---

## Temel Özellikler

### 1. Tasarım Dili ve Duyarlı Arayüz
- **Marka Kimliği:** Zeytin yeşili (`#2E3D2D`), sıcak kırık beyaz/krem (`#FAF8F3` / `#F2EDE2`), altın sarısı (`#B88A3B`) vurgular, okunaklı antrasit tipografi (**Cormorant Garamond** + **Plus Jakarta Sans**) ve marka için özel üretilmiş 6 adet ürün/editorial fotoğrafı.
- **Mobile-First Tasarım:** Masaüstü, tablet ve telefonlarda dokunmatik kullanıma uygun menü, yatay kaydırmalı kategori çipleri, yan sepet (drawer cart) ve yakınlaştırılabilir ürün galerisi.

### 2. Mağaza, Ürün Detay ve Sepet
- **Ana Sayfa (`/`):** Editorial Hero, kategori filtreleme (`Erken Hasat`, `Soğuk Sıkım`, `Siyah Zeytin`, `Yeşil Zeytin`, `Hediye Setleri`), arama, sıralama, hasat hikayesi ve laboratuvar analiz özeti.
- **Gelişmiş Ürün Detay (`/urun/[slug]`):** Yakınlaştırılabilir (zoom) + tam ekran lightbox çoklu galeri, `500 ml / 1 L / 5 L Teneke` ambalaj seçimi, teknik analiz tablosu, doğrulanmış satın alma rozetli ve fotoğraflı müşteri yorumları + filtreleme.
- **Yan Sepet (Drawer Cart):** Sayfadan ayrılmadan miktar güncelleme, ücretsiz kargo barı (`1.250 TL`) ve indirim kodu (`EGE10` ile %10 indirim).

### 3. Kullanıcı Yönetimi, Yetkilendirme ve Güvenlik
- **Kayıt Olma & Giriş Yapma (`/giris` & Modal):** `POST /api/auth/register` ve `POST /api/auth/login` üzerinden PostgreSQL `users` tablosuna kayıt ve doğrulama. Yeni kullanıcı kayıt olduğu anda otomatik olarak kendi kişisel yönetim sayfasına (`/panel/[id]`) yönlendirilir. Şifreler Node.js `crypto.scryptSync` + rastgele salt ile hash'lenir ve `timingSafeEqual` ile doğrulanır.
- **Kişisel Kullanıcı Yönetim Sayfası (`/panel/[id]`):** Her kullanıcı yalnızca kendi ID'sine ait sayfaya erişebilir (`403 Forbidden` koruması). Profil düzenleme, günlük kota takibi, kişisel siparişler ve **Hasat & Kalite Danışmanı Chatbotu** bu sayfada yer alır.
- **Yönetici Paneli (`/yonetim`):** Yalnızca `role = 'admin'` yetkisine sahip yöneticiye açıktır. **Stok Takibi**, **Güncellenmesi Gereken Kritik Stoklar**, **E-Arşiv Fatura Yönetimi & Yazdırılabilir Önizleme**, **Sipariş Listesi & Canlı Kargo Aşaması**, **Kullanıcı Listesi & Kota Sıfırlama**, **Adres Listesi**, **Aylık Raporlama (Grafik + CSV İndirme)** ve **En Çok Satan Ürünler** bölümlerinin tamamını PostgreSQL üzerinden canlı yönetir.
- **Orijinal Zeytinyağı Bilgilendirme Chatbotu (`POST /api/chat`):** Hem her kullanıcının kendi sayfasındaki **Hasat & Kalite Danışmanı** bölümünde hem `/tadik-danismani` sayfasında yer alır; sohbet geçmişi PostgreSQL `chat_messages` tablosunda kullanıcıya özel saklanır.
- **Yetkilendirme (`src/middleware.ts` + API `401`/`403`):** Temel uygulama işlevleri (`/panel/[id]`, `/yonetim`, `/odeme`, `/hesabim`, `/kargo-takip`, `/tadik-danismani` ve `/api/*`) yalnızca yetkili oturumlara açıktır.
- **Anahtar Güvenliği:** Kodda ve Git geçmişinde hiçbir veritabanı şifresi veya API anahtarı bulunmaz; tüm bağlantılar `.env.local` ve Vercel Secret Environment Variables üzerinden sunucu katmanında çalışır.

### 4. Kullanıcı Başı Günlük Kullanım Kotası ve Limit Takibi
- **PostgreSQL `usage_logs` Tablosu (`src/lib/quota.ts`):** Her kullanıcı için **günlük 5 işlem/analiz hakkı** tanımlıdır (Hasat & Kalite Danışmanı analizi, sipariş oluşturma ve manuel kargo sorgusu).
- **Limit Aşımı Bilgilendirmesi:** Günlük hak dolduğunda sunucu `HTTP 429 Too Many Requests` döner ve arayüzde kotanın ne zaman yenileneceği açıkça bildirilir.
- **Kullanıcı Panelinde Limit Takibi (`/hesabim`):** Kullanıcılar **Günlük Kullanım Kotam** kartından kalan haklarını (`X / 5`), ilerleme çubuğunu, yenilenme zamanını ve bugünkü kullanım hareketlerini canlı olarak izleyebilir.

---

## Veritabanı Şeması (PostgreSQL)

Uygulama Vercel üzerinden bağlı PostgreSQL veritabanında (`DATABASE_URL_POOLED`) aşağıdaki tabloları otomatik olarak oluşturur ve yönetir (`src/lib/db.ts`):

| Tablo | Amaç |
| :--- | :--- |
| `users` | Kayıtlı kullanıcılar (`id`, `full_name`, `email`, `phone`, `password_hash`, `created_at`) |
| `sessions` | Güvenli oturum anahtarları (`token`, `user_id`, `expires_at`, `created_at`) |
| `orders` | Kullanıcı siparişleri, kalemler (`JSONB`) ve 4 aşamalı kargo hareketleri (`JSONB`) |
| `usage_logs` | Kullanıcı başına zaman damgalı günlük kota kayıtları (`user_id`, `action_type`, `action_label`, `created_at`) |
| `chat_messages` | Her kullanıcının kişisel Hasat & Kalite Danışmanı chatbot sohbet geçmişi (`user_id`, `sender`, `content`, `topic`) |
| `inventory` | Varyant bazlı stok takibi, kritik stok eşiği ve satış adedi (`variant_id`, `stock`, `min_threshold`, `sold_count`) |
| `invoices` | %1 temel gıda KDV'li otomatik E-Arşiv fatura kayıtları (`invoice_number`, `order_number`, `subtotal`, `tax_amount`, `status`) |
| `addresses` | Müşteri teslimat ve fatura adres rehberi (`customer_name`, `city`, `district`, `full_address`) |

---

## Yerel Kurulum ve Çalıştırma

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
2. Proje kökünde `.env.local` dosyası oluşturup PostgreSQL ve Gemini API bağlantı bilgilerinizi ekleyin (örnek şablon için `.env.example` dosyasına bakın):
   ```env
   DATABASE_URL="postgres://..."
   DATABASE_URL_POOLED="postgres://..."
   GEMINI_API_KEY="AIza..."
   GEMINI_MODEL="gemini-3.5-flash-lite"
   ```
   *(Güvenlik gereği `GEMINI_API_KEY` yalnızca sunucu tarafındaki `/api/chat` rotasından okunur; tarayıcıya asla sızdırılmaz. Anahtar tanımlı değilse chatbot otomatik olarak yerleşik zeytinyağı bilgi bankasına düşer.)*
3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
4. Tarayıcıda `http://localhost:3000` adresini açın.

## Test Verileri
- **İndirim Kodu:** `EGE10` (%10 hasat indirimi)
- **Demo Kargo Takip Kodları (giriş yaptıktan sonra `/kargo-takip`):**
  - `ATA-2026-8412` (Kargoya Verildi)
  - `ATA-2026-7930` (Hazırlanıyor)
  - `ATA-2026-6105` (Teslim Edildi)
