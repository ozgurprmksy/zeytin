import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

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
      { ok: false, code: "FORBIDDEN", error: "Yönetici yetkisi gerekli." },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query(
    `
    SELECT r.*, p.name AS product_name, p.slug AS product_slug
    FROM reviews r
    LEFT JOIN products p ON p.id = r.product_id
    ORDER BY (r.status = 'pending') DESC, r.created_at DESC
    LIMIT 150
    `
  );

  return NextResponse.json({
    ok: true,
    reviews: rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      productName: r.product_name ?? r.product_id,
      productSlug: r.product_slug ?? "",
      author: r.author,
      city: r.city,
      rating: Number(r.rating),
      date: r.date_label,
      verified: Boolean(r.verified),
      variantLabel: r.variant_label,
      title: r.title,
      comment: r.comment,
      helpfulCount: Number(r.helpful_count ?? 0),
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  });
}
