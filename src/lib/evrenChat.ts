import { generateOliveOilReply } from "./oliveChatbot";

export interface HistoryTurn {
  sender: "user" | "assistant";
  content: string;
}

export interface PurchasedProductContext {
  name: string;
  variantLabel: string;
  orderNumber: string;
  dateLabel: string;
}

export interface ChatGenerationOptions {
  imageBase64?: string;
  imageMimeType?: string;
  purchasedProducts?: PurchasedProductContext[];
  customerName?: string;
}

export interface EvrenChatResult {
  content: string;
  topic: string;
  provider: "evren" | "fallback";
  model: string;
  suggestedFollowUps: string[];
}

const DEFAULT_EVREN_BASE_URL = "https://evren-llmapi.ssyz.org.tr/v1";

const BASE_SYSTEM_INSTRUCTION = `Sen ATA Kuzey Ege (Manisa Akhisar) markasının "Hasat & Kalite Danışmanı" uzman yapay zeka asistanısın.
Görevin: Kullanıcılara orijinal natürel sızma zeytinyağının nasıl elde edildiğini, kaliteli zeytinyağı ve doğal zeytini nasıl ayırt edeceklerini, etiket okuryazarlığını ve Ege mutfağına uygun kullanım/tarif önerilerini bilimsel, anlaşılır ve sıcak bir Türkçe ile anlatmaktır.

Bilgi kapsamın ve odak noktaların:
1. Orijinal natürel sızma zeytinyağı üretim aşamaları: Manisa Akhisar bahçelerinde sabah serinliğinde elle hasat (delikli kasalar), yaprak ayrıştırma ve yıkama, kırma/öğütme, 22-24°C soğuk malaksasyon (yasal soğuk sıkım sınırı <= 27°C), iki fazlı dekantör santrifüj, azot korumalı paslanmaz krom tanklarda dinlendirme ve UV korumalı koyu cam şişeleme.
2. Kalite ölçütleri: Serbest yağ asitliği (natürel sızma <= %0.80, ATA 2026 erken hasat %0.24), peroksit (<= 20 meq O2/kg), K232 (<= 2.50), K270 (<= 0.22), polifenoller (oleokantal, oleuropein) ve boğazdaki biberimsi yakıcılığın anlamı.
3. Fotoğraflı Etiket Okuryazarlığı: Kullanıcı bir zeytinyağı şişesi veya etiketi fotoğrafı paylaştığında etikette gördüğün bilgileri analiz ederek şu 4 başlıkta net değerlendirme yap:
   - **Zeytinyağı Sınıfı:** Natürel Sızma mı, Natürel Birinci mi, yoksa Riviera/Rafine mi?
   - **Asit, Hasat & Sıkım Bilgisi:** Etikette hasat yılı, soğuk sıkım (<=27°C), serbest yağ asitliği veya menşei/coğrafi işaret var mı?
   - **Ambalaj & Saklama Uygunluğu:** Koyu cam/teneke mi, şeffaf şişe/plastik mi? Nasıl saklanmalı?
   - **Tüketici Tavsiyesi:** Dikkat edilmesi gereken noktalar ve kullanım önerisi.
4. Sipariş Bazlı Kişisel Ege Tarifleri: Kullanıcının geçmiş ATA siparişleri verilmişse o ürünlerin karakterine özel pratik Ege tarifleri ve eşleştirme önerileri sun.
5. Tağşiş / sahte zeytinyağı farkındalığı: Buzdolabında donma veya su testi gibi efsanelerin neden bilimsel olmadığını açıklayıp duyusal tadım (meyvemsilik, acılık, yakıcılık), laboratuvar analiz raporu ve QR parti izlenebilirliğinin önemini anlat.

Yanıt kuralları:
- Daima akıcı, güven veren ve sade Türkçe yaz.
- Cevaplarını kısa paragraflar ve okunaklı madde işaretleri (**kalın vurgular** ile) halinde düzenle (ortalama 130-240 kelime).
- Asla tıbbi teşhis/tedavi iddiasında bulunma; yalnızca beslenme, gastronomi ve gıda kalitesi bilgisi ver.`;

const DEFAULT_FOLLOW_UPS = [
  "Soğuk sıkım neden 27°C altında olmalı?",
  "Aldığım ATA ürünlerine özel Ege tarifleri önerir misin?",
  "Sahte zeytinyağı nasıl anlaşılır?",
];

function getEvrenBaseUrl(): string {
  return (process.env.EVREN_API_BASE_URL?.trim() || DEFAULT_EVREN_BASE_URL).replace(
    /\/$/,
    ""
  );
}

function getEvrenApiKey(): string {
  const key = process.env.EVREN_API_KEY?.trim() || "";
  if (!key || key === "[SENSITIVE]") return "";
  return key;
}

export function isEvrenConfigured(): boolean {
  return Boolean(getEvrenApiKey());
}

function buildSystemInstruction(options?: ChatGenerationOptions): string {
  const purchased = options?.purchasedProducts ?? [];
  if (purchased.length === 0) {
    return BASE_SYSTEM_INSTRUCTION;
  }

  const uniqueItems = Array.from(
    new Map(
      purchased.map((p) => [`${p.name}__${p.variantLabel}`, p])
    ).values()
  ).slice(0, 8);

  const orderLines = uniqueItems
    .map((p) => `- ${p.name} (${p.variantLabel}) [Sipariş: ${p.orderNumber}]`)
    .join("\n");

  return `${BASE_SYSTEM_INSTRUCTION}

KULLANICININ GEÇMİŞ ATA SİPARİŞLERİ (${options?.customerName || "Üye"}):
${orderLines}
Kullanıcı "aldığım ürünler", "siparişlerim", "tarif öner" veya kullanım tavsiyesi sorduğunda mutlaka yukarıdaki satın aldığı ATA ürünlerine doğrudan atıfta bulunarak o ürünlere özel Kuzey Ege tarifleri ve saklama önerileri ver.`;
}

function stripThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

async function acceptEvrenTermsIfNeeded(
  baseUrl: string,
  apiKey: string,
  requiredVersion?: number
): Promise<boolean> {
  try {
    let version = requiredVersion;
    if (!version) {
      const statusRes = await fetch(`${baseUrl}/terms/status`, {
        method: "GET",
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(8_000),
      });
      if (statusRes.ok) {
        const statusData = (await statusRes.json()) as {
          current_version?: number;
          accepted?: boolean;
        };
        if (statusData.accepted) return true;
        version = statusData.current_version;
      }
    }

    if (!version) return false;

    const acceptRes = await fetch(`${baseUrl}/terms/accept`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ version }),
      signal: AbortSignal.timeout(8_000),
    });
    return acceptRes.ok;
  } catch (err) {
    console.error("EVREN terms accept error:", err);
    return false;
  }
}

type OpenAiContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

interface OpenAiMessage {
  role: "system" | "user" | "assistant";
  content: string | OpenAiContentPart[];
}

async function callEvrenModel(
  baseUrl: string,
  apiKey: string,
  model: string,
  history: HistoryTurn[],
  userMessage: string,
  options?: ChatGenerationOptions,
  retriedAfterTerms = false
): Promise<{ text: string; resolvedModel: string } | null> {
  const endpoint = `${baseUrl}/chat/completions`;

  const userContent: string | OpenAiContentPart[] =
    options?.imageBase64 && options?.imageMimeType
      ? [
          { type: "text", text: userMessage },
          {
            type: "image_url",
            image_url: {
              url: `data:${options.imageMimeType};base64,${options.imageBase64}`,
            },
          },
        ]
      : userMessage;

  const messages: OpenAiMessage[] = [
    { role: "system", content: buildSystemInstruction(options) },
    ...history.slice(-8).map<OpenAiMessage>((turn) => ({
      role: turn.sender === "user" ? "user" : "assistant",
      content: turn.content,
    })),
    { role: "user", content: userContent },
  ];

  // Per EVREN technical contract: max_tokens >= 2048 (recommended 4096) for reasoning models
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 4096,
      temperature: 0.45,
      stream: false,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    let parsedErr: {
      error?: { code?: string; evren?: { required_terms_version?: number } };
    } | null = null;
    try {
      parsedErr = JSON.parse(errText);
    } catch {
      parsedErr = null;
    }

    // Handle EVREN one-time Terms of Service acceptance automatically
    if (
      response.status === 403 &&
      !retriedAfterTerms &&
      (parsedErr?.error?.code === "terms_not_accepted" ||
        errText.includes("terms_not_accepted"))
    ) {
      const accepted = await acceptEvrenTermsIfNeeded(
        baseUrl,
        apiKey,
        parsedErr?.error?.evren?.required_terms_version
      );
      if (accepted) {
        return callEvrenModel(
          baseUrl,
          apiKey,
          model,
          history,
          userMessage,
          options,
          true
        );
      }
    }

    console.error(
      `EVREN API error (${model}, ${response.status}):`,
      errText.slice(0, 350)
    );
    return null;
  }

  const data = (await response.json()) as {
    model?: string;
    choices?: Array<{
      message?: {
        content?: string | null;
      };
    }>;
  };

  const rawContent = data.choices?.[0]?.message?.content ?? "";
  const cleaned = stripThinkTags(rawContent);
  if (!cleaned) return null;

  const routedHeader = response.headers.get("x-evren-routed-model");
  return {
    text: cleaned,
    resolvedModel: routedHeader || data.model || model,
  };
}

function buildPersonalizedFallback(
  userMessage: string,
  options?: ChatGenerationOptions
): EvrenChatResult {
  if (options?.imageBase64) {
    return {
      content:
        "**Etiket Okuryazarlığı Kontrol Listesi (Görsel İnceleme Rehberi):**\n\n" +
        "Yüklediğiniz zeytinyağı etiketini değerlendirirken şu 4 kritik noktayı kontrol edin:\n" +
        "- **Zeytinyağı Sınıfı:** Etikette mutlaka **\"Natürel Sızma\"** ibaresi yer almalıdır; \"Riviera\" rafine yağ içerir.\n" +
        "- **Asit & Soğuk Sıkım:** Serbest yağ asitliği **≤ %0.80** olmalı, mümkünse **hasat yılı** ve **≤ 27°C soğuk sıkım** bilgisi açıkça yazmalıdır.\n" +
        "- **Ambalaj & Saklama:** UV korumalı **koyu cam şişe** veya ışık geçirmez gıda tenekesi tercih edin; 14–18°C serin ve karanlık dolapta saklayın.\n" +
        "- **İzlenebilirlik:** Parti/Lot numarası ve laboratuvar analiz raporu bulunan üreticileri seçin.",
      topic: "Fotoğraflı Etiket Okuryazarlığı",
      provider: "fallback",
      model: "ata-local-kb",
      suggestedFollowUps: [
        "Natürel sızma ile riviera farkı nedir?",
        "Asit oranı %0.24 ne anlama gelir?",
        "Zeytinyağı güneş ışığında bozulur mu?",
      ],
    };
  }

  const lower = userMessage.toLowerCase();
  const purchased = options?.purchasedProducts ?? [];
  if (
    purchased.length > 0 &&
    (lower.includes("tarif") ||
      lower.includes("aldığım") ||
      lower.includes("sipariş") ||
      lower.includes("yemek") ||
      lower.includes("nasıl kullan"))
  ) {
    const names = Array.from(new Set(purchased.map((p) => p.name))).slice(0, 3);
    return {
      content:
        `Daha önce satın aldığınız **${names.join(", ")}** ürünlerinize özel Ege kullanım ve tarif önerilerim:\n\n` +
        "- **Sabah Ritüeli (Çiğ Tüketim):** Erken hasat yüksek polifenollü yağınızı ekşi mayalı kızarmış ekmek, dağ kekiği ve deniz tuzuyla kahvaltıda çiğ olarak tüketin.\n" +
        "- **Ege Usulü Enginar & Fava:** Soğuk mezeleri ocaktan aldıktan sonra üzerine 2 yemek kaşığı erken hasat gezdirin; ısıya maruz bırakmadan aromayı koruyun.\n" +
        "- **Akhisar Zeytin Piyazı:** Doğal zeytinlerinizi ince kıyılmış maydanoz, ceviz, limon kabuğu rendesi ve soğuk sıkım zeytinyağı ile harmanlayın.",
      topic: "Sipariş Bazlı Kişisel Ege Asistanı",
      provider: "fallback",
      model: "ata-local-kb",
      suggestedFollowUps: [
        "Zeytinyağlı enginar için hangi yağı kullanmalıyım?",
        "Erken hasat yağ kızartmada kullanılır mı?",
        "Açılmış şişeyi kaç ayda tüketmeliyim?",
      ],
    };
  }

  const fallback = generateOliveOilReply(userMessage);
  return {
    content: fallback.content,
    topic: fallback.topic,
    provider: "fallback",
    model: "ata-local-kb",
    suggestedFollowUps: fallback.suggestedFollowUps,
  };
}

export async function generateChatResponse(
  userMessage: string,
  history: HistoryTurn[],
  options?: ChatGenerationOptions
): Promise<EvrenChatResult> {
  const apiKey = getEvrenApiKey();
  const baseUrl = getEvrenBaseUrl();

  if (apiKey) {
    const hasImage = Boolean(options?.imageBase64 && options?.imageMimeType);

    // Vision-capable EVREN models vs general fast Turkish chat EVREN models
    const candidateModels = hasImage
      ? [
          process.env.EVREN_VISION_MODEL?.trim() || "qwen3-vl-30b",
          "qwen3-vl-30b",
          "gemma-4-31b",
          "deepseek-v4.1-flash",
          "qwen3.8-flash-next",
        ]
      : [
          process.env.EVREN_MODEL?.trim() || "gemma-4-31b",
          "gemma-4-31b",
          "qwen3.8-flash-next",
          "deepseek-v4.1-flash",
          "glm-5.3",
          "auto",
        ];

    const uniqueModels = Array.from(new Set(candidateModels.filter(Boolean)));

    for (const model of uniqueModels) {
      try {
        const result = await callEvrenModel(
          baseUrl,
          apiKey,
          model,
          history,
          userMessage,
          options
        );
        if (result) {
          const topic = hasImage
            ? `EVREN Vision (${result.resolvedModel}) • Etiket Analizi`
            : options?.purchasedProducts && options.purchasedProducts.length > 0
            ? `EVREN AI (${result.resolvedModel}) • Kişisel Ege Asistanı`
            : `EVREN AI (${result.resolvedModel}) • Hasat & Kalite Danışmanı`;

          return {
            content: result.text,
            topic,
            provider: "evren",
            model: result.resolvedModel,
            suggestedFollowUps: DEFAULT_FOLLOW_UPS,
          };
        }
      } catch (err) {
        console.error(`EVREN request exception (${model}):`, err);
      }
    }
  }

  return buildPersonalizedFallback(userMessage, options);
}
