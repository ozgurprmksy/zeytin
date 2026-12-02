import { NextRequest, NextResponse } from "next/server";
import { DEMO_ORDERS, findOrderByQuery } from "@/data/orders";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  if (!query.trim()) {
    return NextResponse.json(
      { ok: false, error: "Lütfen sipariş numarası, telefon veya e-posta girin." },
      { status: 400 }
    );
  }

  const order = findOrderByQuery(query, DEMO_ORDERS);
  if (!order) {
    return NextResponse.json(
      { ok: false, error: "Bu bilgilere ait bir gönderi bulunamadı." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, order });
}
