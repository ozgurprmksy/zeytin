export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const LITERACY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q-harvest-window",
    question:
      "1. Adım (Hasat & Nakliye): Yüksek polifenollü erken hasat zeytinyağı için zeytinlerin toplanma ve sıkımhaneye ulaşma standardı hangisidir?",
    options: [
      "Çuvallarda 24–48 saat dinlendirilip yağ veriminin artması beklenir",
      "Delikli kasalarda ezilmeden toplanıp en geç 4–6 saat içinde sıkıma alınır",
      "Ağaçtan silkelenip yere düşen zeytinlerle birlikte yıkanarak işlenir",
      "Hasat sonrası 2 gün güneşte soldurularak nem oranı düşürülür",
    ],
    correctIndex: 1,
    explanation:
      "Zeytin dalından koptuğu anda hücresel fermantasyon ve oksidasyon başlar. Çuvalda bekletmek veya yere düşen zeytinleri karıştırmak serbest yağ asitliğini hızla yükseltir; bu yüzden delikli kasalarla 4–6 saat içinde sıkım esastır.",
  },
  {
    id: "q-malaxation-temp",
    question:
      "2. Adım (Malaksasyon & Soğuk Sıkım): Türk Gıda Kodeksi'ne göre \"Soğuk Sıkım\" ibaresi için yoğurma/sıkım sıcaklığı üst sınırı ve iki fazlı sistemin farkı nedir?",
    options: [
      "Sıcaklık ≤ 35°C olmalı ve hamura yüksek miktarda ılık su eklenmelidir",
      "Sıcaklık ≤ 27°C olmalı; iki fazlı dekantörde dışarıdan su eklenmediği için suda çözünen polifenoller korunur",
      "Sıcaklık 30–32°C arasında sabit tutulmalı ve üç fazlı sistemle tortu tamamen yıkanmalıdır",
      "Sıcaklık yalnızca şişeleme anında ≤ 27°C olmalıdır; malaksasyon ısısı kaliteyi etkilemez",
    ],
    correctIndex: 1,
    explanation:
      "Yasal soğuk sıkım sınırı 27°C'dir (22–24°C ideal aralıktır). İki fazlı kontinü dekantör dışarıdan sıcak su katmadığı için suda çözünebilen değerli antioksidan polifenoller yağda kalır.",
  },
  {
    id: "q-lab-parameters",
    question:
      "3. Adım (Laboratuvar Analizi): Bir zeytinyağının gerçekten \"Natürel Sızma\" sınıfında ve oksitlenmemiş olduğunu doğrulayan yasal kimyasal sınır çifti hangisidir?",
    options: [
      "Serbest yağ asitliği ≤ %0.80 ve Peroksit sayısı ≤ 20 meq O₂/kg",
      "Serbest yağ asitliği ≤ %1.50 ve Peroksit sayısı ≤ 35 meq O₂/kg",
      "Serbest yağ asitliği ≤ %2.00 ve K270 değeri ≤ 0.90",
      "Serbest yağ asitliği ≥ %1.00 ve buzdolabında 4°C'de tamamen donma",
    ],
    correctIndex: 0,
    explanation:
      "Türk Gıda Kodeksi'ne göre Natürel Sızma için serbest yağ asitliği (oleik asit) en fazla %0.80, oksidasyon göstergesi olan peroksit sayısı en fazla 20 meq O₂/kg, K270 ise en fazla 0.22 olmalıdır.",
  },
  {
    id: "q-sensory-profile",
    question:
      "4. Adım (Duyusal Tadım & Polifenol): Profesyonel tadımda erken hasat natürel sızma yağda pozitif kalite kusursuzluğu sayılan 3 temel duyusal özellik hangisidir?",
    options: [
      "Koyu zümrüt renk, sıfır yakıcılık ve yoğun tereyağı kokusu",
      "Berrak altın sarı renk, tatlımsı yumuşak tat ve yüksek akışkanlık",
      "Meyvemsilik (taze çimen/çağla), dengeli acılık ve boğazda biberimsi yakıcılık",
      "Hafif sirke/şarabımsı koku, yoğun posa ve belirgin ekşilik",
    ],
    correctIndex: 2,
    explanation:
      "Uluslararası Zeytin Konseyi (IOC) standartlarına göre pozitif duyusal nitelikler meyvemsilik, acılık ve yakıcılıktır. Renk kalite ölçütü değildir; sirke/şarabımsı koku ise fermantasyon kusurudur.",
  },
  {
    id: "q-tank-storage",
    question:
      "5. Adım (Dinlendirme & Saklama): Sıkım sonrası yağın tazeliğini korumak için üretim tesisinde ve evde uygulanması gereken en doğru yöntem hangisidir?",
    options: [
      "Sıkım sonrası havalandırmalı açık tanklarda dinlendirip şeffaf cam şişede ışık alan tezgahta saklamak",
      "Paslanmaz krom tanklarda azot (N₂) gazı altında dinlendirip UV korumalı koyu cam/tenekede 14–18°C serin ve karanlık ortamda saklamak",
      "Toprak küplerde oda sıcaklığında bekletip kapağı hafif aralık bırakarak nefes almasını sağlamak",
      "Plastik bidonda buzdolabının +2°C rafında donmuş halde muhafaza etmek",
    ],
    correctIndex: 1,
    explanation:
      "Oksijen, ışık ve ısı zeytinyağında peroksit artışına ve aroma kaybına yol açar. Üretimde azot (N₂) korumalı paslanmaz krom tank, evde ise koyu cam veya gıda tenekesinde 14–18°C karanlık dolap en doğru korumayı sağlar.",
  },
];
