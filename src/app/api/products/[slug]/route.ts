import { NextRequest, NextResponse } from "next/server";
import { getProductBySlugFromDb } from "@/lib/catalogDb";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const product = await getProductBySlugFromDb(slug);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: "Ürün bulunamadı." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, product });
}
