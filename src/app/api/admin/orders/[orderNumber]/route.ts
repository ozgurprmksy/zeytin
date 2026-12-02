import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DbOrderRow, ensureSchema, getPool, rowToOrderRecord } from "@/lib/db";
import { ShipmentStage } from "@/types/store";

const STAGE_ORDER: ShipmentStage[] = [
  "received",
  "preparing",
  "shipped",
  "delivered",
];

interface RouteContext {
  params: Promise<{ orderNumber: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Sipariş durumu güncelleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { orderNumber } = await context.params;
  const body = (await request.json()) as { stage?: ShipmentStage };
  const nextStage = body.stage;

  if (!nextStage || !STAGE_ORDER.includes(nextStage)) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kargo aşaması." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const existingRes = await pool.query<DbOrderRow>(
    `
    SELECT
      order_number, created_at_label, estimated_delivery, customer_name,
      email, phone, city, address_masked, payment_method, carrier,
      tracking_code, stage, total_amount, items, events
    FROM orders
    WHERE order_number = $1
    LIMIT 1
    `,
    [orderNumber]
  );

  if (existingRes.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Sipariş bulunamadı." },
      { status: 404 }
    );
  }

  const order = rowToOrderRecord(existingRes.rows[0]);
  const targetIdx = STAGE_ORDER.indexOf(nextStage);
  const updatedEvents = order.events.map((ev) => {
    const evIdx = STAGE_ORDER.indexOf(ev.stage);
    return {
      ...ev,
      completed: evIdx <= targetIdx,
    };
  });

  await pool.query(
    `UPDATE orders SET stage = $1, events = $2::jsonb WHERE order_number = $3`,
    [nextStage, JSON.stringify(updatedEvents), orderNumber]
  );

  return NextResponse.json({
    ok: true,
    order: {
      ...order,
      stage: nextStage,
      events: updatedEvents,
    },
  });
}
