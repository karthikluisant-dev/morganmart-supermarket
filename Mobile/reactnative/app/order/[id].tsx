import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Truck } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import {
  fetchOrder,
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  type Order,
  type OrderStatusCode,
} from '@/lib/orders';
import {
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchDeliveryByOrder,
  type Delivery,
} from '@/lib/deliveries';

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setError('Invalid order.');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [o, d] = await Promise.all([fetchOrder(orderId), fetchDeliveryByOrder(orderId)]);
      setOrder(o);
      setDelivery(d);
    } catch {
      setError('Could not load this order.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Order details</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : error || !order ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Order not found.'}</Text>
          <BrandButton label="Back" onPress={() => router.back()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <OrderHeader order={order} />
          {delivery ? <TrackButton delivery={delivery} onPress={() => router.push(`/track/${orderId}`)} /> : null}
          <ItemsCard order={order} />
          <TotalsCard order={order} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function OrderHeader({ order }: { order: Order }) {
  const code = order.status as OrderStatusCode;
  const c = ORDER_STATUS_COLOR[code] ?? ORDER_STATUS_COLOR[1];
  const label = ORDER_STATUS_LABEL[code] ?? String(order.status);
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.orderNumber}>{order.orderNumber}</Text>
        <View style={[styles.chip, { backgroundColor: c.bg }]}>
          <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
        </View>
      </View>
      <Text style={styles.meta}>Placed {formatDateTime(order.orderDate)}</Text>
    </View>
  );
}

function TrackButton({ delivery, onPress }: { delivery: Delivery; onPress: () => void }) {
  const c = DELIVERY_STATUS_COLOR[delivery.status];
  const label = DELIVERY_STATUS_LABEL[delivery.status];
  return (
    <Pressable onPress={onPress} style={styles.trackCard}>
      <View style={styles.trackIcon}>
        <Truck size={22} color={colors.brand[600]} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.trackTitle}>Track delivery</Text>
        <View style={[styles.chip, { backgroundColor: c.bg, alignSelf: 'flex-start', marginTop: 4 }]}>
          <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
        </View>
      </View>
      <Text style={styles.trackCta}>Open</Text>
    </Pressable>
  );
}

function ItemsCard({ order }: { order: Order }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Items</Text>
      {order.items.map((it) => (
        <View key={it.id} style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName} numberOfLines={2}>{it.productName}</Text>
            {it.sku ? <Text style={styles.itemSku}>SKU {it.sku}</Text> : null}
          </View>
          <Text style={styles.itemQty}>× {it.quantity}</Text>
          <Text style={styles.itemTotal}>{formatCurrency(it.lineTotal)}</Text>
        </View>
      ))}
    </View>
  );
}

function TotalsCard({ order }: { order: Order }) {
  const pm = PAYMENT_METHOD_LABEL[order.paymentMethod] ?? '—';
  return (
    <View style={styles.card}>
      <TotalsLine label="Subtotal" value={order.subTotal} />
      {order.discountAmount > 0 ? <TotalsLine label="Discount" value={-order.discountAmount} /> : null}
      <TotalsLine label="Tax" value={order.taxAmount} />
      <View style={styles.hr} />
      <TotalsLine label="Total" value={order.totalAmount} bold />
      <View style={styles.hr} />
      <View style={styles.rowBetween}>
        <Text style={styles.metaStrong}>Payment</Text>
        <Text style={styles.metaStrong}>{pm}</Text>
      </View>
      <View style={styles.rowBetween}>
        <Text style={styles.meta}>Paid</Text>
        <Text style={styles.meta}>{formatCurrency(order.paidAmount)}</Text>
      </View>
      {order.loyaltyPointsEarned > 0 ? (
        <View style={styles.rowBetween}>
          <Text style={styles.meta}>Loyalty earned</Text>
          <Text style={styles.meta}>+{order.loyaltyPointsEarned}</Text>
        </View>
      ) : null}
    </View>
  );
}

function TotalsLine({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <View style={styles.rowBetween}>
      <Text style={[styles.meta, bold && styles.totalLabel]}>{label}</Text>
      <Text style={[styles.meta, bold && styles.totalValue]}>{formatCurrency(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.altBg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  iconBtn: { padding: 6, minWidth: 34 },
  topTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  trackCard: {
    backgroundColor: colors.brand[50],
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  trackIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text },
  trackCta: { fontFamily: fonts.bodyBold, color: colors.brand[700], fontSize: 13 },
  orderNumber: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  metaStrong: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.text },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text, marginBottom: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  itemName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  itemSku: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: 2 },
  itemQty: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, minWidth: 32, textAlign: 'right' },
  itemTotal: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text, minWidth: 70, textAlign: 'right' },
  hr: { height: 1, backgroundColor: colors.divider, marginVertical: 4 },
  totalLabel: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  totalValue: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  errorText: { fontFamily: fonts.body, fontSize: 14, color: colors.error, textAlign: 'center' },
});
