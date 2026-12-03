import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const productId = String(body.productId ?? "").trim();
    const variantId = String(body.variantId ?? "").trim();
    const productName = String(body.productName ?? "").trim();
    const variantLabel = String(body.variantLabel ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();

    if (!variantId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Lütfen geçerli bir e-posta adresi girin." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const pool = getPool();
    const user = await getCurrentUser();

    const duplicate = await pool.query(
      `
      SELECT id FROM stock_alerts
      WHERE variant_id = $1 AND LOWER(email) = $2 AND notified_at IS NULL
      LIMIT 1
      `,
      [variantId, email]
    );

    if (duplicate.rows.length > 0) {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: true,
        message: "Bu ürün için zaten stok bildirim listemizdesiniz. Stok yenilendiğinde haber vereceğiz!",
      });
    }

    await pool.query(
      `
      INSERT INTO stock_alerts (
        product_id, variant_id, product_name, variant_label, email, phone, user_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      `,
      [
        productId || variantId,
        variantId,
        productName || "ATA Ürünü",
        variantLabel || "Standart",
        email,
        phone,
        user?.id ?? null,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        message:
          "Kaydınız alındı! Ürün yeniden stoklara girdiğinde e-posta ve SMS ile otomatik haber vereceğiz.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Stock alert error:", err);
    return NextResponse.json(
      { ok: false, error: "Bildirim kaydı oluşturulamadı." },
      { status: 500 }
    );
  }
}
