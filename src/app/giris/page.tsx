"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Leaf, ShieldCheck, Truck, Sparkles } from "lucide-react";
import { AuthTab, useAuth } from "@/context/AuthContext";
import { AuthForms } from "@/components/AuthForms";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<AuthTab>("login");

  useEffect(() => {
    if (!loading && user) {
      router.replace("/hesabim");
    }
  }, [loading, user, router]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-5 bg-olive text-ivory rounded-3xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-ivory/10 border border-ivory/15 text-gold-light text-xs font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              <span>OLEA Kuzey Ege Üyeliği</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">
              Bahçeden Sofranıza Güvenli Alışveriş Deneyimi.
            </h1>

            <p className="text-sm text-ivory/80 leading-relaxed">
              Üye olarak geçmiş siparişlerinizi tek ekrandan izleyebilir, teslimat
              bilgileriniz otomatik doldurularak saniyeler içinde yeni hasat
              siparişi verebilirsiniz.
            </p>

            <ul className="space-y-3 pt-2 text-xs sm:text-sm text-ivory/90">
              <li className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Sınırlı rekolte 2026 erken hasat şişelerinde öncelikli erişim</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Tüm siparişlerinizde canlı 4 aşamalı kargo takibi</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span>Üyeliksiz misafir ödeme seçeneği her zaman açıktır</span>
              </li>
            </ul>
          </div>

          <div className="pt-8 mt-8 border-t border-ivory/15 text-xs text-ivory/70">
            Üye olmadan devam etmek ister misiniz?{" "}
            <Link
              href="/odeme"
              className="text-gold-light font-semibold underline underline-offset-2"
            >
              Misafir Ödeme →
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
                : "Bir dakikada üye olun, siparişleriniz hesabınızda saklansın."}
            </p>
          </div>

          <AuthForms
            activeTab={tab}
            onTabChange={setTab}
            onSuccess={() => router.push("/hesabim")}
          />
        </div>
      </div>
    </div>
  );
}
