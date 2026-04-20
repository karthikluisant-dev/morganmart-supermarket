import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, PackageSearch } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { BrandInput } from '@/components/branded/input';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/lib/auth-context';
import { fetchCustomerByPhone, getCachedCustomerId, setCachedCustomerId } from '@/lib/customers';
import {
  fetchMyOrders,
  ORDER_STATUS_COLOR,
  ORDER_STATUS_LABEL,
  type Order,
  type OrderStatusCode,
} from '@/lib/orders';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function OrdersScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const load = useCallback(async (cid: number) => {
    setError(null);
    try {
      const res = await fetchMyOrders(cid);
      setOrders(res.items);
    } catch {
      setError('Could not load orders.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (authLoading) return;
        setLoading(true);
        const cid = await getCachedCustomerId();
        if (cancelled) return;
        setCustomerId(cid);
        if (cid) await load(cid);
        if (!cancelled) setLoading(false);
      })();
      return () => {
        cancelled = true;
      };
    }, [authLoading, load]),
  );

  async function onRefresh() {
    if (!customerId) return;
    setRefreshing(true);
    await load(customerId);
    setRefreshing(false);
  }

  async function onFindByPhone() {
    const phone = phoneInput.trim();
    if (!phone) {
      setLookupError('Enter a phone number.');
      return;
    }
    setLookupError(null);
    setLookingUp(true);
    try {
      const c = await fetchCustomerByPhone(phone);
      if (!c) {
        setLookupError('No customer found with that phone.');
        return;
      }
      await setCachedCustomerId(c.id);
      setCustomerId(c.id);
      await load(c.id);
    } catch {
      setLookupError('Could not look up. Try again.');
    } finally {
      setLookingUp(false);
    }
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

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyBody}>
          <PackageSearch size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>Sign in to see your orders</Text>
          <BrandButton label="Sign in" onPress={() => router.push('/login')} />
        </View>
      </SafeAreaView>
    );
  }

  if (!customerId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>My orders</Text>
        </View>
        <View style={styles.lookupCard}>
          <PackageSearch size={32} color={colors.brand[600]} />
          <Text style={styles.emptyTitle}>Find your orders</Text>
          <Text style={styles.emptySubtitle}>
            Enter the phone number you used at checkout to load your order history on this device.
          </Text>
          <BrandInput
            label="Phone"
            value={phoneInput}
            onChangeText={setPhoneInput}
            placeholder="9876543210"
            keyboardType="phone-pad"
            error={lookupError}
          />
          <BrandButton label="Find my orders" onPress={onFindByPhone} loading={lookingUp} />
          <Pressable onPress={() => router.replace('/')} hitSlop={6}>
            <Text style={styles.linkText}>Or start shopping</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My orders</Text>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <FlatList
        data={orders ?? []}
        keyExtractor={(o) => String(o.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand[500]} />}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          !error ? (
            <View style={styles.emptyBody}>
              <PackageSearch size={48} color={colors.muted} />
              <Text style={styles.emptyTitle}>No orders yet</Text>
              <Text style={styles.emptySubtitle}>Your orders will appear here.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => <OrderRow order={item} onPress={() => router.push(`/order/${item.id}`)} />}
      />
    </SafeAreaView>
  );
}

function OrderRow({ order, onPress }: { order: Order; onPress: () => void }) {
  const statusCode = order.status as OrderStatusCode;
  const c = ORDER_STATUS_COLOR[statusCode] ?? ORDER_STATUS_COLOR[1];
  const label = ORDER_STATUS_LABEL[statusCode] ?? String(order.status);
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.rowTop}>
          <Text style={styles.orderNumber}>{order.orderNumber}</Text>
          <View style={[styles.chip, { backgroundColor: c.bg }]}>
            <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
          </View>
        </View>
        <Text style={styles.orderMeta}>{formatDate(order.orderDate)}</Text>
        <Text style={styles.orderTotal}>{formatCurrency(order.totalAmount)}</Text>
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
  listContent: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl, gap: spacing.sm },
  row: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  orderNumber: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  orderMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  orderTotal: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.text },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  emptyBody: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md, paddingTop: 80 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  emptySubtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: 'center' },
  errorText: { fontFamily: fonts.body, fontSize: 13, color: colors.error, textAlign: 'center', paddingHorizontal: spacing.lg },
  lookupCard: {
    margin: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: 'stretch',
  },
  linkText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.brand[700], textAlign: 'center' },
});
