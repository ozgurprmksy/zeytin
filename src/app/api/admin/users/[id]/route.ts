import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Bu işlem için yönetici yetkisi gereklidir." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kullanıcı kimliği." },
      { status: 400 }
    );
  }

  const body = (await request.json()) as {
    role?: "admin" | "user";
    resetQuota?: boolean;
  };

  await ensureSchema();
  const pool = getPool();

  if (body.resetQuota) {
    const now = new Date();
    const startOfDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
    );
    await pool.query(
      `DELETE FROM usage_logs WHERE user_id = $1 AND created_at >= $2`,
      [targetId, startOfDay]
    );
    return NextResponse.json({
      ok: true,
      message: "Kullanıcının bugünkü kotası sıfırlandı.",
    });
  }

  if (body.role === "admin" || body.role === "user") {
    if (targetId === admin.id && body.role === "user") {
      return NextResponse.json(
        { ok: false, error: "Kendi yönetici yetkinizi kaldıramazsınız." },
        { status: 400 }
      );
    }

    await pool.query(`UPDATE users SET role = $1 WHERE id = $2`, [
      body.role,
      targetId,
    ]);
    return NextResponse.json({
      ok: true,
      message: `Kullanıcı rolü "${body.role}" olarak güncellendi.`,
    });
  }

  return NextResponse.json(
    { ok: false, error: "Geçerli bir güncelleme parametresi gönderilmedi." },
    { status: 400 }
  );
}
