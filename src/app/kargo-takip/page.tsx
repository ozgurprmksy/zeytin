import React, { Suspense } from "react";
import type { Metadata } from "next";
import { OrderTrackingClient } from "@/components/OrderTrackingClient";

export const metadata: Metadata = {
  title: "Güvenli Kargo Takip | OLEA Kuzey Ege",
  description:
    "Sipariş numaranız, telefon numaranız veya e-posta adresinizle OLEA Kuzey Ege gönderinizi canlı olarak takip edin.",
};

export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-muted">
          Kargo takip ekranı yükleniyor...
        </div>
      }
    >
      <OrderTrackingClient />
    </Suspense>
  );
}
