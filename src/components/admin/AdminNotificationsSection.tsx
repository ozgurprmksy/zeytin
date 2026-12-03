"use client";

import React, { useState } from "react";
import { Mail, MessageSquare, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { NotificationLogItem } from "@/types/store";

interface AdminNotificationsSectionProps {
  notifications: NotificationLogItem[];
}

const EVENT_LABELS: Record<string, string> = {
  order_received: "Sipariş Alındı",
  order_shipped_auto: "3 Saat Otomatik Kargo",
  order_shipped_early: "Yönetici Erken Kargo",
  low_stock_alert: "Kritik Stok Uyarısı",
  back_in_stock: "Stok Geldi Bildirimi",
  email_verification: "E-posta Doğrulama",
  password_reset: "Şifre Sıfırlama",
};

export function AdminNotificationsSection({
  notifications,
}: AdminNotificationsSectionProps) {
  const [channelFilter, setChannelFilter] = useState<"all" | "email" | "sms">("all");

  const filtered = notifications.filter((n) =>
    channelFilter === "all" ? true : n.channel === channelFilter
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-border/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-anthracite">
              Otomatik Bildirim Geçmişi (Resend E-Posta & Netgsm SMS)
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Sipariş onayı, 3 saat dolduğunda otomatik kargo çıkışı, erken kargo, kritik stok ve şifre sıfırlama bildirimleri burada canlı kaydedilir.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: `Tümü (${notifications.length})` },
                {
                  id: "email",
                  label: `E-Posta (${notifications.filter((n) => n.channel === "email").length})`,
                },
                {
                  id: "sms",
                  label: `SMS (${notifications.filter((n) => n.channel === "sms").length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setChannelFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  channelFilter === f.id
                    ? "bg-olive text-ivory"
                    : "bg-ivory border border-stone-border text-anthracite"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-sage-soft/60 border border-olive/20 text-xs text-olive flex items-start gap-2">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-gold" />
          <span>
            Canlı gönderim için Vercel ortam değişkenlerine{" "}
            <code className="font-bold">RESEND_API_KEY</code> ve{" "}
            <code className="font-bold">NETGSM_USERCODE / NETGSM_PASSWORD / NETGSM_MSGHEADER</code>{" "}
            eklemeniz yeterlidir; anahtar eklenene kadar tüm tetiklemeler veritabanına{" "}
            <strong>Simülasyon</strong> olarak kaydedilir.
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="text-center py-10 text-xs text-muted">
            Henüz bildirim kaydı bulunmuyor.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((n) => (
              <div
                key={n.id}
                className="p-4 rounded-2xl bg-ivory border border-stone-border/80 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        n.channel === "email"
                          ? "bg-indigo-50 text-indigo-800 border border-indigo-200"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {n.channel === "email" ? (
                        <Mail className="w-3 h-3" />
                      ) : (
                        <MessageSquare className="w-3 h-3" />
                      )}
                      {n.channel === "email" ? "E-Posta" : "SMS"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-stone-border text-[11px] font-semibold text-anthracite">
                      {EVENT_LABELS[n.eventType] ?? n.eventType}
                    </span>
                    <span className="text-xs font-bold text-olive">
                      → {n.recipient}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                        n.status === "sent"
                          ? "bg-emerald-100 text-emerald-800"
                          : n.status === "failed"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {n.status === "failed" ? (
                        <AlertCircle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {n.status === "sent"
                        ? `Gönderildi (${n.provider})`
                        : n.status === "failed"
                        ? "Hata"
                        : `Loglandı (${n.provider})`}
                    </span>
                    <span className="text-muted">
                      {new Intl.DateTimeFormat("tr-TR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(n.createdAt))}
                    </span>
                  </div>
                </div>

                {n.subject && (
                  <div className="text-xs font-bold text-anthracite">{n.subject}</div>
                )}
                <p className="text-xs text-anthracite/80 leading-relaxed whitespace-pre-line">
                  {n.body}
                </p>
                {n.errorMessage && (
                  <p className="text-[11px] text-red-700 font-medium">
                    Hata detayı: {n.errorMessage}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
