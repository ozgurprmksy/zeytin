"use client";

import React, { useState } from "react";
import { ZoomIn, ZoomOut, Maximize2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { ProductImage } from "@/types/store";
import { SmartImage } from "./SmartImage";

interface ProductGalleryProps {
  images: ProductImage[];
  badge?: string;
}

export function ProductGallery({ images, badge }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const current = images[activeIndex] ?? images[0];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  const goPrev = () => {
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3.5">
      {/* Main Interactive Zoom Container */}
      <div className="relative rounded-3xl overflow-hidden bg-cream border border-stone-border/80 shadow-xs">
        <div
          className={`relative aspect-square w-full overflow-hidden select-none ${
            isZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
          onMouseEnter={() => setIsZoomed(true)}
          onMouseLeave={() => setIsZoomed(false)}
          onMouseMove={handleMouseMove}
          onClick={() => setIsZoomed((z) => !z)}
        >
          <SmartImage
            src={current.url}
            alt={current.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover transition-transform duration-200 ease-out"
            style={{
              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              transform: isZoomed ? "scale(2.15)" : "scale(1)",
            }}
          />

          {/* Top Left Badge */}
          {badge && !isZoomed && (
            <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-olive/92 backdrop-blur-sm text-ivory text-xs font-semibold tracking-wide shadow-sm">
              {badge}
            </span>
          )}

          {/* Bottom Controls */}
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-ivory/92 backdrop-blur-sm text-anthracite text-[11px] font-medium border border-stone-border/80 shadow-xs">
              {isZoomed ? (
                <>
                  <ZoomOut className="w-3.5 h-3.5 text-olive" />
                  <span>Yakınlaştırmayı kapatmak için dokunun</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5 text-olive" />
                  <span>Yakınlaştırmak için üzerine gelin veya dokunun</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="pointer-events-auto w-9 h-9 rounded-full bg-ivory/95 text-anthracite hover:text-olive border border-stone-border flex items-center justify-center shadow-xs transition-colors cursor-pointer"
              aria-label="Tam ekran incele"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Caption */}
      <p className="text-xs text-muted px-1">{current.caption}</p>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {images.map((img, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={`${img.url}-${index}`}
                type="button"
                onClick={() => {
                  setActiveIndex(index);
                  setIsZoomed(false);
                }}
                className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-cream ${
                  active
                    ? "border-olive ring-2 ring-olive/20"
                    : "border-transparent opacity-75 hover:opacity-100 hover:border-stone-border"
                }`}
                aria-label={`Görsel ${index + 1}`}
              >
                <SmartImage
                  src={img.url}
                  alt={img.alt}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-anthracite/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Büyük görsel önizleme"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Önceki görsel"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Sonraki görsel"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <SmartImage
              src={current.url}
              alt={current.alt}
              width={1000}
              height={1000}
              className="max-h-[78vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            <p className="text-sm text-ivory/90 text-center">
              {current.caption} ({activeIndex + 1} / {images.length})
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
