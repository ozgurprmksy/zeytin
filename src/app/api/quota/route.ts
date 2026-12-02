import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserQuota } from "@/lib/quota";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  try {
    const quota = await getUserQuota(user.id);
    return NextResponse.json({ ok: true, quota });
  } catch (err) {
    console.error("Quota fetch error:", err);
    return NextResponse.json(
      { ok: false, error: "Kota bilgisi alınamadı." },
      { status: 500 }
    );
  }
}
