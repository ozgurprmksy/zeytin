import { generateOliveOilReply } from "./oliveChatbot";

export interface HistoryTurn {
  sender: "user" | "assistant";
  content: string;
}

export interface GeminiChatResult {
  content: string;
  topic: string;
  provider: "gemini" | "fallback";
  model: string;
  suggestedFollowUps: string[];
}

const SYSTEM_INSTRUCTION = `Sen OLEA Kuzey Ege markasının "Hasat & Kalite Danışmanı" uzman yapay zeka asistanısın.
Görevin: Kullanıcılara orijinal natürel sızma zeytinyağının nasıl elde edildiğini, kaliteli zeytinyağı ve doğal zeytini nasıl ayırt edeceklerini bilimsel, anlaşılır ve sıcak bir Türkçe ile anlatmaktır.

Bilgi kapsamın ve odak noktaların:
1. Orijinal natürel sızma zeytinyağı üretim aşamaları: sabah serinliğinde elle hasat (delikli kasalar), yaprak ayrıştırma ve yıkama, kırma/öğütme, 22-24°C soğuk malaksasyon (yasal soğuk sıkım sınırı <= 27°C), iki fazlı dekantör santrifüj, azot korumalı paslanmaz krom tanklarda dinlendirme ve UV korumalı koyu cam şişeleme.
2. Kalite ölçütleri: Serbest yağ asitliği (natürel sızma <= %0.80, OLEA 2026 erken hasat %0.24), peroksit (<= 20 meq O2/kg), polifenoller (oleokantal, oleuropein) ve boğazdaki biberimsi yakıcılığın anlamı.
3. Tağşiş / sahte zeytinyağı farkındalığı: Buzdolabında donma veya su testi gibi efsanelerin neden bilimsel olmadığını açıklayıp; duyusal tadım (meyvemsilik, acılık, yakıcılık), laboratuvar analiz raporu ve izlenebilir etiketin önemini anlat.
4. Hasat & saklama: Erken hasat vs olgun hasat, filtreli vs filtresiz, taş baskı vs kontinü, ışık/ısı/oksijen koruması (14-18°C), dumanlanma noktası (~190-210°C) ve kostiksiz doğal siyah/yeşil zeytin fermantasyonu.

Yanıt kuralları:
- Daima akıcı, güven veren ve sade Türkçe yaz.
- Cevaplarını kısa paragraflar ve okunaklı madde işaretleri (**kalın vurgular** ile) halinde düzenle; gereksiz uzatma yapma (ortalama 120-220 kelime).
- Konu dışı sorular gelirse nazikçe uzmanlık alanının zeytinyağı üretimi, kalite okuryazarlığı ve OLEA ürünleri olduğunu hatırlat.
- Asla tıbbi teşhis/tedavi iddiasında bulunma; yalnızca beslenme ve gıda kalitesi bilgisi ver.`;

const DEFAULT_FOLLOW_UPS = [
  "Soğuk sıkım neden 27°C altında olmalı?",
  "Sahte zeytinyağı nasıl anlaşılır?",
  "Zeytinyağı nasıl saklanmalı ve yemeklerde kullanılır mı?",
];

async function callGeminiModel(
  apiKey: string,
  model: string,
  history: HistoryTurn[],
  userMessage: string
): Promise<string | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const contents = [
    ...history.slice(-8).map((turn) => ({
      role: turn.sender === "user" ? "user" : "model",
      parts: [{ text: turn.content }],
    })),
    {
      role: "user",
      parts: [{ text: userMessage }],
    },
  ];

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 700,
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error(`Gemini API error (${model}, ${response.status}):`, errText.slice(0, 300));
    return null;
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  return text || null;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function generateChatResponse(
  userMessage: string,
  history: HistoryTurn[]
): Promise<GeminiChatResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (apiKey) {
    const preferredModels = [
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-2.5-flash",
    ];
    const uniqueModels = Array.from(new Set(preferredModels));

    for (const model of uniqueModels) {
      try {
        const geminiText = await callGeminiModel(
          apiKey,
          model,
          history,
          userMessage
        );
        if (geminiText) {
          return {
            content: geminiText,
            topic: "Gemini AI • Hasat & Kalite Danışmanı",
            provider: "gemini",
            model,
            suggestedFollowUps: DEFAULT_FOLLOW_UPS,
          };
        }
      } catch (err) {
        console.error(`Gemini request exception (${model}):`, err);
      }
    }
  }

  // Graceful fallback when GEMINI_API_KEY is not configured or temporarily unavailable
  const fallback = generateOliveOilReply(userMessage);
  return {
    content: fallback.content,
    topic: fallback.topic,
    provider: "fallback",
    model: "olea-local-kb",
    suggestedFollowUps: fallback.suggestedFollowUps,
  };
}
