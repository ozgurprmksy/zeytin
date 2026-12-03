"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Leaf, ShieldCheck, Truck, Sparkles, Lock } from "lucide-react";
import { AuthTab, ClientUser, useAuth } from "@/context/AuthContext";
import { AuthForms } from "@/components/AuthForms";

function sanitizeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return null;
  }
  return raw;
}

function resolvePostAuthDestination(
  loggedUser: ClientUser,
  mode: AuthTab,
  nextPath: string | null
): string {
  if (mode === "register") {
    return `/panel/${loggedUser.id}`;
  }

  if (loggedUser.role === "admin") {
    // Admin logging in after a member logout should NEVER be bounced into a member's /panel/[id]
    if (
      !nextPath ||
      nextPath.startsWith("/panel/") ||
      nextPath === "/panel" ||
      nextPath.startsWith("/hesabim")
    ) {
      return "/yonetim";
    }
    return nextPath;
  }

  // Regular member: never redirect to /yonetim or another member's /panel/[otherId]
  if (!nextPath || nextPath.startsWith("/yonetim")) {
    return `/panel/${loggedUser.id}`;
  }
  if (nextPath.startsWith("/panel/")) {
    const requestedId = Number(nextPath.split("/")[2]);
    if (requestedId !== loggedUser.id) {
      return `/panel/${loggedUser.id}`;
    }
  }
  return nextPath;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<AuthTab>("login");
  const redirectedRef = useRef(false);

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const authRequired = searchParams.get("reason") === "auth_required";

  useEffect(() => {
    if (!loading && user && !redirectedRef.current) {
      redirectedRef.current = true;
      const dest = resolvePostAuthDestination(user, "login", nextPath);
      router.refresh();
      router.replace(dest);
    }
  }, [loading, user, router, nextPath]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {authRequired && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-gold-light border border-gold/40 text-anthracite text-xs sm:text-sm">
          <Lock className="w-4 h-4 text-olive shrink-0" />
          <span>
            <strong>Yetkilendirme Gerekli:</strong> Sipariş, kargo takip, hesap
            paneli ve hasat danışmanı işlevleri yalnızca giriş yapmış üyelere
            açıktır. Giriş yaptıktan sonra kaldığınız sayfaya otomatik
            yönlendirileceksiniz.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-5 bg-olive text-ivory rounded-3xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-ivory/10 border border-ivory/15 text-gold-light text-xs font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              <span>ATA Kuzey Ege Üyeliği</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">
              Bahçeden Sofranıza Güvenli Alışveriş & Okuryazarlık.
            </h1>

            <p className="text-sm text-ivory/80 leading-relaxed">
              Üye olarak kişiselleştirilmiş Hasat & Kalite Danışmanı&apos;nı
              kullanabilir, günlük kullanım kotanızı takip edebilir ve tüm
              siparişlerinizi canlı kargo ekranından izleyebilirsiniz.
            </p>

            <ul className="space-y-3 pt-2 text-xs sm:text-sm text-ivory/90">
              <li className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Günlük 5 hak Hasat Danışmanı, sipariş ve canlı takip kotası</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Tüm siparişlerinizde 4 aşamalı canlı kargo takibi</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>PostgreSQL oturum güvenliği ve şifreli veri koruması</span>
              </li>
            </ul>
          </div>

          <div className="pt-8 mt-8 border-t border-ivory/15 text-xs text-ivory/70">
            Ürün kataloğunu incelemek için{" "}
            <Link
              href="/urunler"
              className="text-gold-light font-semibold underline underline-offset-2"
            >
              Ürünlere Göz At →
            </Link>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-9 border border-stone-border shadow-xs flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-editorial text-3xl font-semibold text-anthracite">
              {tab === "login" ? "Tekrar Hoş Geldiniz" : "Yeni Hesap Oluşturun"}
            </h2>
            <p className="text-sm text-muted mt-1">
              {tab === "login"
                ? "E-posta ve şifrenizle hesabınıza güvenle giriş yapın."
                : "Bir dakikada üye olun, siparişleriniz ve kotanız hesabınızda saklansın."}
            </p>
          </div>

          <AuthForms
            activeTab={tab}
            onTabChange={setTab}
            onSuccess={(loggedUser, mode) => {
              if (redirectedRef.current) return;
              redirectedRef.current = true;
              const dest = resolvePostAuthDestination(
                loggedUser,
                mode,
                nextPath
              );
              router.refresh();
              router.replace(dest);
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted">
          Giriş ekranı yükleniyor...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
