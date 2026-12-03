import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";
import {
  buildSessionCookieOptions,
  createSession,
  hashPassword,
} from "@/lib/auth";
import { getAppBaseUrl, notifyEmailVerification } from "@/lib/notifications";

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
      emailVerified: false,
      createdAt: new Date(row.created_at).toISOString(),
    };

    // Create 24h email verification token & dispatch verification email
    const verifyToken = crypto.randomBytes(24).toString("hex");
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await pool.query(
      `
      INSERT INTO auth_tokens (token, user_id, type, expires_at)
      VALUES ($1, $2, 'verify_email', $3)
      `,
      [verifyToken, user.id, verifyExpires]
    );
    const origin = request.headers.get("origin") || getAppBaseUrl();
    const verifyUrl = `${origin.replace(/\/$/, "")}/eposta-dogrula?token=${verifyToken}`;
    const notif = await notifyEmailVerification({
      email: user.email,
      fullName: user.fullName,
      verifyUrl,
    });

    const { token, expiresAt } = await createSession(user.id);
    const response = NextResponse.json(
      {
        ok: true,
        user,
        verificationPreviewUrl:
          notif.status === "simulated"
            ? `/eposta-dogrula?token=${verifyToken}`
            : undefined,
      },
      { status: 201 }
    );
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
