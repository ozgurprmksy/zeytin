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
      { ok: false, code: "FORBIDDEN", error: "Yorum onaylama yetkiniz yok." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    status?: "approved" | "rejected" | "pending";
  };

  if (!body.status || !["approved", "rejected", "pending"].includes(body.status)) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz yorum durumu." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const updated = await pool.query(
    `UPDATE reviews SET status = $1 WHERE id = $2 RETURNING id, status, product_id`,
    [body.status, id]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Yorum bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, review: updated.rows[0] });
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
      { ok: false, code: "FORBIDDEN", error: "Yorum silme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  await ensureSchema();
  const pool = getPool();
  const deleted = await pool.query(
    `DELETE FROM reviews WHERE id = $1 RETURNING id`,
    [id]
  );

  if (deleted.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Yorum bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, id });
}
