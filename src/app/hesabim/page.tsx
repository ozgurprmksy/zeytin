"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function AccountRedirectPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/giris?next=/hesabim&reason=auth_required");
      return;
    }
    if (user.role === "admin") {
      router.replace("/yonetim");
      return;
    }
    router.replace(`/panel/${user.id}`);
  }, [loading, user, router]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted">
      Kişisel yönetim sayfanıza yönlendiriliyorsunuz...
    </div>
  );
}
