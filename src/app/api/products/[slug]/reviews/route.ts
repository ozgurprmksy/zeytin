import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const body = await request.json();

    const author = String(body.author ?? "").trim();
    const city = String(body.city ?? "").trim() || "Türkiye";
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating ?? 5))));
    const variantLabel = String(body.variantLabel ?? "").trim();
    const title = String(body.title ?? "").trim() || "Müşteri Değerlendirmesi";
    const comment = String(body.comment ?? "").trim();

    if (author.length < 2 || comment.length < 5) {
      return NextResponse.json(
        { ok: false, error: "Lütfen adınızı ve en az 5 karakterlik yorumunuzu yazın." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    const prodRes = await pool.query<{ id: string }>(
      `SELECT id FROM products WHERE slug = $1 LIMIT 1`,
      [slug]
    );
    if (prodRes.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Ürün bulunamadı." },
        { status: 404 }
      );
    }

    const productId = prodRes.rows[0].id;
    const user = await getCurrentUser();

    // Check if logged-in user has actually ordered from the store (for verified badge)
    let verified = false;
    if (user) {
      const ordCheck = await pool.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt FROM orders WHERE user_id = $1 OR LOWER(email) = LOWER($2)`,
        [user.id, user.email]
      );
      verified = Number(ordCheck.rows[0]?.cnt ?? 0) > 0;
    }

    const reviewId = `rev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const dateLabel = new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

    // Admin reviews are auto-approved; regular customer reviews enter pending moderation queue
    const status = user?.role === "admin" ? "approved" : "pending";

    await pool.query(
      `
      INSERT INTO reviews (
        id, product_id, user_id, author, city, rating, date_label,
        verified, variant_label, title, comment, helpful_count, photos, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, '[]'::jsonb, $12)
      `,
      [
        reviewId,
        productId,
        user?.id ?? null,
        author,
        city,
        rating,
        dateLabel,
        verified,
        variantLabel,
        title,
        comment,
        status,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        status,
        review: {
          id: reviewId,
          productId,
          author,
          city,
          rating,
          date: dateLabel,
          verified,
          variantLabel,
          title,
          comment,
          helpfulCount: 0,
          status,
        },
        message:
          status === "approved"
            ? "Değerlendirmeniz yayınlandı."
            : "Değerlendirmeniz alındı! Yönetici onayının ardından ürün sayfasında yayınlanacaktır.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Submit review error:", err);
    return NextResponse.json(
      { ok: false, error: "Yorum kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { reviewId?: string; delta?: number };
    const reviewId = String(body.reviewId ?? "").trim();
    const delta = body.delta === -1 ? -1 : 1;
    if (!reviewId) {
      return NextResponse.json({ ok: false, error: "Yorum ID gerekli." }, { status: 400 });
    }
    await ensureSchema();
    const pool = getPool();
    const updated = await pool.query<{ helpful_count: number }>(
      `
      UPDATE reviews
      SET helpful_count = GREATEST(0, helpful_count + $1)
      WHERE id = $2
      RETURNING helpful_count
      `,
      [delta, reviewId]
    );
    return NextResponse.json({
      ok: true,
      helpfulCount: Number(updated.rows[0]?.helpful_count ?? 0),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Güncellenemedi." }, { status: 500 });
  }
}
