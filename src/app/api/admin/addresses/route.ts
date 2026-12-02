import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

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
      { ok: false, code: "FORBIDDEN", error: "Adres ekleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const customerName = String(body.customerName ?? "").trim();
  const email = String(body.email ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const title = String(body.title ?? "Teslimat Adresi").trim() || "Teslimat Adresi";
  const city = String(body.city ?? "").trim();
  const district = String(body.district ?? "Merkez").trim() || "Merkez";
  const fullAddress = String(body.fullAddress ?? "").trim();

  if (!customerName || !city || !fullAddress) {
    return NextResponse.json(
      { ok: false, error: "Müşteri adı, il ve açık adres alanları zorunludur." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const inserted = await pool.query(
    `
    INSERT INTO addresses (
      user_id, customer_name, email, phone, title, city, district, full_address, is_default
    )
    VALUES (NULL, $1, $2, $3, $4, $5, $6, $7, FALSE)
    RETURNING id, customer_name, email, phone, title, city, district, full_address, created_at
    `,
    [customerName, email || "-", phone || "-", title, city, district, fullAddress]
  );

  return NextResponse.json(
    { ok: true, address: inserted.rows[0] },
    { status: 201 }
  );
}
