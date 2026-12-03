import { NextRequest, NextResponse } from "next/server";
import { reportErrorEvent } from "@/lib/observability";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      source?: string;
      message?: string;
      stack?: string;
      url?: string;
      severity?: "error" | "warning" | "fatal";
    };

    const message = String(body.message ?? "").trim();
    if (!message) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const result = await reportErrorEvent({
      source: String(body.source ?? "client-error-boundary"),
      message,
      stack: body.stack ? String(body.stack) : undefined,
      url: body.url ? String(body.url) : undefined,
      severity: body.severity ?? "error",
    });

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
