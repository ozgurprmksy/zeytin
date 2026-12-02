export interface ChatbotReply {
  topic: string;
  content: string;
  suggestedFollowUps: string[];
}

interface KnowledgeTopic {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  followUps: string[];
}

const TOPICS: KnowledgeTopic[] = [
  {
    id: "production-steps",
    title: "Orijinal Zeytinyağı Üretim Aşamaları",
    keywords: [
      "nasıl elde",
      "nasil elde",
      "üretil",
      "uretil",
      "aşama",
      "asama",
      "süreç",
      "surec",
      "adım",
      "adim",
      "yapılır",
      "yapilir",
      "işlem",
      "islem",
      "orijinal",
    ],
    answer: `Orijinal natürel sızma zeytinyağı hiçbir kimyasal çözücü veya rafinasyon işlemi olmadan yalnızca **mekanik yöntemlerle** 6 temel aşamada elde edilir:

1. **Sabah Serinliğinde Hasat:** Zeytinler zedelenmeden elle veya nazik sarsıcılarla toplanır, hava alan delikli kasalara konur (çuvalda bekleyen zeytin kızışır ve asidi yükselir).
2. **Ayrıştırma & Yıkama:** Yaprak, dal ve tozlar vakumla ayrılır; zeytinler temiz suyla yıkanır.
3. **Kırma (Öğütme):** Zeytinler çekirdeğiyle birlikte kırıcıdan geçirilerek homojen bir hamur haline getirilir.
4. **Malaksasyon (Soğuk Yoğurma):** Zeytin hamuru **22–24°C** aralığında (yasal soğuk sıkım sınırı ≤ 27°C) 25–35 dakika yavaşça yoğrulur; böylece mikro yağ damlacıkları birleşir ve polifenoller korunur.
5. **Santrifüj / İki Fazlı Dekantör:** Hamur yüksek devirde döndürülerek yağ, meyve suyu (karasu) ve posadan (pirina) tamamen fiziksel olarak ayrıştırılır.
6. **Azot Korumalı Krom Tank & Koyu Cam Dolum:** Elde edilen yağ oksijenle temas etmeden 16–18°C paslanmaz krom tanklarda dinlendirilir ve UV korumalı koyu cam şişelere doldurulur.`,
    followUps: [
      "Soğuk sıkım neden 27°C altında olmalı?",
      "Sahte zeytinyağı nasıl anlaşılır?",
      "Asit oranı ne anlama gelir?",
    ],
  },
  {
    id: "cold-press",
    title: "Soğuk Sıkım & Polifenol Bilimi",
    keywords: [
      "soğuk sıkım",
      "soguk sikim",
      "sıcak",
      "sicak",
      "27",
      "22",
      "derece",
      "polifenol",
      "antioksidan",
      "yakıcılık",
      "yakicilik",
      "boğaz",
      "bogaz",
    ],
    answer: `**Soğuk sıkım**, zeytin hamurunun yoğrulma (malaksasyon) ve sıkım boyunca **27°C'nin altında** tutulmasıdır. OLEA Kuzey Ege'de bu sıcaklık **22–24°C** bandında korunur.

- **Neden Önemlidir?** Sıcaklık 30°C üzerine çıktığında daha fazla litre yağ alınır (verim artar), ancak zeytinin sağlığa en faydalı bileşenleri olan **polifenoller (oleokantal, oleuropein)** ve taze yeşil meyve aromaları hızla bozulur.
- **Boğazdaki Yakıcılık Ne Demektir?** Kaliteli soğuk sıkım erken hasat yağ içildiğinde boğazda hafif bir biberimsi yakıcılık ve dil kenarında dengeli bir acılık bırakır. Bu bir kusur değil, yüksek **oleokantal** ve polifenol zenginliğinin doğal işaretidir.`,
    followUps: [
      "Erken hasat ile olgun hasat farkı nedir?",
      "Orijinal zeytinyağı adım adım nasıl üretilir?",
      "Zeytinyağı sıcak yemeklerde kullanılır mı?",
    ],
  },
  {
    id: "authenticity",
    title: "Gerçek ve Sahte (Tağşiş) Zeytinyağını Ayırt Etme",
    keywords: [
      "sahte",
      "gerçek",
      "gercek",
      "hakiki",
      "tağşiş",
      "tagsis",
      "anlaşılır",
      "anlasilir",
      "donar",
      "buzdolabı",
      "buzdolabi",
      "test",
      "tuz ruhu",
      "su testi",
    ],
    answer: `Evde sıkça duyulan *"buzdolabında donuyorsa gerçektir"* veya *"suyun üstünde kalıyorsa orijinaldir"* testleri **bilimsel olarak güvenilir değildir** — çünkü bitkisel tohum yağları da soğukta katılaşabilir veya karıştırılabilir.

Gerçek natürel sızma zeytinyağını anlamanın güvenilir 4 yolu:
1. **Duyusal (Tadım) Testi:** Kapağı açtığınızda taze kesilmiş çimen, çağla badem, yeşil domates yaprağı veya olgun meyve kokusu gelmelidir. Küf, sirke, yağlı boya veya bayat fındık kokusu kusurdur.
2. **Dengeli Acılık & Yakıcılık:** Yutkunurken boğazda ferahlatıcı, kısa süreli bir yakıcılık hissedilmesi yüksek polifenol göstergesidir.
3. **Laboratuvar Analiz Raporu:** Serbest yağ asitliği (**≤ %0.80**), peroksit değeri (**≤ 20 meq O₂/kg**) ve UV özgül soğurma (K232/K270) değerleri üretici tarafından paylaşılmalıdır.
4. **İzlenebilir Etiket:** Hasat yılı, dolum tarihi, coğrafi menşei ve koyu renkli UV korumalı cam/teneke ambalaj bulunmalıdır.`,
    followUps: [
      "Asit oranı %0.24 ne anlama gelir?",
      "Zeytinyağı nasıl saklanmalı?",
      "Orijinal zeytinyağı nasıl elde edilir?",
    ],
  },
  {
    id: "acidity",
    title: "Serbest Yağ Asitliği & Kalite Sınıfları",
    keywords: [
      "asit",
      "oleik",
      "0.8",
      "0.24",
      "dizem",
      "peroksit",
      "sızma",
      "sizma",
      "riviera",
      "rafine",
    ],
    answer: `Zeytinyağında **asit oranı** (serbest oleik asit yüzdesi), yağın ekşiliğini değil **meyvenin ne kadar sağlıklı ve hızla işlendiğini** gösteren kimyasal bir kalite ölçütüdür:

- **Natürel Sızma (Extra Virgin):** Serbest asitlik **%0.80 ve altı**. Hiçbir kimyasal işlem görmemiş, kusursuz en üst sınıftır. (OLEA 2026 Erken Hasat: **%0.24**).
- **Natürel Birinci:** Serbest asitlik **%0.80 – %2.0** arasıdır.
- **Rafine & Riviera:** Asidi %2'nin üzerine çıkmış kusurlu yağlar kimyasal/yüksek ısılı rafinasyondan geçirilip kokusuzlaştırılır; içine bir miktar natürel yağ eklenirse **Riviera** adını alır. Orijinal soğuk sıkım natürel sızmanın besin ve aroma profilini taşımaz.`,
    followUps: [
      "Erken hasat ile olgun hasat farkı nedir?",
      "Soğuk sıkım neden 27°C altında olmalı?",
      "Sahte zeytinyağı nasıl anlaşılır?",
    ],
  },
  {
    id: "early-vs-late",
    title: "Erken Hasat, Taş Baskı & Filtre Farkları",
    keywords: [
      "erken hasat",
      "olgun",
      "taş baskı",
      "tas baski",
      "filtre",
      "filtresiz",
      "kontinü",
      "kontinu",
      "renk",
      "yeşil",
      "altın",
    ],
    answer: `Hasat zamanı ve sıkım tekniği yağın karakterini doğrudan belirler:

- **Erken Hasat (Ekim):** Zeytinler henüz yeşilken toplanır. 1 litre yağ için ~8–10 kg zeytin gerekir (verim düşüktür), ancak polifenol ve taze çimen aroması zirvededir. Kahvaltı ve salatalar için idealdir.
- **Olgun Hasat (Kasım–Aralık):** Zeytinler morardığında toplanır; daha yumuşak, tereyağsı bir içim sunar. Zeytinyağlı yemekler ve günlük kullanım için mükemmeldir.
- **Filtreli vs Filtresiz:** Filtresiz yağ ilk aylarda yoğun meyvemsi bir buğuya sahiptir ancak içindeki mikro meyve suyu zamanla tortu yapıp oksidasyonu hızlandırabilir; bu yüzden 4–6 ay içinde tüketilmesi önerilir. Doğal kağıt filtreli yağ ise tazeliğini 18–24 ay korur.`,
    followUps: [
      "Zeytinyağı nasıl saklanmalı?",
      "Zeytinyağı sıcak yemeklerde kullanılır mı?",
      "Orijinal zeytinyağı adım adım nasıl üretilir?",
    ],
  },
  {
    id: "storage-cooking",
    title: "Saklama Koşulları & Pişirme Sıcaklığı",
    keywords: [
      "sakla",
      "muhafaza",
      "raf ömrü",
      "raf omru",
      "bozulur",
      "kızartma",
      "kizartma",
      "pişir",
      "pisir",
      "yemek",
      "dumanlanma",
      "teneke",
      "şişe",
      "sise",
    ],
    answer: `Orijinal zeytinyağının 3 büyük düşmanı vardır: **Işık, Isı ve Oksijen.**

- **Doğru Saklama:** 14–18°C arası serin ve karanlık dolapta, kapağı sıkıca kapalı şekilde saklayın. Ocak veya fırın yanına koymayın. 5 L teneke aldığınızda günlük kullanım için 500 ml koyu cam şişeye aktarmanız oksijen temasını minimuma indirir.
- **Yemeklerde Kullanım:** Kaliteli natürel sızma zeytinyağının dumanlanma noktası **190–210°C** civarındadır ve tekli doymamış yağ asitleri ile antioksidanları sayesinde ısıl kararlılığı yüksektir. Zeytinyağlı yemeklerde, fırın sebzelerde ve orta ısıda sotelemelerde güvenle kullanılabilir.`,
    followUps: [
      "Orijinal zeytinyağı nasıl elde edilir?",
      "Sahte zeytinyağı nasıl anlaşılır?",
      "Kostiksiz doğal zeytin nasıl hazırlanır?",
    ],
  },
  {
    id: "olives",
    title: "Kostiksiz Doğal Siyah & Yeşil Zeytin Fermantasyonu",
    keywords: [
      "kostik",
      "siyah zeytin",
      "yeşil zeytin",
      "yesil zeytin",
      "fermantasyon",
      "sele",
      "kırma",
      "kirma",
      "salamura",
      "tuz",
    ],
    answer: `Sofralık zeytin dalından koptuğunda **oleuropein** maddesi nedeniyle acıdır. Bu acılık iki farklı yöntemle giderilir:

- **Doğal Kostiksiz Yöntem (OLEA Standardı):** Yeşil zeytinler taşla kırılıp düzenli değiştirilen temiz kaynak suyu ve kaya tuzuyla doğal olarak tatlandırılır. Siyah Gemlik zeytinleri ise sadece deniz tuzu ile 6–8 ay boyunca kendi öz suyunda fermente edilir. Çekirdek çevresinin hafif kahverengi/mor olması boyasız doğal olgunlaşmanın kanıtıdır.
- **Endüstriyel Kostikli Yöntem:** Sodyum hidroksit (kostik) kullanılarak zeytin birkaç günde tatlandırılır ve demir glukonat ile karartılır; bu işlem zeytinin doğal polifenollerini ve besin dokusunu büyük ölçüde azaltır.`,
    followUps: [
      "Orijinal zeytinyağı adım adım nasıl üretilir?",
      "Soğuk sıkım neden 27°C altında olmalı?",
      "Sahte zeytinyağı nasıl anlaşılır?",
    ],
  },
];

function normalizeTr(text: string): string {
  return text
    .toLowerCase()
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .trim();
}

export function generateOliveOilReply(question: string): ChatbotReply {
  const q = normalizeTr(question);

  // Greeting shortcut
  if (/^(merhaba|selam|hey|günaydın|iyi günler|kolay gelsin)\b/.test(q) && q.length < 35) {
    return {
      topic: "Karşılama",
      content: `Merhaba! Ben **OLEA Zeytinyağı & Hasat Uzmanı** asistanınızım. Orijinal natürel sızma zeytinyağının bahçeden şişeye nasıl elde edildiğini, soğuk sıkımın neden 27°C altında yapıldığını, asit/polifenol değerlerini ve gerçek zeytinyağını ayırt etme yollarını sorabilirsiniz.`,
      suggestedFollowUps: [
        "Orijinal zeytinyağı adım adım nasıl üretilir?",
        "Soğuk sıkım neden 27°C altında olmalı?",
        "Sahte zeytinyağı nasıl anlaşılır?",
      ],
    };
  }

  let bestTopic: KnowledgeTopic | null = null;
  let bestScore = 0;

  for (const topic of TOPICS) {
    let score = 0;
    for (const kw of topic.keywords) {
      if (q.includes(kw)) {
        score += kw.length > 6 ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  if (bestTopic && bestScore > 0) {
    return {
      topic: bestTopic.title,
      content: bestTopic.answer,
      suggestedFollowUps: bestTopic.followUps,
    };
  }

  // Default informative answer guiding user to production essentials
  return {
    topic: "Orijinal Zeytinyağı Rehberi",
    content: `Sorunuz için teşekkürler! Orijinal natürel sızma zeytinyağı; dalından zedelenmeden toplanan zeytinlerin **4 saat içinde**, hiçbir kimyasal çözücü kullanılmadan ve **22–24°C soğuk sıkım** yöntemiyle yalnızca mekanik santrifüjden geçirilmesiyle elde edilir.

Daha detaylı bilgi almak için aşağıdaki konulardan birini sorabilirsiniz:
- **Üretim aşamaları** (elle hasat → kırma → soğuk malaksasyon → dekantör → krom tank)
- **Asit oranı (%0.24)** ve **polifenol** değerleri
- **Sahte / tağşiş zeytinyağını ayırt etme** yöntemleri
- **Doğru saklama** ve yemeklerde pişirme sıcaklığı`,
    suggestedFollowUps: [
      "Orijinal zeytinyağı adım adım nasıl üretilir?",
      "Sahte zeytinyağı nasıl anlaşılır?",
      "Asit oranı %0.24 ne anlama gelir?",
    ],
  };
}
