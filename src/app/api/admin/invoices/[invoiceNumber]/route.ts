import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";

interface RouteContext {
  params: Promise<{ invoiceNumber: string }>;
}

const VALID_STATUSES = ["issued", "sent", "cancelled"] as const;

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
      { ok: false, code: "FORBIDDEN", error: "Fatura güncelleme yetkiniz yok." },
      { status: 403 }
    );
  }

  const { invoiceNumber } = await context.params;
  const body = (await request.json()) as {
    status?: "issued" | "sent" | "cancelled";
    taxNo?: string;
  };

  if (body.status && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz fatura durumu." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const updated = await pool.query(
    `
    UPDATE invoices
    SET status = COALESCE($1, status),
        tax_no = COALESCE($2, tax_no)
    WHERE invoice_number = $3
    RETURNING invoice_number, status, tax_no
    `,
    [body.status ?? null, body.taxNo?.trim() || null, invoiceNumber]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Fatura bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, invoice: updated.rows[0] });
}
