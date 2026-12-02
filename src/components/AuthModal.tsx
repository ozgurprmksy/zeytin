"use client";

import React, { useEffect } from "react";
import { X, Leaf } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthForms } from "./AuthForms";

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authModalTab, setAuthModalTab } =
    useAuth();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAuthModalOpen) closeAuthModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kullanıcı Girişi ve Kayıt"
    >
      <div
        className="fixed inset-0 bg-anthracite/50 backdrop-blur-[2px]"
        onClick={closeAuthModal}
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl border border-stone-border shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 bg-ivory border-b border-stone-border/70 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-olive text-gold-light flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
                {authModalTab === "login"
                  ? "OLEA Hesabınıza Giriş"
                  : "OLEA Ailesine Katılın"}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {authModalTab === "login"
                  ? "Siparişlerinizi takip edin ve hızlı alışveriş yapın."
                  : "Erken hasat duyuruları ve tek tıkla sipariş geçmişi."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-anthracite hover:bg-cream transition-colors cursor-pointer"
            aria-label="Pencereyi kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <AuthForms
            activeTab={authModalTab}
            onTabChange={setAuthModalTab}
            onSuccess={closeAuthModal}
          />
        </div>
      </div>
    </div>
  );
}
