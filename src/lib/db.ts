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
      origin_city TEXT NOT NULL DEFAULT 'Ayvalık / Balıkesir',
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
      ADD COLUMN IF NOT EXISTS origin_city TEXT NOT NULL DEFAULT 'Ayvalık / Balıkesir',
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
      INSERT INTO users (full_name, email, phone, role, password_hash)
      VALUES ($1, $2, $3, 'admin', $4)
      ON CONFLICT (email) DO NOTHING
      `,
      ["ATA Sistem Yöneticisi", adminEmail, "0850 302 19 84", `${salt}:${derivedKey}`]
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
      ON CONFLICT (order_number) DO NOTHING;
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

      return {
        ...record,
        stage: "shipped",
        trackingCode,
        events: updatedEvents,
      };
    }
  }

  return record;
}

export async function syncOrdersAutoShip(
  rows: DbOrderRow[]
): Promise<OrderRecord[]> {
  return Promise.all(rows.map((r) => syncOrderAutoShip(r)));
}
