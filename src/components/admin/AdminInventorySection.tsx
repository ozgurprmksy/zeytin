"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Boxes,
  Plus,
  Save,
  Search,
  CheckCircle2,
} from "lucide-react";
import type { AdminInventoryItem } from "@/app/api/admin/overview/route";
import { formatTRY } from "@/data/products";

interface AdminInventorySectionProps {
  inventory: AdminInventoryItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  defaultOnlyCritical?: boolean;
}

export function AdminInventorySection({
  inventory,
  onRefresh,
  onToast,
  defaultOnlyCritical = false,
}: AdminInventorySectionProps) {
  const [onlyCritical, setOnlyCritical] = useState(defaultOnlyCritical);
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { stock: string; threshold: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const lowStockCount = inventory.filter((i) => i.needsRestock).length;

  const filtered = inventory.filter((item) => {
    if (onlyCritical && !item.needsRestock) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.productName.toLowerCase().includes(q) ||
      item.variantLabel.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q)
    );
  });

  const getDraft = (item: AdminInventoryItem) =>
    drafts[item.variantId] ?? {
      stock: String(item.stock),
      threshold: String(item.minThreshold),
    };

  const handleQuickRestock = async (item: AdminInventoryItem, delta: number) => {
    setBusyId(item.variantId);
    try {
      const res = await fetch(
        `/api/admin/inventory/${encodeURIComponent(item.variantId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deltaStock: delta }),
        }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[item.variantId];
          return next;
        });
        onToast(`${item.productName} (${item.variantLabel}) stoğuna +${delta} adet eklendi.`);
        await onRefresh();
      } else {
        onToast(data.error || "Stok güncellenemedi.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRow = async (item: AdminInventoryItem) => {
    const draft = getDraft(item);
    const parsedStock = Number(draft.stock);
    const parsedThreshold = Number(draft.threshold);
    if (
      !Number.isFinite(parsedStock) ||
      parsedStock < 0 ||
      !Number.isFinite(parsedThreshold) ||
      parsedThreshold < 0
    ) {
      onToast("Lütfen geçerli stok ve kritik eşik değerleri girin.");
      return;
    }

    setBusyId(item.variantId);
    try {
      const res = await fetch(
        `/api/admin/inventory/${encodeURIComponent(item.variantId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stock: parsedStock,
            minThreshold: parsedThreshold,
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        onToast(`${item.productName} (${item.variantLabel}) stoğu güncellendi.`);
        await onRefresh();
      } else {
        onToast(data.error || "Stok kaydedilemedi.");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="bg-white rounded-3xl border border-stone-border/80 overflow-hidden shadow-xs">
      {/* Header & Controls */}
      <div className="px-6 py-4 border-b border-stone-border/70 bg-ivory/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Boxes className="w-5 h-5 text-olive" />
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-anthracite leading-tight">
              Stok Takibi & Güncellenmesi Gereken Stoklar
            </h2>
            <p className="text-xs text-muted">
              Kritik eşiğin altındaki ürünler otomatik işaretlenir; canlı olarak
              stok ve eşik değeri güncelleyebilirsiniz.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyCritical(false)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              !onlyCritical
                ? "bg-olive text-ivory"
                : "bg-white border border-stone-border text-anthracite hover:border-olive"
            }`}
          >
            Tüm Stok ({inventory.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyCritical(true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              onlyCritical
                ? "bg-amber-700 text-white"
                : "bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Güncellenmesi Gerekenler ({lowStockCount})</span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ürün veya ambalaj ara..."
              className="pl-8 pr-3 py-2 rounded-full bg-white border border-stone-border text-xs focus:outline-none focus:border-olive w-48"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-stone-border/70 text-[11px] uppercase tracking-wider text-muted bg-cream/40">
              <th className="py-3 px-4">Ürün & Ambalaj</th>
              <th className="py-3 px-4">Fiyat</th>
              <th className="py-3 px-4">Toplam Satış</th>
              <th className="py-3 px-4">Durum</th>
              <th className="py-3 px-4">Mevcut Stok</th>
              <th className="py-3 px-4">Kritik Eşik</th>
              <th className="py-3 px-4 text-right">Hızlı Güncelle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-border/50">
            {filtered.map((item) => {
              const draft = getDraft(item);
              const busy = busyId === item.variantId;
              return (
                <tr
                  key={item.variantId}
                  className={
                    item.needsRestock
                      ? "bg-amber-50/45 hover:bg-amber-50/80 transition-colors"
                      : "hover:bg-ivory/70 transition-colors"
                  }
                >
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-anthracite">
                      {item.productName}
                    </div>
                    <div className="text-xs text-muted">
                      {item.variantLabel} • {item.categoryLabel}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-olive">
                    {formatTRY(item.price)}
                  </td>
                  <td className="py-3.5 px-4 text-muted">
                    {item.soldCount} adet
                  </td>
                  <td className="py-3.5 px-4">
                    {item.needsRestock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        Stok Yenile
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-soft text-olive text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Yeterli
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <input
                      type="number"
                      min={0}
                      value={draft.stock}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.variantId]: {
                            ...draft,
                            stock: e.target.value,
                          },
                        }))
                      }
                      aria-label={`${item.productName} stok adedi`}
                      className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-stone-border text-xs font-bold text-anthracite focus:outline-none focus:border-olive"
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <input
                      type="number"
                      min={0}
                      value={draft.threshold}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.variantId]: {
                            ...draft,
                            threshold: e.target.value,
                          },
                        }))
                      }
                      aria-label={`${item.productName} kritik eşik`}
                      className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-stone-border text-xs text-muted focus:outline-none focus:border-olive"
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickRestock(item, 10)}
                        className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-full bg-cream text-olive text-xs font-semibold hover:bg-stone-border/70 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>10</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickRestock(item, 25)}
                        className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-full bg-sage-soft text-olive text-xs font-semibold hover:bg-olive hover:text-ivory transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>25</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSaveRow(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3 h-3" />
                        <span>Kaydet</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
