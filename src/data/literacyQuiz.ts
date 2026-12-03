export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const LITERACY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q-cold-press",
    question:
      "Türk Gıda Kodeksi'ne göre bir zeytinyağının gerçek \"Soğuk Sıkım\" sayılabilmesi için sıkım hamuru sıcaklığı en fazla kaç derece olmalıdır?",
    options: [
      "En fazla 27°C (ATA'da 22–24°C)",
      "En fazla 45°C",
      "En fazla 60°C",
      "Sıcaklık önemli değildir, yalnızca taş değirmen gerekir",
    ],
    correctIndex: 0,
    explanation:
      "Soğuk sıkım yasal sınırı 27°C'dir. 27°C üzerinde uçucu taze meyve aromaları ve değerli polifenoller (oleokantal) hızla kaybolur.",
  },
  {
    id: "q-acidity",
    question:
      "\"Natürel Sızma\" sınıfı bir zeytinyağının serbest yağ asitliği (oleik asit cinsinden) en fazla yüzde kaç olabilir?",
    options: [
      "En fazla %2.0",
      "En fazla %0.80",
      "En fazla %1.50",
      "Asit oranı ne kadar yüksekse o kadar kalitelidir",
    ],
    correctIndex: 1,
    explanation:
      "Natürel Sızma zeytinyağı için yasal üst sınır %0.80'dir. Düşük asitlik (ör. ATA 2026 erken hasat %0.24) zeytinlerin sağlıklı, ezilmeden ve hızla sıkıldığını gösterir.",
  },
  {
    id: "q-pepperiness",
    question:
      "Erken hasat natürel sızma zeytinyağını yuttuktan sonra boğazda hissedilen hafif biberimsi yakıcılık neyin göstergesidir?",
    options: [
      "Yağın asit oranının çok yüksek olduğunun",
      "Yağın bozulmaya başladığının",
      "Doğal polifenol ve antioksidan (oleokantal) zenginliğinin",
      "İçine karabiber esansı eklendiğinin",
    ],
    correctIndex: 2,
    explanation:
      "Boğazdaki taze biberimsi yakıcılık asitlikten değil, doğal antioksidan polifenollerden (özellikle oleokantal) kaynaklanır ve yüksek kalite işaretidir.",
  },
  {
    id: "q-fridge-myth",
    question:
      "\"Gerçek zeytinyağı buzdolabında donar, donmayan yağ sahtedir\" inanışı hakkında bilimsel gerçek nedir?",
    options: [
      "Kesinlikle doğrudur, tek güvenilir testtir",
      "Bilimsel değildir; başka bitkisel yağlar da donabilir, donma yalnızca yağ asidi bileşimine bağlıdır",
      "Sadece yeşil şişedeki yağlar donar",
      "Sadece riviera yağlar donar",
    ],
    correctIndex: 1,
    explanation:
      "Buzdolabı donma testi bir şehir efsanesidir. Gerçek doğrulama yalnızca akredite laboratuvar analizi (asit, peroksit, K232/K270, sterol) ve uzman duyusal tadımla yapılır.",
  },
  {
    id: "q-storage",
    question:
      "Natürel sızma zeytinyağının aromasını ve besin değerini korumak için en doğru saklama koşulu hangisidir?",
    options: [
      "Şeffaf cam şişede, ocak yanında sıcak ortamda",
      "Plastik şişede güneş alan mutfak tezgahında",
      "UV korumalı koyu cam veya gıda tenekesinde, 14–18°C serin ve ışıksız dolapta kapağı kapalı",
      "Derin dondurucuda -18°C'de",
    ],
    correctIndex: 2,
    explanation:
      "Zeytinyağının 3 büyük düşmanı ışık, ısı ve oksijendir. Koyu renkli cam şişe veya laklı tenekede serin ve karanlık ortamda ağzı kapalı saklanmalıdır.",
  },
];
