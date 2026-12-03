"use client";

import React from "react";
import { X, Printer, Leaf, CheckCircle2 } from "lucide-react";
import type { AdminInvoiceItem } from "@/app/api/admin/overview/route";
import { OrderRecord } from "@/types/store";
import { formatTRY } from "@/data/products";

interface InvoicePreviewModalProps {
  invoice: AdminInvoiceItem | null;
  order?: OrderRecord;
  onClose: () => void;
}

const STATUS_LABELS: Record<AdminInvoiceItem["status"], string> = {
  issued: "Kesildi",
  sent: "E-Fatura Gönderildi",
  cancelled: "İptal Edildi",
};

export function InvoicePreviewModal({
  invoice,
  order,
  onClose,
}: InvoicePreviewModalProps) {
  if (!invoice) return null;

  const formattedDate = new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(invoice.issuedAt));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-anthracite/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Fatura Önizleme"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-3xl border border-stone-border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Header */}
        <div className="px-6 py-4 bg-ivory border-b border-stone-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-olive">
              E-Arşiv Fatura Önizleme
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-sage-soft text-olive text-[11px] font-semibold">
              {STATUS_LABELS[invoice.status]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-olive text-ivory text-xs font-semibold hover:bg-olive-dark cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Yazdır / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:bg-cream cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-border">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-olive text-gold-light flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                </div>
                <span className="font-editorial text-2xl font-bold tracking-[0.14em] text-olive">
                  ATA
                </span>
              </div>
              <div className="text-xs font-bold text-anthracite">
                ATA Kuzey Ege Doğal Gıda Ltd. Şti.
              </div>
              <div className="text-xs text-muted">
                Akhisar Organize Tarım & Zeytincilik Bölgesi No:18, Akhisar / Manisa
              </div>
              <div className="text-xs text-muted">
                Akhisar V.D. • VKN: 1090482914 • merhaba@atakuzeyege.com
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="text-[11px] uppercase tracking-wider font-bold text-gold">
                E-ARŞİV FATURA
              </div>
              <div className="text-lg font-bold text-olive">
                {invoice.invoiceNumber}
              </div>
              <div className="text-xs text-muted">
                Sipariş No: <strong>{invoice.orderNumber}</strong>
              </div>
              <div className="text-xs text-muted">Tarih: {formattedDate}</div>
            </div>
          </div>

          {/* Buyer Details */}
          <div className="p-4 rounded-2xl bg-ivory border border-stone-border/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted block">Sayın / Alıcı</span>
              <span className="text-sm font-bold text-anthracite">
                {invoice.customerName}
              </span>
              <div className="text-muted mt-0.5">{invoice.email}</div>
            </div>
            <div>
              <span className="text-muted block">TCKN / Vergi No & Adres</span>
              <span className="font-semibold text-anthracite">
                {invoice.taxNo}
              </span>
              <div className="text-muted mt-0.5">{invoice.billingAddress}</div>
            </div>
          </div>

          {/* Line Items */}
          <div className="border border-stone-border/80 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-cream/60 border-b border-stone-border/70 text-muted">
                  <th className="py-2.5 px-3">Ürün / Hizmet</th>
                  <th className="py-2.5 px-3 text-center">Adet</th>
                  <th className="py-2.5 px-3 text-right">Birim Fiyat</th>
                  <th className="py-2.5 px-3 text-right">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/50">
                {order && order.items.length > 0 ? (
                  order.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-anthracite">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-muted">
                          {item.variantLabel}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {formatTRY(item.price)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-olive">
                        {formatTRY(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-3 px-3 font-semibold text-anthracite">
                      Doğal Zeytin & Zeytinyağı Siparişi ({invoice.orderNumber})
                    </td>
                    <td className="py-3 px-3 text-center">1</td>
                    <td className="py-3 px-3 text-right">
                      {formatTRY(invoice.totalAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-olive">
                      {formatTRY(invoice.totalAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex flex-col items-end space-y-1.5 text-xs pt-2">
            <div className="w-full sm:w-64 flex justify-between text-muted">
              <span>Mal Hizmet Toplam (Matrah):</span>
              <span>{formatTRY(invoice.subtotal)}</span>
            </div>
            <div className="w-full sm:w-64 flex justify-between text-muted">
              <span>Hesaplanan KDV (%{invoice.taxRate} Temel Gıda):</span>
              <span>{formatTRY(invoice.taxAmount)}</span>
            </div>
            <div className="w-full sm:w-64 flex justify-between text-base font-bold text-olive pt-2 border-t border-stone-border">
              <span>Vergiler Dahil Toplam:</span>
              <span>{formatTRY(invoice.totalAmount)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-border/60 flex items-center gap-2 text-[11px] text-muted">
            <CheckCircle2 className="w-4 h-4 text-olive shrink-0" />
            <span>
              Bu belge ATA Kuzey Ege PostgreSQL fatura kayıtları üzerinden
              otomatik olarak düzenlenmiştir.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
