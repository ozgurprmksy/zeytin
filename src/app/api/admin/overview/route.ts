import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DbOrderRow, ensureSchema, getPool, rowToOrderRecord } from "@/lib/db";
import { DAILY_QUOTA_LIMIT } from "@/lib/quota";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  if (user.role !== "admin") {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN",
        error: "Yönetici paneli yalnızca yönetici yetkisine sahip hesaplara açıktır.",
      },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const now = new Date();
  const startOfDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );

  const [usersRes, ordersRes, usageCountRes, chatCountRes] = await Promise.all([
    pool.query<{
      id: number;
      full_name: string;
      email: string;
      phone: string;
      role: string;
      created_at: Date;
      today_used: string;
      order_count: string;
      chat_count: string;
    }>(
      `
      SELECT
        u.id,
        u.full_name,
        u.email,
        u.phone,
        u.role,
        u.created_at,
        COALESCE((
          SELECT COUNT(*) FROM usage_logs ul
          WHERE ul.user_id = u.id AND ul.created_at >= $1
        ), 0)::text AS today_used,
        COALESCE((
          SELECT COUNT(*) FROM orders o
          WHERE o.user_id = u.id OR LOWER(o.email) = LOWER(u.email)
        ), 0)::text AS order_count,
        COALESCE((
          SELECT COUNT(*) FROM chat_messages cm
          WHERE cm.user_id = u.id AND cm.sender = 'user'
        ), 0)::text AS chat_count
      FROM users u
      ORDER BY u.created_at DESC
      `,
      [startOfDay]
    ),
    pool.query<DbOrderRow>(
      `
      SELECT
        order_number, created_at_label, estimated_delivery, customer_name,
        email, phone, city, address_masked, payment_method, carrier,
        tracking_code, stage, total_amount, items, events
      FROM orders
      ORDER BY created_at DESC
      LIMIT 50
      `
    ),
    pool.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM usage_logs WHERE created_at >= $1`,
      [startOfDay]
    ),
    pool.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM chat_messages WHERE sender = 'user'`
    ),
  ]);

  const orders = ordersRes.rows.map(rowToOrderRecord);
  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return NextResponse.json({
    ok: true,
    stats: {
      totalUsers: usersRes.rows.length,
      totalOrders: orders.length,
      totalRevenue,
      todayUsageCount: Number(usageCountRes.rows[0]?.cnt ?? 0),
      totalChatQuestions: Number(chatCountRes.rows[0]?.cnt ?? 0),
      dailyQuotaLimit: DAILY_QUOTA_LIMIT,
    },
    users: usersRes.rows.map((r) => ({
      id: Number(r.id),
      fullName: r.full_name,
      email: r.email,
      phone: r.phone ?? "",
      role: r.role === "admin" ? "admin" : "user",
      createdAt: new Date(r.created_at).toISOString(),
      todayUsed: Number(r.today_used),
      quotaLimit: DAILY_QUOTA_LIMIT,
      orderCount: Number(r.order_count),
      chatCount: Number(r.chat_count),
    })),
    orders,
  });
}
