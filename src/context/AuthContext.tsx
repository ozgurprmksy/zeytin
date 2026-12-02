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
  createdAt: string;
}

export type AuthTab = "login" | "register";

interface AuthContextValue {
  user: ClientUser | null;
  userOrders: OrderRecord[];
  quota: UserQuotaStatus | null;
  loading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: AuthTab;
  openAuthModal: (tab?: AuthTab) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: AuthTab) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [quota, setQuota] = useState<UserQuotaStatus | null>(null);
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
      }
    } catch {
      // Keep current state on network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuthModal = (tab: AuthTab = "login") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => setIsAuthModalOpen(false);

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setUserOrders([]);
      setQuota(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userOrders,
        quota,
        loading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
        refreshUser,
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
