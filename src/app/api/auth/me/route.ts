import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DbOrderRow, ensureSchema, getPool, rowToOrderRecord } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: true, user: null, orders: [] });
    }

    await ensureSchema();
    const pool = getPool();
    const { rows } = await pool.query<DbOrderRow>(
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
      [user.id, user.email]
    );

    return NextResponse.json({
      ok: true,
      user,
      orders: rows.map(rowToOrderRecord),
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ ok: true, user: null, orders: [] });
  }
}
