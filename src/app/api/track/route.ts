import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DbOrderRow, ensureSchema, getPool, rowToOrderRecord } from "@/lib/db";
import { consumeUserQuota, getUserQuota } from "@/lib/quota";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        code: "UNAUTHORIZED",
        error: "Kargo sorgulama işlemi yalnızca giriş yapmış üyelere açıktır.",
      },
      { status: 401 }
    );
  }

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const consume = request.nextUrl.searchParams.get("consume") === "1";
  const trimmed = query.trim();

  if (!trimmed) {
    return NextResponse.json(
      { ok: false, error: "Lütfen sipariş numarası, telefon veya e-posta girin." },
      { status: 400 }
    );
  }

  let quota = await getUserQuota(user.id);

  if (consume) {
    const quotaCheck = await consumeUserQuota(
      user.id,
      "track",
      `Kargo Sorgulama (${trimmed})`,
      { query: trimmed }
    );
    if (!quotaCheck.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "QUOTA_EXCEEDED",
          error: quotaCheck.error,
          quota: quotaCheck.quota,
        },
        { status: 429 }
      );
    }
    quota = quotaCheck.quota;
  }

  try {
    await ensureSchema();
    const pool = getPool();
    const normalized = trimmed.toLowerCase().replace(/\s+/g, "");
    const digits = normalized.replace(/\D/g, "");

    const { rows } = await pool.query<DbOrderRow>(
      `
      SELECT
        order_number, created_at_label, estimated_delivery, customer_name,
        email, phone, city, address_masked, payment_method, carrier,
        tracking_code, stage, total_amount, items, events
      FROM orders
      WHERE LOWER(REPLACE(order_number, ' ', '')) = $1
         OR LOWER(REPLACE(email, ' ', '')) = $1
         OR ($2 <> '' AND LENGTH($2) >= 7 AND REGEXP_REPLACE(phone, '[^0-9]', '', 'g') LIKE '%' || $2)
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [normalized, digits]
    );

    if (rows.length > 0) {
      return NextResponse.json({
        ok: true,
        order: rowToOrderRecord(rows[0]),
        quota,
      });
    }
  } catch (err) {
    console.error("Postgres track query failed:", err);
    return NextResponse.json(
      { ok: false, error: "Kargo veritabanına ulaşılırken bir hata oluştu." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: false, error: "Bu bilgilere ait bir gönderi bulunamadı.", quota },
    { status: 404 }
  );
}
