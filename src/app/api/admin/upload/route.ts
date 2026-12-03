import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", error: "Görsel yükleme yetkiniz yok." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Lütfen yüklenecek bir görsel dosyası seçin." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Yalnızca JPG, PNG veya WebP görselleri yüklenebilir." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Görsel boyutu en fazla 2 MB olabilir." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const safeName = `products/ata-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

    // 1. Prefer Vercel Blob when BLOB_READ_WRITE_TOKEN is configured
    const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (blobToken) {
      const uploadRes = await fetch(
        `https://blob.vercel-storage.com/${safeName}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${blobToken}`,
            "Content-Type": file.type,
            "x-api-version": "7",
          },
          body: buffer,
        }
      );

      if (uploadRes.ok) {
        const blobData = (await uploadRes.json()) as { url?: string };
        if (blobData.url) {
          return NextResponse.json({
            ok: true,
            url: blobData.url,
            provider: "vercel-blob",
          });
        }
      }
    }

    // 2. Next prefer Cloudinary when configured
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const cloudKey = process.env.CLOUDINARY_API_KEY?.trim();
    const cloudSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (cloudName && cloudKey && cloudSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "ata-kuzey-ege";
      const signature = crypto
        .createHash("sha1")
        .update(`folder=${folder}&timestamp=${timestamp}${cloudSecret}`)
        .digest("hex");

      const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
      const bodyParams = new URLSearchParams({
        file: dataUri,
        api_key: cloudKey,
        timestamp: String(timestamp),
        folder,
        signature,
      });

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: bodyParams,
        }
      );

      if (cloudRes.ok) {
        const cloudData = (await cloudRes.json()) as { secure_url?: string };
        if (cloudData.secure_url) {
          return NextResponse.json({
            ok: true,
            url: cloudData.secure_url,
            provider: "cloudinary",
          });
        }
      }
    }

    // 3. Serverless-safe fallback: return validated inline data URI (persists in Postgres JSONB)
    const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
    return NextResponse.json({
      ok: true,
      url: dataUrl,
      provider: "inline-db",
    });
  } catch (err) {
    console.error("Image upload error:", err);
    return NextResponse.json(
      { ok: false, error: "Görsel yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
