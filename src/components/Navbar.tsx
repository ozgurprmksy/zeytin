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
  QrCode,
  Award,
  Sun,
  Moon,
  Infinity as InfinityIcon,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const ALL_NAV_LINKS = [
  { href: "/urunler", label: "Ürünler", icon: ShoppingBag, hideForAdmin: false, protected: false },
  { href: "/parti", label: "Parti QR", icon: QrCode, hideForAdmin: false, protected: false },
  {
    href: "/okuryazarlik-testi",
    label: "Bilgi Testi",
    icon: Award,
    hideForAdmin: true,
    protected: false,
  },
  {
    href: "/tadik-danismani",
    label: "Hasat Danışmanı",
    icon: Sparkles,
    hideForAdmin: false,
    protected: true,
  },
  {
    href: "/kargo-takip",
    label: "Kargo Takip",
    icon: Truck,
    hideForAdmin: false,
    protected: true,
  },
];

export function Navbar() {
  const { totalItems, openDrawer } = useCart();
  const { user, quota, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const isAdmin = user?.role === "admin";
  const navLinks = ALL_NAV_LINKS.filter((item) => !(isAdmin && item.hideForAdmin));
  const firstName = user?.fullName.split(" ")[0] ?? "";

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement Strip */}
      <div className="bg-olive text-ivory text-xs sm:text-[13px] py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2 text-center">
          <div className="flex items-center gap-2 font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>
              2026 Manisa Akhisar Erken Hasat •{" "}
              <strong className="text-gold-light font-semibold">EGE10</strong> koduyla %10 indirim
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-ivory/90">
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
      <div className="bg-ivory/95 backdrop-blur-md border-b border-stone-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 sm:h-24 flex items-center justify-between gap-3">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-stone-border bg-white text-anthracite hover:border-olive transition-colors cursor-pointer"
            aria-label="Menüyü aç"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Enlarged Prominent ATA Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 group focus:outline-none shrink-0"
          >
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-olive text-gold-light flex items-center justify-center shadow-md ring-2 ring-gold/35 group-hover:bg-olive-dark transition-all">
              <Leaf className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="leading-none">
              <span className="font-editorial text-4xl sm:text-[44px] font-bold tracking-[0.16em] text-olive block leading-[0.95]">
                ATA
              </span>
              <span className="text-[11px] uppercase tracking-[0.22em] font-semibold text-gold block mt-1">
                Manisa • Akhisar
              </span>
            </div>
          </Link>

          {/* Prominent Pill Desktop Navigation */}
          <nav
            aria-label="Ana menü"
            className="hidden lg:flex items-center gap-1.5 p-1.5 rounded-full bg-cream border border-stone-border shadow-xs"
          >
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={link.protected ? false : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-olive text-ivory shadow-sm"
                      : "text-anthracite hover:bg-white hover:text-olive"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-gold-light" : "text-gold"
                    }`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions + Light/Dark Theme Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Light / Dark Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
              title={theme === "dark" ? "Açık Tema" : "Koyu Tema"}
              className="h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-full border border-stone-border bg-white text-anthracite hover:border-olive hover:text-olive transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-4 h-4 text-gold shrink-0" />
                  <span className="hidden 2xl:inline text-xs font-semibold">Açık</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-olive shrink-0" />
                  <span className="hidden 2xl:inline text-xs font-semibold">Koyu</span>
                </>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && (
                  <Link
                    href="/yonetim"
                    prefetch={false}
                    className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-full bg-gold text-white text-xs font-bold hover:bg-[#a3782f] transition-colors shadow-xs whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Yönetim</span>
                  </Link>
                )}
                <Link
                  href={`/panel/${user.id}`}
                  prefetch={false}
                  className="h-10 inline-flex items-center gap-2 px-3 sm:px-3.5 rounded-full border border-olive/35 bg-sage-soft text-olive text-xs sm:text-sm font-semibold hover:border-olive transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="w-5 h-5 rounded-full bg-olive text-ivory text-[11px] font-bold flex items-center justify-center shrink-0">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">{firstName}</span>
                  {isAdmin ? (
                    <span
                      title="Yönetici Sınırsız Erişim"
                      className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-full bg-white text-olive text-[10px] font-bold"
                    >
                      <InfinityIcon className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    quota && (
                      <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-full bg-white text-olive text-[10px] font-bold">
                        {quota.remaining}/{quota.limit}
                      </span>
                    )
                  )}
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="h-10 inline-flex items-center gap-1.5 px-3 sm:px-3.5 rounded-full border border-stone-border bg-white text-anthracite text-xs sm:text-sm font-semibold hover:border-olive hover:text-olive transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-gold shrink-0" />
                  <span>Giriş</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("register")}
                  className="hidden xl:inline-flex h-10 items-center gap-1.5 px-3.5 rounded-full border border-olive/35 bg-cream text-olive text-xs sm:text-sm font-semibold hover:bg-sage-soft transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>Kayıt Ol</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={openDrawer}
              className="h-10 relative inline-flex items-center gap-1.5 px-3.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-semibold hover:bg-olive-dark transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Sepeti aç"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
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
        <div className="lg:hidden bg-ivory border-b border-stone-border shadow-lg px-4 py-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(`${link.href}/`));
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={link.protected ? false : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-2xl text-base font-semibold border transition-colors ${
                  isActive
                    ? "bg-olive text-ivory border-olive"
                    : "bg-white text-anthracite border-stone-border hover:border-olive"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-gold-light" : "text-gold"
                    }`}
                  />
                  <span>{link.label}</span>
                </span>
                <span className={isActive ? "text-gold-light text-xs" : "text-gold text-xs"}>
                  →
                </span>
              </Link>
            );
          })}

          <div className="pt-2 mt-2 border-t border-stone-border flex items-center gap-2">
            {user ? (
              <div className="flex-1 flex items-center gap-2">
                <Link
                  href={`/panel/${user.id}`}
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sage-soft text-olive text-sm font-semibold text-center"
                >
                  Sayfam ({firstName})
                </Link>
                {isAdmin && (
                  <Link
                    href="/yonetim"
                    prefetch={false}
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
