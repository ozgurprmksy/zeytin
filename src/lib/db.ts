import crypto from "crypto";
import { Pool } from "pg";
import { DEMO_ORDERS } from "@/data/orders";
import { PRODUCTS } from "@/data/products";
import {
  calculateBusLogistics,
  DEFAULT_PREP_MINUTES,
  formatMinutesTr,
  formatTrDateTime,
  ORIGIN_NAME,
} from "@/lib/logistics";
import { OrderRecord, ShipmentStage } from "@/types/store";

const globalForDb = globalThis as unknown as {
  ataPgPool?: Pool;
  ataSchemaReady?: Promise<void>;
};

function getConnectionString(): string {
  const url =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL;

  if (!url) {
    throw new Error(
      "Veritabanı bağlantı bilgisi (DATABASE_URL) tanımlanmamış."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalForDb.ataPgPool) {
    globalForDb.ataPgPool = new Pool({
      connectionString: getConnectionString(),
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.ataPgPool;
}

async function runSchemaInit(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user',
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
  `);

  await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
  `);

  // Auth tokens for email verification & password reset
  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_tokens (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('verify_email', 'reset_password')),
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_auth_tokens_user_type
    ON auth_tokens(user_id, type);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      order_number TEXT PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at_label TEXT NOT NULL,
      estimated_delivery TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address_masked TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      carrier TEXT NOT NULL,
      tracking_code TEXT NOT NULL,
      stage TEXT NOT NULL DEFAULT 'preparing',
      total_amount INTEGER NOT NULL,
      origin_city TEXT NOT NULL DEFAULT 'Akhisar / Manisa',
      distance_km INTEGER,
      prep_minutes INTEGER NOT NULL DEFAULT 180,
      bus_travel_minutes INTEGER,
      ship_at TIMESTAMPTZ,
      estimated_arrival_at TIMESTAMPTZ,
      early_shipped_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
      items JSONB NOT NULL,
      events JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS origin_city TEXT NOT NULL DEFAULT 'Akhisar / Manisa',
      ADD COLUMN IF NOT EXISTS distance_km INTEGER,
      ADD COLUMN IF NOT EXISTS prep_minutes INTEGER NOT NULL DEFAULT 180,
      ADD COLUMN IF NOT EXISTS bus_travel_minutes INTEGER,
      ADD COLUMN IF NOT EXISTS ship_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS estimated_arrival_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS early_shipped_by_admin BOOLEAN NOT NULL DEFAULT FALSE;
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(LOWER(email));
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS usage_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL,
      action_label TEXT NOT NULL,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_usage_logs_user_created
    ON usage_logs(user_id, created_at DESC);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender TEXT NOT NULL CHECK (sender IN ('user', 'assistant')),
      content TEXT NOT NULL,
      topic TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_chat_messages_user_created
    ON chat_messages(user_id, created_at ASC);
  `);

  // Inventory table (variant-level stock tracking & low-stock alerts)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inventory (
      variant_id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      variant_label TEXT NOT NULL,
      category_label TEXT NOT NULL,
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL,
      min_threshold INTEGER NOT NULL DEFAULT 15,
      sold_count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Customer addresses table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS addresses (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT 'Teslimat Adresi',
      city TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT 'Merkez',
      full_address TEXT NOT NULL,
      is_default BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_addresses_city ON addresses(city);
  `);

  // Invoices table (Turkish E-Arşiv / E-Fatura with %1 food VAT)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      invoice_number TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL REFERENCES orders(order_number) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      tax_no TEXT NOT NULL DEFAULT '11111111111',
      billing_address TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      tax_rate INTEGER NOT NULL DEFAULT 1,
      tax_amount INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'sent', 'cancelled')),
      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Dynamic Products table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      category_label TEXT NOT NULL,
      badge TEXT,
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      rating NUMERIC(3,2) NOT NULL DEFAULT 4.9,
      review_count INTEGER NOT NULL DEFAULT 0,
      short_description TEXT NOT NULL DEFAULT '',
      full_description TEXT NOT NULL DEFAULT '',
      specs JSONB NOT NULL DEFAULT '{}'::jsonb,
      tasting_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
      usage_suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
      images JSONB NOT NULL DEFAULT '[]'::jsonb,
      variants JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Customer Reviews table (with admin moderation)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Türkiye',
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      date_label TEXT NOT NULL,
      verified BOOLEAN NOT NULL DEFAULT FALSE,
      variant_label TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      helpful_count INTEGER NOT NULL DEFAULT 0,
      photos JSONB NOT NULL DEFAULT '[]'::jsonb,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_reviews_product_status
    ON reviews(product_id, status);
  `);

  // Notifications log (Resend email + Netgsm SMS)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'sms')),
      event_type TEXT NOT NULL,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'simulated',
      status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'simulated', 'failed')),
      error_message TEXT,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // User Favorites table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, product_id)
    );
  `);

  // Back-in-stock alerts table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS stock_alerts (
      id SERIAL PRIMARY KEY,
      product_id TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      variant_label TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      notified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_stock_alerts_variant_pending
    ON stock_alerts(variant_id) WHERE notified_at IS NULL;
  `);

  // Dynamic Coupons & Redemptions
  await pool.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      description TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'fixed')),
      discount_value INTEGER NOT NULL,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      max_uses INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      starts_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS coupon_redemptions (
      id SERIAL PRIMARY KEY,
      coupon_code TEXT NOT NULL REFERENCES coupons(code) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      order_number TEXT NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Harvest Lot QR Traceability table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS harvest_lots (
      lot_no TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      product_name TEXT NOT NULL,
      harvest_date TEXT NOT NULL,
      press_date TEXT NOT NULL,
      bottling_date TEXT NOT NULL,
      grove_name TEXT NOT NULL,
      grove_region TEXT NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      olive_variety TEXT NOT NULL,
      extraction_temp_c NUMERIC(4,1) NOT NULL,
      harvest_to_press_hours NUMERIC(4,1) NOT NULL,
      acidity_percent NUMERIC(4,2) NOT NULL,
      peroxide_meq NUMERIC(5,2) NOT NULL,
      polyphenol_mg_kg INTEGER NOT NULL,
      k232 NUMERIC(4,2) NOT NULL,
      k270 NUMERIC(4,2) NOT NULL,
      delta_k NUMERIC(5,3) NOT NULL,
      lab_name TEXT NOT NULL,
      lab_cert_no TEXT NOT NULL,
      tank_code TEXT NOT NULL,
      bottle_count INTEGER NOT NULL DEFAULT 600,
      tasting_notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Interactive Olive Oil Literacy Quiz Attempts
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL DEFAULT 5,
      badge_title TEXT NOT NULL,
      badge_level TEXT NOT NULL,
      coupon_code TEXT,
      discount_percent INTEGER NOT NULL DEFAULT 10,
      answers JSONB NOT NULL DEFAULT '[]'::jsonb,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user
    ON quiz_attempts(user_id, completed_at DESC);
  `);

  // Observability & Sentry Error Events log
  await pool.query(`
    CREATE TABLE IF NOT EXISTS error_events (
      id SERIAL PRIMARY KEY,
      source TEXT NOT NULL,
      message TEXT NOT NULL,
      stack TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      severity TEXT NOT NULL DEFAULT 'error',
      forwarded_to_sentry BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Seed default admin account idempotently
  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@atakuzeyege.com"
  ).toLowerCase();
  const existingAdmin = await pool.query(
    `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [adminEmail]
  );
  if (existingAdmin.rows.length === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || "AtaAdmin2026!";
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = crypto
      .scryptSync(adminPassword, salt, 64)
      .toString("hex");
    await pool.query(
      `
      INSERT INTO users (full_name, email, phone, role, email_verified, password_hash)
      VALUES ($1, $2, $3, 'admin', TRUE, $4)
      ON CONFLICT (email) DO NOTHING
      `,
      ["ATA Sistem Yöneticisi", adminEmail, "0850 302 19 84", `${salt}:${derivedKey}`]
    );
  } else {
    await pool.query(
      `UPDATE users SET email_verified = TRUE WHERE LOWER(email) = $1 AND email_verified = FALSE`,
      [adminEmail]
    );
  }

  // Seed dynamic products & approved demo reviews idempotently
  for (const product of PRODUCTS) {
    await pool.query(
      `
      INSERT INTO products (
        id, slug, name, subtitle, category, category_label, badge,
        featured, active, rating, review_count, short_description, full_description,
        specs, tasting_notes, usage_suggestions, images, variants
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, TRUE, $9, $10, $11, $12,
        $13::jsonb, $14::jsonb, $15::jsonb, $16::jsonb, $17::jsonb
      )
      ON CONFLICT (id) DO UPDATE
      SET
        slug = EXCLUDED.slug,
        subtitle = EXCLUDED.subtitle,
        short_description = EXCLUDED.short_description,
        full_description = EXCLUDED.full_description,
        specs = EXCLUDED.specs,
        images = EXCLUDED.images
      WHERE
        products.slug LIKE '%ayvalik%'
        OR products.subtitle ~* '(ayval|edremit|pelitk)'
        OR products.full_description ~* '(kazda|ayval|edremit|pelitk)'
        OR products.specs::text ~* '(ayval|edremit|pelitk|balıkesir)';
      `,
      [
        product.id,
        product.slug,
        product.name,
        product.subtitle,
        product.category,
        product.categoryLabel,
        product.badge ?? null,
        Boolean(product.featured),
        product.rating,
        product.reviewCount,
        product.shortDescription,
        product.fullDescription,
        JSON.stringify(product.specs),
        JSON.stringify(product.tastingNotes),
        JSON.stringify(product.usageSuggestions),
        JSON.stringify(product.images),
        JSON.stringify(product.variants),
      ]
    );

    for (const review of product.reviews) {
      await pool.query(
        `
        INSERT INTO reviews (
          id, product_id, user_id, author, city, rating, date_label,
          verified, variant_label, title, comment, helpful_count, photos, status
        )
        VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, 'approved')
        ON CONFLICT (id) DO NOTHING;
        `,
        [
          review.id,
          product.id,
          review.author,
          review.city,
          review.rating,
          review.date,
          Boolean(review.verified),
          review.variantLabel,
          review.title,
          review.comment,
          review.helpfulCount,
          JSON.stringify(review.photos ?? []),
        ]
      );
    }
  }

  // Seed initial campaign coupons idempotently
  const seedCoupons = [
    {
      code: "EGE10",
      description: "2026 Kuzey Ege Hasat İndirimi (%10)",
      discountType: "percent",
      discountValue: 10,
      minOrderAmount: 0,
      maxUses: null,
    },
    {
      code: "HASAT10",
      description: "Yeni Sezon Hasat Kampanyası (%10)",
      discountType: "percent",
      discountValue: 10,
      minOrderAmount: 0,
      maxUses: null,
    },
    {
      code: "HOSGELDIN150",
      description: "1.000 TL ve üzeri siparişlerde 150 TL indirim",
      discountType: "fixed",
      discountValue: 150,
      minOrderAmount: 1000,
      maxUses: 200,
    },
  ];
  for (const c of seedCoupons) {
    await pool.query(
      `
      INSERT INTO coupons (
        code, description, discount_type, discount_value, min_order_amount, max_uses, active
      )
      VALUES ($1, $2, $3, $4, $5, $6, TRUE)
      ON CONFLICT (code) DO NOTHING;
      `,
      [
        c.code,
        c.description,
        c.discountType,
        c.discountValue,
        c.minOrderAmount,
        c.maxUses,
      ]
    );
  }

  // Seed authentic 2026 Manisa Akhisar harvest lots idempotently
  const seedLots = [
    {
      lotNo: "ATA-2026-E01",
      productId: "ata-eh-01",
      productSlug: "erken-hasat-soguk-sikim-akhisar-zeytinyagi",
      productName: "Erken Hasat Soğuk Sıkım Natürel Sızma",
      harvestDate: "14 Ekim 2026, 06:30",
      pressDate: "14 Ekim 2026, 10:00",
      bottlingDate: "28 Ekim 2026",
      groveName: "Akhisar Poyraz Yamacı Bahçesi (Parsel 14)",
      groveRegion: "Akhisar / Manisa — Kuzey Ege Hava Koridoru",
      latitude: 38.9185,
      longitude: 27.8401,
      oliveVariety: "%100 Tek Bahçe Akhisar Uslu & Trilye",
      extractionTempC: 22.0,
      harvestToPressHours: 3.5,
      acidityPercent: 0.24,
      peroxideMeq: 5.2,
      polyphenolMgKg: 415,
      k232: 1.62,
      k270: 0.12,
      deltaK: 0.002,
      labName: "Akhisar Ticaret Odası Akredite Zeytinyağı Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "ATO-LAB-2026-08412",
      tankCode: "KROM-N2-04 (Azot Korumalı)",
      bottleCount: 850,
      tastingNotes:
        "Yoğun taze çağla, yeşil domates yaprağı, enginar; dengeli acılık ve ferah biberimsi boğaz yakıcılığı.",
    },
    {
      lotNo: "ATA-2026-S02",
      productId: "ata-ss-02",
      productSlug: "kuzey-ege-soguk-sikim-naturel-sizma",
      productName: "Kuzey Ege Soğuk Sıkım Natürel Sızma",
      harvestDate: "06 Kasım 2026, 07:15",
      pressDate: "06 Kasım 2026, 11:30",
      bottlingDate: "15 Kasım 2026",
      groveName: "Akhisar Güney Yamacı Zeytinliği (Parsel 22)",
      groveRegion: "Akhisar & Zeytinliova / Manisa",
      latitude: 38.9412,
      longitude: 27.8124,
      oliveVariety: "Akhisar — Yarı Olgun Hasat",
      extractionTempC: 23.8,
      harvestToPressHours: 4.2,
      acidityPercent: 0.42,
      peroxideMeq: 7.4,
      polyphenolMgKg: 270,
      k232: 1.78,
      k270: 0.14,
      deltaK: 0.004,
      labName: "Akhisar Ticaret Borsası Akredite Gıda Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "ATB-LAB-2026-11904",
      tankCode: "KROM-N2-09 (Azot Korumalı)",
      bottleCount: 1200,
      tastingNotes:
        "Olgun elma, tatlı badem ve ipeksi damak dokusu; günlük sıcak ve soğuk tariflere mükemmel uyum.",
    },
    {
      lotNo: "ATA-2026-T03",
      productId: "ata-fb-03",
      productSlug: "filtresiz-tas-baski-ilk-mahsul",
      productName: "Filtresiz Taş Baskı İlk Mahsul",
      harvestDate: "18 Ekim 2026, 06:00",
      pressDate: "18 Ekim 2026, 09:15",
      bottlingDate: "24 Ekim 2026",
      groveName: "Zeytinliova Anıt Ağaçlar Bahçesi (150+ Yaş)",
      groveRegion: "Zeytinliova, Akhisar / Manisa",
      latitude: 38.9648,
      longitude: 27.7955,
      oliveVariety: "Akhisar — Eski Bahçe Numaralı Seri",
      extractionTempC: 21.5,
      harvestToPressHours: 3.2,
      acidityPercent: 0.30,
      peroxideMeq: 5.8,
      polyphenolMgKg: 440,
      k232: 1.66,
      k270: 0.13,
      deltaK: 0.003,
      labName: "Akhisar Ticaret Odası Akredite Zeytinyağı Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "ATO-LAB-2026-08955",
      tankCode: "TAS-PRES-01 (Doğal Dinlendirme)",
      bottleCount: 600,
      tastingNotes:
        "Yoğun ezilmiş zeytin yaprağı, taze karabiber ve dolgun filtresiz kremamsı meyvemsilik.",
    },
    {
      lotNo: "ATA-2026-SZ04",
      productId: "ata-sz-04",
      productSlug: "dogal-fermente-yagli-sele-siyah-zeytin",
      productName: "Doğal Fermente Yağlı Sele Siyah Zeytin",
      harvestDate: "12 Aralık 2025 (8 Ay Doğal Fermantasyon)",
      pressDate: "18 Ağustos 2026 (Sele Hasat Açımı)",
      bottlingDate: "02 Kasım 2026",
      groveName: "Akhisar & Kuzey Ege Yamaç Bahçesi",
      groveRegion: "Akhisar / Manisa",
      latitude: 38.9261,
      longitude: 27.8542,
      oliveVariety: "İri Kalibre (201–230) Trilye / Gemlik",
      extractionTempC: 18.0,
      harvestToPressHours: 2.0,
      acidityPercent: 0.35,
      peroxideMeq: 6.1,
      polyphenolMgKg: 310,
      k232: 1.70,
      k270: 0.13,
      deltaK: 0.003,
      labName: "Akhisar Gıda Kontrol & Fermantasyon Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "AGK-LAB-2026-04419",
      tankCode: "SELE-KAYA-03 (Kostiksiz)",
      bottleCount: 950,
      tastingNotes:
        "%3.2 az tuzlu, ince kabuklu, çekirdeğinden kolay ayrılan doğal kahverengi-siyah olgunluk.",
    },
    {
      lotNo: "ATA-2026-YZ05",
      productId: "ata-yz-05",
      productSlug: "tas-kirma-limon-kekikli-yesil-zeytin",
      productName: "Taş Kırma Limon & Kekikli Yeşil Zeytin",
      harvestDate: "29 Eylül 2026, 07:00",
      pressDate: "29 Eylül 2026 (Taş Kırma & Doğal Tatlandırma)",
      bottlingDate: "30 Ekim 2026",
      groveName: "Akhisar Domat Zeytin Bahçesi",
      groveRegion: "Akhisar / Manisa",
      latitude: 38.9185,
      longitude: 27.8401,
      oliveVariety: "İri Etli Domat Yeşil Zeytin",
      extractionTempC: 19.0,
      harvestToPressHours: 2.5,
      acidityPercent: 0.32,
      peroxideMeq: 5.9,
      polyphenolMgKg: 295,
      k232: 1.68,
      k270: 0.13,
      deltaK: 0.003,
      labName: "Ege Üniversitesi Gıda Analiz Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "EGE-LAB-2026-07321",
      tankCode: "SALAMURA-07 (Limon & Kaya Tuzu)",
      bottleCount: 780,
      tastingNotes:
        "Çıtır diri doku, taze Bodrum limonu dilimleri ve Akhisar dağ kekiğiyle kostiksiz ferahlık.",
    },
    {
      lotNo: "ATA-2026-HS06",
      productId: "ata-hs-06",
      productSlug: "kuzey-ege-hasat-seckisi-hediye-seti",
      productName: "Kuzey Ege Hasat Seçkisi Hediye Kutusu",
      harvestDate: "Ekim 2026 Karma İlk Hasat Seçkisi",
      pressDate: "14 Ekim 2026 (22°C Soğuk Sıkım)",
      bottlingDate: "05 Kasım 2026",
      groveName: "Akhisar & Zeytinliova Seçkin Parseller",
      groveRegion: "Akhisar / Manisa",
      latitude: 38.9224,
      longitude: 27.8365,
      oliveVariety: "Akhisar Uslu, Trilye & Domat",
      extractionTempC: 22.0,
      harvestToPressHours: 3.5,
      acidityPercent: 0.24,
      peroxideMeq: 5.2,
      polyphenolMgKg: 415,
      k232: 1.62,
      k270: 0.12,
      deltaK: 0.002,
      labName: "Akhisar Ticaret Odası Akredite Zeytinyağı Laboratuvarı (ISO/IEC 17025)",
      labCertNo: "ATO-LAB-2026-08412",
      tankCode: "KROM-N2-04 & SELE-03",
      bottleCount: 450,
      tastingNotes:
        "Özel tasarım kutuda 2026 Erken Hasat %0.24 asit zeytinyağı ve kostiksiz doğal zeytin seçkisi.",
    },
  ];

  for (const lot of seedLots) {
    await pool.query(
      `
      INSERT INTO harvest_lots (
        lot_no, product_id, product_slug, product_name, harvest_date, press_date,
        bottling_date, grove_name, grove_region, latitude, longitude, olive_variety,
        extraction_temp_c, harvest_to_press_hours, acidity_percent, peroxide_meq,
        polyphenol_mg_kg, k232, k270, delta_k, lab_name, lab_cert_no, tank_code,
        bottle_count, tasting_notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16,
        $17, $18, $19, $20, $21, $22, $23,
        $24, $25
      )
      ON CONFLICT (lot_no) DO UPDATE
      SET
        product_slug = EXCLUDED.product_slug,
        grove_name = EXCLUDED.grove_name,
        grove_region = EXCLUDED.grove_region,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        olive_variety = EXCLUDED.olive_variety,
        lab_name = EXCLUDED.lab_name,
        lab_cert_no = EXCLUDED.lab_cert_no,
        tasting_notes = EXCLUDED.tasting_notes
      WHERE
        harvest_lots.product_slug LIKE '%ayvalik%'
        OR harvest_lots.grove_region ~* '(ayval|kazda|edremit|pelitk|balıkesir)'
        OR harvest_lots.lab_name ~* '(ayval|edremit)'
        OR harvest_lots.tasting_notes ~* 'kazda';
      `,
      [
        lot.lotNo,
        lot.productId,
        lot.productSlug,
        lot.productName,
        lot.harvestDate,
        lot.pressDate,
        lot.bottlingDate,
        lot.groveName,
        lot.groveRegion,
        lot.latitude,
        lot.longitude,
        lot.oliveVariety,
        lot.extractionTempC,
        lot.harvestToPressHours,
        lot.acidityPercent,
        lot.peroxideMeq,
        lot.polyphenolMgKg,
        lot.k232,
        lot.k270,
        lot.deltaK,
        lot.labName,
        lot.labCertNo,
        lot.tankCode,
        lot.bottleCount,
        lot.tastingNotes,
      ]
    );
  }

  // Seed demo orders idempotently so cargo tracking works immediately in Postgres
  for (const ord of DEMO_ORDERS) {
    await pool.query(
      `
      INSERT INTO orders (
        order_number,
        user_id,
        created_at_label,
        estimated_delivery,
        customer_name,
        email,
        phone,
        city,
        address_masked,
        payment_method,
        carrier,
        tracking_code,
        stage,
        total_amount,
        items,
        events
      )
      VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb, $15::jsonb)
      ON CONFLICT (order_number) DO UPDATE
      SET events = EXCLUDED.events
      WHERE orders.events::text ~* 'ayval';
      `,
      [
        ord.orderNumber,
        ord.createdAt,
        ord.estimatedDelivery,
        ord.customerName,
        ord.email,
        ord.phone,
        ord.city,
        ord.addressMasked,
        ord.paymentMethod,
        ord.carrier,
        ord.trackingCode,
        ord.stage,
        ord.totalAmount,
        JSON.stringify(ord.items),
        JSON.stringify(ord.events),
      ]
    );

    // Seed matching invoice for each demo order idempotently
    const invNumber = ord.orderNumber.replace(/^ATA-|^OLEA-/, "FAT-");
    const taxAmount = Math.max(1, Math.round(ord.totalAmount * 0.01));
    const subtotal = ord.totalAmount - taxAmount;
    const invStatus = ord.stage === "delivered" ? "sent" : "issued";

    await pool.query(
      `
      INSERT INTO invoices (
        invoice_number, order_number, customer_name, email, tax_no,
        billing_address, subtotal, tax_rate, tax_amount, total_amount, status
      )
      VALUES ($1, $2, $3, $4, '11111111111', $5, $6, 1, $7, $8, $9)
      ON CONFLICT (order_number) DO NOTHING;
      `,
      [
        invNumber,
        ord.orderNumber,
        ord.customerName,
        ord.email,
        ord.addressMasked,
        subtotal,
        taxAmount,
        ord.totalAmount,
        invStatus,
      ]
    );
  }

  // Migrate any legacy Ayvalık / Balıkesir origin_city values in orders to Akhisar / Manisa
  await pool.query(`
    UPDATE orders
    SET origin_city = 'Akhisar / Manisa'
    WHERE origin_city ~* 'ayval|balıkesir';
  `);

  // Seed inventory from PRODUCTS catalog with realistic sales & low-stock items
  const initialLowStockOverrides: Record<
    string,
    { stock: number; threshold: number; sold: number }
  > = {
    "eh-500ml": { stock: 42, threshold: 15, sold: 118 },
    "eh-1l": { stock: 12, threshold: 20, sold: 196 }, // Low stock alert
    "eh-5l": { stock: 7, threshold: 15, sold: 84 }, // Low stock alert
    "ss-500ml": { stock: 56, threshold: 15, sold: 72 },
    "ss-1l": { stock: 34, threshold: 15, sold: 134 },
    "ss-5l": { stock: 18, threshold: 15, sold: 91 },
    "fb-500ml": { stock: 19, threshold: 12, sold: 64 },
    "fb-1l": { stock: 5, threshold: 12, sold: 53 }, // Low stock alert
    "sz-500g": { stock: 65, threshold: 20, sold: 145 },
    "sz-1kg": { stock: 41, threshold: 20, sold: 168 },
    "sz-2kg": { stock: 20, threshold: 12, sold: 49 },
    "yz-500g": { stock: 52, threshold: 18, sold: 94 },
    "yz-1kg": { stock: 38, threshold: 18, sold: 122 },
    "hs-3lu": { stock: 30, threshold: 12, sold: 88 },
    "hs-5li": { stock: 8, threshold: 14, sold: 41 }, // Low stock alert
  };

  for (const product of PRODUCTS) {
    for (const variant of product.variants) {
      const preset = initialLowStockOverrides[variant.id] ?? {
        stock: variant.stock,
        threshold: 15,
        sold: 35,
      };
      await pool.query(
        `
        INSERT INTO inventory (
          variant_id, product_id, product_name, variant_label,
          category_label, price, stock, min_threshold, sold_count
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (variant_id) DO NOTHING;
        `,
        [
          variant.id,
          product.id,
          product.name,
          variant.label,
          product.categoryLabel,
          variant.price,
          preset.stock,
          preset.threshold,
          preset.sold,
        ]
      );
    }
  }

  // Seed initial customer addresses if table is empty
  const addrCount = await pool.query<{ cnt: string }>(
    `SELECT COUNT(*)::text AS cnt FROM addresses`
  );
  if (Number(addrCount.rows[0]?.cnt ?? 0) === 0) {
    for (const ord of DEMO_ORDERS) {
      const [cityPart, districtPart] = ord.city.split("/").map((s) => s.trim());
      await pool.query(
        `
        INSERT INTO addresses (
          user_id, customer_name, email, phone, title, city, district, full_address, is_default
        )
        VALUES (NULL, $1, $2, $3, 'Ev Adresi', $4, $5, $6, TRUE)
        `,
        [
          ord.customerName,
          ord.email,
          ord.phone,
          cityPart || ord.city,
          districtPart || "Merkez",
          ord.addressMasked,
        ]
      );
    }
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalForDb.ataSchemaReady) {
    globalForDb.ataSchemaReady = runSchemaInit().catch((err) => {
      globalForDb.ataSchemaReady = undefined;
      throw err;
    });
  }
  return globalForDb.ataSchemaReady;
}

export interface DbOrderRow {
  order_number: string;
  created_at_label: string;
  estimated_delivery: string;
  customer_name: string;
  email: string;
  phone: string;
  city: string;
  address_masked: string;
  payment_method: string;
  carrier: string;
  tracking_code: string;
  stage: string;
  total_amount: number;
  origin_city?: string | null;
  distance_km?: number | null;
  prep_minutes?: number | null;
  bus_travel_minutes?: number | null;
  ship_at?: Date | string | null;
  estimated_arrival_at?: Date | string | null;
  early_shipped_by_admin?: boolean | null;
  created_at?: Date | string | null;
  items: OrderRecord["items"];
  events: OrderRecord["events"];
}

export const ORDER_SELECT_COLUMNS = `
  order_number, created_at_label, estimated_delivery, customer_name,
  email, phone, city, address_masked, payment_method, carrier,
  tracking_code, stage, total_amount, origin_city, distance_km,
  prep_minutes, bus_travel_minutes, ship_at, estimated_arrival_at,
  early_shipped_by_admin, created_at, items, events
`;

export function rowToOrderRecord(row: DbOrderRow): OrderRecord {
  const prepMinutes = Number(row.prep_minutes ?? DEFAULT_PREP_MINUTES);
  const fallbackLogistics = calculateBusLogistics(row.city, {
    orderDate: row.created_at ? new Date(row.created_at) : new Date(),
    prepMinutes,
    shipAt: row.ship_at ? new Date(row.ship_at) : undefined,
  });

  return {
    orderNumber: row.order_number,
    createdAt: row.created_at_label,
    estimatedDelivery: row.estimated_delivery,
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    addressMasked: row.address_masked,
    paymentMethod: row.payment_method,
    carrier: row.carrier,
    trackingCode: row.tracking_code,
    stage: row.stage as ShipmentStage,
    totalAmount: Number(row.total_amount),
    originCity: row.origin_city || ORIGIN_NAME,
    distanceKm:
      row.distance_km !== null && row.distance_km !== undefined
        ? Number(row.distance_km)
        : fallbackLogistics.distanceKm,
    prepMinutes,
    busTravelMinutes:
      row.bus_travel_minutes !== null && row.bus_travel_minutes !== undefined
        ? Number(row.bus_travel_minutes)
        : fallbackLogistics.busTravelMinutes,
    shipAt: row.ship_at
      ? new Date(row.ship_at).toISOString()
      : fallbackLogistics.shipAtIso,
    estimatedArrivalAt: row.estimated_arrival_at
      ? new Date(row.estimated_arrival_at).toISOString()
      : fallbackLogistics.estimatedArrivalIso,
    earlyShippedByAdmin: Boolean(row.early_shipped_by_admin),
    items: Array.isArray(row.items) ? row.items : [],
    events: Array.isArray(row.events) ? row.events : [],
  };
}

/**
 * Automatically transitions orders from `received`/`preparing` to `shipped`
 * once their scheduled `ship_at` (default 3 hours after order creation) has elapsed.
 */
export async function syncOrderAutoShip(row: DbOrderRow): Promise<OrderRecord> {
  const record = rowToOrderRecord(row);

  if (
    (record.stage === "received" || record.stage === "preparing") &&
    row.ship_at
  ) {
    const shipTime = new Date(row.ship_at);
    if (!Number.isNaN(shipTime.getTime()) && Date.now() >= shipTime.getTime()) {
      const trackingCode =
        record.trackingCode && record.trackingCode.startsWith("YK-")
          ? record.trackingCode
          : `YK-${Math.floor(1000000000 + Math.random() * 9000000000)}`;

      const shipLabel = formatTrDateTime(shipTime);
      const busText = formatMinutesTr(record.busTravelMinutes ?? 360);
      const distText = record.distanceKm ?? 400;

      const updatedEvents = record.events.map((ev) => {
        if (ev.stage === "received" || ev.stage === "preparing") {
          return { ...ev, completed: true };
        }
        if (ev.stage === "shipped") {
          return {
            ...ev,
            title: "Kargoya Verildi (3 Saatlik Hazırlık Tamamlandı)",
            timestamp: shipLabel,
            description: `${record.originCity} tesisinden kargo aracına yüklendi. ${record.city} hattı ~${distText} km (otobüs yolculuğu ~${busText}).`,
            completed: true,
          };
        }
        return ev;
      });

      const pool = getPool();
      await pool.query(
        `
        UPDATE orders
        SET stage = 'shipped',
            tracking_code = $1,
            events = $2::jsonb
        WHERE order_number = $3
        `,
        [trackingCode, JSON.stringify(updatedEvents), record.orderNumber]
      );

      const shippedOrder: OrderRecord = {
        ...record,
        stage: "shipped",
        trackingCode,
        events: updatedEvents,
      };

      // Trigger automatic email & SMS tracking notification (best-effort)
      import("./notifications")
        .then(({ notifyOrderShipped }) => notifyOrderShipped(shippedOrder, false))
        .catch(() => {});

      return shippedOrder;
    }
  }

  return record;
}

export async function syncOrdersAutoShip(
  rows: DbOrderRow[]
): Promise<OrderRecord[]> {
  return Promise.all(rows.map((r) => syncOrderAutoShip(r)));
}
