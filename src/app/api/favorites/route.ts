import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, favoriteIds: [] });
  }

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<{ product_id: string }>(
    `SELECT product_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id]
  );

  return NextResponse.json({
    ok: true,
    favoriteIds: rows.map((r) => r.product_id),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        code: "UNAUTHORIZED",
        error: "Favori eklemek için lütfen giriş yapın.",
      },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { productId?: string };
  const productId = String(body.productId ?? "").trim();
  if (!productId) {
    return NextResponse.json(
      { ok: false, error: "Ürün kimliği gerekli." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const existing = await pool.query(
    `SELECT 1 FROM favorites WHERE user_id = $1 AND product_id = $2 LIMIT 1`,
    [user.id, productId]
  );

  let favorited: boolean;
  if (existing.rows.length > 0) {
    await pool.query(
      `DELETE FROM favorites WHERE user_id = $1 AND product_id = $2`,
      [user.id, productId]
    );
    favorited = false;
  } else {
    await pool.query(
      `INSERT INTO favorites (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [user.id, productId]
    );
    favorited = true;
  }

  const all = await pool.query<{ product_id: string }>(
    `SELECT product_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id]
  );

  return NextResponse.json({
    ok: true,
    favorited,
    favoriteIds: all.rows.map((r) => r.product_id),
  });
}
