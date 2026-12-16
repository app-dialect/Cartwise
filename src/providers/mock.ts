import { Offer, PlatformId, PlatformQuote } from '../types';
import { GroceryProvider } from './Provider';

// Demo catalogue. Prices are made up; they are NOT live platform prices.
const CATALOGUE: { id: string; name: string; brand: string; quantity: string; base: number; mrp: number }[] = [
  { id: 'milk-toned-500', name: 'Toned Milk', brand: 'Amul', quantity: '500 ml', base: 28, mrp: 29 },
  { id: 'milk-full-1l', name: 'Full Cream Milk', brand: 'Amul', quantity: '1 l', base: 68, mrp: 70 },
  { id: 'curd-400', name: 'Masti Dahi', brand: 'Amul', quantity: '400 g', base: 35, mrp: 37 },
  { id: 'bread-brown', name: 'Brown Bread', brand: 'Britannia', quantity: '400 g', base: 50, mrp: 55 },
  { id: 'eggs-6', name: 'Farm Fresh Eggs', brand: 'Eggoz', quantity: '6 pcs', base: 72, mrp: 80 },
  { id: 'onion-1kg', name: 'Onion', brand: 'Fresh', quantity: '1 kg', base: 38, mrp: 50 },
  { id: 'tomato-500', name: 'Tomato Hybrid', brand: 'Fresh', quantity: '500 g', base: 22, mrp: 30 },
  { id: 'potato-1kg', name: 'Potato', brand: 'Fresh', quantity: '1 kg', base: 34, mrp: 45 },
  { id: 'banana-6', name: 'Banana Robusta', brand: 'Fresh', quantity: '6 pcs', base: 42, mrp: 55 },
  { id: 'atta-5kg', name: 'Whole Wheat Atta', brand: 'Aashirvaad', quantity: '5 kg', base: 265, mrp: 310 },
  { id: 'rice-1kg', name: 'Basmati Rice', brand: 'India Gate', quantity: '1 kg', base: 145, mrp: 175 },
  { id: 'dal-toor-1kg', name: 'Toor Dal', brand: 'Tata Sampann', quantity: '1 kg', base: 175, mrp: 210 },
  { id: 'oil-sunflower-1l', name: 'Sunflower Oil', brand: 'Fortune', quantity: '1 l', base: 155, mrp: 185 },
  { id: 'butter-100', name: 'Salted Butter', brand: 'Amul', quantity: '100 g', base: 58, mrp: 60 },
  { id: 'paneer-200', name: 'Fresh Paneer', brand: 'Milky Mist', quantity: '200 g', base: 90, mrp: 99 },
  { id: 'tea-500', name: 'Premium Tea', brand: 'Tata Tea', quantity: '500 g', base: 270, mrp: 300 },
  { id: 'coffee-100', name: 'Classic Instant Coffee', brand: 'Nescafe', quantity: '100 g', base: 310, mrp: 340 },
  { id: 'detergent-1kg', name: 'Matic Detergent Powder', brand: 'Surf Excel', quantity: '1 kg', base: 230, mrp: 260 },
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295; // 0..1
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function makeMock(
  id: PlatformId,
  displayName: string,
  color: string,
  terms: { eta: number; deliveryFee: number; freeAbove: number; handling: number },
  searchUrl: (q: string) => string,
): GroceryProvider {
  return {
    id,
    displayName,
    color,
    async search(query, pincode) {
      await delay(150 + hash(id + query) * 250);
      const q = query.trim().toLowerCase();
      return CATALOGUE.filter((p) => !q || `${p.brand} ${p.name}`.toLowerCase().includes(q)).map((p) => {
        const r = hash(`${id}|${p.id}|${pincode}`);
        const price = Math.min(p.mrp, Math.round(p.base * (0.94 + r * 0.14)));
        return {
          platform: id,
          productId: `${id}-${p.id}`,
          name: p.name,
          brand: p.brand,
          quantity: p.quantity,
          price,
          mrp: p.mrp,
          inStock: r > 0.08,
        };
      });
    },
    async quote(pincode) {
      await delay(100);
      const r = hash(`${id}|eta|${pincode}`);
      return {
        platform: id,
        serviceable: true,
        etaMinutes: Math.round(terms.eta + r * 8),
        deliveryFee: terms.deliveryFee,
        freeDeliveryAbove: terms.freeAbove,
        handlingFee: terms.handling,
      };
    },
    handoffUrl(lines) {
      // None of these platforms publishes a "pre-filled cart" link, so we open
      // a search for the first item; the user adds items and pays in their app.
      const first = lines[0]?.offer;
      return searchUrl(first ? `${first.brand} ${first.name}` : '');
    },
  };
}

export const zepto = makeMock('zepto', 'Zepto', '#5A189A',
  { eta: 9, deliveryFee: 30, freeAbove: 199, handling: 9 },
  (q) => `https://www.zeptonow.com/search?query=${encodeURIComponent(q)}`);

export const blinkit = makeMock('blinkit', 'Blinkit', '#F8CB46',
  { eta: 11, deliveryFee: 25, freeAbove: 199, handling: 6 },
  (q) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}`);

export const instamart = makeMock('instamart', 'Swiggy Instamart', '#FC8019',
  { eta: 14, deliveryFee: 35, freeAbove: 249, handling: 5 },
  (q) => `https://www.swiggy.com/instamart/search?query=${encodeURIComponent(q)}`);
