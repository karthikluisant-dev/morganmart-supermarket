import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandButton } from '@/components/branded/button';
import { BrandInput } from '@/components/branded/input';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/lib/cart-store';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { getDefaultWarehouse, placeOrder, type PaymentMethod, type Warehouse } from '@/lib/orders';
import { resolveOrCreateCustomer } from '@/lib/customers';

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'Cash', label: 'Cash on delivery' },
  { value: 'UPI', label: 'UPI' },
  { value: 'Card', label: 'Card' },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const lines = useCart((s) => s.lines);
  const subtotal = useCart((s) => s.subtotal());
  const clear = useCart((s) => s.clear);
  const [payment, setPayment] = useState<PaymentMethod>('Cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warehouse, setWarehouse] = useState<Warehouse | null>(null);
  const [warehouseLoading, setWarehouseLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login?next=/checkout');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    (async () => {
      try {
        const w = await getDefaultWarehouse();
        setWarehouse(w);
      } catch {
        setError('Could not reach the storefront. Try again later.');
      } finally {
        setWarehouseLoading(false);
      }
    })();
  }, []);

  const empty = lines.length === 0;

  function validate(): boolean {
    const errs: Record<string, string | null> = {};
    if (!fullName.trim()) errs.fullName = 'Required';
    if (!phone.trim()) errs.phone = 'Required';
    else if (!/^[0-9+\-\s()]{7,}$/.test(phone.trim())) errs.phone = 'Enter a valid phone';
    if (!address.trim()) errs.address = 'Required';
    if (!city.trim()) errs.city = 'Required';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onPlaceOrder() {
    if (!warehouse) {
      setError('Storefront not available. Try again.');
      return;
    }
    if (!validate()) return;
    setError(null);
    setSubmitting(true);
    try {
      const addressLine = postalCode.trim()
        ? `${address.trim()}, ${postalCode.trim()}`
        : address.trim();
      const customerId = await resolveOrCreateCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: user?.email ?? null,
        address: address.trim(),
        city: city.trim(),
      });
      const res = await placeOrder({
        customerId,
        warehouseId: warehouse.id,
        paymentMethod: payment,
        paidAmount: payment === 'Cash' ? 0 : subtotal,
        requiresDelivery: true,
        delivery: {
          recipientName: fullName.trim(),
          phone: phone.trim(),
          addressLine,
          city: city.trim(),
          deliveryNotes: notes.trim() || null,
        },
        items: lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
        })),
      });
      clear();
      router.replace({
        pathname: '/order-confirmation',
        params: { orderNumber: res.orderNumber, total: String(res.totalAmount) },
      });
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? typeof e.body === 'object' && e.body && 'message' in (e.body as object)
            ? String((e.body as { message: unknown }).message)
            : `Could not place order (${e.status})`
          : 'Could not place order. Try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Checkout</Text>
        <View style={styles.iconBtn} />
      </View>

      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order summary</Text>
          {lines.map((l) => (
            <View key={l.productId} style={styles.lineRow}>
              <Text style={styles.lineName} numberOfLines={1}>{l.name}</Text>
              <Text style={styles.lineQty}>× {l.quantity}</Text>
              <Text style={styles.linePrice}>{formatCurrency(l.unitPrice * l.quantity)}</Text>
            </View>
          ))}
          {empty ? <Text style={styles.empty}>Your cart is empty.</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Shipping address</Text>
          <BrandInput
            label="Full name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Jane Doe"
            autoCapitalize="words"
            error={fieldErrors.fullName}
          />
          <BrandInput
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="9876543210"
            keyboardType="phone-pad"
            error={fieldErrors.phone}
          />
          <BrandInput
            label="Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Flat / street"
            error={fieldErrors.address}
          />
          <View style={styles.row2}>
            <View style={styles.rowCol}>
              <BrandInput
                label="City"
                value={city}
                onChangeText={setCity}
                error={fieldErrors.city}
              />
            </View>
            <View style={styles.rowCol}>
              <BrandInput
                label="Postal code"
                value={postalCode}
                onChangeText={setPostalCode}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <BrandInput
            label="Delivery notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Gate code, landmark, etc."
            multiline
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment</Text>
          {PAYMENT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[styles.payRow, payment === opt.value && styles.payRowActive]}
              onPress={() => setPayment(opt.value)}
            >
              <View style={[styles.radio, payment === opt.value && styles.radioActive]}>
                {payment === opt.value ? <View style={styles.radioInner} /> : null}
              </View>
              <Text style={styles.payLabel}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {warehouseLoading ? (
          <ActivityIndicator color={colors.brand[500]} />
        ) : (
          <BrandButton
            label={`Place order · ${formatCurrency(subtotal)}`}
            onPress={onPlaceOrder}
            loading={submitting}
            disabled={empty || !warehouse}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.altBg },
  kav: { flex: 1 },
  row2: { flexDirection: 'row', gap: spacing.sm },
  rowCol: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider },
  iconBtn: { padding: 6, minWidth: 34 },
  topTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text, marginBottom: 4 },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  lineName: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.text },
  lineQty: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  linePrice: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.text, minWidth: 70, textAlign: 'right' },
  empty: { fontFamily: fonts.body, color: colors.muted },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.divider, marginTop: 6 },
  payRowActive: { borderColor: colors.brand[500], backgroundColor: colors.brand[50] },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.brand[500] },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand[500] },
  payLabel: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.muted },
  totalValue: { fontFamily: fonts.displayBlack, fontSize: 24, color: colors.text },
  errorText: { fontFamily: fonts.body, fontSize: 13, color: colors.error, textAlign: 'center' },
  footer: { padding: spacing.lg, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider },
});
