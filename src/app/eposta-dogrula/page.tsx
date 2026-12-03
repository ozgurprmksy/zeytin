"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, MailCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const { user, refreshUser } = useAuth();

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("E-posta doğrulama bağlantınız kontrol ediliyor...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Doğrulama bağlantısı eksik veya geçersiz.");
      return;
    }

    let cancelled = false;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(async ({ ok, data }) => {
        if (cancelled) return;
        if (ok && data.ok) {
          setStatus("success");
          setMessage(data.message || "E-posta adresiniz başarıyla doğrulandı!");
          await refreshUser();
        } else {
          setStatus("error");
          setMessage(data.error || "Doğrulama başarısız oldu.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setMessage("Sunucu bağlantısı kurulamadı.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, refreshUser]);

  return (
    <div className="max-w-lg mx-auto px-4 py-14 sm:py-20">
      <div className="bg-white rounded-3xl p-8 border border-stone-border shadow-sm text-center space-y-5">
        <div
          className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
            status === "success"
              ? "bg-sage-soft text-olive"
              : status === "error"
              ? "bg-red-50 text-red-700"
              : "bg-cream text-gold"
          }`}
        >
          {status === "success" ? (
            <CheckCircle2 className="w-7 h-7" />
          ) : status === "error" ? (
            <AlertCircle className="w-7 h-7" />
          ) : (
            <MailCheck className="w-7 h-7 animate-pulse" />
          )}
        </div>

        <h1 className="font-editorial text-3xl font-semibold text-anthracite">
          {status === "success"
            ? "E-posta Doğrulandı"
            : status === "error"
            ? "Doğrulama Başarısız"
            : "Doğrulanıyor..."}
        </h1>

        <p className="text-sm text-muted leading-relaxed">{message}</p>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          {user ? (
            <Link
              href={user.role === "admin" ? "/yonetim" : `/panel/${user.id}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark"
            >
              <span>Panelime Git</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              href="/giris"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark"
            >
              <span>Giriş Yap</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-stone-border text-sm font-semibold text-anthracite hover:border-olive"
          >
            Mağazaya Dön
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-sm text-muted">
          Doğrulanıyor...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
