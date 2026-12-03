"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  Menu,
  X,
  Truck,
  Leaf,
  ShieldCheck,
  Sparkles,
  User,
  LogIn,
  Shield,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
  { href: "/#urunler", label: "Ürünler" },
  { href: "/parti", label: "Parti QR" },
  { href: "/okuryazarlik-testi", label: "Bilgi Testi" },
  { href: "/tadik-danismani", label: "Hasat Danışmanı" },
  { href: "/kargo-takip", label: "Kargo Takip" },
];

export function Navbar() {
  const { totalItems, openDrawer } = useCart();
  const { user, quota, openAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const firstName = user?.fullName.split(" ")[0] ?? "";

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement Strip */}
      <div className="bg-olive text-ivory text-xs sm:text-[13px] py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2 text-center">
          <div className="flex items-center gap-2 font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>
              2026 Erken Hasat Soğuk Sıkım Stokta •{" "}
              <strong className="text-gold-light font-semibold">EGE10</strong> koduyla %10 indirim
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-ivory/85">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-gold" />
              1.250 TL üzeri ücretsiz sigortalı kargo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" />
              Lab Analizli Saf Üretim
            </span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="bg-ivory/95 backdrop-blur-md border-b border-stone-border/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-stone-border text-anthracite hover:bg-cream transition-colors"
            aria-label="Menüyü aç"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-olive text-gold-light flex items-center justify-center shadow-sm group-hover:bg-olive-dark transition-colors">
              <Leaf className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-[0.14em] text-olive block">
                ATA
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-muted block mt-0.5">
                Kuzey Ege • 1984
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-medium transition-colors relative py-1 ${
                    isActive
                      ? "text-olive after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold"
                      : "text-anthracite/80 hover:text-olive"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {user ? (
              <div className="flex items-center gap-1.5">
                {user.role === "admin" && (
                  <Link
                    href="/yonetim"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-gold-light border border-gold/40 text-olive text-xs font-bold hover:bg-gold hover:text-white transition-colors"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Yönetim</span>
                  </Link>
                )}
                <Link
                  href={`/panel/${user.id}`}
                  className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full border border-olive/30 bg-sage-soft/75 text-olive text-xs sm:text-sm font-semibold hover:bg-sage-soft transition-colors"
                >
                  <span className="w-5 h-5 rounded-full bg-olive text-ivory text-[11px] font-bold flex items-center justify-center">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">{firstName}</span>
                  {quota && (
                    <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-full bg-white text-olive text-[10px] font-bold">
                      {quota.remaining}/{quota.limit}
                    </span>
                  )}
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full border border-stone-border bg-white/85 text-anthracite text-xs sm:text-sm font-medium hover:border-olive hover:text-olive transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-gold" />
                  <span>Giriş</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("register")}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-olive/30 bg-cream/80 text-olive text-xs sm:text-sm font-semibold hover:bg-cream transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Kayıt Ol</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-olive text-ivory text-sm font-medium hover:bg-olive-dark transition-all shadow-sm cursor-pointer"
              aria-label="Sepeti aç"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Sepet</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-gold text-white text-xs font-bold">
                {totalItems}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden bg-ivory border-b border-stone-border shadow-lg px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between px-3 py-3 rounded-xl text-base font-medium text-anthracite hover:bg-cream transition-colors"
            >
              <span>{link.label}</span>
              <span className="text-gold text-xs">→</span>
            </Link>
          ))}

          <div className="pt-2 mt-2 border-t border-stone-border flex items-center gap-2">
            {user ? (
              <div className="flex-1 flex items-center gap-2">
                <Link
                  href={`/panel/${user.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sage-soft text-olive text-sm font-semibold text-center"
                >
                  Sayfam ({firstName})
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/yonetim"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-4 rounded-xl bg-gold text-white text-sm font-semibold text-center"
                  >
                    Yönetim
                  </Link>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal("login");
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-stone-border bg-white text-anthracite text-sm font-semibold cursor-pointer"
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal("register");
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-olive text-ivory text-sm font-semibold cursor-pointer"
                >
                  Kayıt Ol
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
