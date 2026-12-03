import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (user.id !== targetId && user.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Bu adreslere erişim yetkiniz yok." },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query(
    `
    SELECT id, user_id, customer_name, email, phone, title, city, district, full_address, is_default, created_at
    FROM addresses
    WHERE user_id = $1
    ORDER BY is_default DESC, created_at DESC
    `,
    [targetId]
  );

  return NextResponse.json({
    ok: true,
    addresses: rows.map((a) => ({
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
  });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const targetId = Number(id);
  if (user.id !== targetId && user.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Bu hesaba adres ekleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const title = String(body.title ?? "Ev Adresi").trim() || "Ev Adresi";
  const customerName = String(body.customerName ?? user.fullName).trim();
  const phone = String(body.phone ?? user.phone).trim();
  const city = String(body.city ?? "").trim();
  const district = String(body.district ?? "").trim() || "Merkez";
  const fullAddress = String(body.fullAddress ?? "").trim();
  const isDefault = Boolean(body.isDefault);

  if (!city || fullAddress.length < 6) {
    return NextResponse.json(
      { ok: false, error: "İl ve en az 6 karakterlik açık adres zorunludur." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  if (isDefault) {
    await pool.query(
      `UPDATE addresses SET is_default = FALSE WHERE user_id = $1`,
      [targetId]
    );
  }

  const inserted = await pool.query(
    `
    INSERT INTO addresses (
      user_id, customer_name, email, phone, title, city, district, full_address, is_default
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id, user_id, customer_name, email, phone, title, city, district, full_address, is_default, created_at
    `,
    [
      targetId,
      customerName || user.fullName,
      user.email,
      phone,
      title,
      city,
      district,
      fullAddress,
      isDefault,
    ]
  );

  const a = inserted.rows[0];
  return NextResponse.json(
    {
      ok: true,
      address: {
        id: Number(a.id),
        userId: Number(a.user_id),
        customerName: a.customer_name,
        email: a.email,
        phone: a.phone,
        title: a.title,
        city: a.city,
        district: a.district,
        fullAddress: a.full_address,
        isDefault: Boolean(a.is_default),
        createdAt: new Date(a.created_at).toISOString(),
      },
    },
    { status: 201 }
  );
}
