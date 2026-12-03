"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { OrderRecord } from "@/types/store";
import type { UserQuotaStatus } from "@/lib/quota";

export interface ClientUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: "user" | "admin";
  emailVerified?: boolean;
  createdAt: string;
}

export type AuthTab = "login" | "register";

interface AuthContextValue {
  user: ClientUser | null;
  userOrders: OrderRecord[];
  quota: UserQuotaStatus | null;
  favoriteIds: string[];
  loading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: AuthTab;
  openAuthModal: (tab?: AuthTab) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: AuthTab) => void;
  refreshUser: () => Promise<void>;
  toggleFavorite: (productId: string) => Promise<{ ok: boolean; favorited?: boolean; requiresAuth?: boolean }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [quota, setQuota] = useState<UserQuotaStatus | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthTab>("login");

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setUserOrders(Array.isArray(data.orders) ? data.orders : []);
        setQuota(data.quota ?? null);
        if (data.user) {
          const favRes = await fetch("/api/favorites", { cache: "no-store" });
          if (favRes.ok) {
            const favData = await favRes.json();
            setFavoriteIds(Array.isArray(favData.favoriteIds) ? favData.favoriteIds : []);
          }
        } else {
          setFavoriteIds([]);
        }
      }
    } catch {
      // Keep current state on network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!user) {
        setAuthModalTab("login");
        setIsAuthModalOpen(true);
        return { ok: false, requiresAuth: true };
      }
      try {
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          setFavoriteIds(Array.isArray(data.favoriteIds) ? data.favoriteIds : []);
          return { ok: true, favorited: Boolean(data.favorited) };
        }
        return { ok: false };
      } catch {
        return { ok: false };
      }
    },
    [user]
  );

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuthModal = (tab: AuthTab = "login") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => setIsAuthModalOpen(false);

  const logout = async () => {
    const prevUserId = user?.id;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      try {
        localStorage.removeItem("ata_cart_v1");
        localStorage.removeItem("ata_cart_v1_guest");
        if (prevUserId) {
          localStorage.removeItem(`ata_cart_v1_user_${prevUserId}`);
        }
      } catch {
        // Ignore storage errors
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("ata:logout"));
      }
      setUser(null);
      setUserOrders([]);
      setQuota(null);
      setFavoriteIds([]);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userOrders,
        quota,
        favoriteIds,
        loading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
        refreshUser,
        toggleFavorite,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
