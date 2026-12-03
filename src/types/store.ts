export type ProductCategory =
  | "tumu"
  | "erken-hasat"
  | "soguk-sikim"
  | "siyah-zeytin"
  | "yesil-zeytin"
  | "hediye-seti";

export interface ProductVariant {
  id: string;
  label: string;
  shortLabel: string;
  packaging: string;
  price: number;
  compareAtPrice?: number;
  unitPriceNote: string;
  stock: number;
  badge?: string;
}

export interface ProductImage {
  url: string;
  alt: string;
  caption: string;
  focalNote?: string;
}

export interface ProductReview {
  id: string;
  productId?: string;
  productName?: string;
  productSlug?: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  verified: boolean;
  variantLabel: string;
  title: string;
  comment: string;
  helpfulCount: number;
  photos?: string[];
  status?: "pending" | "approved" | "rejected";
  createdAt?: string;
}

export interface CouponRecord {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
}

export interface NotificationLogItem {
  id: number;
  channel: "email" | "sms";
  eventType: string;
  recipient: string;
  subject: string;
  body: string;
  provider: string;
  status: "sent" | "simulated" | "failed";
  errorMessage?: string | null;
  createdAt: string;
}

export interface StockAlertItem {
  id: number;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  email: string;
  phone: string;
  notifiedAt: string | null;
  createdAt: string;
}

export interface UserAddress {
  id: number;
  userId: number | null;
  customerName: string;
  email: string;
  phone: string;
  title: string;
  city: string;
  district: string;
  fullAddress: string;
  isDefault: boolean;
  createdAt: string;
}

export interface ProductSpecs {
  harvestYear: string;
  acidity: string;
  extractionMethod: string;
  origin: string;
  oliveVariety: string;
  polyphenol?: string;
  shelfLife: string;
  storage: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, "tumu">;
  categoryLabel: string;
  badge?: string;
  featured?: boolean;
  active?: boolean;
  rating: number;
  reviewCount: number;
  shortDescription: string;
  fullDescription: string;
  specs: ProductSpecs;
  tastingNotes: string[];
  usageSuggestions: string[];
  images: ProductImage[];
  variants: ProductVariant[];
  reviews: ProductReview[];
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  variantId: string;
  variantLabel: string;
  price: number;
  quantity: number;
}

export type ShipmentStage = "received" | "preparing" | "shipped" | "delivered";

export interface ShipmentEvent {
  stage: ShipmentStage;
  title: string;
  location: string;
  timestamp: string;
  description: string;
  completed: boolean;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  estimatedDelivery: string;
  customerName: string;
  email: string;
  phone: string;
  city: string;
  addressMasked: string;
  paymentMethod: string;
  carrier: string;
  trackingCode: string;
  stage: ShipmentStage;
  totalAmount: number;
  originCity?: string;
  distanceKm?: number;
  prepMinutes?: number;
  busTravelMinutes?: number;
  shipAt?: string;
  estimatedArrivalAt?: string;
  earlyShippedByAdmin?: boolean;
  items: {
    name: string;
    variantLabel: string;
    quantity: number;
    price: number;
    image: string;
  }[];
  events: ShipmentEvent[];
}
