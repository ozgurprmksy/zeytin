import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DbOrderRow, ensureSchema, getPool, rowToOrderRecord } from "@/lib/db";
import { getUserQuota } from "@/lib/quota";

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
    created_at: Date;
  }>(
    `SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = $1 LIMIT 1`,
    [targetId]
  );

  if (userRes.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Kullanıcı bulunamadı." },
      { status: 404 }
    );
  }

  const u = userRes.rows[0];
  const [ordersRes, quota] = await Promise.all([
    pool.query<DbOrderRow>(
      `
      SELECT
        order_number, created_at_label, estimated_delivery, customer_name,
        email, phone, city, address_masked, payment_method, carrier,
        tracking_code, stage, total_amount, items, events
      FROM orders
      WHERE user_id = $1 OR LOWER(email) = LOWER($2)
      ORDER BY created_at DESC
      LIMIT 25
      `,
      [targetId, u.email]
    ),
    getUserQuota(targetId),
  ]);

  return NextResponse.json({
    ok: true,
    profile: {
      id: Number(u.id),
      fullName: u.full_name,
      email: u.email,
      phone: u.phone ?? "",
      role: u.role === "admin" ? "admin" : "user",
      createdAt: new Date(u.created_at).toISOString(),
    },
    orders: ordersRes.rows.map(rowToOrderRecord),
    quota,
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
    RETURNING id, full_name, email, phone, role, created_at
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
      createdAt: new Date(row.created_at).toISOString(),
    },
  });
}
