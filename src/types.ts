export type PlatformId = 'zepto' | 'blinkit' | 'instamart';
export type Priority = 'cheapest' | 'fastest';

/** One product listing on one platform. */
export interface Offer {
  platform: PlatformId;
  productId: string;
  name: string;
  brand: string;
  quantity: string; // e.g. "500 ml", "1 kg"
  price: number; // selling price in ₹
  mrp: number;
  inStock: boolean;
}

/** Delivery terms a platform gives for a location right now. */
export interface PlatformQuote {
  platform: PlatformId;
  serviceable: boolean;
  etaMinutes: number;
  deliveryFee: number; // charged when subtotal < freeDeliveryAbove
  freeDeliveryAbove: number;
  handlingFee: number; // charged on every order
}

/** The same product matched across platforms. */
export interface ComparedItem {
  key: string;
  name: string;
  brand: string;
  quantity: string;
  offers: Partial<Record<PlatformId, Offer>>;
}

export interface CartLine {
  item: ComparedItem;
  qty: number;
}

export interface PlannedOrder {
  platform: PlatformId;
  lines: { offer: Offer; qty: number }[];
  subtotal: number;
  fees: number;
  total: number;
  etaMinutes: number;
}

export interface BasketPlan {
  orders: PlannedOrder[];
  grandTotal: number;
  etaMinutes: number; // when the last order arrives
}
