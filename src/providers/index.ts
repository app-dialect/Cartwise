import { PlatformId } from '../types';
import { GroceryProvider } from './Provider';
import { blinkit, instamart, zepto } from './mock';

export const PROVIDERS: GroceryProvider[] = [zepto, blinkit, instamart];
export const providerById = Object.fromEntries(PROVIDERS.map((p) => [p.id, p])) as Record<PlatformId, GroceryProvider>;
export type { GroceryProvider };
