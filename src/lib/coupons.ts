import { ensureSchema, getPool } from "@/lib/db";
import { CouponRecord } from "@/types/store";

export interface DbCouponRow {
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  starts_at: Date | null;
  expires_at: Date | null;
  active: boolean;
  created_at: Date;
}

export function rowToCoupon(row: DbCouponRow): CouponRecord {
  return {
    code: row.code,
    description: row.description ?? "",
    discountType: row.discount_type === "fixed" ? "fixed" : "percent",
    discountValue: Number(row.discount_value),
    minOrderAmount: Number(row.min_order_amount ?? 0),
    maxUses: row.max_uses !== null ? Number(row.max_uses) : null,
    usedCount: Number(row.used_count ?? 0),
    startsAt: row.starts_at ? new Date(row.starts_at).toISOString() : null,
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    active: Boolean(row.active),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export interface CouponValidationResult {
  ok: boolean;
  message: string;
  coupon?: CouponRecord;
  discountAmount?: number;
}

export async function validateCoupon(
  rawCode: string,
  subtotal: number
): Promise<CouponValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Lütfen bir kupon kodu girin." };
  }

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<DbCouponRow>(
    `SELECT * FROM coupons WHERE UPPER(code) = $1 LIMIT 1`,
    [code]
  );

  if (rows.length === 0) {
    return {
      ok: false,
      message: "Geçersiz kampanya kodu. Örnek kod: EGE10",
    };
  }

  const coupon = rowToCoupon(rows[0]);
  const now = Date.now();

  if (!coupon.active) {
    return { ok: false, message: `${coupon.code} kuponu şu an aktif değil.` };
  }

  if (coupon.startsAt && now < new Date(coupon.startsAt).getTime()) {
    return {
      ok: false,
      message: `${coupon.code} kampanyası henüz başlamadı.`,
    };
  }

  if (coupon.expiresAt && now > new Date(coupon.expiresAt).getTime()) {
    return {
      ok: false,
      message: `${coupon.code} kuponunun geçerlilik süresi dolmuş.`,
    };
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return {
      ok: false,
      message: `${coupon.code} kuponunun kullanım limiti dolmuş.`,
    };
  }

  if (subtotal < coupon.minOrderAmount) {
    return {
      ok: false,
      message: `${coupon.code} kuponu için minimum sepet tutarı ${coupon.minOrderAmount.toLocaleString("tr-TR")} TL olmalıdır.`,
    };
  }

  const discountAmount =
    coupon.discountType === "percent"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : Math.min(subtotal, coupon.discountValue);

  const label =
    coupon.discountType === "percent"
      ? `%${coupon.discountValue}`
      : `${coupon.discountValue.toLocaleString("tr-TR")} TL`;

  return {
    ok: true,
    coupon,
    discountAmount,
    message: `${coupon.code} uygulandı — ${label} indirim aktif!`,
  };
}
