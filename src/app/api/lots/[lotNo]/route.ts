import { NextRequest, NextResponse } from "next/server";
import { getHarvestLotByCode } from "@/lib/harvestLots";

interface RouteContext {
  params: Promise<{ lotNo: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { lotNo } = await context.params;
  const lot = await getHarvestLotByCode(lotNo);
  if (!lot) {
    return NextResponse.json(
      { ok: false, error: "Bu parti numarasına ait hasat kaydı bulunamadı." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, lot });
}
