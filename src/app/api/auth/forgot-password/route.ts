import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";
import { getAppBaseUrl, notifyPasswordReset } from "@/lib/notifications";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Lütfen geçerli bir e-posta adresi girin." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    const userRes = await pool.query<{ id: number; full_name: string; email: string }>(
      `SELECT id, full_name, email FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );

    // Always return generic success message to prevent email enumeration
    if (userRes.rows.length === 0) {
      return NextResponse.json({
        ok: true,
        message:
          "Eğer bu e-posta ile kayıtlı bir hesabınız varsa, şifre sıfırlama bağlantısı gönderildi.",
      });
    }

    const user = userRes.rows[0];
    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    // Invalidate previous unused reset tokens for this user
    await pool.query(
      `DELETE FROM auth_tokens WHERE user_id = $1 AND type = 'reset_password' AND used_at IS NULL`,
      [user.id]
    );

    await pool.query(
      `
      INSERT INTO auth_tokens (token, user_id, type, expires_at)
      VALUES ($1, $2, 'reset_password', $3)
      `,
      [token, user.id, expiresAt]
    );

    const origin = request.headers.get("origin") || getAppBaseUrl();
    const resetUrl = `${origin.replace(/\/$/, "")}/sifre-sifirla?token=${token}`;

    const notif = await notifyPasswordReset({
      email: user.email,
      fullName: user.full_name,
      resetUrl,
    });

    return NextResponse.json({
      ok: true,
      message:
        "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Bağlantı 30 dakika geçerlidir.",
      // Provide direct preview URL only when Resend API key is not configured (demo/local mode)
      previewUrl: notif.status === "simulated" ? `/sifre-sifirla?token=${token}` : undefined,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { ok: false, error: "Şifre sıfırlama talebi işlenemedi." },
      { status: 500 }
    );
  }
}
