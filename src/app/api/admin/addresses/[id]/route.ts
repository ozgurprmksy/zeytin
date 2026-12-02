import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Adres silme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const addrId = Number(id);
  if (!Number.isInteger(addrId) || addrId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz adres kimliği." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const deleted = await pool.query(
    `DELETE FROM addresses WHERE id = $1 RETURNING id`,
    [addrId]
  );

  if (deleted.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Adres bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
