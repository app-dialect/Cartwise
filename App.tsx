import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { PROVIDERS, providerById } from './src/providers';
import { groupOffers } from './src/matching';
import { bestOffer, planBasket, singlePlatformTotal } from './src/compare';
import { CartLine, ComparedItem, PlatformId, PlatformQuote, Priority } from './src/types';

type Quotes = Partial<Record<PlatformId, PlatformQuote>>;
const rupees = (n: number) => `₹${n.toFixed(0)}`;

export default function App() {
  const [tab, setTab] = useState<'browse' | 'cart'>('browse');
  const [pincode, setPincode] = useState('560001');
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState<Priority>('cheapest');
  const [items, setItems] = useState<ComparedItem[]>([]);
  const [quotes, setQuotes] = useState<Quotes>({});
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);

  const load = useCallback(async (q: string, pin: string) => {
    setLoading(true);
    try {
      // Query all three platforms in parallel; one failing doesn't hide the others.
      const [offerResults, quoteResults] = await Promise.all([
        Promise.allSettled(PROVIDERS.map((p) => p.search(q, pin))),
        Promise.allSettled(PROVIDERS.map((p) => p.quote(pin))),
      ]);
      setItems(groupOffers(offerResults.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))));
      const qs: Quotes = {};
      quoteResults.forEach((r) => { if (r.status === 'fulfilled') qs[r.value.platform] = r.value; });
      setQuotes(qs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load('', pincode); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const addToCart = (item: ComparedItem) =>
    setCart((c) => {
      const i = c.findIndex((l) => l.item.key === item.key);
      if (i === -1) return [...c, { item, qty: 1 }];
      return c.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l));
    });
  const changeQty = (key: string, d: number) =>
    setCart((c) => c.map((l) => (l.item.key === key ? { ...l, qty: l.qty + d } : l)).filter((l) => l.qty > 0));

  const cartCount = cart.reduce((s, l) => s + l.qty, 0);

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <Text style={s.title}>Cartwise</Text>
        <View style={s.row}>
          <Text style={s.muted}>Pincode </Text>
          <TextInput
            style={s.pin} value={pincode} onChangeText={setPincode} keyboardType="number-pad" maxLength={6}
            onSubmitEditing={() => load(query, pincode)}
          />
        </View>
        <Segmented
          value={priority} onChange={setPriority}
          options={[{ value: 'cheapest', label: '💰 Cheapest' }, { value: 'fastest', label: '⚡ Fastest' }]}
        />
        <QuoteStrip quotes={quotes} />
      </View>

      {tab === 'browse' ? (
        <View style={{ flex: 1 }}>
          <TextInput
            style={s.search} placeholder="Search milk, atta, eggs…" value={query} onChangeText={setQuery}
            returnKeyType="search" onSubmitEditing={() => load(query, pincode)}
          />
          {loading ? <ActivityIndicator style={{ marginTop: 24 }} /> : (
            <FlatList
              data={items}
              keyExtractor={(i) => i.key}
              contentContainerStyle={{ padding: 12, gap: 10 }}
              ListEmptyComponent={<Text style={s.empty}>No products found.</Text>}
              renderItem={({ item }) => (
                <ItemCard item={item} quotes={quotes} priority={priority} onAdd={() => addToCart(item)} />
              )}
            />
          )}
        </View>
      ) : (
        <CartView cart={cart} quotes={quotes} priority={priority} changeQty={changeQty} />
      )}

      <View style={s.tabs}>
        <Pressable style={[s.tab, tab === 'browse' && s.tabOn]} onPress={() => setTab('browse')}>
          <Text style={s.tabText}>Browse</Text>
        </Pressable>
        <Pressable style={[s.tab, tab === 'cart' && s.tabOn]} onPress={() => setTab('cart')}>
          <Text style={s.tabText}>Cart{cartCount ? ` (${cartCount})` : ''}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => (
        <Pressable key={o.value} style={[s.segBtn, value === o.value && s.segOn]} onPress={() => onChange(o.value)}>
          <Text style={[s.segText, value === o.value && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function QuoteStrip({ quotes }: { quotes: Quotes }) {
  return (
    <View style={[s.row, { gap: 6, marginTop: 8 }]}>
      {PROVIDERS.map((p) => {
        const q = quotes[p.id];
        return (
          <View key={p.id} style={[s.chip, { borderColor: p.color }]}>
            <Text style={s.chipText}>{p.displayName}</Text>
            <Text style={s.muted}>{q?.serviceable ? `${q.etaMinutes} min` : 'unavailable'}</Text>
          </View>
        );
      })}
    </View>
  );
}

function ItemCard({ item, quotes, priority, onAdd }: {
  item: ComparedItem; quotes: Quotes; priority: Priority; onAdd: () => void;
}) {
  const best = bestOffer(item, quotes, priority);
  return (
    <View style={s.card}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.itemName}>{item.brand} {item.name}</Text>
          <Text style={s.muted}>{item.quantity}</Text>
        </View>
        <Pressable style={s.addBtn} onPress={onAdd}><Text style={s.addText}>Add</Text></Pressable>
      </View>
      <View style={[s.row, { gap: 6, marginTop: 8 }]}>
        {PROVIDERS.map((p) => {
          const o = item.offers[p.id];
          const isBest = best && o && best.platform === p.id;
          return (
            <View key={p.id} style={[s.price, isBest && s.priceBest]}>
              <Text style={s.priceLabel}>{p.displayName}</Text>
              {!o ? <Text style={s.muted}>not listed</Text>
                : !o.inStock ? <Text style={s.muted}>out of stock</Text>
                : <Text style={s.priceValue}>{rupees(o.price)}{isBest ? ' ✓' : ''}</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function CartView({ cart, quotes, priority, changeQty }: {
  cart: CartLine[]; quotes: Quotes; priority: Priority; changeQty: (key: string, d: number) => void;
}) {
  const plan = useMemo(() => planBasket(cart, quotes, priority), [cart, quotes, priority]);
  if (cart.length === 0) return <Text style={s.empty}>Your cart is empty. Add items from Browse.</Text>;

  const placeOrder = async (platform: PlatformId) => {
    const order = plan?.orders.find((o) => o.platform === platform);
    if (!order) return;
    const provider = providerById[platform];
    const list = order.lines.map((l) => `• ${l.qty} × ${l.offer.brand} ${l.offer.name} (${l.offer.quantity})`).join('\n');
    Alert.alert(
      `Order on ${provider.displayName}`,
      `Add these to your ${provider.displayName} cart, then pay there with your saved UPI or card:\n\n${list}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Open ${provider.displayName}`, onPress: () => Linking.openURL(provider.handoffUrl(order.lines)) },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 10 }}>
      {cart.map((l) => (
        <View key={l.item.key} style={[s.card, s.row, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.itemName}>{l.item.brand} {l.item.name}</Text>
            <Text style={s.muted}>{l.item.quantity}</Text>
          </View>
          <View style={[s.row, { gap: 10 }]}>
            <Pressable style={s.qtyBtn} onPress={() => changeQty(l.item.key, -1)}><Text>−</Text></Pressable>
            <Text>{l.qty}</Text>
            <Pressable style={s.qtyBtn} onPress={() => changeQty(l.item.key, 1)}><Text>+</Text></Pressable>
          </View>
        </View>
      ))}

      <Text style={s.section}>Best plan ({priority === 'cheapest' ? 'lowest total' : 'quickest delivery'})</Text>
      {!plan ? <Text style={s.empty}>Some items aren't available on any platform right now.</Text> : (
        <>
          {plan.orders.map((o) => {
            const p = providerById[o.platform];
            return (
              <View key={o.platform} style={[s.card, { borderLeftWidth: 5, borderLeftColor: p.color }]}>
                <Text style={s.itemName}>{p.displayName} · ~{o.etaMinutes} min</Text>
                {o.lines.map((l) => (
                  <Text key={l.offer.productId} style={s.muted}>
                    {l.qty} × {l.offer.brand} {l.offer.name} — {rupees(l.offer.price * l.qty)}
                  </Text>
                ))}
                <Text style={s.muted}>Items {rupees(o.subtotal)} + fees {rupees(o.fees)}</Text>
                <Text style={s.priceValue}>Total {rupees(o.total)}</Text>
                <Pressable style={[s.orderBtn, { backgroundColor: p.color }]} onPress={() => placeOrder(o.platform)}>
                  <Text style={s.orderText}>Order on {p.displayName}</Text>
                </Pressable>
              </View>
            );
          })}
          <Text style={s.total}>Grand total {rupees(plan.grandTotal)} · all arrives in ~{plan.etaMinutes} min</Text>
        </>
      )}

      <Text style={s.section}>Whole cart from one app</Text>
      {PROVIDERS.map((p) => {
        const q = quotes[p.id];
        const t = q ? singlePlatformTotal(cart, q) : undefined;
        return (
          <Text key={p.id} style={s.muted}>
            {p.displayName}: {t === undefined ? 'missing some items' : `${rupees(t)} · ~${q!.etaMinutes} min`}
          </Text>
        );
      })}
      <Text style={[s.muted, { marginTop: 12 }]}>
        Demo prices. Payment happens inside each platform's own app; this app never stores your card or UPI details.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F8' },
  header: { padding: 12, paddingTop: 36, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  muted: { color: '#666', fontSize: 13 },
  pin: { borderWidth: 1, borderColor: '#ddd', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, minWidth: 80 },
  segment: { flexDirection: 'row', marginTop: 10, backgroundColor: '#eee', borderRadius: 8, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segOn: { backgroundColor: '#222' },
  segText: { fontWeight: '600', color: '#333' },
  chip: { flex: 1, borderWidth: 1.5, borderRadius: 8, padding: 6, alignItems: 'center' },
  chipText: { fontWeight: '600', fontSize: 12 },
  search: { margin: 12, marginBottom: 0, backgroundColor: '#fff', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#e2e2e2' },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, gap: 2 },
  itemName: { fontWeight: '600', fontSize: 15 },
  addBtn: { backgroundColor: '#1b8a3a', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6 },
  addText: { color: '#fff', fontWeight: '700' },
  price: { flex: 1, borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 6, alignItems: 'center' },
  priceBest: { borderColor: '#1b8a3a', backgroundColor: '#eaf7ee' },
  priceLabel: { fontSize: 11, color: '#555' },
  priceValue: { fontWeight: '700', fontSize: 15 },
  empty: { textAlign: 'center', color: '#888', marginTop: 32, paddingHorizontal: 24 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabOn: { borderTopWidth: 3, borderColor: '#222' },
  tabText: { fontWeight: '600' },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center' },
  section: { fontWeight: '700', fontSize: 16, marginTop: 10 },
  orderBtn: { marginTop: 8, padding: 10, borderRadius: 8, alignItems: 'center' },
  orderText: { color: '#fff', fontWeight: '700' },
  total: { fontWeight: '700', fontSize: 16, textAlign: 'center', marginTop: 4 },
});
