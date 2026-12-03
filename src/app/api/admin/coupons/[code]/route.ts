import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { DbCouponRow, rowToCoupon } from "@/lib/coupons";

interface RouteContext {
  params: Promise<{ code: string }>;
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
      { ok: false, code: "FORBIDDEN", error: "Yetkiniz yok." },
      { status: 403 }
    );
  }

  const { code } = await context.params;
  const body = await request.json();

  await ensureSchema();
  const pool = getPool();

  const updated = await pool.query<DbCouponRow>(
    `
    UPDATE coupons
    SET active = COALESCE($1, active),
        description = COALESCE($2, description),
        min_order_amount = COALESCE($3, min_order_amount),
        discount_value = COALESCE($4, discount_value)
    WHERE UPPER(code) = UPPER($5)
    RETURNING *
    `,
    [
      typeof body.active === "boolean" ? body.active : null,
      body.description ? String(body.description).trim() : null,
      typeof body.minOrderAmount === "number"
        ? Math.max(0, Math.round(body.minOrderAmount))
        : null,
      typeof body.discountValue === "number" && body.discountValue > 0
        ? Math.round(body.discountValue)
        : null,
      code,
    ]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Kupon bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, coupon: rowToCoupon(updated.rows[0]) });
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
      { ok: false, code: "FORBIDDEN", error: "Yetkiniz yok." },
      { status: 403 }
    );
  }

  const { code } = await context.params;
  await ensureSchema();
  const pool = getPool();
  const deleted = await pool.query(
    `DELETE FROM coupons WHERE UPPER(code) = UPPER($1) RETURNING code`,
    [code]
  );

  if (deleted.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Kupon bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, code });
}
