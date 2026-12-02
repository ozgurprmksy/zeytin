"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { CartItem, OrderRecord } from "@/types/store";
import { DEMO_ORDERS } from "@/data/orders";

export const FREE_SHIPPING_THRESHOLD = 1250;
export const STANDARD_SHIPPING_FEE = 79;

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  promoCode: string | null;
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
  applyPromoCode: (code: string) => { ok: boolean; message: string };
  removePromoCode: () => void;
  saveOrder: (order: OrderRecord) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_STORAGE_KEY = "olea_cart_v1";
const ORDERS_STORAGE_KEY = "olea_orders_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [customOrders, setCustomOrders] = useState<OrderRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders);
        if (Array.isArray(parsedOrders)) setCustomOrders(parsedOrders);
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(customOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [customOrders, hydrated]);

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
    setPromoCode(null);
  };

  const applyPromoCode = (rawCode: string): { ok: boolean; message: string } => {
    const normalized = rawCode.trim().toUpperCase();
    if (normalized === "EGE10" || normalized === "HASAT10") {
      setPromoCode(normalized);
      return {
        ok: true,
        message: `${normalized} kodu uygulandı — %10 hasat indirimi aktif!`,
      };
    }
    return {
      ok: false,
      message: "Geçersiz indirim kodu. Örnek kod: EGE10",
    };
  };

  const removePromoCode = () => setPromoCode(null);

  const saveOrder = (order: OrderRecord) => {
    setCustomOrders((prev) => [order, ...prev]);
  };

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const discountRate = promoCode ? 0.1 : 0;
  const discountAmount = Math.round(subtotal * discountRate);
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
