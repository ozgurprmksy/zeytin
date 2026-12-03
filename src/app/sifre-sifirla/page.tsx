"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";

function PasswordResetContent() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token")?.trim() ?? "";

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setPreviewUrl(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "İstek işlenemedi.");
        return;
      }
      setSuccessMsg(data.message);
      if (data.previewUrl) setPreviewUrl(data.previewUrl);
    } catch {
      setError("Sunucu bağlantısı kurulamadı.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setError("Yeni şifreniz en az 6 karakter olmalıdır.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Girdiğiniz şifreler eşleşmiyor.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenFromUrl, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Şifre güncellenemedi.");
        return;
      }
      setSuccessMsg(data.message);
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Sunucu bağlantısı kurulamadı.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-border shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-sage-soft text-olive flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-anthracite">
            {tokenFromUrl ? "Yeni Şifre Belirleyin" : "Şifremi Unuttum"}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1.5">
            {tokenFromUrl
              ? "30 dakika geçerli sıfırlama bağlantınız doğrulandı. Yeni şifrenizi girin."
              : "Kayıtlı e-posta adresinizi girin, size süreli şifre sıfırlama bağlantısı gönderelim."}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="space-y-3 p-4 rounded-2xl bg-sage-soft border border-olive/20 text-xs sm:text-sm text-olive">
            <div className="flex items-start gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            {previewUrl && (
              <div className="pt-2 border-t border-olive/15">
                <p className="text-[11px] text-anthracite/80 mb-2">
                  E-posta servisi test modunda olduğu için süreli sıfırlama bağlantınızı doğrudan buradan açabilirsiniz:
                </p>
                <Link
                  href={previewUrl}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark"
                >
                  <span>Şifre Sıfırlama Bağlantısını Aç</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
            {tokenFromUrl && (
              <Link
                href="/giris"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark"
              >
                <span>Giriş Sayfasına Git</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}

        {!tokenFromUrl ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                E-posta Adresiniz
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>
                {submitting ? "Bağlantı Gönderiliyor..." : "Sıfırlama Bağlantısı Gönder"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Yeni Şifre (En az 6 karakter)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Yeni Şifre Tekrar
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? "Güncelleniyor..." : "Şifremi Güncelle"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-stone-border/70 text-center">
          <Link
            href="/giris"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-olive"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Giriş Sayfasına Dön</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PasswordResetPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-sm text-muted">
          Yükleniyor...
        </div>
      }
    >
      <PasswordResetContent />
    </Suspense>
  );
}
