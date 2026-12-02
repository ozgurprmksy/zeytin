import React from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-sage-soft text-olive flex items-center justify-center mx-auto mb-5">
        <Leaf className="w-7 h-7" />
      </div>
      <h1 className="font-editorial text-4xl font-semibold text-anthracite">
        Sayfa Bulunamadı
      </h1>
      <p className="text-sm text-muted mt-2 mb-7">
        Aradığınız ürün veya sayfa taşınmış olabilir. 2026 Kuzey Ege hasat
        koleksiyonumuza ana sayfadan ulaşabilirsiniz.
      </p>
      <Link
        href="/"
        className="inline-flex items-center justify-center px-7 py-3 rounded-full bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors"
      >
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
