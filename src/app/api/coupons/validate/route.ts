import { NextRequest, NextResponse } from "next/server";
import { validateCoupon } from "@/lib/coupons";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      code?: string;
      subtotal?: number;
    };
    const code = String(body.code ?? "");
    const subtotal = Math.max(0, Number(body.subtotal ?? 0));

    const result = await validateCoupon(code, subtotal);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    console.error("Coupon validate error:", err);
    return NextResponse.json(
      { ok: false, message: "Kupon doğrulanırken hata oluştu." },
      { status: 500 }
    );
  }
}
