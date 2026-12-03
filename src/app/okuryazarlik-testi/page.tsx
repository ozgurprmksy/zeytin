"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  XCircle,
  Sparkles,
  Tag,
  ArrowRight,
  RotateCcw,
  Copy,
  Check,
  BookOpen,
  Shield,
} from "lucide-react";
import { LITERACY_QUIZ_QUESTIONS } from "@/data/literacyQuiz";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

interface QuizResult {
  score: number;
  totalQuestions: number;
  minPassScore: number;
  badgeEarned: boolean;
  badgeTitle: string | null;
  badgeLevel: string;
  discountPercent: number;
  couponCode: string | null;
  savedToProfile: boolean;
  details: {
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export default function OliveOilLiteracyQuizPage() {
  const { user, openAuthModal } = useAuth();
  const { applyPromoCode } = useCart();

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    Array(LITERACY_QUIZ_QUESTIONS.length).fill(null)
  );
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  const currentQuestion = LITERACY_QUIZ_QUESTIONS[currentIdx];
  const answeredCount = answers.filter((a) => a !== null).length;

  if (user?.role === "admin") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl p-8 border border-stone-border shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sage-soft text-olive flex items-center justify-center mx-auto">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-anthracite">
            Yönetici Hesabında Test Kapalıdır
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Zeytinyağı okuryazarlığı testi yalnızca müşteri hesapları için aktiftir.
            Yönetici olarak tüm kısıtlamalardan muafsınız.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/yonetim"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark"
            >
              <Shield className="w-4 h-4" />
              <span>Yönetici Paneline Git</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-stone-border text-sm font-semibold text-anthracite hover:border-olive"
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectOption = (optIdx: number) => {
    setAnswers((prev) => prev.map((v, i) => (i === currentIdx ? optIdx : v)));
  };

  const handleSubmit = async () => {
    if (answers.some((a) => a === null)) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setResult(data);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCoupon = () => {
    if (!result?.couponCode) return;
    navigator.clipboard?.writeText(result.couponCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyToCart = async () => {
    if (!result?.couponCode) return;
    const res = await applyPromoCode(result.couponCode);
    setApplyFeedback(res.message);
  };

  const handleRestart = () => {
    setAnswers(Array(LITERACY_QUIZ_QUESTIONS.length).fill(null));
    setCurrentIdx(0);
    setResult(null);
    setApplyFeedback(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold">
          <BookOpen className="w-3.5 h-3.5 text-gold" />
          5 Soruluk Etkileşimli Zeytinyağı Okuryazarlığı Testi
        </span>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-anthracite leading-tight">
          Gerçek Zeytinyağını Ne Kadar Tanıyorsunuz?
        </h1>
        <p className="text-sm text-muted max-w-xl mx-auto">
          5 soruda en az <strong className="text-olive">3 doğru</strong> yapın;
          skorunuza göre{" "}
          <strong className="text-olive">
            Bilinçli Tüketici (3/5), Kuzey Ege Gurmesi (4/5) veya Hasat Ustası (5/5)
          </strong>{" "}
          rozeti ve %15&apos;e varan otomatik indirim kodu kazanın.
        </p>
      </div>

      {/* RESULT VIEW */}
      {result ? (
        <div className="space-y-6">
          {result.badgeEarned && result.badgeTitle ? (
            <div className="bg-gradient-to-br from-olive via-[#283627] to-[#1d261c] text-ivory rounded-3xl p-7 sm:p-9 text-center space-y-5 shadow-md">
              <div className="w-16 h-16 rounded-2xl bg-gold/25 border border-gold/50 text-gold-light flex items-center justify-center mx-auto">
                <Award className="w-8 h-8" />
              </div>

              <div>
                <span className="text-xs uppercase tracking-[0.2em] text-gold-light font-bold">
                  Kazanılan Rozet
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">
                  {result.badgeTitle}
                </h2>
                <p className="text-sm text-ivory/85 mt-1">
                  5 soruda <strong>{result.score}</strong> doğru yanıt verdiniz!
                </p>
              </div>

              {result.couponCode ? (
                <div className="max-w-md mx-auto bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-4 space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light">
                    <Sparkles className="w-3.5 h-3.5" />
                    Kişisel %{result.discountPercent} İndirim Kodunuz Tanımlandı
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <code className="px-4 py-2 rounded-xl bg-white text-olive font-bold text-lg tracking-wider">
                      {result.couponCode}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyCoupon}
                      className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-ivory cursor-pointer"
                      aria-label="Kodu kopyala"
                    >
                      {copied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyToCart}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold text-white text-xs font-semibold hover:bg-[#a3782f] cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Sepete Uygula</span>
                    </button>
                    {user && (
                      <Link
                        href={`/panel/${user.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ivory text-olive text-xs font-semibold"
                      >
                        <span>Panelimde Gör</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                  {applyFeedback && (
                    <p className="text-xs text-gold-light font-medium">
                      {applyFeedback}
                    </p>
                  )}
                </div>
              ) : (
                <div className="max-w-md mx-auto bg-white/10 border border-white/20 rounded-2xl p-4 space-y-3 text-xs">
                  <p>
                    Rozetinizi profilinize kaydetmek ve{" "}
                    <strong>
                      %{result.discountPercent} kişisel indirim kodunuzu
                    </strong>{" "}
                    otomatik tanımlamak için ücretsiz giriş yapın:
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuthModal("register")}
                    className="px-5 py-2.5 rounded-full bg-gold text-white font-semibold hover:bg-[#a3782f] cursor-pointer"
                  >
                    Üye Ol / Giriş Yap & Kodu Al
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-7 sm:p-9 border-2 border-amber-300 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <XCircle className="w-8 h-8" />
              </div>
              <div>
                <span className="text-xs uppercase tracking-[0.2em] text-amber-700 font-bold">
                  Rozet Kazanılmadı ({result.score} / {result.totalQuestions} Doğru)
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-anthracite mt-1">
                  Rozet İçin En Az {result.minPassScore} Doğru Gerekli
                </h2>
                <p className="text-sm text-muted mt-2 max-w-lg mx-auto leading-relaxed">
                  <strong>Bilinçli Tüketici</strong> rozeti ve indirim kodu için 5
                  sorudan en az 3 doğru yanıt vermeniz gerekiyor (3/5: %10, 4/5:
                  %12, 5/5: %15). Aşağıdaki bilimsel açıklamaları inceleyip tekrar
                  deneyebilirsiniz.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Testi Tekrar Çöz</span>
                </button>
              </div>
            </div>
          )}

          {/* Detailed Answers Breakdown */}
          <div className="bg-white rounded-3xl p-6 border border-stone-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold text-anthracite">
                Soruların Bilimsel Açıklamaları
              </h3>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-olive hover:text-gold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tekrar Çöz</span>
              </button>
            </div>

            <div className="space-y-3">
              {LITERACY_QUIZ_QUESTIONS.map((q, idx) => {
                const d = result.details[idx];
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl border space-y-1.5 ${
                      d?.isCorrect
                        ? "bg-emerald-50/50 border-emerald-200"
                        : "bg-amber-50/50 border-amber-200"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {d?.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      )}
                      <div className="text-xs sm:text-sm font-bold text-anthracite">
                        {idx + 1}. {q.question}
                      </div>
                    </div>
                    <p className="text-xs text-olive font-semibold pl-6">
                      Doğru Cevap: {q.options[q.correctIndex]}
                    </p>
                    <p className="text-xs text-anthracite/80 pl-6 leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* INTERACTIVE QUIZ CARD */
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border shadow-xs space-y-6">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-olive">
                Soru {currentIdx + 1} / {LITERACY_QUIZ_QUESTIONS.length}
              </span>
              <span className="text-muted">
                {answeredCount}/{LITERACY_QUIZ_QUESTIONS.length} yanıtlandı
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-cream overflow-hidden">
              <div
                className="h-full bg-olive rounded-full transition-all duration-300"
                style={{
                  width: `${((currentIdx + 1) / LITERACY_QUIZ_QUESTIONS.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-anthracite leading-snug">
            {currentQuestion.question}
          </h2>

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const selected = answers[currentIdx] === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectOption(idx)}
                  className={`w-full text-left p-4 rounded-2xl border-2 text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
                    selected
                      ? "border-olive bg-sage-soft/65 text-anthracite shadow-xs"
                      : "border-stone-border bg-ivory hover:border-olive/50 text-anthracite/85"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      selected
                        ? "bg-olive text-ivory"
                        : "bg-white border border-stone-border text-muted"
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-stone-border/70">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="px-4 py-2.5 rounded-full border border-stone-border text-xs sm:text-sm font-semibold text-anthracite hover:border-olive disabled:opacity-40 cursor-pointer"
            >
              ← Önceki Soru
            </button>

            {currentIdx < LITERACY_QUIZ_QUESTIONS.length - 1 ? (
              <button
                type="button"
                disabled={answers[currentIdx] === null}
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark disabled:opacity-50 cursor-pointer"
              >
                <span>Sonraki Soru</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || answers.some((a) => a === null)}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f] disabled:opacity-50 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>
                  {submitting ? "Hesaplanıyor..." : "Testi Bitir & Rozetimi Al"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
