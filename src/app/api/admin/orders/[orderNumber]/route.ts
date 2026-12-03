import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DbOrderRow,
  ensureSchema,
  getPool,
  ORDER_SELECT_COLUMNS,
  rowToOrderRecord,
} from "@/lib/db";
import {
  calculateBusLogistics,
  formatTrDateTime,
  ORIGIN_NAME,
} from "@/lib/logistics";
import { notifyOrderShipped } from "@/lib/notifications";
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
      {
        ok: false,
        code: "FORBIDDEN",
        error: "Sipariş durumu güncelleme yetkiniz yok.",
      },
      { status: 403 }
    );
  }

  const { orderNumber } = await context.params;
  const body = (await request.json()) as {
    stage?: ShipmentStage;
    shipNowEarly?: boolean;
    prepMinutes?: number;
  };

  await ensureSchema();
  const pool = getPool();

  const existingRes = await pool.query<DbOrderRow>(
    `
    SELECT ${ORDER_SELECT_COLUMNS}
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

  const row = existingRes.rows[0];
  const order = rowToOrderRecord(row);
  const createdDate = row.created_at ? new Date(row.created_at) : new Date();

  // CASE 1: Admin marks order as prepared early (<3 hours) and ships immediately!
  if (body.shipNowEarly) {
    const now = new Date();
    const elapsedMinutes = Math.max(
      1,
      Math.round((now.getTime() - createdDate.getTime()) / 60_000)
    );
    const logistics = calculateBusLogistics(order.city, {
      orderDate: createdDate,
      prepMinutes: Math.min(elapsedMinutes, 180),
      shipAt: now,
    });

    const trackingCode =
      order.trackingCode && order.trackingCode.startsWith("YK-")
        ? order.trackingCode
        : `YK-${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    const nowFormatted = formatTrDateTime(now);
    const arrivalFormatted = formatTrDateTime(
      new Date(logistics.estimatedArrivalIso)
    );

    const updatedEvents = order.events.map((ev) => {
      if (ev.stage === "received") return { ...ev, completed: true };
      if (ev.stage === "preparing") {
        return {
          ...ev,
          title: "Erken Hazırlandı (Yönetici Onayı)",
          timestamp: nowFormatted,
          description:
            "3 saatlik standart süre dolmadan hazırlanarak kargo çıkışına alındı.",
          completed: true,
        };
      }
      if (ev.stage === "shipped") {
        return {
          ...ev,
          title: "Kargoya Verildi (Erken Çıkış)",
          timestamp: nowFormatted,
          description: `${ORIGIN_NAME} → ${order.city} (~${logistics.distanceKm} km, otobüs yolculuğu ~${logistics.busDurationLabel}).`,
          completed: true,
        };
      }
      return {
        ...ev,
        timestamp: `Tahmini Varış: ${arrivalFormatted}`,
        completed: false,
      };
    });

    await pool.query(
      `
      UPDATE orders
      SET stage = 'shipped',
          tracking_code = $1,
          prep_minutes = $2,
          ship_at = $3,
          distance_km = $4,
          bus_travel_minutes = $5,
          estimated_arrival_at = $6,
          estimated_delivery = $7,
          early_shipped_by_admin = TRUE,
          events = $8::jsonb
      WHERE order_number = $9
      `,
      [
        trackingCode,
        logistics.prepMinutes,
        logistics.shipAtIso,
        logistics.distanceKm,
        logistics.busTravelMinutes,
        logistics.estimatedArrivalIso,
        logistics.estimatedArrivalLabel,
        JSON.stringify(updatedEvents),
        orderNumber,
      ]
    );

    const shippedEarlyOrder = {
      ...order,
      stage: "shipped" as const,
      trackingCode,
      prepMinutes: logistics.prepMinutes,
      shipAt: logistics.shipAtIso,
      distanceKm: logistics.distanceKm,
      busTravelMinutes: logistics.busTravelMinutes,
      estimatedArrivalAt: logistics.estimatedArrivalIso,
      estimatedDelivery: logistics.estimatedArrivalLabel,
      earlyShippedByAdmin: true,
      events: updatedEvents,
    };

    await notifyOrderShipped(shippedEarlyOrder, true);

    return NextResponse.json({
      ok: true,
      order: shippedEarlyOrder,
    });
  }

  // CASE 2: Admin adjusts preparation duration (e.g., 30 dk, 60 dk, 120 dk, 180 dk)
  if (typeof body.prepMinutes === "number" && Number.isFinite(body.prepMinutes)) {
    const newPrep = Math.max(0, Math.min(720, Math.round(body.prepMinutes)));
    const newShipAt = new Date(createdDate.getTime() + newPrep * 60_000);
    const logistics = calculateBusLogistics(order.city, {
      orderDate: createdDate,
      prepMinutes: newPrep,
      shipAt: newShipAt,
    });

    const shouldAutoShipNow =
      (order.stage === "received" || order.stage === "preparing") &&
      Date.now() >= newShipAt.getTime();
    const nextStage: ShipmentStage = shouldAutoShipNow ? "shipped" : order.stage;

    const trackingCode =
      shouldAutoShipNow && !order.trackingCode.startsWith("YK-")
        ? `YK-${Math.floor(1000000000 + Math.random() * 9000000000)}`
        : order.trackingCode;

    const shipFormatted = formatTrDateTime(newShipAt);
    const arrivalFormatted = formatTrDateTime(
      new Date(logistics.estimatedArrivalIso)
    );

    const updatedEvents = order.events.map((ev) => {
      if (ev.stage === "preparing") {
        return {
          ...ev,
          title: `Hazırlanıyor (${logistics.prepDurationLabel} — Yönetici Ayarı)`,
          timestamp: `Planlanan kargo çıkışı: ${shipFormatted}`,
          completed: true,
        };
      }
      if (ev.stage === "shipped") {
        return {
          ...ev,
          timestamp: shouldAutoShipNow
            ? shipFormatted
            : `Planlanan Çıkış: ${shipFormatted}`,
          completed: shouldAutoShipNow || ev.completed,
        };
      }
      if (ev.stage === "delivered" && !ev.completed) {
        return {
          ...ev,
          timestamp: `Tahmini Varış: ${arrivalFormatted}`,
        };
      }
      return ev;
    });

    await pool.query(
      `
      UPDATE orders
      SET stage = $1,
          tracking_code = $2,
          prep_minutes = $3,
          ship_at = $4,
          distance_km = $5,
          bus_travel_minutes = $6,
          estimated_arrival_at = $7,
          estimated_delivery = $8,
          early_shipped_by_admin = $9,
          events = $10::jsonb
      WHERE order_number = $11
      `,
      [
        nextStage,
        trackingCode,
        newPrep,
        logistics.shipAtIso,
        logistics.distanceKm,
        logistics.busTravelMinutes,
        logistics.estimatedArrivalIso,
        logistics.estimatedArrivalLabel,
        newPrep < 180,
        JSON.stringify(updatedEvents),
        orderNumber,
      ]
    );

    const updatedPrepOrder = {
      ...order,
      stage: nextStage,
      trackingCode,
      prepMinutes: newPrep,
      shipAt: logistics.shipAtIso,
      estimatedArrivalAt: logistics.estimatedArrivalIso,
      estimatedDelivery: logistics.estimatedArrivalLabel,
      events: updatedEvents,
    };

    if (shouldAutoShipNow) {
      await notifyOrderShipped(updatedPrepOrder, newPrep < 180);
    }

    return NextResponse.json({
      ok: true,
      order: updatedPrepOrder,
    });
  }

  // CASE 3: Standard stage dropdown update
  const nextStage = body.stage;
  if (!nextStage || !STAGE_ORDER.includes(nextStage)) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kargo aşaması." },
      { status: 400 }
    );
  }

  const targetIdx = STAGE_ORDER.indexOf(nextStage);
  const trackingCode =
    targetIdx >= 2 && !order.trackingCode.startsWith("YK-")
      ? `YK-${Math.floor(1000000000 + Math.random() * 9000000000)}`
      : order.trackingCode;

  const updatedEvents = order.events.map((ev) => {
    const evIdx = STAGE_ORDER.indexOf(ev.stage);
    return {
      ...ev,
      completed: evIdx <= targetIdx,
    };
  });

  await pool.query(
    `UPDATE orders SET stage = $1, tracking_code = $2, events = $3::jsonb WHERE order_number = $4`,
    [nextStage, trackingCode, JSON.stringify(updatedEvents), orderNumber]
  );

  const stageUpdatedOrder = {
    ...order,
    stage: nextStage,
    trackingCode,
    events: updatedEvents,
  };

  if (nextStage === "shipped" && order.stage !== "shipped") {
    await notifyOrderShipped(stageUpdatedOrder, true);
  }

  return NextResponse.json({
    ok: true,
    order: stageUpdatedOrder,
  });
}
