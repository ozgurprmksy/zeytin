import { ensureSchema, getPool } from "./db";

export const DAILY_QUOTA_LIMIT = 5;

export interface UsageLogEntry {
  id: number;
  actionType: string;
  actionLabel: string;
  createdAt: string;
}

export interface UserQuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  unlimited?: boolean;
  periodLabel: string;
  resetsAt: string;
  recentLogs: UsageLogEntry[];
}

function getCurrentDayWindow() {
  const now = new Date();
  const startOfDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
  const nextReset = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
  return { startOfDay, nextReset };
}

export async function getUserQuota(userId: number): Promise<UserQuotaStatus> {
  await ensureSchema();
  const pool = getPool();
  const { startOfDay, nextReset } = getCurrentDayWindow();

  const [roleRes, countRes, logsRes] = await Promise.all([
    pool.query<{ role: string }>(`SELECT role FROM users WHERE id = $1 LIMIT 1`, [
      userId,
    ]),
    pool.query<{ cnt: string }>(
      `
      SELECT COUNT(*)::text AS cnt
      FROM usage_logs
      WHERE user_id = $1 AND action_type = 'chat' AND created_at >= $2
      `,
      [userId, startOfDay]
    ),
    pool.query<{
      id: number;
      action_type: string;
      action_label: string;
      created_at: Date;
    }>(
      `
      SELECT id, action_type, action_label, created_at
      FROM usage_logs
      WHERE user_id = $1 AND action_type = 'chat' AND created_at >= $2
      ORDER BY created_at DESC
      LIMIT 10
      `,
      [userId, startOfDay]
    ),
  ]);

  const isAdmin = roleRes.rows[0]?.role === "admin";
  const used = Number(countRes.rows[0]?.cnt ?? 0);

  if (isAdmin) {
    return {
      used,
      limit: 9999,
      remaining: 9999,
      unlimited: true,
      periodLabel: "Sınırsız (Yönetici)",
      resetsAt: nextReset.toISOString(),
      recentLogs: logsRes.rows.map((r) => ({
        id: Number(r.id),
        actionType: r.action_type,
        actionLabel: r.action_label,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
  }

  const remaining = Math.max(0, DAILY_QUOTA_LIMIT - used);

  return {
    used,
    limit: DAILY_QUOTA_LIMIT,
    remaining,
    unlimited: false,
    periodLabel: "Günlük",
    resetsAt: nextReset.toISOString(),
    recentLogs: logsRes.rows.map((r) => ({
      id: Number(r.id),
      actionType: r.action_type,
      actionLabel: r.action_label,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export async function consumeUserQuota(
  userId: number,
  actionType: "chat",
  actionLabel: string,
  metadata: Record<string, unknown> = {}
): Promise<{
  allowed: boolean;
  quota: UserQuotaStatus;
  error?: string;
}> {
  const current = await getUserQuota(userId);

  // Admins have no restrictions / unlimited chatbot access
  if (!current.unlimited && current.used >= current.limit) {
    return {
      allowed: false,
      quota: current,
      error: `Günlük chatbot soru sorma kotanız (${current.used}/${current.limit} hak) doldu. Kotanız her gün gece yarısı otomatik olarak yenilenir.`,
    };
  }

  const pool = getPool();
  await pool.query(
    `
    INSERT INTO usage_logs (user_id, action_type, action_label, metadata)
    VALUES ($1, $2, $3, $4::jsonb)
    `,
    [userId, actionType, actionLabel, JSON.stringify(metadata)]
  );

  const updated = await getUserQuota(userId);
  return {
    allowed: true,
    quota: updated,
  };
}
