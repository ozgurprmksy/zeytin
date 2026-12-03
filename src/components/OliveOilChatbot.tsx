"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Sparkles,
  Leaf,
  Trash2,
  AlertTriangle,
  Gauge,
  MessageCircle,
  Camera,
  X,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SmartImage } from "./SmartImage";
import type { ChatMessageDto } from "@/app/api/chat/route";

interface OliveOilChatbotProps {
  targetUserId?: number;
  readOnly?: boolean;
  onQuotaChanged?: () => void;
}

const DEFAULT_PROMPTS = [
  "Orijinal zeytinyağı adım adım nasıl elde edilir?",
  "Soğuk sıkım neden 27°C altında olmalı?",
  "Gerçek ve sahte zeytinyağı nasıl anlaşılır?",
  "Asit oranı %0.24 ne anlama gelir?",
  "Zeytinyağı nasıl saklanmalı ve yemeklerde kullanılır mı?",
];

function renderFormattedText(text: string) {
  return text.split("\n").map((line, lineIdx) => {
    if (!line.trim()) return <div key={lineIdx} className="h-2" />;

    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className="leading-relaxed">
        {parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={pIdx} className="font-semibold text-anthracite">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
      </p>
    );
  });
}

export function OliveOilChatbot({
  targetUserId,
  readOnly = false,
  onQuotaChanged,
}: OliveOilChatbotProps) {
  const { user, quota, refreshUser } = useAuth();
  const isUnlimited = Boolean(user?.role === "admin" || quota?.unlimited);

  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [evrenEnabled, setEvrenEnabled] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<string[]>(DEFAULT_PROMPTS);
  const [purchasedProducts, setPurchasedProducts] = useState<string[]>([]);
  const [attachedImage, setAttachedImage] = useState<{
    previewUrl: string;
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingHistory(true);
      try {
        const query = targetUserId ? `?userId=${targetUserId}` : "";
        const res = await fetch(`/api/chat${query}`, { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            setMessages(data.messages);
          }
          if (typeof data.evrenEnabled === "boolean") {
            setEvrenEnabled(data.evrenEnabled);
          }
          if (Array.isArray(data.purchasedProductNames)) {
            setPurchasedProducts(data.purchasedProductNames);
          }
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [targetUserId]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setError("Lütfen JPG, PNG veya WebP formatında bir etiket fotoğrafı seçin.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Etiket fotoğrafı en fazla 4 MB olabilir.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const commaIdx = result.indexOf(",");
      if (commaIdx > -1) {
        setAttachedImage({
          previewUrl: result,
          base64: result.slice(commaIdx + 1),
          mimeType: file.type,
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if ((!trimmed && !attachedImage) || sending || readOnly) return;

    const imgToSend = attachedImage;
    setError(null);
    setSending(true);
    setInput("");
    setAttachedImage(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message:
            trimmed ||
            "Bu zeytinyağı etiketini asit, üretim tekniği, ambalaj ve saklama açısından değerlendirir misin?",
          targetUserId,
          imageBase64: imgToSend?.base64,
          imageMimeType: imgToSend?.mimeType,
        }),
      });
      const data = await res.json();
      await refreshUser();
      onQuotaChanged?.();

      if (res.status === 429) {
        setError(
          data.error ||
            "Günlük kullanım kotanız doldu. Kotanız gece yarısı yenilenecektir."
        );
        setSending(false);
        return;
      }

      if (!res.ok || !data.ok) {
        setError(data.error || "Yanıt alınamadı. Lütfen tekrar deneyin.");
        setSending(false);
        return;
      }

      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      if (typeof data.evrenEnabled === "boolean") {
        setEvrenEnabled(data.evrenEnabled);
      }
      if (Array.isArray(data.suggestedFollowUps) && data.suggestedFollowUps.length > 0) {
        setFollowUps(data.suggestedFollowUps);
      }
    } catch {
      setError("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleClear = async () => {
    if (readOnly) return;
    try {
      await fetch("/api/chat", { method: "DELETE" });
      setMessages([]);
      setFollowUps(DEFAULT_PROMPTS);
      setError(null);
    } catch {
      // ignore
    }
  };

  const remaining = quota?.remaining ?? 0;
  const limit = quota?.limit ?? 5;
  const isQuotaBlocked = !isUnlimited && remaining === 0;

  return (
    <div className="bg-white rounded-3xl border border-stone-border/80 shadow-xs overflow-hidden flex flex-col">
      {/* Chatbot Header */}
      <div className="px-5 py-4 bg-olive text-ivory flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ivory/15 border border-ivory/20 text-gold-light flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-editorial text-xl sm:text-2xl font-semibold leading-none">
                Hasat & Kalite Danışmanı Chatbotu
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold/25 text-gold-light text-[10px] font-semibold">
                <Sparkles className="w-3 h-3" />{" "}
                {evrenEnabled ? "EVREN AI Aktif" : "EVREN AI Hazır (Yedek Mod)"}
              </span>
            </div>
            <p className="text-xs text-ivory/80 mt-1">
              Orijinal zeytinyağının nasıl elde edildiğini, soğuk sıkımı, asit
              oranını ve sahte yağ testlerini sorabilirsiniz.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {quota && !readOnly && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ivory/12 border border-ivory/20 text-xs font-semibold text-gold-light">
              <Gauge className="w-3.5 h-3.5" />
              {isUnlimited ? "Yönetici • Sınırsız" : `Kalan Hak: ${remaining}/${limit}`}
            </span>
          )}
          {messages.length > 0 && !readOnly && (
            <button
              type="button"
              onClick={handleClear}
              className="p-2 rounded-full bg-ivory/10 hover:bg-ivory/20 text-ivory/85 transition-colors cursor-pointer"
              title="Sohbet geçmişini temizle"
              aria-label="Sohbet geçmişini temizle"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Order-Based Personalization Banner */}
      {purchasedProducts.length > 0 && !readOnly && (
        <div className="px-5 py-2.5 bg-gold-light/60 border-b border-gold/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-anthracite font-medium">
            <UtensilsCrossed className="w-3.5 h-3.5 text-olive shrink-0" />
            <span>
              Sipariş geçmişiniz tanındı:{" "}
              <strong className="text-olive">
                {purchasedProducts.slice(0, 2).join(", ")}
                {purchasedProducts.length > 2 ? ` +${purchasedProducts.length - 2}` : ""}
              </strong>
            </span>
          </span>
          <button
            type="button"
            disabled={sending || isQuotaBlocked}
            onClick={() =>
              sendQuestion(
                "Daha önce satın aldığım ATA ürünlerine özel kullanım önerileri ve 2 pratik Ege tarifi verir misin?"
              )
            }
            className="px-3 py-1 rounded-full bg-olive text-ivory text-[11px] font-semibold hover:bg-olive-dark cursor-pointer disabled:opacity-50"
          >
            Siparişime Özel Ege Tarifi Al
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div
        ref={listRef}
        className="p-5 bg-ivory/70 h-[390px] overflow-y-auto space-y-4"
      >
        {/* Welcome Assistant Bubble */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-olive text-gold-light flex items-center justify-center shrink-0 mt-0.5">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white border border-stone-border/80 px-4 py-3 text-xs sm:text-sm text-anthracite/90 shadow-[0_1px_4px_rgba(30,32,29,0.03)] space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider font-bold text-gold block">
              ATA Orijinal Zeytinyağı Uzmanı
            </span>
            <p className="leading-relaxed">
              Hoş geldiniz! Orijinal natürel sızma zeytinyağının{" "}
              <strong>dalından şişeye nasıl elde edildiğini</strong> (elle hasat,
              22°C soğuk sıkım, iki fazlı dekantör, azotlu krom tank), asit/polifenol
              değerlerini veya sahte yağı ayırt etme yollarını bana doğrudan
              sorabilirsiniz.
            </p>
          </div>
        </div>

        {loadingHistory ? (
          <div className="text-center text-xs text-muted py-6">
            Sohbet geçmişiniz yükleniyor...
          </div>
        ) : (
          messages.map((msg) =>
            msg.sender === "user" ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[84%] rounded-2xl rounded-tr-sm bg-olive text-ivory px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs">
                  {msg.content}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-sage-soft text-olive flex items-center justify-center shrink-0 mt-0.5">
                  <Leaf className="w-4 h-4" />
                </div>
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white border border-stone-border/80 px-4 py-3.5 text-xs sm:text-sm text-anthracite/90 shadow-[0_1px_4px_rgba(30,32,29,0.03)] space-y-1.5">
                  {msg.topic && (
                    <span className="inline-block text-[10px] uppercase tracking-wider font-bold text-gold mb-1">
                      {msg.topic}
                    </span>
                  )}
                  <div className="space-y-1">
                    {renderFormattedText(msg.content)}
                  </div>
                </div>
              </div>
            )
          )
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-muted pl-11">
            <span className="w-2 h-2 rounded-full bg-olive animate-pulse" />
            <span>Hasat & Kalite Danışmanı yanıt hazırlıyor...</span>
          </div>
        )}
      </div>

      {/* Quick Prompt Chips */}
      {!readOnly && (
        <div className="px-4 py-3 bg-cream/65 border-t border-stone-border/70">
          <div className="text-[11px] font-semibold text-muted mb-2">
            Hızlı Sorular (Tıklayarak Sorun):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending || isQuotaBlocked}
                onClick={() => sendQuestion(q)}
                className="px-3 py-1.5 rounded-full bg-white border border-stone-border text-[11px] font-medium text-anthracite hover:border-olive hover:text-olive transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quota / Error Alert */}
      {error && (
        <div className="mx-4 mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Bar with Multimodal Label Photo Upload */}
      {!readOnly ? (
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-white border-t border-stone-border/70 space-y-2.5"
        >
          {attachedImage && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-sage-soft/65 border border-olive/20">
              <div className="flex items-center gap-2.5 min-w-0">
                <SmartImage
                  src={attachedImage.previewUrl}
                  alt="Etiket önizleme"
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-xl object-cover border border-stone-border shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-olive truncate">
                    Etiket Fotoğrafı Hazır: {attachedImage.name}
                  </div>
                  <div className="text-[11px] text-muted">
                    EVREN Vision asitlik, üretim ve saklama açısından değerlendirecek.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="p-1.5 rounded-full text-muted hover:text-red-700 hover:bg-white cursor-pointer"
                aria-label="Fotoğrafı kaldır"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={sending || isQuotaBlocked}
              onClick={() => fileInputRef.current?.click()}
              title="Zeytinyağı etiketi fotoğrafı yükle (EVREN Vision)"
              aria-label="Etiket fotoğrafı yükle"
              className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-2xl bg-cream border border-stone-border text-olive text-xs font-semibold hover:border-olive transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Camera className="w-4 h-4 text-gold" />
              <span className="hidden sm:inline">Etiket Tara</span>
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending || isQuotaBlocked}
              placeholder={
                isQuotaBlocked
                  ? "Günlük kotanız doldu (gece yarısı yenilenir)..."
                  : attachedImage
                  ? "Etiket hakkında ek sorunuz (opsiyonel)..."
                  : "Soru sorun veya şişe etiketi fotoğrafı yükleyin..."
              }
              className="flex-1 px-4 py-3 rounded-2xl bg-ivory border border-stone-border text-sm text-anthracite placeholder:text-muted focus:outline-none focus:border-olive focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || (!input.trim() && !attachedImage) || isQuotaBlocked}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-2xl bg-olive text-ivory text-sm font-semibold hover:bg-olive-dark transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">
                {attachedImage ? "Analiz Et" : "Sor"}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <div className="px-4 py-3 bg-cream/60 border-t border-stone-border text-xs text-muted text-center">
          Yönetici salt okunur önizleme modundasınız.
        </div>
      )}
    </div>
  );
}
