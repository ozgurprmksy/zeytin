"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function HeroSecondaryCta() {
  const { user } = useAuth();

  if (user?.role === "admin") {
    return (
      <Link
        href="/yonetim"
        className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/92 backdrop-blur-sm border border-stone-border text-anthracite text-sm sm:text-base font-semibold hover:border-olive hover:text-olive transition-all"
      >
        <Shield className="w-4 h-4 text-gold" />
        <span>Yönetici Kontrol Merkezi</span>
      </Link>
    );
  }

  return (
    <Link
      href="/okuryazarlik-testi"
      className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/92 backdrop-blur-sm border border-stone-border text-anthracite text-sm sm:text-base font-semibold hover:border-olive hover:text-olive transition-all"
    >
      <BookOpen className="w-4 h-4 text-gold" />
      <span>5 Soruluk Bilgi Testi</span>
    </Link>
  );
}
