import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";
import {
  buildSessionCookieOptions,
  createSession,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: "E-posta ve şifre alanları zorunludur." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    const { rows } = await pool.query(
      `
      SELECT id, full_name, email, phone, role, email_verified, password_hash, created_at
      FROM users
      WHERE LOWER(email) = $1
      LIMIT 1
      `,
      [email]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "E-posta adresi veya şifre hatalı." },
        { status: 401 }
      );
    }

    const row = rows[0];
    const valid = verifyPassword(password, row.password_hash);
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "E-posta adresi veya şifre hatalı." },
        { status: 401 }
      );
    }

    const user = {
      id: Number(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone ?? "",
      role: row.role === "admin" ? ("admin" as const) : ("user" as const),
      emailVerified: Boolean(row.email_verified),
      createdAt: new Date(row.created_at).toISOString(),
    };

    const { token, expiresAt } = await createSession(user.id);
    const response = NextResponse.json({ ok: true, user });
    response.cookies.set({
      ...buildSessionCookieOptions(expiresAt),
      value: token,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { ok: false, error: "Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin." },
      { status: 500 }
    );
  }
}
