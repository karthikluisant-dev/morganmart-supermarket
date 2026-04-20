import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bike, ChevronRight, MapPin } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/lib/auth-context';
import { isRider } from '@/lib/roles';
import {
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchMyDeliveries,
  type Delivery,
} from '@/lib/deliveries';

const POLL_MS = 15_000;
const ACCEPT_WINDOW_MS = 10 * 60 * 1000;

function acceptMsLeft(d: Delivery, now: number): number {
  if (d.status !== 4 || d.acceptedAt) return 0;
  const base = d.waitingSince ?? d.assignedAt;
  if (!base) return ACCEPT_WINDOW_MS;
  return Math.max(0, new Date(base).getTime() + ACCEPT_WINDOW_MS - now);
}

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function RiderHomeScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const mounted = useRef(true);

  const load = useCallback(async (initial = false) => {
    try {
      const res = await fetchMyDeliveries(true);
      if (!mounted.current) return;
      setDeliveries(res);
      setError(null);
    } catch {
      if (mounted.current && initial) setError('Could not load your deliveries.');
    } finally {
      if (initial && mounted.current) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      if (authLoading) return;
      if (!isRider(user)) return;
      setLoading(true);
      load(true);
      const poll = setInterval(() => load(false), POLL_MS);
      const tick = setInterval(() => setNow(Date.now()), 1000);
      return () => {
        mounted.current = false;
        clearInterval(poll);
        clearInterval(tick);
      };
    }, [authLoading, user, load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load(false);
    setRefreshing(false);
  }

  if (authLoading || loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      </SafeAreaView>
    );
  }

  if (!isRider(user)) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyBody}>
          <Bike size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>Rider access required</Text>
          <Text style={styles.emptySubtitle}>Sign in with a Rider account.</Text>
          <BrandButton label="Sign in" onPress={() => router.push('/login')} />
        </View>
      </SafeAreaView>
    );
  }

  const pending = deliveries.filter((d) => d.status === 4 && !d.acceptedAt);
  const active = deliveries.filter((d) => !(d.status === 4 && !d.acceptedAt));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My deliveries</Text>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand[500]} />}
        contentContainerStyle={styles.listContent}
      >
        <Section title="Pending offers" count={pending.length}>
          {pending.length === 0 ? (
            <Text style={styles.emptySubtitle}>No offers right now.</Text>
          ) : (
            pending.map((d) => (
              <DeliveryCard
                key={d.id}
                delivery={d}
                highlight
                countdownMs={acceptMsLeft(d, now)}
                onPress={() => router.push(`/rider/${d.id}`)}
              />
            ))
          )}
        </Section>
        <Section title="On the road" count={active.length}>
          {active.length === 0 ? (
            <Text style={styles.emptySubtitle}>Nothing on the road yet.</Text>
          ) : (
            active.map((d) => (
              <DeliveryCard key={d.id} delivery={d} onPress={() => router.push(`/rider/${d.id}`)} />
            ))
          )}
        </Section>
        <Text style={styles.footerMeta}>Updates every 15 seconds</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.countChip}>
          <Text style={styles.countChipText}>{count}</Text>
        </View>
      </View>
      <View style={{ gap: spacing.sm }}>{children}</View>
    </View>
  );
}

function DeliveryCard({
  delivery,
  onPress,
  highlight,
  countdownMs,
}: {
  delivery: Delivery;
  onPress: () => void;
  highlight?: boolean;
  countdownMs?: number;
}) {
  const c = DELIVERY_STATUS_COLOR[delivery.status];
  const label = DELIVERY_STATUS_LABEL[delivery.status];
  const expired = countdownMs !== undefined && countdownMs <= 0;
  return (
    <Pressable onPress={onPress} style={[styles.card, highlight && styles.cardHighlight]}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.rowBetween}>
          <Text style={styles.orderNumber}>{delivery.orderNumber}</Text>
          <View style={[styles.chip, { backgroundColor: c.bg }]}>
            <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
          </View>
        </View>
        <Text style={styles.recipient}>{delivery.recipientName} · {delivery.phone}</Text>
        <View style={styles.addressRow}>
          <MapPin size={12} color={colors.muted} />
          <Text style={styles.addressText} numberOfLines={2}>
            {delivery.addressLine}
            {delivery.city ? `, ${delivery.city}` : ''}
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.total}>{formatCurrency(delivery.orderTotal)}</Text>
          {countdownMs !== undefined ? (
            <View style={[styles.countdownChip, expired ? styles.countdownExpired : styles.countdownActive]}>
              <Text style={[styles.countdownText, { color: expired ? colors.error : '#92400e' }]}>
                {expired ? 'Expired' : `Accept in ${formatCountdown(countdownMs)}`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <ChevronRight size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.altBg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { fontFamily: fonts.displayBlack, fontSize: 24, color: colors.text },
  listContent: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl, gap: spacing.md },
  section: { gap: spacing.sm, marginTop: spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text },
  countChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brand[50],
  },
  countChipText: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.brand[700] },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardHighlight: { borderWidth: 1, borderColor: '#fbbf24', backgroundColor: '#fffbeb' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  orderNumber: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  recipient: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 2 },
  addressText: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, flex: 1 },
  total: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text },
  countdownChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  countdownActive: { backgroundColor: '#fef3c7' },
  countdownExpired: { backgroundColor: '#fee2e2' },
  countdownText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  emptyBody: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md, paddingTop: 80 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  emptySubtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: 'center' },
  footerMeta: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
  errorText: { fontFamily: fonts.body, fontSize: 13, color: colors.error, textAlign: 'center', paddingHorizontal: spacing.lg },
});
