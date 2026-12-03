import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import {
  calculateBusLogistics,
  DEFAULT_PREP_MINUTES,
  formatTrDateTime,
  ORIGIN_NAME,
} from "@/lib/logistics";
import {
  notifyAdminLowStock,
  notifyOrderReceived,
} from "@/lib/notifications";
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
      couponCode?: string | null;
      discountAmount?: number;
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

    await ensureSchema();
    const pool = getPool();

    const [cityFallback, districtFallback] = order.city
      .split("/")
      .map((s) => s.trim());
    const resolvedCity = body.shippingAddress?.city || cityFallback || "İstanbul";
    const resolvedDistrict =
      body.shippingAddress?.district || districtFallback || "Merkez";
    const resolvedAddress =
      body.shippingAddress?.fullAddress || order.addressMasked;

    // Calculate real distance & intercity bus travel ETA from Akhisar / Manisa
    const now = new Date();
    const logistics = calculateBusLogistics(resolvedCity, {
      orderDate: now,
      prepMinutes: DEFAULT_PREP_MINUTES, // 3 hours default preparation
    });

    const nowFormatted = formatTrDateTime(now);
    const shipAtFormatted = formatTrDateTime(new Date(logistics.shipAtIso));
    const arrivalFormatted = formatTrDateTime(
      new Date(logistics.estimatedArrivalIso)
    );

    const enrichedEvents: OrderRecord["events"] = [
      {
        stage: "received",
        title: "Siparişiniz Onaylandı",
        location: `${ORIGIN_NAME} — ATA Merkez`,
        timestamp: nowFormatted,
        description: `${order.paymentMethod} ile ödemeniz güvenle doğrulandı.`,
        completed: true,
      },
      {
        stage: "preparing",
        title: "Hazırlanıyor (3 Saatlik Dolum & Kırılmaz Paketleme)",
        location: "Akhisar Dolum & Lojistik Tesisi (Manisa)",
        timestamp: `Otomatik kargo çıkışı: ${shipAtFormatted}`,
        description:
          "Taze dolum ve hava kanallı kırılmaz paketleme yapılıyor. 3 saat dolduğunda (veya yönetici erken onaylarsa) otomatik kargoya verilecektir.",
        completed: true,
      },
      {
        stage: "shipped",
        title: "Kargoya Verildi",
        location: `${ORIGIN_NAME} → ${resolvedCity}`,
        timestamp: `Planlanan Çıkış: ${shipAtFormatted}`,
        description: `Mesafe ~${logistics.distanceKm} km • Şehirlerarası otobüs/karayolu yolculuğu ~${logistics.busDurationLabel} (${logistics.restStopsCount} mola dahil).`,
        completed: false,
      },
      {
        stage: "delivered",
        title: "Teslim Edildi",
        location: `${resolvedDistrict} / ${resolvedCity}`,
        timestamp: `Tahmini Varış: ${arrivalFormatted}`,
        description:
          "Şehirlerarası ulaşım ve +2 saat şube dağıtımı sonrası imza karşılığı teslimat.",
        completed: false,
      },
    ];

    const enrichedOrder: OrderRecord = {
      ...order,
      createdAt: nowFormatted,
      estimatedDelivery: logistics.estimatedArrivalLabel,
      stage: "preparing",
      originCity: ORIGIN_NAME,
      distanceKm: logistics.distanceKm,
      prepMinutes: logistics.prepMinutes,
      busTravelMinutes: logistics.busTravelMinutes,
      shipAt: logistics.shipAtIso,
      estimatedArrivalAt: logistics.estimatedArrivalIso,
      earlyShippedByAdmin: false,
      events: enrichedEvents,
    };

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
        origin_city,
        distance_km,
        prep_minutes,
        bus_travel_minutes,
        ship_at,
        estimated_arrival_at,
        early_shipped_by_admin,
        items,
        events
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
        $15, $16, $17, $18, $19, $20, FALSE, $21::jsonb, $22::jsonb
      )
      ON CONFLICT (order_number) DO NOTHING
      `,
      [
        enrichedOrder.orderNumber,
        user.id,
        enrichedOrder.createdAt,
        enrichedOrder.estimatedDelivery,
        enrichedOrder.customerName,
        enrichedOrder.email,
        enrichedOrder.phone,
        enrichedOrder.city,
        enrichedOrder.addressMasked,
        enrichedOrder.paymentMethod,
        enrichedOrder.carrier,
        enrichedOrder.trackingCode,
        enrichedOrder.stage,
        Math.round(enrichedOrder.totalAmount),
        ORIGIN_NAME,
        logistics.distanceKm,
        logistics.prepMinutes,
        logistics.busTravelMinutes,
        logistics.shipAtIso,
        logistics.estimatedArrivalIso,
        JSON.stringify(enrichedOrder.items),
        JSON.stringify(enrichedOrder.events),
      ]
    );

    // 1. Auto-issue Turkish E-Arşiv invoice (%1 food VAT)
    const invoiceNumber = enrichedOrder.orderNumber.replace(
      /^ATA-|^OLEA-/,
      "FAT-"
    );
    const totalAmount = Math.round(enrichedOrder.totalAmount);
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
        enrichedOrder.orderNumber,
        enrichedOrder.customerName,
        enrichedOrder.email,
        enrichedOrder.addressMasked,
        subtotalAmount,
        taxAmount,
        totalAmount,
      ]
    );

    // 2. Save shipping address into addresses directory
    await pool.query(
      `
      INSERT INTO addresses (
        user_id, customer_name, email, phone, title, city, district, full_address, is_default
      )
      VALUES ($1, $2, $3, $4, 'Teslimat Adresi', $5, $6, $7, TRUE)
      `,
      [
        user.id,
        enrichedOrder.customerName,
        enrichedOrder.email,
        enrichedOrder.phone,
        resolvedCity,
        resolvedDistrict,
        resolvedAddress,
      ]
    );

    // 3. Decrement inventory stock, increment sold_count, and collect critical low-stock items
    const triggeredLowStock: {
      variantId: string;
      productName: string;
      variantLabel: string;
      stock: number;
      minThreshold: number;
    }[] = [];

    for (const item of enrichedOrder.items) {
      const updatedInv = await pool.query<{
        variant_id: string;
        product_name: string;
        variant_label: string;
        stock: number;
        min_threshold: number;
      }>(
        `
        UPDATE inventory
        SET stock = GREATEST(0, stock - $1),
            sold_count = sold_count + $1,
            updated_at = NOW()
        WHERE product_name = $2 AND variant_label = $3
        RETURNING variant_id, product_name, variant_label, stock, min_threshold
        `,
        [item.quantity, item.name, item.variantLabel]
      );

      for (const invRow of updatedInv.rows) {
        if (Number(invRow.stock) <= Number(invRow.min_threshold)) {
          triggeredLowStock.push({
            variantId: invRow.variant_id,
            productName: invRow.product_name,
            variantLabel: invRow.variant_label,
            stock: Number(invRow.stock),
            minThreshold: Number(invRow.min_threshold),
          });
        }
      }
    }

    // 4. Record coupon redemption if a campaign coupon was used
    if (body.couponCode && String(body.couponCode).trim()) {
      const code = String(body.couponCode).trim().toUpperCase();
      await pool.query(
        `UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = $1`,
        [code]
      );
      await pool.query(
        `
        INSERT INTO coupon_redemptions (coupon_code, user_id, order_number, discount_amount)
        VALUES ($1, $2, $3, $4)
        `,
        [
          code,
          user.id,
          enrichedOrder.orderNumber,
          Math.max(0, Math.round(Number(body.discountAmount ?? 0))),
        ]
      ).catch(() => {});
    }

    // 5. Trigger automatic notifications (order receipt to customer + low stock to admin)
    await Promise.allSettled([
      notifyOrderReceived(enrichedOrder),
      triggeredLowStock.length > 0
        ? notifyAdminLowStock(triggeredLowStock)
        : Promise.resolve(),
    ]);

    return NextResponse.json(
      { ok: true, order: enrichedOrder, invoiceNumber },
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
