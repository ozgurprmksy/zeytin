import crypto from "crypto";
import { Pool } from "pg";
import { DEMO_ORDERS } from "@/data/orders";
import { OrderRecord, ShipmentStage } from "@/types/store";

const globalForDb = globalThis as unknown as {
  oleaPgPool?: Pool;
  oleaSchemaReady?: Promise<void>;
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
  if (!globalForDb.oleaPgPool) {
    globalForDb.oleaPgPool = new Pool({
      connectionString: getConnectionString(),
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.oleaPgPool;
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
      stage TEXT NOT NULL DEFAULT 'received',
      total_amount INTEGER NOT NULL,
      items JSONB NOT NULL,
      events JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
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

  // Seed default admin account idempotently
  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@oleakuzeyege.com"
  ).toLowerCase();
  const existingAdmin = await pool.query(
    `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [adminEmail]
  );
  if (existingAdmin.rows.length === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || "OleaAdmin2026!";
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
      ["OLEA Sistem Yöneticisi", adminEmail, "0850 302 19 84", `${salt}:${derivedKey}`]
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
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalForDb.oleaSchemaReady) {
    globalForDb.oleaSchemaReady = runSchemaInit().catch((err) => {
      globalForDb.oleaSchemaReady = undefined;
      throw err;
    });
  }
  return globalForDb.oleaSchemaReady;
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
  items: OrderRecord["items"];
  events: OrderRecord["events"];
}

export function rowToOrderRecord(row: DbOrderRow): OrderRecord {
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
    items: Array.isArray(row.items) ? row.items : [],
    events: Array.isArray(row.events) ? row.events : [],
  };
}
