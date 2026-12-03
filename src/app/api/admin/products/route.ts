import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { getAllProductsFromDb, syncProductInventory } from "@/lib/catalogDb";
import { CATEGORY_OPTIONS } from "@/data/products";
import { Product, ProductCategory, ProductVariant } from "@/types/store";

function slugifyTr(input: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    Ç: "c",
    Ğ: "g",
    Ö: "o",
    Ş: "s",
    Ü: "u",
  };
  return input
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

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

  const products = await getAllProductsFromDb({ includeInactive: true });
  return NextResponse.json({ ok: true, products });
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
      { ok: false, code: "FORBIDDEN", error: "Ürün ekleme yetkiniz yok." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const subtitle = String(body.subtitle ?? "").trim();
    const category = String(body.category ?? "erken-hasat").trim() as Exclude<
      ProductCategory,
      "tumu"
    >;
    const categoryMeta =
      CATEGORY_OPTIONS.find((c) => c.id === category) ?? CATEGORY_OPTIONS[1];
    const badge = String(body.badge ?? "").trim() || undefined;
    const featured = Boolean(body.featured);
    const shortDescription = String(body.shortDescription ?? "").trim();
    const fullDescription =
      String(body.fullDescription ?? "").trim() || shortDescription;
    const imageUrl =
      String(body.imageUrl ?? "").trim() || "/images/early-harvest-bottle.jpg";

    if (name.length < 3) {
      return NextResponse.json(
        { ok: false, error: "Ürün adı en az 3 karakter olmalıdır." },
        { status: 400 }
      );
    }

    const rawVariants: ProductVariant[] =
      Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants.map((v: Partial<ProductVariant>, idx: number) => ({
            id:
              String(v.id ?? "").trim() ||
              `var-${Date.now().toString(36)}-${idx + 1}`,
            label: String(v.label ?? "500 ml Cam Şişe").trim(),
            shortLabel:
              String(v.shortLabel ?? v.label ?? "500 ml").trim().slice(0, 18),
            packaging: String(v.packaging ?? "Özel Koruyucu Ambalaj").trim(),
            price: Math.max(1, Math.round(Number(v.price ?? 450))),
            compareAtPrice: v.compareAtPrice
              ? Math.round(Number(v.compareAtPrice))
              : undefined,
            unitPriceNote: String(v.unitPriceNote ?? "2026 Hasat").trim(),
            stock: Math.max(0, Math.round(Number(v.stock ?? 25))),
            badge: v.badge ? String(v.badge).trim() : undefined,
          }))
        : [
            {
              id: `var-${Date.now().toString(36)}-1`,
              label: "500 ml Koyu Cam Şişe",
              shortLabel: "500 ml",
              packaging: "UV Korumalı Cam Şişe",
              price: Math.max(1, Math.round(Number(body.price ?? 490))),
              unitPriceNote: "2026 Sezonu",
              stock: Math.max(0, Math.round(Number(body.stock ?? 30))),
            },
          ];

    await ensureSchema();
    const pool = getPool();

    const baseSlug = slugifyTr(body.slug ? String(body.slug) : name) || `urun-${Date.now()}`;
    const existingSlug = await pool.query(
      `SELECT id FROM products WHERE slug = $1 LIMIT 1`,
      [baseSlug]
    );
    const slug =
      existingSlug.rows.length > 0
        ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`
        : baseSlug;

    const id = `ata-${Date.now().toString(36)}`;
    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images
        : [
            {
              url: imageUrl,
              alt: name,
              caption: subtitle || name,
            },
          ];

    const specs = {
      harvestYear: String(body.specs?.harvestYear || "2026 Yeni Hasat"),
      acidity: String(body.specs?.acidity || "%0.30 Oleik Asit"),
      extractionMethod: String(body.specs?.extractionMethod || "22°C Soğuk Sıkım"),
      origin: String(body.specs?.origin || "Ayvalık, Balıkesir"),
      oliveVariety: String(body.specs?.oliveVariety || "Kuzey Ege Ayvalık"),
      polyphenol: body.specs?.polyphenol
        ? String(body.specs.polyphenol)
        : undefined,
      shelfLife: String(body.specs?.shelfLife || "24 ay"),
      storage: String(
        body.specs?.storage ||
          "Serin, güneş görmeyen ortamda kapağı kapalı saklayınız."
      ),
    };

    const tastingNotes =
      Array.isArray(body.tastingNotes) && body.tastingNotes.length > 0
        ? body.tastingNotes.map(String)
        : ["Taze Kuzey Ege meyvemsiliği", "Dengeli doğal aroma"];

    const usageSuggestions =
      Array.isArray(body.usageSuggestions) && body.usageSuggestions.length > 0
        ? body.usageSuggestions.map(String)
        : ["Kahvaltılarda ve soğuk mezelerde çiğ tüketim", "Salatalara son dokunuş"];

    await pool.query(
      `
      INSERT INTO products (
        id, slug, name, subtitle, category, category_label, badge,
        featured, active, rating, review_count, short_description, full_description,
        specs, tasting_notes, usage_suggestions, images, variants
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, TRUE, 5.0, 0, $9, $10,
        $11::jsonb, $12::jsonb, $13::jsonb, $14::jsonb, $15::jsonb
      )
      `,
      [
        id,
        slug,
        name,
        subtitle || "Kuzey Ege • Doğal Üretim",
        category,
        categoryMeta.label,
        badge ?? null,
        featured,
        shortDescription || name,
        fullDescription || name,
        JSON.stringify(specs),
        JSON.stringify(tastingNotes),
        JSON.stringify(usageSuggestions),
        JSON.stringify(images),
        JSON.stringify(rawVariants),
      ]
    );

    const product: Product = {
      id,
      slug,
      name,
      subtitle: subtitle || "Kuzey Ege • Doğal Üretim",
      category,
      categoryLabel: categoryMeta.label,
      badge,
      featured,
      active: true,
      rating: 5.0,
      reviewCount: 0,
      shortDescription: shortDescription || name,
      fullDescription: fullDescription || name,
      specs,
      tastingNotes,
      usageSuggestions,
      images,
      variants: rawVariants,
      reviews: [],
    };

    await syncProductInventory(product);

    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (err) {
    console.error("Create admin product error:", err);
    return NextResponse.json(
      { ok: false, error: "Ürün oluşturulamadı." },
      { status: 500 }
    );
  }
}
