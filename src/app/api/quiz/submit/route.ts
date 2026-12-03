import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema, getPool } from "@/lib/db";
import { LITERACY_QUIZ_QUESTIONS } from "@/data/literacyQuiz";

const MIN_PASS_SCORE = 3;

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role === "admin") {
    return NextResponse.json({ ok: true, latestAttempt: null });
  }

  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query(
    `
    SELECT id, score, total_questions, badge_title, badge_level, coupon_code, discount_percent, completed_at
    FROM quiz_attempts
    WHERE user_id = $1 AND score >= $2
    ORDER BY score DESC, completed_at DESC
    LIMIT 1
    `,
    [user.id, MIN_PASS_SCORE]
  );

  if (rows.length === 0) {
    return NextResponse.json({ ok: true, latestAttempt: null });
  }

  const r = rows[0];
  return NextResponse.json({
    ok: true,
    latestAttempt: {
      id: Number(r.id),
      score: Number(r.score),
      totalQuestions: Number(r.total_questions),
      badgeTitle: r.badge_title,
      badgeLevel: r.badge_level,
      couponCode: r.coupon_code,
      discountPercent: Number(r.discount_percent),
      completedAt: new Date(r.completed_at).toISOString(),
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { answers?: number[] };
    const answers = Array.isArray(body.answers) ? body.answers : [];

    if (answers.length !== LITERACY_QUIZ_QUESTIONS.length) {
      return NextResponse.json(
        { ok: false, error: "Lütfen tüm 5 soruyu yanıtlayın." },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    if (user?.role === "admin") {
      return NextResponse.json(
        {
          ok: false,
          code: "ADMIN_QUIZ_DISABLED",
          error: "Okuryazarlık testi yönetici hesapları için devre dışıdır.",
        },
        { status: 403 }
      );
    }

    let score = 0;
    const details = LITERACY_QUIZ_QUESTIONS.map((q, idx) => {
      const selected = Number(answers[idx]);
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = LITERACY_QUIZ_QUESTIONS.length;
    const badgeEarned = score >= MIN_PASS_SCORE;

    // Strict graduated badge & reward tiers:
    // 5/5 -> Hasat Ustası (%15)
    // 4/5 -> Kuzey Ege Gurmesi (%12)
    // 3/5 -> Bilinçli Tüketici (%10)
    // 0-2/5 -> Rozet ve kupon kazanılmaz
    const badgeInfo =
      score === 5
        ? { title: "Hasat Ustası", level: "gold", discountPercent: 15, prefix: "USTA15" }
        : score === 4
        ? { title: "Kuzey Ege Gurmesi", level: "olive", discountPercent: 12, prefix: "GURME12" }
        : score === 3
        ? { title: "Bilinçli Tüketici", level: "sage", discountPercent: 10, prefix: "BILINC10" }
        : { title: null, level: "none", discountPercent: 0, prefix: "" };

    let assignedCoupon: string | null = null;
    let savedToProfile = false;

    if (user && badgeEarned && badgeInfo.title) {
      await ensureSchema();
      const pool = getPool();

      const prevRes = await pool.query<{
        coupon_code: string | null;
        discount_percent: number;
      }>(
        `
        SELECT coupon_code, discount_percent
        FROM quiz_attempts
        WHERE user_id = $1 AND coupon_code IS NOT NULL AND score >= $2
        ORDER BY discount_percent DESC, completed_at DESC
        LIMIT 1
        `,
        [user.id, MIN_PASS_SCORE]
      );

      if (
        prevRes.rows.length > 0 &&
        prevRes.rows[0].coupon_code &&
        Number(prevRes.rows[0].discount_percent) >= badgeInfo.discountPercent
      ) {
        assignedCoupon = prevRes.rows[0].coupon_code;
      } else {
        const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
        assignedCoupon = `${badgeInfo.prefix}-${rand}`;
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        await pool.query(
          `
          INSERT INTO coupons (
            code, description, discount_type, discount_value, min_order_amount,
            max_uses, expires_at, active
          )
          VALUES ($1, $2, 'percent', $3, 0, 1, $4, TRUE)
          ON CONFLICT (code) DO NOTHING
          `,
          [
            assignedCoupon,
            `${user.fullName} — Zeytinyağı Okuryazarlığı Testi (${badgeInfo.title}) Ödülü`,
            badgeInfo.discountPercent,
            expiresAt,
          ]
        );
      }

      await pool.query(
        `
        INSERT INTO quiz_attempts (
          user_id, score, total_questions, badge_title, badge_level,
          coupon_code, discount_percent, answers
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
        `,
        [
          user.id,
          score,
          totalQuestions,
          badgeInfo.title,
          badgeInfo.level,
          assignedCoupon,
          badgeInfo.discountPercent,
          JSON.stringify(answers),
        ]
      );
      savedToProfile = true;
    }

    return NextResponse.json({
      ok: true,
      score,
      totalQuestions,
      minPassScore: MIN_PASS_SCORE,
      badgeEarned,
      badgeTitle: badgeInfo.title,
      badgeLevel: badgeInfo.level,
      discountPercent: badgeInfo.discountPercent,
      couponCode: assignedCoupon,
      savedToProfile,
      details,
    });
  } catch (err) {
    console.error("Quiz submit error:", err);
    return NextResponse.json(
      { ok: false, error: "Test sonucu kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
