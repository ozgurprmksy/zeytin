"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";

export function LotSearchForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/parti/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-2">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Parti numarası girin (Örn: ATA-2026-E01)"
          className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white text-anthracite text-sm font-medium placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-gold"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gold text-white text-sm font-semibold hover:bg-[#a3782f] transition-colors cursor-pointer shrink-0"
      >
        <span>Partiyi Sorgula</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
