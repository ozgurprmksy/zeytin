import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  DbOrderRow,
  ensureSchema,
  getPool,
  ORDER_SELECT_COLUMNS,
  syncOrdersAutoShip,
} from "@/lib/db";
import { getUserQuota } from "@/lib/quota";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      const response = NextResponse.json({
        ok: true,
        user: null,
        orders: [],
        quota: null,
      });
      // Clear stale/expired session cookie so middleware & client stay in sync
      if (request.cookies.get(SESSION_COOKIE_NAME)?.value) {
        response.cookies.set({
          name: SESSION_COOKIE_NAME,
          value: "",
          path: "/",
          maxAge: 0,
        });
      }
      return response;
    }

    await ensureSchema();
    const pool = getPool();
    const [{ rows }, quota] = await Promise.all([
      pool.query<DbOrderRow>(
        `
        SELECT ${ORDER_SELECT_COLUMNS}
        FROM orders
        WHERE user_id = $1 OR LOWER(email) = LOWER($2)
        ORDER BY created_at DESC
        LIMIT 25
        `,
        [user.id, user.email]
      ),
      getUserQuota(user.id),
    ]);

    const syncedOrders = await syncOrdersAutoShip(rows);

    return NextResponse.json({
      ok: true,
      user,
      orders: syncedOrders,
      quota,
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({
      ok: true,
      user: null,
      orders: [],
      quota: null,
    });
  }
}
