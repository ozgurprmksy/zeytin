import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPool } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = String(body.token ?? "").trim();
    const newPassword = String(body.password ?? "");

    if (!token) {
      return NextResponse.json(
        { ok: false, error: "Geçersiz veya eksik sıfırlama bağlantısı." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Yeni şifreniz en az 6 karakter olmalıdır." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    const tokenRes = await pool.query<{
      token: string;
      user_id: number;
      expires_at: Date;
      used_at: Date | null;
    }>(
      `
      SELECT token, user_id, expires_at, used_at
      FROM auth_tokens
      WHERE token = $1 AND type = 'reset_password'
      LIMIT 1
      `,
      [token]
    );

    if (tokenRes.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Şifre sıfırlama bağlantısı geçersiz." },
        { status: 400 }
      );
    }

    const row = tokenRes.rows[0];
    if (row.used_at) {
      return NextResponse.json(
        { ok: false, error: "Bu şifre sıfırlama bağlantısı daha önce kullanılmış." },
        { status: 400 }
      );
    }

    if (Date.now() > new Date(row.expires_at).getTime()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Şifre sıfırlama bağlantısının süresi dolmuş. Lütfen yeni bir bağlantı isteyin.",
        },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(newPassword);

    await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [
      passwordHash,
      row.user_id,
    ]);
    await pool.query(
      `UPDATE auth_tokens SET used_at = NOW() WHERE token = $1`,
      [token]
    );
    // Invalidate existing sessions for security
    await pool.query(`DELETE FROM sessions WHERE user_id = $1`, [row.user_id]);

    return NextResponse.json({
      ok: true,
      message: "Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { ok: false, error: "Şifre güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
