import { ensureSchema, getPool } from "@/lib/db";
import { PRODUCTS } from "@/data/products";
import {
  Product,
  ProductCategory,
  ProductImage,
  ProductReview,
  ProductSpecs,
  ProductVariant,
} from "@/types/store";

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  category_label: string;
  badge: string | null;
  featured: boolean;
  active: boolean;
  rating: string | number;
  review_count: number;
  short_description: string;
  full_description: string;
  specs: ProductSpecs;
  tasting_notes: string[];
  usage_suggestions: string[];
  images: ProductImage[];
  variants: ProductVariant[];
}

interface DbReviewRow {
  id: string;
  product_id: string;
  author: string;
  city: string;
  rating: number;
  date_label: string;
  verified: boolean;
  variant_label: string;
  title: string;
  comment: string;
  helpful_count: number;
  photos: string[];
  status: "pending" | "approved" | "rejected";
  created_at: Date;
}

function mapReviewRow(row: DbReviewRow): ProductReview {
  return {
    id: row.id,
    productId: row.product_id,
    author: row.author,
    city: row.city,
    rating: Number(row.rating),
    date: row.date_label,
    verified: Boolean(row.verified),
    variantLabel: row.variant_label,
    title: row.title,
    comment: row.comment,
    helpfulCount: Number(row.helpful_count ?? 0),
    photos: Array.isArray(row.photos) && row.photos.length > 0 ? row.photos : undefined,
    status: row.status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  };
}

function hydrateProduct(
  row: DbProductRow,
  stockMap: Map<string, { stock: number; price: number }>,
  reviews: ProductReview[]
): Product {
  const variants: ProductVariant[] = (Array.isArray(row.variants) ? row.variants : []).map(
    (v) => {
      const inv = stockMap.get(v.id);
      return {
        ...v,
        stock: inv ? inv.stock : Number(v.stock ?? 0),
        price: inv ? inv.price : Number(v.price ?? 0),
      };
    }
  );

  // Compute dynamic rating/review count incorporating newly approved DB reviews
  const approvedCount = reviews.length;
  const baseCount = Number(row.review_count ?? 0);
  const effectiveReviewCount = Math.max(baseCount, approvedCount);
  const avgRating =
    approvedCount > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / approvedCount
          ).toFixed(1)
        )
      : Number(row.rating ?? 4.9);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category as Exclude<ProductCategory, "tumu">,
    categoryLabel: row.category_label,
    badge: row.badge || undefined,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    rating: approvedCount > 0 ? avgRating : Number(row.rating ?? 4.9),
    reviewCount: effectiveReviewCount,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    specs: row.specs ?? {
      harvestYear: "2026 Sezonu",
      acidity: "%0.30",
      extractionMethod: "Soğuk Sıkım",
      origin: "Akhisar, Manisa",
      oliveVariety: "Akhisar",
      shelfLife: "24 ay",
      storage: "Serin ve ışıksız ortamda muhafaza ediniz.",
    },
    tastingNotes: Array.isArray(row.tasting_notes) ? row.tasting_notes : [],
    usageSuggestions: Array.isArray(row.usage_suggestions)
      ? row.usage_suggestions
      : [],
    images:
      Array.isArray(row.images) && row.images.length > 0
        ? row.images
        : [
            {
              url: "/images/early-harvest-bottle.jpg",
              alt: row.name,
              caption: row.name,
            },
          ],
    variants,
    reviews,
  };
}

export async function getAllProductsFromDb(options?: {
  includeInactive?: boolean;
}): Promise<Product[]> {
  try {
    await ensureSchema();
    const pool = getPool();

    const whereClause = options?.includeInactive ? "" : "WHERE active = TRUE";
    const [productsRes, inventoryRes, reviewsRes] = await Promise.all([
      pool.query<DbProductRow>(
        `SELECT * FROM products ${whereClause} ORDER BY featured DESC, created_at ASC`
      ),
      pool.query<{ variant_id: string; stock: number; price: number }>(
        `SELECT variant_id, stock, price FROM inventory`
      ),
      pool.query<DbReviewRow>(
        `
        SELECT * FROM reviews
        WHERE status = 'approved'
        ORDER BY helpful_count DESC, created_at DESC
        `
      ),
    ]);

    const stockMap = new Map<string, { stock: number; price: number }>();
    for (const inv of inventoryRes.rows) {
      stockMap.set(inv.variant_id, {
        stock: Number(inv.stock),
        price: Number(inv.price),
      });
    }

    const reviewsByProduct = new Map<string, ProductReview[]>();
    for (const r of reviewsRes.rows) {
      const list = reviewsByProduct.get(r.product_id) ?? [];
      list.push(mapReviewRow(r));
      reviewsByProduct.set(r.product_id, list);
    }

    return productsRes.rows.map((row) =>
      hydrateProduct(row, stockMap, reviewsByProduct.get(row.id) ?? [])
    );
  } catch (err) {
    console.error("getAllProductsFromDb fallback to static seed:", err);
    return PRODUCTS;
  }
}

export async function getProductBySlugFromDb(
  slug: string
): Promise<Product | null> {
  try {
    await ensureSchema();
    const pool = getPool();

    const prodRes = await pool.query<DbProductRow>(
      `SELECT * FROM products WHERE slug = $1 AND active = TRUE LIMIT 1`,
      [slug]
    );
    if (prodRes.rows.length === 0) return null;
    const row = prodRes.rows[0];

    const [invRes, revRes] = await Promise.all([
      pool.query<{ variant_id: string; stock: number; price: number }>(
        `SELECT variant_id, stock, price FROM inventory WHERE product_id = $1`,
        [row.id]
      ),
      pool.query<DbReviewRow>(
        `
        SELECT * FROM reviews
        WHERE product_id = $1 AND status = 'approved'
        ORDER BY created_at DESC, helpful_count DESC
        `,
        [row.id]
      ),
    ]);

    const stockMap = new Map<string, { stock: number; price: number }>();
    for (const inv of invRes.rows) {
      stockMap.set(inv.variant_id, {
        stock: Number(inv.stock),
        price: Number(inv.price),
      });
    }

    return hydrateProduct(row, stockMap, revRes.rows.map(mapReviewRow));
  } catch (err) {
    console.error("getProductBySlugFromDb fallback:", err);
    return PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}

export async function syncProductInventory(product: Product): Promise<void> {
  await ensureSchema();
  const pool = getPool();

  for (const variant of product.variants) {
    await pool.query(
      `
      INSERT INTO inventory (
        variant_id, product_id, product_name, variant_label,
        category_label, price, stock, min_threshold, sold_count
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 15, 0)
      ON CONFLICT (variant_id) DO UPDATE
      SET product_id = EXCLUDED.product_id,
          product_name = EXCLUDED.product_name,
          variant_label = EXCLUDED.variant_label,
          category_label = EXCLUDED.category_label,
          price = EXCLUDED.price,
          stock = EXCLUDED.stock,
          updated_at = NOW();
      `,
      [
        variant.id,
        product.id,
        product.name,
        variant.label,
        product.categoryLabel,
        Math.round(variant.price),
        Math.max(0, Math.round(variant.stock)),
      ]
    );
  }
}
