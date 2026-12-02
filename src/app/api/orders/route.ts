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

    const body = (await request.json()) as {
      order?: OrderRecord;
      shippingAddress?: {
        city?: string;
        district?: string;
        fullAddress?: string;
      };
    };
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

    // 1. Auto-issue Turkish E-Arşiv invoice (%1 food VAT)
    const invoiceNumber = order.orderNumber.replace(/^ATA-|^OLEA-/, "FAT-");
    const totalAmount = Math.round(order.totalAmount);
    const taxAmount = Math.max(1, Math.round(totalAmount * 0.01));
    const subtotalAmount = Math.max(0, totalAmount - taxAmount);

    await pool.query(
      `
      INSERT INTO invoices (
        invoice_number, order_number, customer_name, email, tax_no,
        billing_address, subtotal, tax_rate, tax_amount, total_amount, status
      )
      VALUES ($1, $2, $3, $4, '11111111111', $5, $6, 1, $7, $8, 'issued')
      ON CONFLICT (order_number) DO NOTHING
      `,
      [
        invoiceNumber,
        order.orderNumber,
        order.customerName,
        order.email,
        order.addressMasked,
        subtotalAmount,
        taxAmount,
        totalAmount,
      ]
    );

    // 2. Save shipping address into addresses directory
    const [cityFallback, districtFallback] = order.city
      .split("/")
      .map((s) => s.trim());
    const resolvedCity = body.shippingAddress?.city || cityFallback || "İstanbul";
    const resolvedDistrict =
      body.shippingAddress?.district || districtFallback || "Merkez";
    const resolvedAddress =
      body.shippingAddress?.fullAddress || order.addressMasked;

    await pool.query(
      `
      INSERT INTO addresses (
        user_id, customer_name, email, phone, title, city, district, full_address, is_default
      )
      VALUES ($1, $2, $3, $4, 'Teslimat Adresi', $5, $6, $7, TRUE)
      `,
      [
        user.id,
        order.customerName,
        order.email,
        order.phone,
        resolvedCity,
        resolvedDistrict,
        resolvedAddress,
      ]
    );

    // 3. Decrement inventory stock and increment sold_count for ordered items
    for (const item of order.items) {
      await pool.query(
        `
        UPDATE inventory
        SET stock = GREATEST(0, stock - $1),
            sold_count = sold_count + $1,
            updated_at = NOW()
        WHERE product_name = $2 AND variant_label = $3
        `,
        [item.quantity, item.name, item.variantLabel]
      );
    }

    return NextResponse.json(
      { ok: true, order, invoiceNumber, quota: quotaCheck.quota },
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
