import { Offer, PlatformId, PlatformQuote } from '../types';

/**
 * Every platform plugs in through this interface. The app ships with mock
 * implementations; swap in a real data source per platform (official partner
 * API, an affiliate/price feed, or your own backend) without touching the UI.
 */
export interface GroceryProvider {
  id: PlatformId;
  displayName: string;
  color: string;
  search(query: string, pincode: string): Promise<Offer[]>;
  quote(pincode: string): Promise<PlatformQuote>;
  /** URL that opens the platform (app if installed, else web) for checkout. */
  handoffUrl(lines: { offer: Offer; qty: number }[]): string;
}
