import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { syncProductInventory } from "@/lib/catalogDb";
import { CATEGORY_OPTIONS } from "@/data/products";
import { Product, ProductCategory, ProductVariant } from "@/types/store";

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
      { ok: false, code: "FORBIDDEN", error: "Ürün güncelleme yetkiniz yok." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    await ensureSchema();
    const pool = getPool();

    const existingRes = await pool.query(
      `SELECT * FROM products WHERE id = $1 LIMIT 1`,
      [id]
    );
    if (existingRes.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Ürün bulunamadı." },
        { status: 404 }
      );
    }

    const row = existingRes.rows[0];
    const name = body.name ? String(body.name).trim() : row.name;
    const subtitle =
      body.subtitle !== undefined ? String(body.subtitle).trim() : row.subtitle;
    const category = (body.category ?? row.category) as Exclude<
      ProductCategory,
      "tumu"
    >;
    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === category)?.label ??
      row.category_label;
    const badge =
      body.badge !== undefined
        ? String(body.badge).trim() || null
        : row.badge;
    const featured =
      body.featured !== undefined ? Boolean(body.featured) : Boolean(row.featured);
    const active =
      body.active !== undefined ? Boolean(body.active) : Boolean(row.active);
    const shortDescription =
      body.shortDescription !== undefined
        ? String(body.shortDescription).trim()
        : row.short_description;
    const fullDescription =
      body.fullDescription !== undefined
        ? String(body.fullDescription).trim()
        : row.full_description;

    let images = Array.isArray(row.images) ? row.images : [];
    if (Array.isArray(body.images) && body.images.length > 0) {
      images = body.images;
    } else if (body.imageUrl && String(body.imageUrl).trim()) {
      const nextUrl = String(body.imageUrl).trim();
      images = [
        { url: nextUrl, alt: name, caption: subtitle || name },
        ...images.slice(1),
      ];
    }

    const variants: ProductVariant[] =
      Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants.map((v: Partial<ProductVariant>, idx: number) => ({
            id:
              String(v.id ?? "").trim() ||
              `var-${Date.now().toString(36)}-${idx + 1}`,
            label: String(v.label ?? "Standart").trim(),
            shortLabel: String(v.shortLabel ?? v.label ?? "Standart")
              .trim()
              .slice(0, 18),
            packaging: String(v.packaging ?? "Özel Ambalaj").trim(),
            price: Math.max(1, Math.round(Number(v.price ?? 100))),
            compareAtPrice: v.compareAtPrice
              ? Math.round(Number(v.compareAtPrice))
              : undefined,
            unitPriceNote: String(v.unitPriceNote ?? "").trim(),
            stock: Math.max(0, Math.round(Number(v.stock ?? 0))),
            badge: v.badge ? String(v.badge).trim() : undefined,
          }))
        : row.variants;

    const specs = body.specs
      ? { ...(row.specs || {}), ...body.specs }
      : row.specs;

    await pool.query(
      `
      UPDATE products
      SET name = $1,
          subtitle = $2,
          category = $3,
          category_label = $4,
          badge = $5,
          featured = $6,
          active = $7,
          short_description = $8,
          full_description = $9,
          specs = $10::jsonb,
          images = $11::jsonb,
          variants = $12::jsonb,
          updated_at = NOW()
      WHERE id = $13
      `,
      [
        name,
        subtitle,
        category,
        categoryLabel,
        badge,
        featured,
        active,
        shortDescription,
        fullDescription,
        JSON.stringify(specs),
        JSON.stringify(images),
        JSON.stringify(variants),
        id,
      ]
    );

    const updatedProduct: Product = {
      id,
      slug: row.slug,
      name,
      subtitle,
      category,
      categoryLabel,
      badge: badge || undefined,
      featured,
      active,
      rating: Number(row.rating),
      reviewCount: Number(row.review_count),
      shortDescription,
      fullDescription,
      specs,
      tastingNotes: row.tasting_notes ?? [],
      usageSuggestions: row.usage_suggestions ?? [],
      images,
      variants,
      reviews: [],
    };

    await syncProductInventory(updatedProduct);

    return NextResponse.json({ ok: true, product: updatedProduct });
  } catch (err) {
    console.error("Update admin product error:", err);
    return NextResponse.json(
      { ok: false, error: "Ürün güncellenemedi." },
      { status: 500 }
    );
  }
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
      { ok: false, code: "FORBIDDEN", error: "Ürün silme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  await ensureSchema();
  const pool = getPool();

  const deleted = await pool.query(
    `DELETE FROM products WHERE id = $1 RETURNING id`,
    [id]
  );
  if (deleted.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Ürün bulunamadı." },
      { status: 404 }
    );
  }

  await pool.query(`DELETE FROM inventory WHERE product_id = $1`, [id]);

  return NextResponse.json({ ok: true, id });
}
