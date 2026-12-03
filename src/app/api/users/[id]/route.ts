import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DbOrderRow,
  ensureSchema,
  getPool,
  ORDER_SELECT_COLUMNS,
  syncOrdersAutoShip,
} from "@/lib/db";
import { getUserQuota } from "@/lib/quota";
import { getAllProductsFromDb } from "@/lib/catalogDb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kullanıcı kimliği." },
      { status: 400 }
    );
  }

  if (currentUser.id !== targetId && currentUser.role !== "admin") {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN",
        error: "Yalnızca kendi kişisel yönetim sayfanıza erişebilirsiniz.",
      },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const userRes = await pool.query<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    role: string;
    email_verified: boolean;
    created_at: Date;
  }>(
    `SELECT id, full_name, email, phone, role, email_verified, created_at FROM users WHERE id = $1 LIMIT 1`,
    [targetId]
  );

  if (userRes.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Kullanıcı bulunamadı." },
      { status: 404 }
    );
  }

  const u = userRes.rows[0];
  const [ordersRes, quota, addressesRes, favoritesRes, allProducts, quizRes] =
    await Promise.all([
      pool.query<DbOrderRow>(
        `
        SELECT ${ORDER_SELECT_COLUMNS}
        FROM orders
        WHERE user_id = $1 OR LOWER(email) = LOWER($2)
        ORDER BY created_at DESC
        LIMIT 25
        `,
        [targetId, u.email]
      ),
      getUserQuota(targetId),
      pool.query(
        `
        SELECT id, user_id, customer_name, email, phone, title, city, district, full_address, is_default, created_at
        FROM addresses
        WHERE user_id = $1
        ORDER BY is_default DESC, created_at DESC
        `,
        [targetId]
      ),
      pool.query<{ product_id: string }>(
        `SELECT product_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC`,
        [targetId]
      ),
      getAllProductsFromDb({ includeInactive: false }),
      pool.query(
        `
        SELECT id, score, total_questions, badge_title, badge_level, coupon_code, discount_percent, completed_at
        FROM quiz_attempts
        WHERE user_id = $1 AND score >= 3
        ORDER BY score DESC, completed_at DESC
        LIMIT 1
        `,
        [targetId]
      ),
    ]);

  const syncedOrders = await syncOrdersAutoShip(ordersRes.rows);
  const favoriteIds = new Set(favoritesRes.rows.map((f) => f.product_id));
  const favoriteProducts = allProducts.filter((p) => favoriteIds.has(p.id));
  const quizRow = quizRes.rows[0];
  const quizBadge = quizRow
    ? {
        id: Number(quizRow.id),
        score: Number(quizRow.score),
        totalQuestions: Number(quizRow.total_questions),
        badgeTitle: quizRow.badge_title,
        badgeLevel: quizRow.badge_level,
        couponCode: quizRow.coupon_code,
        discountPercent: Number(quizRow.discount_percent),
        completedAt: new Date(quizRow.completed_at).toISOString(),
      }
    : null;

  return NextResponse.json({
    ok: true,
    profile: {
      id: Number(u.id),
      fullName: u.full_name,
      email: u.email,
      phone: u.phone ?? "",
      role: u.role === "admin" ? "admin" : "user",
      emailVerified: Boolean(u.email_verified),
      createdAt: new Date(u.created_at).toISOString(),
    },
    orders: syncedOrders,
    quota,
    quizBadge,
    addresses: addressesRes.rows.map((a) => ({
      id: Number(a.id),
      userId: a.user_id !== null ? Number(a.user_id) : null,
      customerName: a.customer_name,
      email: a.email,
      phone: a.phone,
      title: a.title,
      city: a.city,
      district: a.district,
      fullAddress: a.full_address,
      isDefault: Boolean(a.is_default),
      createdAt: new Date(a.created_at).toISOString(),
    })),
    favorites: favoriteProducts,
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kullanıcı kimliği." },
      { status: 400 }
    );
  }

  if (currentUser.id !== targetId && currentUser.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Bu profili güncelleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const fullName = String(body.fullName ?? "").trim();
  const phone = String(body.phone ?? "").trim();

  if (fullName.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Ad soyad en az 2 karakter olmalıdır." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const updated = await pool.query<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    role: string;
    created_at: Date;
  }>(
    `
    UPDATE users
    SET full_name = $1, phone = $2
    WHERE id = $3
    RETURNING id, full_name, email, phone, role, email_verified, created_at
    `,
    [fullName, phone, targetId]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Kullanıcı bulunamadı." },
      { status: 404 }
    );
  }

  const row = updated.rows[0];
  return NextResponse.json({
    ok: true,
    profile: {
      id: Number(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone ?? "",
      role: row.role === "admin" ? "admin" : "user",
      emailVerified: Boolean((row as unknown as { email_verified?: boolean }).email_verified),
      createdAt: new Date(row.created_at).toISOString(),
    },
  });
}
