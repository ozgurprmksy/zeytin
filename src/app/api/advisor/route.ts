import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserQuota } from "@/lib/quota";
import { PRODUCTS } from "@/data/products";
import { getAllProductsFromDb } from "@/lib/catalogDb";

type UsagePurpose = "raw-breakfast" | "cooking" | "polyphenol" | "olive-pairing";
type TasteProfile = "mild" | "balanced" | "intense";
type HouseholdSize = "single" | "couple" | "family";

interface AdvisorRequest {
  usagePurpose?: UsagePurpose;
  tasteProfile?: TasteProfile;
  householdSize?: HouseholdSize;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          code: "UNAUTHORIZED",
          error: "Hasat & Kalite Danışmanı yalnızca giriş yapmış üyelere açıktır.",
        },
        { status: 401 }
      );
    }

    const body = (await request.json()) as AdvisorRequest;
    const usagePurpose: UsagePurpose = body.usagePurpose ?? "raw-breakfast";
    const tasteProfile: TasteProfile = body.tasteProfile ?? "balanced";
    const householdSize: HouseholdSize = body.householdSize ?? "couple";

    const purposeLabels: Record<UsagePurpose, string> = {
      "raw-breakfast": "Kahvaltı & Çiğ Tüketim",
      cooking: "Zeytinyağlı & Sıcak Yemek",
      polyphenol: "Yüksek Polifenol Desteği",
      "olive-pairing": "Doğal Sofralık Zeytin Seçimi",
    };

    const [quota, dbProducts] = await Promise.all([
      getUserQuota(user.id),
      getAllProductsFromDb().catch(() => PRODUCTS),
    ]);
    const catalog = dbProducts.length > 0 ? dbProducts : PRODUCTS;

    // Choose best-matching product from live catalog
    let product = catalog[0];
    if (usagePurpose === "cooking" || tasteProfile === "mild") {
      product = catalog.find((p) => p.id === "ata-ss-02") ?? catalog[1] ?? catalog[0];
    } else if (usagePurpose === "polyphenol" && tasteProfile === "intense") {
      product = catalog.find((p) => p.id === "ata-fb-03") ?? catalog[2] ?? catalog[0];
    } else if (usagePurpose === "olive-pairing") {
      product =
        tasteProfile === "intense"
          ? catalog.find((p) => p.id === "ata-yz-05") ?? catalog[4] ?? catalog[0]
          : catalog.find((p) => p.id === "ata-sz-04") ?? catalog[3] ?? catalog[0];
    }

    // Recommend optimal packaging size for household
    const variantIdx =
      householdSize === "family"
        ? product.variants.length - 1
        : householdSize === "couple"
        ? Math.min(1, product.variants.length - 1)
        : 0;
    const recommendedVariant = product.variants[variantIdx];

    const acidityLesson =
      usagePurpose === "olive-pairing"
        ? "Doğal fermantasyon zeytinlerde kostik (sodyum hidroksit) kullanılmadan yalnızca deniz tuzu ve zamanla acılık alınır. Çekirdeğe yakın et renginin koyu kahverengi/mor tonlarda olması boyasız doğal olgunlaşmanın en net göstergesidir."
        : `Uluslararası Zeytin Konseyi (IOC) standardına göre 'Natürel Sızma' zeytinyağında serbest oleik asit oranı en fazla %0.80 olabilir. Önerilen ${product.name} (${product.specs.acidity}), düşük asidiyle meyvenin zedelenmeden ve bekletilmeden sıkıldığını kanıtlar.`;

    const coldPressLesson =
      usagePurpose === "cooking"
        ? "Soğuk sıkım (<27°C) natürel sızma zeytinyağının dumanlanma noktası ~190–210°C aralığındadır; yani sanılanın aksine düşük ve orta ısıda zeytinyağlı yemeklerde ve fırın sebzelerde güvenle kullanılır."
        : "22°C soğuk sıkım sırasında ısı yükseltilmediği için antioksidan polifenoller (oleokantal & oleuropein) buharlaşmadan yağda kalır. Boğazda hissedilen hafif yakıcılık bozulma değil, yüksek polifenol göstergesidir.";

    const storageLesson =
      householdSize === "family"
        ? "5 L teneke veya büyük boy ambalaj aldığınızda, ışık ve oksijen temasını azaltmak için yağı 500 ml koyu renkli cam şişelere aktarıp tenekenin kapağını sıkıca kapatın ve 14–18°C serin dolapta saklayın."
        : "Zeytinyağının 3 temel düşmanı ışık, ısı ve oksijendir. Şişeyi ocak yanından uzak tutun; her kullanım sonrası kapağı kapatarak taze meyvemsi aromayı son damlaya kadar koruyun.";

    return NextResponse.json({
      ok: true,
      quota,
      analysis: {
        summaryTitle: `${purposeLabels[usagePurpose]} için En Doğru Eşleşme`,
        recommendedProduct: {
          slug: product.slug,
          name: product.name,
          subtitle: product.subtitle,
          image: product.images[0].url,
          variantLabel: recommendedVariant.label,
          price: recommendedVariant.price,
          acidity: product.specs.acidity,
          extractionMethod: product.specs.extractionMethod,
        },
        educationalInsights: [
          {
            title: "Asit Oranı & Doğallık Okuryazarlığı",
            content: acidityLesson,
          },
          {
            title: "Soğuk Sıkım & Polifenol Bilimi",
            content: coldPressLesson,
          },
          {
            title: "Doğru Saklama & Tüketim İpucu",
            content: storageLesson,
          },
        ],
      },
    });
  } catch (err) {
    console.error("Advisor error:", err);
    return NextResponse.json(
      { ok: false, error: "Analiz oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}
