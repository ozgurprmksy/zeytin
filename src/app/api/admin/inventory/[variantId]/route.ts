import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { notifyBackInStockSubscribers } from "@/lib/notifications";

interface RouteContext {
  params: Promise<{ variantId: string }>;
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
      { ok: false, code: "FORBIDDEN", error: "Stok güncelleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { variantId } = await context.params;
  const body = (await request.json()) as {
    stock?: number;
    minThreshold?: number;
    price?: number;
    deltaStock?: number;
  };

  await ensureSchema();
  const pool = getPool();

  if (typeof body.deltaStock === "number" && Number.isFinite(body.deltaStock)) {
    const updated = await pool.query(
      `
      UPDATE inventory
      SET stock = GREATEST(0, stock + $1),
          updated_at = NOW()
      WHERE variant_id = $2
      RETURNING variant_id, product_id, product_name, variant_label, stock, min_threshold, price
      `,
      [Math.round(body.deltaStock), variantId]
    );

    if (updated.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Stok kaydı bulunamadı." },
        { status: 404 }
      );
    }

    const row = updated.rows[0];
    let notifiedSubscribers = 0;
    if (Number(row.stock) > 0 && body.deltaStock > 0) {
      const slugRes = await pool.query<{ slug: string }>(
        `SELECT slug FROM products WHERE id = $1 LIMIT 1`,
        [row.product_id]
      );
      notifiedSubscribers = await notifyBackInStockSubscribers({
        variantId: row.variant_id,
        productName: row.product_name,
        variantLabel: row.variant_label,
        productSlug: slugRes.rows[0]?.slug,
      });
    }
    return NextResponse.json({ ok: true, item: row, notifiedSubscribers });
  }

  const stock =
    typeof body.stock === "number" && body.stock >= 0
      ? Math.round(body.stock)
      : null;
  const minThreshold =
    typeof body.minThreshold === "number" && body.minThreshold >= 0
      ? Math.round(body.minThreshold)
      : null;
  const price =
    typeof body.price === "number" && body.price > 0
      ? Math.round(body.price)
      : null;

  if (stock === null && minThreshold === null && price === null) {
    return NextResponse.json(
      { ok: false, error: "Güncellenecek geçerli stok veya eşik değeri girin." },
      { status: 400 }
    );
  }

  const updated = await pool.query(
    `
    UPDATE inventory
    SET stock = COALESCE($1, stock),
        min_threshold = COALESCE($2, min_threshold),
        price = COALESCE($3, price),
        updated_at = NOW()
    WHERE variant_id = $4
    RETURNING variant_id, product_id, product_name, variant_label, stock, min_threshold, price
    `,
    [stock, minThreshold, price, variantId]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Stok kaydı bulunamadı." },
      { status: 404 }
    );
  }

  const row = updated.rows[0];
  let notifiedSubscribers = 0;
  if (Number(row.stock) > 0) {
    const slugRes = await pool.query<{ slug: string }>(
      `SELECT slug FROM products WHERE id = $1 LIMIT 1`,
      [row.product_id]
    );
    notifiedSubscribers = await notifyBackInStockSubscribers({
      variantId: row.variant_id,
      productName: row.product_name,
      variantLabel: row.variant_label,
      productSlug: slugRes.rows[0]?.slug,
    });
  }

  return NextResponse.json({ ok: true, item: row, notifiedSubscribers });
}
