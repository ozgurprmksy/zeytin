"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, Search, ArrowRight } from "lucide-react";

export function QuickTrackBanner() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/kargo-takip?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/kargo-takip");
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
      <div className="relative overflow-hidden rounded-3xl bg-olive text-ivory p-7 sm:p-10 lg:p-12 shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ivory/10 border border-ivory/20 text-gold-light text-xs font-semibold tracking-wide">
              <Truck className="w-3.5 h-3.5" />
              Anlık & Güvenli Gönderi Sorgulama
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">
              Siparişiniz şu an nerede? Saniyeler içinde takip edin.
            </h2>
            <p className="text-sm sm:text-base text-ivory/80 max-w-xl">
              Sipariş numaranız, telefon numaranız veya e-posta adresinizle
              hazırlık ve kırılmaz kargo aşamalarını canlı olarak görüntüleyin.
            </p>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-2.5 bg-white/10 p-2 rounded-2xl border border-ivory/15 backdrop-blur-sm"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-ivory/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Örn: OLEA-2026-8412"
                  className="w-full pl-10 pr-3 py-3 rounded-xl bg-white text-anthracite text-sm placeholder:text-muted focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-gold text-white text-sm font-semibold hover:bg-[#a3782f] transition-colors cursor-pointer shrink-0"
              >
                <span>Sorgula</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            <p className="text-[11px] text-ivory/65 mt-2.5 pl-1">
              Demo sipariş numaraları: <code className="text-gold-light">OLEA-2026-8412</code>,{" "}
              <code className="text-gold-light">OLEA-2026-7930</code>,{" "}
              <code className="text-gold-light">OLEA-2026-6105</code>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
