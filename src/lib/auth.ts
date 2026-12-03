import crypto from "crypto";
import { cookies } from "next/headers";
import { ensureSchema, getPool } from "./db";

export const SESSION_COOKIE_NAME = "ata_session";
const SESSION_TTL_DAYS = 30;

export type UserRole = "user" | "admin";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export async function createSession(userId: number): Promise<{
  token: string;
  expiresAt: Date;
}> {
  await ensureSchema();
  const pool = getPool();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await pool.query(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)`,
    [token, userId, expiresAt]
  );

  return { token, expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  await ensureSchema();
  const pool = getPool();
  await pool.query(`DELETE FROM sessions WHERE token = $1`, [token]);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    await ensureSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      `
      SELECT u.id, u.full_name, u.email, u.phone, u.role, u.email_verified, u.created_at
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token = $1 AND s.expires_at > NOW()
      LIMIT 1
      `,
      [token]
    );

    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      id: Number(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone ?? "",
      role: row.role === "admin" ? "admin" : "user",
      emailVerified: Boolean(row.email_verified),
      createdAt: new Date(row.created_at).toISOString(),
    };
  } catch {
    return null;
  }
}

export function buildSessionCookieOptions(expiresAt: Date) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}
