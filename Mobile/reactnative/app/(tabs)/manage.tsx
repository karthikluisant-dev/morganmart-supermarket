import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, ClipboardList } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/lib/auth-context';
import { isStaff } from '@/lib/roles';
import {
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchDeliveries,
  type Delivery,
  type DeliveryStatusCode,
} from '@/lib/deliveries';

const FILTERS: { label: string; status?: DeliveryStatusCode }[] = [
  { label: 'All' },
  { label: 'Placed', status: 1 },
  { label: 'Received', status: 2 },
  { label: 'Confirmed', status: 3 },
  { label: 'Assigned', status: 4 },
  { label: 'Waiting', status: 5 },
  { label: 'Out', status: 6 },
  { label: 'Delivered', status: 7 },
  { label: 'Completed', status: 8 },
  { label: 'Cancelled', status: 9 },
];

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ManageDeliveriesScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<DeliveryStatusCode | undefined>(1);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (filter: DeliveryStatusCode | undefined) => {
    setError(null);
    try {
      const res = await fetchDeliveries({ status: filter, pageSize: 50 });
      setDeliveries(res.items);
    } catch {
      setError('Could not load deliveries.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (authLoading) return;
        if (!isStaff(user)) return;
        setLoading(true);
        await load(status);
        if (!cancelled) setLoading(false);
      })();
      return () => {
        cancelled = true;
      };
    }, [authLoading, user, status, load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load(status);
    setRefreshing(false);
  }

  async function onSelectFilter(f: DeliveryStatusCode | undefined) {
    setStatus(f);
    setLoading(true);
    await load(f);
    setLoading(false);
  }

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      </SafeAreaView>
    );
  }

  if (!isStaff(user)) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyBody}>
          <ClipboardList size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>Manager access required</Text>
          <Text style={styles.emptySubtitle}>Sign in with an Admin or Manager account.</Text>
          <BrandButton label="Sign in" onPress={() => router.push('/login')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Deliveries</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = f.status === status || (f.status === undefined && status === undefined);
          return (
            <Pressable
              key={f.label}
              onPress={() => onSelectFilter(f.status)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={(d) => String(d.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand[500]} />}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={
            <View style={styles.emptyBody}>
              <ClipboardList size={48} color={colors.muted} />
              <Text style={styles.emptySubtitle}>No deliveries in this view.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <DeliveryRow delivery={item} onPress={() => router.push(`/manage/${item.id}`)} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function DeliveryRow({ delivery, onPress }: { delivery: Delivery; onPress: () => void }) {
  const c = DELIVERY_STATUS_COLOR[delivery.status];
  const label = DELIVERY_STATUS_LABEL[delivery.status];
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.rowTop}>
          <Text style={styles.orderNumber}>{delivery.orderNumber}</Text>
          <View style={[styles.chip, { backgroundColor: c.bg }]}>
            <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
          </View>
        </View>
        <Text style={styles.rowLine} numberOfLines={1}>
          {delivery.recipientName} · {delivery.phone}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {delivery.addressLine}
          {delivery.city ? `, ${delivery.city}` : ''}
        </Text>
        <View style={styles.rowBottom}>
          <Text style={styles.rowMeta}>{formatTime(delivery.createdAt)}</Text>
          <Text style={styles.rowTotal}>{formatCurrency(delivery.orderTotal)}</Text>
        </View>
        <Text style={styles.riderLine}>
          {delivery.riderName ? `Rider: ${delivery.riderName}` : 'Unassigned'}
        </Text>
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
  filterRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.white,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: colors.brand[600], borderColor: colors.brand[600] },
  filterText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  filterTextActive: { color: colors.white },
  listContent: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  row: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginTop: 2 },
  orderNumber: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  rowLine: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  rowMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  rowTotal: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.text },
  riderLine: { fontFamily: fonts.bodySemibold, fontSize: 12, color: colors.brand[700] },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  emptyBody: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md, paddingTop: 60 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  emptySubtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: 'center' },
  errorText: { fontFamily: fonts.body, fontSize: 13, color: colors.error, textAlign: 'center', paddingHorizontal: spacing.lg },
});
