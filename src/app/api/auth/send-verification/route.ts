import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { getAppBaseUrl, notifyEmailVerification } from "@/lib/notifications";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  if (user.emailVerified) {
    return NextResponse.json({
      ok: true,
      alreadyVerified: true,
      message: "E-posta adresiniz zaten doğrulanmış.",
    });
  }

  await ensureSchema();
  const pool = getPool();

  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await pool.query(
    `DELETE FROM auth_tokens WHERE user_id = $1 AND type = 'verify_email' AND used_at IS NULL`,
    [user.id]
  );

  await pool.query(
    `
    INSERT INTO auth_tokens (token, user_id, type, expires_at)
    VALUES ($1, $2, 'verify_email', $3)
    `,
    [token, user.id, expiresAt]
  );

  const origin = request.headers.get("origin") || getAppBaseUrl();
  const verifyUrl = `${origin.replace(/\/$/, "")}/eposta-dogrula?token=${token}`;

  const notif = await notifyEmailVerification({
    email: user.email,
    fullName: user.fullName,
    verifyUrl,
  });

  return NextResponse.json({
    ok: true,
    message: "Doğrulama bağlantısı e-posta adresinize gönderildi.",
    previewUrl: notif.status === "simulated" ? `/eposta-dogrula?token=${token}` : undefined,
  });
}
