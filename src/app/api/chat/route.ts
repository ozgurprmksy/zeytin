import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { consumeUserQuota, getUserQuota } from "@/lib/quota";
import {
  generateChatResponse,
  isGeminiConfigured,
  PurchasedProductContext,
} from "@/lib/geminiChat";
import { OrderRecord } from "@/types/store";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

async function loadUserPurchasedProducts(
  userId: number,
  email: string
): Promise<PurchasedProductContext[]> {
  const pool = getPool();
  const res = await pool.query<{
    order_number: string;
    created_at_label: string;
    items: OrderRecord["items"];
  }>(
    `
    SELECT order_number, created_at_label, items
    FROM orders
    WHERE user_id = $1 OR LOWER(email) = LOWER($2)
    ORDER BY created_at DESC
    LIMIT 8
    `,
    [userId, email]
  );

  const list: PurchasedProductContext[] = [];
  for (const row of res.rows) {
    if (Array.isArray(row.items)) {
      for (const item of row.items) {
        list.push({
          name: item.name,
          variantLabel: item.variantLabel,
          orderNumber: row.order_number,
          dateLabel: row.created_at_label,
        });
      }
    }
  }
  return list;
}

export interface ChatMessageDto {
  id: number;
  sender: "user" | "assistant";
  content: string;
  topic: string;
  createdAt: string;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  const requestedUserIdParam = request.nextUrl.searchParams.get("userId");
  const targetUserId = requestedUserIdParam
    ? Number(requestedUserIdParam)
    : user.id;

  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Geçersiz kullanıcı kimliği." },
      { status: 400 }
    );
  }

  if (targetUserId !== user.id && user.role !== "admin") {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN",
        error: "Bu sohbet geçmişine erişim yetkiniz yok.",
      },
      { status: 403 }
    );
  }

  await ensureSchema();
  const pool = getPool();

  const { rows } = await pool.query<{
    id: number;
    sender: "user" | "assistant";
    content: string;
    topic: string;
    created_at: Date;
  }>(
    `
    SELECT id, sender, content, topic, created_at
    FROM chat_messages
    WHERE user_id = $1
    ORDER BY created_at ASC, id ASC
    LIMIT 60
    `,
    [targetUserId]
  );

  const [quota, targetUserRes] = await Promise.all([
    getUserQuota(targetUserId),
    pool.query<{ email: string }>(`SELECT email FROM users WHERE id = $1 LIMIT 1`, [
      targetUserId,
    ]),
  ]);

  const targetEmail = targetUserRes.rows[0]?.email ?? user.email;
  const purchasedProducts = await loadUserPurchasedProducts(
    targetUserId,
    targetEmail
  );
  const uniquePurchasedNames = Array.from(
    new Set(purchasedProducts.map((p) => p.name))
  ).slice(0, 5);

  return NextResponse.json({
    ok: true,
    geminiEnabled: isGeminiConfigured(),
    quota,
    purchasedProductNames: uniquePurchasedNames,
    messages: rows.map<ChatMessageDto>((r) => ({
      id: Number(r.id),
      sender: r.sender,
      content: r.content,
      topic: r.topic ?? "",
      createdAt: new Date(r.created_at).toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        code: "UNAUTHORIZED",
        error:
          "Zeytinyağı bilgilendirme asistanı yalnızca giriş yapmış üyelere açıktır.",
      },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      message?: string;
      targetUserId?: number;
      imageBase64?: string;
      imageMimeType?: string;
    };
    const rawImageBase64 = String(body.imageBase64 ?? "").trim();
    const rawImageMime = String(body.imageMimeType ?? "").trim().toLowerCase();
    const hasImage = Boolean(rawImageBase64 && ALLOWED_IMAGE_MIMES.has(rawImageMime));

    if (rawImageBase64 && !hasImage) {
      return NextResponse.json(
        { ok: false, error: "Yalnızca JPG, PNG veya WebP etiket fotoğrafları desteklenir." },
        { status: 400 }
      );
    }

    if (rawImageBase64.length > 5_500_000) {
      return NextResponse.json(
        { ok: false, error: "Fotoğraf boyutu en fazla 4 MB olabilir." },
        { status: 400 }
      );
    }

    const message =
      String(body.message ?? "").trim() ||
      (hasImage
        ? "Bu zeytinyağı etiketini asit, üretim tekniği, ambalaj ve saklama açısından değerlendirir misin?"
        : "");

    if (!message || message.length > 600) {
      return NextResponse.json(
        {
          ok: false,
          error: "Lütfen 1 ile 600 karakter arasında bir soru yazın veya etiket fotoğrafı yükleyin.",
        },
        { status: 400 }
      );
    }

    const targetUserId =
      body.targetUserId && user.role === "admin"
        ? Number(body.targetUserId)
        : user.id;

    // Enforce user daily quota (strictly chatbot)
    const quotaCheck = await consumeUserQuota(
      user.id,
      "chat",
      hasImage
        ? "Etiket Fotoğrafı Analizi (Gemini Vision)"
        : `Hasat & Kalite Chatbot (${message.slice(0, 32)}${
            message.length > 32 ? "..." : ""
          })`,
      { preview: message.slice(0, 80), hasImage }
    );

    if (!quotaCheck.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "QUOTA_EXCEEDED",
          error: quotaCheck.error,
          quota: quotaCheck.quota,
        },
        { status: 429 }
      );
    }

    await ensureSchema();
    const pool = getPool();

    // Load recent conversation history + user's past ATA orders for personalization
    const [historyRes, purchasedProducts] = await Promise.all([
      pool.query<{
        sender: "user" | "assistant";
        content: string;
      }>(
        `
        SELECT sender, content
        FROM chat_messages
        WHERE user_id = $1
        ORDER BY created_at DESC, id DESC
        LIMIT 8
        `,
        [targetUserId]
      ),
      loadUserPurchasedProducts(targetUserId, user.email),
    ]);
    const history = historyRes.rows.reverse();

    const reply = await generateChatResponse(message, history, {
      imageBase64: hasImage ? rawImageBase64 : undefined,
      imageMimeType: hasImage ? rawImageMime : undefined,
      purchasedProducts,
      customerName: user.fullName,
    });

    const storedUserText = hasImage
      ? `[Etiket Fotoğrafı Yüklendi] ${message}`
      : message;

    const insertedUser = await pool.query<{
      id: number;
      created_at: Date;
    }>(
      `
      INSERT INTO chat_messages (user_id, sender, content, topic)
      VALUES ($1, 'user', $2, '')
      RETURNING id, created_at
      `,
      [targetUserId, storedUserText]
    );

    const insertedBot = await pool.query<{
      id: number;
      created_at: Date;
    }>(
      `
      INSERT INTO chat_messages (user_id, sender, content, topic)
      VALUES ($1, 'assistant', $2, $3)
      RETURNING id, created_at
      `,
      [targetUserId, reply.content, reply.topic]
    );

    return NextResponse.json({
      ok: true,
      provider: reply.provider,
      model: reply.model,
      geminiEnabled: isGeminiConfigured(),
      quota: quotaCheck.quota,
      suggestedFollowUps: reply.suggestedFollowUps,
      userMessage: {
        id: Number(insertedUser.rows[0].id),
        sender: "user",
        content: storedUserText,
        topic: "",
        createdAt: new Date(insertedUser.rows[0].created_at).toISOString(),
      },
      assistantMessage: {
        id: Number(insertedBot.rows[0].id),
        sender: "assistant",
        content: reply.content,
        topic: reply.topic,
        createdAt: new Date(insertedBot.rows[0].created_at).toISOString(),
      },
    });
  } catch (err) {
    console.error("Chat POST error:", err);
    return NextResponse.json(
      { ok: false, error: "Asistan yanıtı üretilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "Oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }

  await ensureSchema();
  const pool = getPool();
  await pool.query(`DELETE FROM chat_messages WHERE user_id = $1`, [user.id]);

  return NextResponse.json({ ok: true });
}
