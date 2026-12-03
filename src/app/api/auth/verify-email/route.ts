import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";

async function verifyToken(token: string) {
  if (!token) {
    return {
      ok: false,
      status: 400,
      error: "Doğrulama anahtarı eksik.",
    };
  }

  await ensureSchema();
  const pool = getPool();

  const res = await pool.query<{
    token: string;
    user_id: number;
    expires_at: Date;
    used_at: Date | null;
  }>(
    `
    SELECT token, user_id, expires_at, used_at
    FROM auth_tokens
    WHERE token = $1 AND type = 'verify_email'
    LIMIT 1
    `,
    [token]
  );

  if (res.rows.length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Geçersiz e-posta doğrulama bağlantısı.",
    };
  }

  const row = res.rows[0];
  if (row.used_at) {
    return {
      ok: true,
      status: 200,
      message: "E-posta adresiniz daha önce doğrulanmış.",
    };
  }

  if (Date.now() > new Date(row.expires_at).getTime()) {
    return {
      ok: false,
      status: 400,
      error: "Doğrulama bağlantısının süresi dolmuş. Panelinizden yeni bağlantı isteyebilirsiniz.",
    };
  }

  await pool.query(`UPDATE users SET email_verified = TRUE WHERE id = $1`, [
    row.user_id,
  ]);
  await pool.query(
    `UPDATE auth_tokens SET used_at = NOW() WHERE token = $1`,
    [token]
  );

  return {
    ok: true,
    status: 200,
    message: "E-posta adresiniz başarıyla doğrulandı! Teşekkür ederiz.",
  };
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  const result = await verifyToken(token);
  return NextResponse.json(result, { status: result.status });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const token = String(body.token ?? "").trim();
  const result = await verifyToken(token);
  return NextResponse.json(result, { status: result.status });
}
