"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Leaf } from "lucide-react";
import { AuthTab, ClientUser, useAuth } from "@/context/AuthContext";
import { AuthForms } from "./AuthForms";

export function AuthModal() {
  const router = useRouter();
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

  const handleSuccess = (loggedUser: ClientUser, mode: AuthTab) => {
    closeAuthModal();
    router.refresh();
    if (mode === "register") {
      router.push(`/panel/${loggedUser.id}`);
      return;
    }
    if (loggedUser.role === "admin") {
      router.push("/yonetim");
    } else {
      router.push(`/panel/${loggedUser.id}`);
    }
  };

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
        <div className="px-6 pt-6 pb-4 bg-ivory border-b border-stone-border/70 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-olive text-gold-light flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
                {authModalTab === "login"
                  ? "ATA Hesabınıza Giriş"
                  : "ATA Ailesine Katılın"}
              </h2>
              <p className="text-xs text-muted mt-0.5">
                {authModalTab === "login"
                  ? "Kişisel sayfanıza ve Hasat Danışmanı chatbotuna erişin."
                  : "Kayıt olduğunuz anda kişisel sayfanıza yönlendirilirsiniz."}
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
            onSuccess={handleSuccess}
          />
        </div>
      </div>
    </div>
  );
}
