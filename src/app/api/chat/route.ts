import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { consumeUserQuota, getUserQuota } from "@/lib/quota";
import {
  generateChatResponse,
  isGeminiConfigured,
} from "@/lib/geminiChat";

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

  const quota = await getUserQuota(targetUserId);

  return NextResponse.json({
    ok: true,
    geminiEnabled: isGeminiConfigured(),
    quota,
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
    };
    const message = String(body.message ?? "").trim();

    if (!message || message.length > 600) {
      return NextResponse.json(
        {
          ok: false,
          error: "Lütfen 1 ile 600 karakter arasında bir soru yazın.",
        },
        { status: 400 }
      );
    }

    const targetUserId =
      body.targetUserId && user.role === "admin"
        ? Number(body.targetUserId)
        : user.id;

    // Enforce user daily quota
    const quotaCheck = await consumeUserQuota(
      user.id,
      "chat",
      `Hasat & Kalite Chatbot (${message.slice(0, 32)}${
        message.length > 32 ? "..." : ""
      })`,
      { preview: message.slice(0, 80) }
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

    // Load recent conversation history for multi-turn Gemini context
    const historyRes = await pool.query<{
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
    );
    const history = historyRes.rows.reverse();

    const reply = await generateChatResponse(message, history);

    const insertedUser = await pool.query<{
      id: number;
      created_at: Date;
    }>(
      `
      INSERT INTO chat_messages (user_id, sender, content, topic)
      VALUES ($1, 'user', $2, '')
      RETURNING id, created_at
      `,
      [targetUserId, message]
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
        content: message,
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
