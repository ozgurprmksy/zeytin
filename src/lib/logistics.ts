// Origin: ATA Kuzey Ege Dolum & Lojistik Tesisi — Ayvalık / Balıkesir
export const ORIGIN_NAME = "Ayvalık / Balıkesir";
export const ORIGIN_COORDS = { lat: 39.3193, lng: 26.6934 };

export const DEFAULT_PREP_MINUTES = 180; // 3 saat hazırlanma süresi
const ROAD_TORTUOSITY_FACTOR = 1.26; // Türkiye karayolu mesafe katsayısı
const AVG_BUS_SPEED_KMH = 78; // Şehirlerarası otobüs ortalama seyir hızı (km/sa)
const REST_STOP_INTERVAL_KM = 320; // Her 320 km'de bir mola
const REST_STOP_MINUTES = 30; // 30 dk dinlenme molası
const LOCAL_HUB_HANDOVER_MINUTES = 120; // Varış terminalinden adrese dağıtım (2 saat)

export const PROVINCE_COORDS: Record<string, { lat: number; lng: number }> = {
  Adana: { lat: 37.0, lng: 35.3213 },
  Adıyaman: { lat: 37.7648, lng: 38.2786 },
  Afyonkarahisar: { lat: 38.7507, lng: 30.5567 },
  Ağrı: { lat: 39.7191, lng: 43.0503 },
  Aksaray: { lat: 38.3687, lng: 34.037 },
  Amasya: { lat: 40.6499, lng: 35.8353 },
  Ankara: { lat: 39.9334, lng: 32.8597 },
  Antalya: { lat: 36.8969, lng: 30.7133 },
  Ardahan: { lat: 41.1105, lng: 42.7022 },
  Artvin: { lat: 41.1828, lng: 41.8183 },
  Aydın: { lat: 37.856, lng: 27.8416 },
  Balıkesir: { lat: 39.6484, lng: 27.8826 },
  Bartın: { lat: 41.6344, lng: 32.3375 },
  Batman: { lat: 37.8812, lng: 41.1351 },
  Bayburt: { lat: 40.2552, lng: 40.2249 },
  Bilecik: { lat: 40.1451, lng: 29.9799 },
  Bingöl: { lat: 38.8855, lng: 40.4966 },
  Bitlis: { lat: 38.4006, lng: 42.1095 },
  Bolu: { lat: 40.735, lng: 31.6061 },
  Burdur: { lat: 37.7203, lng: 30.2908 },
  Bursa: { lat: 40.1885, lng: 29.061 },
  Çanakkale: { lat: 40.1553, lng: 26.4142 },
  Çankırı: { lat: 40.6013, lng: 33.6134 },
  Çorum: { lat: 40.5506, lng: 34.9556 },
  Denizli: { lat: 37.7765, lng: 29.0864 },
  Diyarbakır: { lat: 37.9144, lng: 40.2306 },
  Düzce: { lat: 40.8438, lng: 31.1565 },
  Edirne: { lat: 41.6771, lng: 26.5557 },
  Elazığ: { lat: 38.681, lng: 39.2264 },
  Erzincan: { lat: 39.75, lng: 39.5 },
  Erzurum: { lat: 39.9, lng: 41.27 },
  Eskişehir: { lat: 39.7767, lng: 30.5206 },
  Gaziantep: { lat: 37.0662, lng: 37.3833 },
  Giresun: { lat: 40.9128, lng: 38.3895 },
  Gümüşhane: { lat: 40.4603, lng: 39.4814 },
  Hakkari: { lat: 37.5833, lng: 43.7333 },
  Hatay: { lat: 36.2023, lng: 36.1613 },
  Iğdır: { lat: 39.9237, lng: 44.045 },
  Isparta: { lat: 37.7648, lng: 30.5566 },
  İstanbul: { lat: 41.0082, lng: 28.9784 },
  İzmir: { lat: 38.4237, lng: 27.1428 },
  Kahramanmaraş: { lat: 37.5858, lng: 36.9371 },
  Karabük: { lat: 41.2061, lng: 32.6204 },
  Karaman: { lat: 37.1759, lng: 33.2287 },
  Kars: { lat: 40.6167, lng: 43.1 },
  Kastamonu: { lat: 41.3887, lng: 33.7827 },
  Kayseri: { lat: 38.7312, lng: 35.4787 },
  Kırıkkale: { lat: 39.8468, lng: 33.5153 },
  Kırklareli: { lat: 41.7333, lng: 27.2167 },
  Kırşehir: { lat: 39.1425, lng: 34.1709 },
  Kilis: { lat: 36.7184, lng: 37.1212 },
  Kocaeli: { lat: 40.8533, lng: 29.8815 },
  Konya: { lat: 37.8746, lng: 32.4932 },
  Kütahya: { lat: 39.4167, lng: 29.9833 },
  Malatya: { lat: 38.3552, lng: 38.3095 },
  Manisa: { lat: 38.6191, lng: 27.4289 },
  Mardin: { lat: 37.3212, lng: 40.7245 },
  Mersin: { lat: 36.8121, lng: 34.6415 },
  Muğla: { lat: 37.2153, lng: 28.3636 },
  Muş: { lat: 38.7432, lng: 41.5064 },
  Nevşehir: { lat: 38.6939, lng: 34.6857 },
  Niğde: { lat: 37.9667, lng: 34.6833 },
  Ordu: { lat: 40.9839, lng: 37.8764 },
  Osmaniye: { lat: 37.0742, lng: 36.2478 },
  Rize: { lat: 41.0201, lng: 40.5234 },
  Sakarya: { lat: 40.7569, lng: 30.3781 },
  Samsun: { lat: 41.2867, lng: 36.33 },
  Siirt: { lat: 37.9333, lng: 41.95 },
  Sinop: { lat: 42.0231, lng: 35.1531 },
  Sivas: { lat: 39.7477, lng: 37.0179 },
  Şanlıurfa: { lat: 37.1591, lng: 38.7969 },
  Şırnak: { lat: 37.5164, lng: 42.4611 },
  Tekirdağ: { lat: 40.9833, lng: 27.5167 },
  Tokat: { lat: 40.3167, lng: 36.55 },
  Trabzon: { lat: 41.0015, lng: 39.7178 },
  Tunceli: { lat: 39.1079, lng: 39.5401 },
  Uşak: { lat: 38.6823, lng: 29.4082 },
  Van: { lat: 38.4891, lng: 43.4089 },
  Yalova: { lat: 40.65, lng: 29.2667 },
  Yozgat: { lat: 39.8181, lng: 34.8147 },
  Zonguldak: { lat: 41.4564, lng: 31.7987 },
};

export interface LogisticsEstimate {
  origin: string;
  destinationProvince: string;
  distanceKm: number;
  prepMinutes: number;
  busTravelMinutes: number;
  restStopsCount: number;
  localDeliveryMinutes: number;
  totalMinutesFromOrder: number;
  shipAtIso: string;
  estimatedArrivalIso: string;
  estimatedArrivalLabel: string;
  busDurationLabel: string;
  prepDurationLabel: string;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function extractProvinceName(cityField: string): string {
  const raw = cityField.split("/")[0]?.trim() || cityField.trim();
  if (PROVINCE_COORDS[raw]) return raw;
  const normalized = raw.toLowerCase();
  const found = Object.keys(PROVINCE_COORDS).find(
    (k) => k.toLowerCase() === normalized
  );
  return found ?? "İstanbul";
}

export function formatMinutesTr(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} saat`;
  return `${h} sa ${m} dk`;
}

export function formatTrDateTime(date: Date): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function calculateBusLogistics(
  cityOrProvince: string,
  options?: {
    orderDate?: Date;
    prepMinutes?: number;
    shipAt?: Date;
  }
): LogisticsEstimate {
  const province = extractProvinceName(cityOrProvince);
  const destCoords = PROVINCE_COORDS[province] ?? PROVINCE_COORDS["İstanbul"];
  const orderDate = options?.orderDate ?? new Date();
  const prepMinutes = Math.max(
    0,
    Math.round(options?.prepMinutes ?? DEFAULT_PREP_MINUTES)
  );

  const straightKm = haversineKm(
    ORIGIN_COORDS.lat,
    ORIGIN_COORDS.lng,
    destCoords.lat,
    destCoords.lng
  );
  // Same province (Ayvalık -> Balıkesir) minimum realistic road distance ~35–125 km
  const distanceKm = Math.max(
    35,
    Math.round(straightKm * ROAD_TORTUOSITY_FACTOR)
  );

  const drivingMinutes = Math.round((distanceKm / AVG_BUS_SPEED_KMH) * 60);
  const restStopsCount = Math.floor(distanceKm / REST_STOP_INTERVAL_KM);
  const busTravelMinutes =
    drivingMinutes + restStopsCount * REST_STOP_MINUTES;
  const localDeliveryMinutes = LOCAL_HUB_HANDOVER_MINUTES;

  const shipAt =
    options?.shipAt ?? new Date(orderDate.getTime() + prepMinutes * 60_000);
  const estimatedArrival = new Date(
    shipAt.getTime() + (busTravelMinutes + localDeliveryMinutes) * 60_000
  );

  return {
    origin: ORIGIN_NAME,
    destinationProvince: province,
    distanceKm,
    prepMinutes,
    busTravelMinutes,
    restStopsCount,
    localDeliveryMinutes,
    totalMinutesFromOrder:
      prepMinutes + busTravelMinutes + localDeliveryMinutes,
    shipAtIso: shipAt.toISOString(),
    estimatedArrivalIso: estimatedArrival.toISOString(),
    estimatedArrivalLabel: `${formatTrDateTime(
      estimatedArrival
    )} (~${distanceKm} km, otobüs yolculuğu ${formatMinutesTr(
      busTravelMinutes
    )})`,
    busDurationLabel: formatMinutesTr(busTravelMinutes),
    prepDurationLabel: formatMinutesTr(prepMinutes),
  };
}
