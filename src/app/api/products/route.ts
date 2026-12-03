import { NextResponse } from "next/server";
import { getAllProductsFromDb } from "@/lib/catalogDb";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getAllProductsFromDb({ includeInactive: false });
  return NextResponse.json({ ok: true, products });
}
