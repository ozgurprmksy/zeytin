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

export interface GeminiChatResult {
  content: string;
  topic: string;
  provider: "gemini" | "fallback";
  model: string;
  suggestedFollowUps: string[];
}

const BASE_SYSTEM_INSTRUCTION = `Sen ATA Kuzey Ege markasının "Hasat & Kalite Danışmanı" uzman yapay zeka asistanısın.
Görevin: Kullanıcılara orijinal natürel sızma zeytinyağının nasıl elde edildiğini, kaliteli zeytinyağı ve doğal zeytini nasıl ayırt edeceklerini, etiket okuryazarlığını ve Ege mutfağına uygun kullanım/tarif önerilerini bilimsel, anlaşılır ve sıcak bir Türkçe ile anlatmaktır.

Bilgi kapsamın ve odak noktaların:
1. Orijinal natürel sızma zeytinyağı üretim aşamaları: sabah serinliğinde elle hasat (delikli kasalar), yaprak ayrıştırma ve yıkama, kırma/öğütme, 22-24°C soğuk malaksasyon (yasal soğuk sıkım sınırı <= 27°C), iki fazlı dekantör santrifüj, azot korumalı paslanmaz krom tanklarda dinlendirme ve UV korumalı koyu cam şişeleme.
2. Kalite ölçütleri: Serbest yağ asitliği (natürel sızma <= %0.80, ATA 2026 erken hasat %0.24), peroksit (<= 20 meq O2/kg), polifenoller (oleokantal, oleuropein) ve boğazdaki biberimsi yakıcılığın anlamı.
3. Fotoğraflı Etiket Okuryazarlığı: Kullanıcı bir zeytinyağı şişesi veya etiketi fotoğrafı paylaştığında etikette gördüğün bilgileri analiz ederek şu 4 başlıkta net değerlendirme yap:
   - **Zeytinyağı Sınıfı:** Natürel Sızma mı, Natürel Birinci mi, yoksa Riviera/Rafine mi?
   - **Asit, Hasat & Sıkım Bilgisi:** Etikette hasat yılı, soğuk sıkım (<=27°C), serbest yağ asitliği veya menşei/coğrafi işaret var mı?
   - **Ambalaj & Saklama Uygunluğu:** Koyu cam/teneke mi, şeffaf şişe/plastik mi? Nasıl saklanmalı?
   - **Tüketici Tavsiyesi:** Dikkat edilmesi gereken noktalar ve kullanım önerisi.
4. Sipariş Bazlı Kişisel Ege Tarifleri: Kullanıcının geçmiş ATA siparişleri verilmişse o ürünlerin karakterine (erken hasat yüksek polifenol çiğ tüketim/meze, soğuk sıkım yemeklik, yağlı sele siyah zeytin veya kırma yeşil zeytin) özel pratik Ege tarifleri ve eşleştirme önerileri sun.
5. Tağşiş / sahte zeytinyağı farkındalığı: Buzdolabında donma veya su testi gibi efsanelerin neden bilimsel olmadığını açıklayıp duyusal tadım, laboratuvar analiz raporu ve QR parti izlenebilirliğinin önemini anlat.

Yanıt kuralları:
- Daima akıcı, güven veren ve sade Türkçe yaz.
- Cevaplarını kısa paragraflar ve okunaklı madde işaretleri (**kalın vurgular** ile) halinde düzenle (ortalama 130-240 kelime).
- Asla tıbbi teşhis/tedavi iddiasında bulunma; yalnızca beslenme, gastronomi ve gıda kalitesi bilgisi ver.`;

const DEFAULT_FOLLOW_UPS = [
  "Soğuk sıkım neden 27°C altında olmalı?",
  "Aldığım ATA ürünlerine özel Ege tarifleri önerir misin?",
  "Sahte zeytinyağı nasıl anlaşılır?",
];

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

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

async function callGeminiModel(
  apiKey: string,
  model: string,
  history: HistoryTurn[],
  userMessage: string,
  options?: ChatGenerationOptions
): Promise<string | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const userParts: GeminiPart[] = [{ text: userMessage }];
  if (options?.imageBase64 && options?.imageMimeType) {
    userParts.push({
      inlineData: {
        mimeType: options.imageMimeType,
        data: options.imageBase64,
      },
    });
  }

  const contents = [
    ...history.slice(-8).map((turn) => ({
      role: turn.sender === "user" ? "user" : "model",
      parts: [{ text: turn.content }] as GeminiPart[],
    })),
    {
      role: "user",
      parts: userParts,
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
        parts: [{ text: buildSystemInstruction(options) }],
      },
      contents,
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 850,
      },
    }),
    signal: AbortSignal.timeout(22_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error(
      `Gemini API error (${model}, ${response.status}):`,
      errText.slice(0, 300)
    );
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

function buildPersonalizedFallback(
  userMessage: string,
  options?: ChatGenerationOptions
): GeminiChatResult {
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
        `Daha önce satın aldığınız **${names.join(", ")}** ürünlerinize özel Kuzey Ege kullanım ve tarif önerilerim:\n\n` +
        "- **Sabah Ritüeli (Çiğ Tüketim):** Erken hasat yüksek polifenollü yağınızı ekşi mayalı kızarmış ekmek, taze Kazdağı kekiği ve deniz tuzuyla kahvaltıda çiğ olarak tüketin.\n" +
        "- **Ayvalık Usulü Enginar & Fava:** Soğuk mezeleri ocaktan aldıktan sonra üzerine 2 yemek kaşığı erken hasat gezdirin; ısıya maruz bırakmadan aromayı koruyun.\n" +
        "- **Ege Zeytin Piyazı:** Doğal zeytinlerinizi ince kıyılmış maydanoz, ceviz, limon kabuğu rendesi ve soğuk sıkım zeytinyağı ile harmanlayın.",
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
          userMessage,
          options
        );
        if (geminiText) {
          const topic = options?.imageBase64
            ? "Gemini Vision • Fotoğraflı Etiket Analizi"
            : options?.purchasedProducts && options.purchasedProducts.length > 0
            ? "Gemini AI • Sipariş Bazlı Kişisel Ege Asistanı"
            : "Gemini AI • Hasat & Kalite Danışmanı";

          return {
            content: geminiText,
            topic,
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

  return buildPersonalizedFallback(userMessage, options);
}
