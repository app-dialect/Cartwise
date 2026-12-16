import { ComparedItem, Offer } from './types';

/** "1 L" -> "1000ml", "0.5 kg" -> "500g", "6 Pcs" -> "6pcs" */
export function normalizeQuantity(q: string): string {
  const m = q.trim().toLowerCase().match(/^([\d.]+)\s*([a-z]+)/);
  if (!m) return q.trim().toLowerCase();
  let n = parseFloat(m[1]);
  let unit = m[2];
  if (unit === 'l' || unit === 'ltr' || unit === 'litre') { n *= 1000; unit = 'ml'; }
  if (unit === 'kg') { n *= 1000; unit = 'g'; }
  if (unit === 'gm' || unit === 'gms') unit = 'g';
  if (unit === 'pc' || unit === 'piece' || unit === 'pieces') unit = 'pcs';
  return `${n}${unit}`;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

export function productKey(o: Pick<Offer, 'brand' | 'name' | 'quantity'>): string {
  return `${norm(o.brand)}|${norm(o.name)}|${normalizeQuantity(o.quantity)}`;
}

/**
 * Groups listings from all platforms into one row per product. Exact-key match
 * on brand + name + normalized pack size; real catalogues name things
 * differently, so a production version needs fuzzy matching (or barcodes).
 */
export function groupOffers(offers: Offer[]): ComparedItem[] {
  const map = new Map<string, ComparedItem>();
  for (const o of offers) {
    const key = productKey(o);
    let item = map.get(key);
    if (!item) {
      item = { key, name: o.name, brand: o.brand, quantity: o.quantity, offers: {} };
      map.set(key, item);
    }
    const existing = item.offers[o.platform];
    if (!existing || o.price < existing.price) item.offers[o.platform] = o;
  }
  return [...map.values()];
}
