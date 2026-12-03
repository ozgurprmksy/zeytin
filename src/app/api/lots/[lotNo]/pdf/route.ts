import { NextRequest, NextResponse } from "next/server";
import {
  generateLabReportPdf,
  getHarvestLotByCode,
} from "@/lib/harvestLots";

interface RouteContext {
  params: Promise<{ lotNo: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { lotNo } = await context.params;
  const lot = await getHarvestLotByCode(lotNo);
  if (!lot) {
    return NextResponse.json(
      { ok: false, error: "Parti kaydı bulunamadı." },
      { status: 404 }
    );
  }

  const pdfBuffer = generateLabReportPdf(lot);
  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ATA-Lab-Analiz-${lot.lotNo}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
