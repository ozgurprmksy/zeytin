import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { DbCouponRow, rowToCoupon } from "@/lib/coupons";

export async function GET() {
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

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<DbCouponRow>(
    `SELECT * FROM coupons ORDER BY active DESC, created_at DESC`
  );
  return NextResponse.json({ ok: true, coupons: rows.map(rowToCoupon) });
}

export async function POST(request: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Kupon oluşturma yetkiniz yok." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const code = String(body.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const description = String(body.description ?? "").trim();
    const discountType = body.discountType === "fixed" ? "fixed" : "percent";
    const discountValue = Math.round(Number(body.discountValue ?? 0));
    const minOrderAmount = Math.max(0, Math.round(Number(body.minOrderAmount ?? 0)));
    const maxUses =
      body.maxUses !== null && body.maxUses !== undefined && body.maxUses !== ""
        ? Math.max(1, Math.round(Number(body.maxUses)))
        : null;
    const startsAt = body.startsAt ? new Date(body.startsAt) : null;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    const active = body.active !== undefined ? Boolean(body.active) : true;

    if (code.length < 3) {
      return NextResponse.json(
        { ok: false, error: "Kupon kodu en az 3 karakter (harf/rakam) olmalıdır." },
        { status: 400 }
      );
    }

    if (discountValue <= 0 || (discountType === "percent" && discountValue > 90)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            discountType === "percent"
              ? "Yüzde indirim 1 ile 90 arasında olmalıdır."
              : "İndirim tutarı 0'dan büyük olmalıdır.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();
    const inserted = await pool.query<DbCouponRow>(
      `
      INSERT INTO coupons (
        code, description, discount_type, discount_value, min_order_amount,
        max_uses, starts_at, expires_at, active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (code) DO UPDATE
      SET description = EXCLUDED.description,
          discount_type = EXCLUDED.discount_type,
          discount_value = EXCLUDED.discount_value,
          min_order_amount = EXCLUDED.min_order_amount,
          max_uses = EXCLUDED.max_uses,
          starts_at = EXCLUDED.starts_at,
          expires_at = EXCLUDED.expires_at,
          active = EXCLUDED.active
      RETURNING *
      `,
      [
        code,
        description || `${code} Kampanya İndirimi`,
        discountType,
        discountValue,
        minOrderAmount,
        maxUses,
        startsAt && !Number.isNaN(startsAt.getTime()) ? startsAt : null,
        expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
        active,
      ]
    );

    return NextResponse.json(
      { ok: true, coupon: rowToCoupon(inserted.rows[0]) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create coupon error:", err);
    return NextResponse.json(
      { ok: false, error: "Kupon oluşturulamadı." },
      { status: 500 }
    );
  }
}
