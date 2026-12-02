import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";
import {
  buildSessionCookieOptions,
  createSession,
  hashPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const password = String(body.password ?? "");

    if (fullName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Lütfen ad ve soyadınızı girin." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Lütfen geçerli bir e-posta adresi girin." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Şifreniz en az 6 karakter olmalıdır." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    const existing = await pool.query(
      `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Bu e-posta adresi ile kayıtlı bir hesap zaten var. Giriş yapabilirsiniz.",
        },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const inserted = await pool.query(
      `
      INSERT INTO users (full_name, email, phone, role, password_hash)
      VALUES ($1, $2, $3, 'user', $4)
      RETURNING id, full_name, email, phone, role, created_at
      `,
      [fullName, email, phone, passwordHash]
    );

    const row = inserted.rows[0];
    const user = {
      id: Number(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone ?? "",
      role: row.role === "admin" ? ("admin" as const) : ("user" as const),
      createdAt: new Date(row.created_at).toISOString(),
    };

    const { token, expiresAt } = await createSession(user.id);
    const response = NextResponse.json({ ok: true, user }, { status: 201 });
    response.cookies.set({
      ...buildSessionCookieOptions(expiresAt),
      value: token,
    });

    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { ok: false, error: "Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin." },
      { status: 500 }
    );
  }
}
