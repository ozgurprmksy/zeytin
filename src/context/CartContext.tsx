"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CartItem, OrderRecord } from "@/types/store";
import { DEMO_ORDERS } from "@/data/orders";
import { useAuth } from "@/context/AuthContext";

export const FREE_SHIPPING_THRESHOLD = 1250;
export const STANDARD_SHIPPING_FEE = 79;

export interface AppliedCouponInfo {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderAmount: number;
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  promoCode: string | null;
  appliedCoupon: AppliedCouponInfo | null;
  discountRate: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  totalItems: number;
  orders: OrderRecord[];
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem, openCart?: boolean) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
  applyPromoCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removePromoCode: () => void;
  saveOrder: (order: OrderRecord) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const LEGACY_CART_STORAGE_KEY = "ata_cart_v1";
const GUEST_CART_STORAGE_KEY = "ata_cart_v1_guest";
const ORDERS_STORAGE_KEY = "ata_orders_v1";

function getCartStorageKey(userId: number | null): string {
  return userId ? `ata_cart_v1_user_${userId}` : GUEST_CART_STORAGE_KEY;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const activeUserId = user?.id ?? null;

  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [customOrders, setCustomOrders] = useState<OrderRecord[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const prevUserIdRef = useRef<number | null | undefined>(undefined);

  // Immediately wipe in-memory cart & coupon on explicit logout
  useEffect(() => {
    const handleLogout = () => {
      setItems([]);
      setAppliedCoupon(null);
      setIsDrawerOpen(false);
    };
    window.addEventListener("ata:logout", handleLogout);
    return () => window.removeEventListener("ata:logout", handleLogout);
  }, []);

  // Load isolated per-user cart whenever auth state settles or active account changes
  useEffect(() => {
    if (authLoading) return;

    const targetKey = getCartStorageKey(activeUserId);
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = activeUserId;

    try {
      // Remove legacy shared key so stale cross-account items never reappear
      localStorage.removeItem(LEGACY_CART_STORAGE_KEY);

      // Logged out (member/admin -> guest): always start with clean empty cart
      if (prevUserId && activeUserId === null) {
        localStorage.removeItem(GUEST_CART_STORAGE_KEY);
        setItems([]);
        setAppliedCoupon(null);
        setIsDrawerOpen(false);
        setHydratedKey(targetKey);
        return;
      }

      const savedCartRaw = localStorage.getItem(targetKey);
      let loadedItems: CartItem[] = [];
      if (savedCartRaw) {
        const parsed = JSON.parse(savedCartRaw);
        if (Array.isArray(parsed)) loadedItems = parsed;
      }

      // If a fresh guest added items and just logged in as a regular member, carry guest items over
      if (prevUserId === null && activeUserId !== null && user?.role !== "admin") {
        const guestRaw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
        if (guestRaw) {
          const guestParsed = JSON.parse(guestRaw);
          if (Array.isArray(guestParsed) && guestParsed.length > 0) {
            const merged = [...loadedItems];
            for (const gItem of guestParsed as CartItem[]) {
              const existingIdx = merged.findIndex(
                (x) =>
                  x.productId === gItem.productId &&
                  x.variantId === gItem.variantId
              );
              if (existingIdx > -1) {
                merged[existingIdx] = {
                  ...merged[existingIdx],
                  quantity: Math.min(20, merged[existingIdx].quantity + gItem.quantity),
                };
              } else {
                merged.push(gItem);
              }
            }
            loadedItems = merged;
          }
          localStorage.removeItem(GUEST_CART_STORAGE_KEY);
        }
      }

      if (prevUserId === undefined) {
        // Preserve items clicked right before initial /api/auth/me settled
        setItems((pending) => {
          if (pending.length === 0) return loadedItems;
          const merged = [...loadedItems];
          for (const pItem of pending) {
            const idx = merged.findIndex(
              (x) =>
                x.productId === pItem.productId &&
                x.variantId === pItem.variantId
            );
            if (idx > -1) {
              merged[idx] = {
                ...merged[idx],
                quantity: Math.min(20, merged[idx].quantity + pItem.quantity),
              };
            } else {
              merged.push(pItem);
            }
          }
          return merged;
        });
      } else {
        setItems(loadedItems);
      }
      setAppliedCoupon(null);

      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders);
        if (Array.isArray(parsedOrders)) setCustomOrders(parsedOrders);
      }
    } catch {
      setItems([]);
    } finally {
      setHydratedKey(targetKey);
    }
  }, [authLoading, activeUserId, user?.role]);

  useEffect(() => {
    if (authLoading) return;
    const currentKey = getCartStorageKey(activeUserId);
    if (hydratedKey !== currentKey) return;
    try {
      localStorage.setItem(currentKey, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydratedKey, authLoading, activeUserId]);

  useEffect(() => {
    if (!hydratedKey) return;
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(customOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [customOrders, hydratedKey]);

  const addItem = (incoming: CartItem, openCart = true) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (x) => x.productId === incoming.productId && x.variantId === incoming.variantId
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(20, next[idx].quantity + incoming.quantity),
        };
        return next;
      }
      return [...prev, incoming];
    });
    if (openCart) setIsDrawerOpen(true);
  };

  const updateQuantity = (productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, variantId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: Math.min(20, quantity) }
          : item
      )
    );
  };

  const removeItem = (productId: string, variantId: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const applyPromoCode = async (
    rawCode: string
  ): Promise<{ ok: boolean; message: string }> => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: "Lütfen bir kampanya kodu girin." };
    }
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized, subtotal }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.coupon) {
        setAppliedCoupon({
          code: data.coupon.code,
          description: data.coupon.description,
          discountType: data.coupon.discountType,
          discountValue: data.coupon.discountValue,
          minOrderAmount: data.coupon.minOrderAmount,
        });
        return { ok: true, message: data.message };
      }
      return {
        ok: false,
        message: data.message || "Geçersiz indirim kodu. Örnek kod: EGE10",
      };
    } catch {
      return {
        ok: false,
        message: "Kupon doğrulanamadı. Lütfen tekrar deneyin.",
      };
    }
  };

  const removePromoCode = () => setAppliedCoupon(null);

  const saveOrder = (order: OrderRecord) => {
    setCustomOrders((prev) => [order, ...prev]);
  };

  const promoCode = appliedCoupon?.code ?? null;
  const isCouponEligible =
    appliedCoupon !== null && subtotal >= appliedCoupon.minOrderAmount;
  const discountRate =
    isCouponEligible && appliedCoupon.discountType === "percent"
      ? appliedCoupon.discountValue / 100
      : 0;
  const discountAmount = !isCouponEligible
    ? 0
    : appliedCoupon.discountType === "percent"
    ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
    : Math.min(subtotal, appliedCoupon.discountValue);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    afterDiscount === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const total = afterDiscount + shippingFee;
  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const orders = useMemo(
    () => [...customOrders, ...DEMO_ORDERS],
    [customOrders]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        promoCode,
        appliedCoupon,
        discountRate,
        subtotal,
        discountAmount,
        shippingFee,
        total,
        totalItems,
        orders,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromoCode,
        removePromoCode,
        saveOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
