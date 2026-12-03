import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string; addressId: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id, addressId } = await context.params;
  const targetId = Number(id);
  const addrId = Number(addressId);

  if (user.id !== targetId && user.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Yetkiniz yok." },
      { status: 403 }
    );
  }

  const body = await request.json();
  await ensureSchema();
  const pool = getPool();

  if (body.isDefault) {
    await pool.query(
      `UPDATE addresses SET is_default = FALSE WHERE user_id = $1`,
      [targetId]
    );
  }

  const updated = await pool.query(
    `
    UPDATE addresses
    SET title = COALESCE($1, title),
        city = COALESCE($2, city),
        district = COALESCE($3, district),
        full_address = COALESCE($4, full_address),
        phone = COALESCE($5, phone),
        is_default = COALESCE($6, is_default)
    WHERE id = $7 AND user_id = $8
    RETURNING id, user_id, customer_name, email, phone, title, city, district, full_address, is_default, created_at
    `,
    [
      body.title ? String(body.title).trim() : null,
      body.city ? String(body.city).trim() : null,
      body.district ? String(body.district).trim() : null,
      body.fullAddress ? String(body.fullAddress).trim() : null,
      body.phone !== undefined ? String(body.phone).trim() : null,
      typeof body.isDefault === "boolean" ? body.isDefault : null,
      addrId,
      targetId,
    ]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Adres bulunamadı." },
      { status: 404 }
    );
  }

  const a = updated.rows[0];
  return NextResponse.json({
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
  });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const { id, addressId } = await context.params;
  const targetId = Number(id);
  const addrId = Number(addressId);

  if (user.id !== targetId && user.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Yetkiniz yok." },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  const deleted = await pool.query(
    `DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING id`,
    [addrId, targetId]
  );

  if (deleted.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Adres bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, id: addrId });
}
