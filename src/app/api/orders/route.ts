import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { consumeUserQuota } from "@/lib/quota";
import { OrderRecord } from "@/types/store";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          code: "UNAUTHORIZED",
          error: "Sipariş oluşturmak için lütfen önce giriş yapın.",
        },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { order?: OrderRecord };
    const order = body.order;

    if (!order || !order.orderNumber || !order.customerName) {
      return NextResponse.json(
        { ok: false, error: "Geçersiz sipariş verisi." },
        { status: 400 }
      );
    }

    const quotaCheck = await consumeUserQuota(
      user.id,
      "order",
      `Sipariş Oluşturma (${order.orderNumber})`,
      { orderNumber: order.orderNumber, totalAmount: order.totalAmount }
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

    await ensureSchema();
    const pool = getPool();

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
        user.id,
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

    return NextResponse.json(
      { ok: true, order, quota: quotaCheck.quota },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { ok: false, error: "Sipariş veritabanına kaydedilemedi." },
      { status: 500 }
    );
  }
}
