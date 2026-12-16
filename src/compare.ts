import { BasketPlan, CartLine, ComparedItem, Offer, PlannedOrder, PlatformId, PlatformQuote, Priority } from './types';

type Quotes = Partial<Record<PlatformId, PlatformQuote>>;

const available = (item: ComparedItem, quotes: Quotes): Offer[] =>
  Object.values(item.offers).filter((o): o is Offer => !!o && o.inStock && !!quotes[o.platform]?.serviceable);

/** Best single listing for one product under the chosen priority. */
export function bestOffer(item: ComparedItem, quotes: Quotes, priority: Priority): Offer | undefined {
  return available(item, quotes).sort((a, b) => {
    if (priority === 'fastest') {
      const d = quotes[a.platform]!.etaMinutes - quotes[b.platform]!.etaMinutes;
      if (d !== 0) return d;
    }
    return a.price - b.price;
  })[0];
}

export function orderFees(subtotal: number, q: PlatformQuote): number {
  return q.handlingFee + (subtotal >= q.freeDeliveryAbove ? 0 : q.deliveryFee);
}

/**
 * Plans the whole cart. Tries every combination of platforms (at most 7 for
 * three platforms); within a combination each item goes to its cheapest
 * in-stock listing. Fees are per order, so splitting only wins when the item
 * savings beat the extra delivery/handling charges.
 *  - cheapest: lowest grand total including fees
 *  - fastest: earliest time the last order arrives, then lowest total
 */
export function planBasket(cart: CartLine[], quotes: Quotes, priority: Priority): BasketPlan | undefined {
  if (cart.length === 0) return undefined;
  const platforms = (Object.keys(quotes) as PlatformId[]).filter((p) => quotes[p]?.serviceable);
  let best: BasketPlan | undefined;

  for (let mask = 1; mask < 1 << platforms.length; mask++) {
    const subset = platforms.filter((_, i) => mask & (1 << i));
    const byPlatform = new Map<PlatformId, { offer: Offer; qty: number }[]>();
    let feasible = true;
    for (const line of cart) {
      const choice = available(line.item, quotes)
        .filter((o) => subset.includes(o.platform))
        .sort((a, b) => a.price - b.price)[0];
      if (!choice) { feasible = false; break; }
      const list = byPlatform.get(choice.platform) ?? [];
      list.push({ offer: choice, qty: line.qty });
      byPlatform.set(choice.platform, list);
    }
    // Skip infeasible subsets and ones where a platform ended up unused (a smaller subset covers it).
    if (!feasible || byPlatform.size !== subset.length) continue;

    const orders: PlannedOrder[] = [...byPlatform].map(([platform, lines]) => {
      const q = quotes[platform]!;
      const subtotal = lines.reduce((s, l) => s + l.offer.price * l.qty, 0);
      const fees = orderFees(subtotal, q);
      return { platform, lines, subtotal, fees, total: subtotal + fees, etaMinutes: q.etaMinutes };
    });
    const plan: BasketPlan = {
      orders,
      grandTotal: orders.reduce((s, o) => s + o.total, 0),
      etaMinutes: Math.max(...orders.map((o) => o.etaMinutes)),
    };
    if (!best || better(plan, best, priority)) best = plan;
  }
  return best;
}

function better(a: BasketPlan, b: BasketPlan, priority: Priority): boolean {
  if (priority === 'fastest' && a.etaMinutes !== b.etaMinutes) return a.etaMinutes < b.etaMinutes;
  if (a.grandTotal !== b.grandTotal) return a.grandTotal < b.grandTotal;
  return a.orders.length < b.orders.length; // fewer deliveries on a tie
}

/** Cost of the whole cart from a single platform, or undefined if it lacks an item. */
export function singlePlatformTotal(cart: CartLine[], quote: PlatformQuote): number | undefined {
  let subtotal = 0;
  for (const line of cart) {
    const o = line.item.offers[quote.platform];
    if (!o || !o.inStock) return undefined;
    subtotal += o.price * line.qty;
  }
  return subtotal + orderFees(subtotal, quote);
}
