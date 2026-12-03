import { OrderRecord } from "@/types/store";

export const DEMO_ORDERS: OrderRecord[] = [
  {
    orderNumber: "ATA-2026-8412",
    createdAt: "30 Kasım 2026, 14:22",
    estimatedDelivery: "2 Aralık 2026 (Bugün 18:00'e kadar)",
    customerName: "Selin Karahan",
    email: "selin.karahan@ornek.com",
    phone: "0532 418 29 10",
    city: "İstanbul / Kadıköy",
    addressMasked: "Caferağa Mah. Moda Cad. No:4* D:*, Kadıköy / İstanbul",
    paymentMethod: "Kredi Kartı (3D Secure)",
    carrier: "Yurtiçi Kargo • Kırılmaz Özel Hat",
    trackingCode: "YK-9084127741",
    stage: "shipped",
    totalAmount: 1530,
    items: [
      {
        name: "Erken Hasat Soğuk Sıkım Natürel Sızma",
        variantLabel: "1 L Koyu Cam Şişe",
        quantity: 1,
        price: 990,
        image: "/images/early-harvest-bottle.jpg",
      },
      {
        name: "Doğal Fermente Yağlı Sele Siyah Zeytin",
        variantLabel: "1 kg Cam Kavanoz",
        quantity: 1,
        price: 540,
        image: "/images/black-olives-jar.jpg",
      },
    ],
    events: [
      {
        stage: "received",
        title: "Siparişiniz Onaylandı",
        location: "ATA Akhisar Merkez (Manisa)",
        timestamp: "30 Kasım 2026, 14:22",
        description: "Ödemeniz 256-bit SSL ve 3D Secure ile güvenle doğrulandı.",
        completed: true,
      },
      {
        stage: "preparing",
        title: "Özenle Paketlendi (Darbe Korumalı Koli)",
        location: "Akhisar Dolum & Lojistik Tesisi (Manisa)",
        timestamp: "30 Kasım 2026, 17:05",
        description:
          "Cam şişeler hava kanallı özel koruyuculara yerleştirildi ve 2026 hasat analiz kartı eklendi.",
        completed: true,
      },
      {
        stage: "shipped",
        title: "Kargoya Verildi — Dağıtım Şubesinde",
        location: "İstanbul Anadolu Transfer / Kadıköy Şube",
        timestamp: "2 Aralık 2026, 08:40",
        description: "Gönderiniz dağıtım aracına yüklendi. Gün içinde adresinize teslim edilecektir.",
        completed: true,
      },
      {
        stage: "delivered",
        title: "Teslim Edildi",
        location: "Kadıköy / İstanbul",
        timestamp: "Tahmini: Bugün 13:00 – 18:00",
        description: "Teslimat kodu ile imza karşılığı teslim edilecektir.",
        completed: false,
      },
    ],
  },
  {
    orderNumber: "ATA-2026-7930",
    createdAt: "2 Aralık 2026, 09:15",
    estimatedDelivery: "4 Aralık 2026",
    customerName: "Murat Demirel",
    email: "murat.demirel@ornek.com",
    phone: "0533 772 64 55",
    city: "Ankara / Çankaya",
    addressMasked: "Birlik Mah. 448. Sok. No:1* D:*, Çankaya / Ankara",
    paymentMethod: "Dijital Cüzdan (Apple Pay)",
    carrier: "Yurtiçi Kargo • Kırılmaz Özel Hat",
    trackingCode: "Hazırlık sonrası atanacak",
    stage: "preparing",
    totalAmount: 4450,
    items: [
      {
        name: "Erken Hasat Soğuk Sıkım Natürel Sızma",
        variantLabel: "5 L Özel Teneke",
        quantity: 1,
        price: 4450,
        image: "/images/cold-press-tin.jpg",
      },
    ],
    events: [
      {
        stage: "received",
        title: "Siparişiniz Onaylandı",
        location: "ATA Akhisar Merkez (Manisa)",
        timestamp: "2 Aralık 2026, 09:15",
        description: "Siparişiniz başarıyla alındı ve dolum sırasına eklendi.",
        completed: true,
      },
      {
        stage: "preparing",
        title: "Taze Dolum & Paketleme Aşamasında",
        location: "Akhisar Dolum & Lojistik Tesisi (Manisa)",
        timestamp: "2 Aralık 2026, 10:40",
        description:
          "Azot korumalı krom tanktan taze dolum yapıldı, koruyucu çift oluklu koliye alınıyor.",
        completed: true,
      },
      {
        stage: "shipped",
        title: "Kargoya Verildi",
        location: "Akhisar Çıkış Şubesi (Manisa)",
        timestamp: "Tahmini: Bugün 17:30",
        description: "Kargo çıkışı yapıldığında SMS ve e-posta ile bilgilendirileceksiniz.",
        completed: false,
      },
      {
        stage: "delivered",
        title: "Teslim Edildi",
        location: "Çankaya / Ankara",
        timestamp: "Tahmini: 4 Aralık 2026",
        description: "Adresinizde teslimat bekleniyor.",
        completed: false,
      },
    ],
  },
  {
    orderNumber: "ATA-2026-6105",
    createdAt: "24 Kasım 2026, 11:08",
    estimatedDelivery: "26 Kasım 2026 (Teslim Edildi)",
    customerName: "Deniz Arslan",
    email: "deniz.arslan@ornek.com",
    phone: "0542 309 18 40",
    city: "İzmir / Urla",
    addressMasked: "İskele Mah. 2124 Sok. No:*, Urla / İzmir",
    paymentMethod: "Kapıda Ödeme (Kredi Kartı)",
    carrier: "Yurtiçi Kargo • Kırılmaz Özel Hat",
    trackingCode: "YK-9083741190",
    stage: "delivered",
    totalAmount: 1090,
    items: [
      {
        name: "Kuzey Ege Hasat Seçkisi Hediye Kutusu",
        variantLabel: "3'lü Tadım Kutusu (500 ml Yağ + 2 Kavanoz)",
        quantity: 1,
        price: 1090,
        image: "/images/early-harvest-bottle.jpg",
      },
    ],
    events: [
      {
        stage: "received",
        title: "Siparişiniz Onaylandı",
        location: "ATA Akhisar Merkez (Manisa)",
        timestamp: "24 Kasım 2026, 11:08",
        description: "Siparişiniz onaylandı ve hediye notunuz baskıya alındı.",
        completed: true,
      },
      {
        stage: "preparing",
        title: "Hediye Kutusu Hazırlandı",
        location: "Akhisar Dolum & Lojistik Tesisi (Manisa)",
        timestamp: "24 Kasım 2026, 14:30",
        description: "Özel tasarım hediye kutusu darbe koruyucu dış ambalaja alındı.",
        completed: true,
      },
      {
        stage: "shipped",
        title: "Kargoya Verildi",
        location: "İzmir Transfer Merkezi",
        timestamp: "25 Kasım 2026, 09:12",
        description: "Urla dağıtım şubesine ulaştı ve kuryeye teslim edildi.",
        completed: true,
      },
      {
        stage: "delivered",
        title: "Teslim Edildi",
        location: "Urla / İzmir",
        timestamp: "26 Kasım 2026, 13:45",
        description: "Alıcı Deniz Arslan'a bizzat teslim edildi. Afiyet olsun!",
        completed: true,
      },
    ],
  },
];

export function normalizeQuery(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

export function findOrderByQuery(
  query: string,
  allOrders: OrderRecord[]
): OrderRecord | undefined {
  const q = normalizeQuery(query);
  if (!q) return undefined;
  const digits = q.replace(/\D/g, "");

  return allOrders.find((order) => {
    const numMatch = normalizeQuery(order.orderNumber) === q;
    const emailMatch = normalizeQuery(order.email) === q;
    const orderDigits = order.phone.replace(/\D/g, "");
    const phoneMatch =
      digits.length >= 7 &&
      (orderDigits === digits ||
        orderDigits.endsWith(digits) ||
        digits.endsWith(orderDigits));
    return numMatch || emailMatch || phoneMatch;
  });
}
