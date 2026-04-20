import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, ChevronLeft, MapPin, Phone, Truck } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import {
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchDeliveryByOrder,
  type Delivery,
} from '@/lib/deliveries';

const POLL_MS = 10_000;

const STEPS: { key: string; label: string; reached: (d: Delivery) => boolean }[] = [
  { key: 'placed', label: 'Placed', reached: (d) => d.status >= 1 },
  { key: 'preparing', label: 'Preparing', reached: (d) => d.status >= 2 },
  { key: 'assigned', label: 'Rider assigned', reached: (d) => d.status >= 4 },
  { key: 'out', label: 'Out for delivery', reached: (d) => d.status >= 6 },
  { key: 'delivered', label: 'Delivered', reached: (d) => d.status >= 7 },
];

function formatCountdown(ms: number) {
  if (ms <= 0) return '00:00';
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function TrackOrderScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const mounted = useRef(true);

  const load = useCallback(
    async (initial = false) => {
      if (!Number.isFinite(orderId) || orderId <= 0) {
        setError('Invalid order.');
        setLoading(false);
        return;
      }
      try {
        const d = await fetchDeliveryByOrder(orderId);
        if (!mounted.current) return;
        setDelivery(d);
        setError(null);
      } catch {
        if (mounted.current && initial) setError('Could not load delivery.');
      } finally {
        if (initial && mounted.current) setLoading(false);
      }
    },
    [orderId],
  );

  useEffect(() => {
    mounted.current = true;
    load(true);
    const poll = setInterval(() => load(false), POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      mounted.current = false;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  const etaMs = delivery?.estimatedDeliveryAt ? new Date(delivery.estimatedDeliveryAt).getTime() - now : 0;
  const isOut = delivery?.status === 6;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Track order</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : error || !delivery ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'No delivery found for this order.'}</Text>
          <BrandButton label="Back" onPress={() => router.back()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <StatusHero delivery={delivery} />
          {isOut && etaMs > 0 ? (
            <View style={styles.etaBox}>
              <Text style={styles.etaLabel}>Estimated arrival</Text>
              <Text style={styles.etaValue}>{formatCountdown(etaMs)}</Text>
            </View>
          ) : null}
          <Ribbon delivery={delivery} />
          {delivery.riderId ? <RiderCard delivery={delivery} /> : null}
          <AddressCard delivery={delivery} />
          <Text style={styles.footerMeta}>Updates every 10 seconds</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function StatusHero({ delivery }: { delivery: Delivery }) {
  const c = DELIVERY_STATUS_COLOR[delivery.status];
  const label = DELIVERY_STATUS_LABEL[delivery.status];
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroIcon}>
        {delivery.status >= 7 ? (
          <CheckCircle2 size={26} color={colors.brand[600]} />
        ) : (
          <Truck size={26} color={colors.brand[600]} />
        )}
      </View>
      <Text style={styles.heroTitle}>Order {delivery.orderNumber}</Text>
      <View style={[styles.chip, { backgroundColor: c.bg }]}>
        <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
      </View>
    </View>
  );
}

function Ribbon({ delivery }: { delivery: Delivery }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Progress</Text>
      {STEPS.map((s, idx) => {
        const reached = s.reached(delivery);
        const isLast = idx === STEPS.length - 1;
        return (
          <View key={s.key} style={styles.stepRow}>
            <View style={styles.stepRail}>
              <View style={[styles.stepDot, reached && styles.stepDotActive]} />
              {!isLast ? <View style={[styles.stepLine, reached && styles.stepLineActive]} /> : null}
            </View>
            <Text style={[styles.stepLabel, reached && styles.stepLabelActive]}>{s.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

function RiderCard({ delivery }: { delivery: Delivery }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Your rider</Text>
      <Text style={styles.metaStrong}>{delivery.riderName ?? 'Rider'}</Text>
      {delivery.riderPhone ? (
        <Pressable onPress={() => Linking.openURL(`tel:${delivery.riderPhone}`)} style={styles.linkRow}>
          <Phone size={14} color={colors.brand[600]} />
          <Text style={styles.linkText}>{delivery.riderPhone}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function AddressCard({ delivery }: { delivery: Delivery }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Delivering to</Text>
      <Text style={styles.metaStrong}>{delivery.recipientName}</Text>
      <View style={styles.linkRow}>
        <MapPin size={14} color={colors.muted} />
        <Text style={styles.meta}>
          {delivery.addressLine}
          {delivery.city ? `, ${delivery.city}` : ''}
        </Text>
      </View>
      <View style={styles.linkRow}>
        <Phone size={14} color={colors.muted} />
        <Text style={styles.meta}>{delivery.phone}</Text>
      </View>
      {delivery.deliveryNotes ? <Text style={styles.meta}>Note: {delivery.deliveryNotes}</Text> : null}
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
  heroCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brand[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.text },
  etaBox: {
    backgroundColor: '#1e40af',
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  etaLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, color: '#bfdbfe' },
  etaValue: { fontFamily: fonts.displayBlack, fontSize: 32, color: colors.white, marginTop: 4 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text, marginBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, minHeight: 34 },
  stepRail: { width: 18, alignItems: 'center' },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.divider,
    marginTop: 4,
  },
  stepDotActive: { backgroundColor: colors.brand[500] },
  stepLine: { flex: 1, width: 2, backgroundColor: colors.divider, marginTop: 2 },
  stepLineActive: { backgroundColor: colors.brand[500] },
  stepLabel: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, flex: 1, paddingTop: 2 },
  stepLabelActive: { color: colors.text, fontFamily: fonts.bodyBold },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, flex: 1 },
  metaStrong: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.brand[700] },
  footerMeta: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 4 },
  errorText: { fontFamily: fonts.body, fontSize: 14, color: colors.error, textAlign: 'center' },
});
