import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { OrderRecord } from "@/types/store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { order?: OrderRecord };
    const order = body.order;

    if (!order || !order.orderNumber || !order.customerName) {
      return NextResponse.json(
        { ok: false, error: "Geçersiz sipariş verisi." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();
    const user = await getCurrentUser();

    await pool.query(
      `
      INSERT INTO orders (
        order_number,
        user_id,
        created_at_label,
        estimated_delivery,
        customer_name,
        email,
        phone,
        city,
        address_masked,
        payment_method,
        carrier,
        tracking_code,
        stage,
        total_amount,
        items,
        events
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16::jsonb)
      ON CONFLICT (order_number) DO NOTHING
      `,
      [
        order.orderNumber,
        user ? user.id : null,
        order.createdAt,
        order.estimatedDelivery,
        order.customerName,
        order.email,
        order.phone,
        order.city,
        order.addressMasked,
        order.paymentMethod,
        order.carrier,
        order.trackingCode,
        order.stage,
        Math.round(order.totalAmount),
        JSON.stringify(order.items),
        JSON.stringify(order.events),
      ]
    );

    return NextResponse.json({ ok: true, order }, { status: 201 });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { ok: false, error: "Sipariş veritabanına kaydedilemedi." },
      { status: 500 }
    );
  }
}
