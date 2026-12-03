"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { AuthTab, ClientUser, useAuth } from "@/context/AuthContext";

interface AuthFormsProps {
  activeTab: AuthTab;
  onTabChange: (tab: AuthTab) => void;
  onSuccess?: (user: ClientUser, mode: AuthTab) => void;
}

export function AuthForms({
  activeTab,
  onTabChange,
  onSuccess,
}: AuthFormsProps) {
  const router = useRouter();
  const { refreshUser } = useAuth();

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register fields
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchTab = (tab: AuthTab) => {
    setError(null);
    setSuccessMsg(null);
    onTabChange(tab);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Giriş yapılamadı. Bilgilerinizi kontrol edin.");
        setSubmitting(false);
        return;
      }

      await refreshUser();
      router.refresh();
      setSuccessMsg(`Hoş geldiniz, ${data.user.fullName}! Yönlendiriliyorsunuz...`);
      setTimeout(() => {
        onSuccess?.(data.user, "login");
      }, 200);
    } catch {
      setError("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (regPassword.length < 6) {
      setError("Şifreniz en az 6 karakter olmalıdır.");
      return;
    }

    if (regPassword !== regConfirm) {
      setError("Girdiğiniz şifreler birbiriyle eşleşmiyor.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Hesap oluşturulamadı.");
        setSubmitting(false);
        return;
      }

      await refreshUser();
      router.refresh();
      setSuccessMsg("Hesabınız oluşturuldu! Kişisel sayfanıza yönlendiriliyorsunuz...");
      setTimeout(() => {
        onSuccess?.(data.user, "register");
      }, 200);
    } catch {
      setError("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Tab Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-cream border border-stone-border/80">
        <button
          type="button"
          onClick={() => switchTab("login")}
          className={`py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "login"
              ? "bg-olive text-ivory shadow-xs"
              : "text-anthracite/75 hover:text-olive"
          }`}
        >
          Giriş Yap
        </button>
        <button
          type="button"
          onClick={() => switchTab("register")}
          className={`py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "register"
              ? "bg-olive text-ivory shadow-xs"
              : "text-anthracite/75 hover:text-olive"
          }`}
        >
          Kayıt Ol
        </button>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-sage-soft border border-olive/20 text-xs font-medium text-olive">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* LOGIN FORM */}
      {activeTab === "login" ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1.5">
              E-posta Adresi
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="ornek@eposta.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-anthracite">
                Şifre
              </label>
              <Link
                href="/sifre-sifirla"
                className="text-[11px] font-semibold text-olive hover:text-gold underline underline-offset-2"
              >
                Şifremi Unuttum
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-anthracite cursor-pointer"
                aria-label="Şifreyi göster veya gizle"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <span>{submitting ? "Giriş Yapılıyor..." : "Hesabıma Giriş Yap"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-muted pt-1">
            Henüz üye değil misiniz?{" "}
            <button
              type="button"
              onClick={() => switchTab("register")}
              className="font-semibold text-olive hover:text-gold underline underline-offset-2 cursor-pointer"
            >
              Ücretsiz Kayıt Olun
            </button>
          </p>
        </form>
      ) : (
        /* REGISTER FORM */
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-anthracite mb-1.5">
              Ad Soyad *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoComplete="name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Örn: Zeynep Yılmaz"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                E-posta *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Telefon (Opsiyonel)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Şifre (En az 6 karakter) *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-anthracite cursor-pointer"
                  aria-label="Şifreyi göster"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-anthracite mb-1.5">
                Şifre Tekrar *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-ivory border border-stone-border text-sm text-anthracite focus:outline-none focus:border-olive focus:bg-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <span>{submitting ? "Hesap Oluşturuluyor..." : "Kayıt Ol ve Devam Et"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-muted pt-1">
            Zaten hesabınız var mı?{" "}
            <button
              type="button"
              onClick={() => switchTab("login")}
              className="font-semibold text-olive hover:text-gold underline underline-offset-2 cursor-pointer"
            >
              Giriş Yapın
            </button>
          </p>
        </form>
      )}

      <div className="pt-3 border-t border-stone-border/60 flex items-center justify-center gap-2 text-[11px] text-muted">
        <ShieldCheck className="w-3.5 h-3.5 text-olive" />
        <span>Verileriniz şifreli PostgreSQL altyapısında güvenle saklanır.</span>
      </div>
    </div>
  );
}
