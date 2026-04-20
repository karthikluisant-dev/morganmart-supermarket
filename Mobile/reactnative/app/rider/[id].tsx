import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, MapPin, Phone, X } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { ApiError } from '@/lib/api';
import {
  acceptDelivery,
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchDelivery,
  markDelivered,
  rejectDelivery,
  startDelivery,
  type Delivery,
} from '@/lib/deliveries';

const ACCEPT_WINDOW_MS = 10 * 60 * 1000;

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function acceptMsLeft(d: Delivery, now: number): number {
  if (d.status !== 4 || d.acceptedAt) return 0;
  const base = d.waitingSince ?? d.assignedAt;
  if (!base) return ACCEPT_WINDOW_MS;
  return Math.max(0, new Date(base).getTime() + ACCEPT_WINDOW_MS - now);
}

export default function RiderDeliveryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliveryId = Number(id);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [now, setNow] = useState(Date.now());
  const mounted = useRef(true);

  const load = useCallback(async () => {
    if (!Number.isFinite(deliveryId) || deliveryId <= 0) {
      setError('Invalid delivery.');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const d = await fetchDelivery(deliveryId);
      if (mounted.current) setDelivery(d);
    } catch {
      if (mounted.current) setError('Could not load this delivery.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [deliveryId]);

  useEffect(() => {
    mounted.current = true;
    load();
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      mounted.current = false;
      clearInterval(tick);
    };
  }, [load]);

  async function run(fn: () => Promise<Delivery>, label: string) {
    setBusy(true);
    try {
      const d = await fn();
      if (mounted.current) setDelivery(d);
    } catch (e) {
      const msg = e instanceof ApiError && e.body && typeof e.body === 'object' && 'message' in (e.body as object)
        ? String((e.body as { message: unknown }).message)
        : `Could not ${label.toLowerCase()}.`;
      Alert.alert(label + ' failed', msg);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function onReject() {
    const reason = rejectReason.trim();
    if (!reason) {
      Alert.alert('Reason required', 'Add a short reason for rejecting.');
      return;
    }
    setRejectOpen(false);
    setRejectReason('');
    await run(() => rejectDelivery(deliveryId, reason), 'Reject');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Delivery</Text>
        <View style={styles.iconBtn} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : error || !delivery ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Delivery not found.'}</Text>
          <BrandButton label="Back" onPress={() => router.back()} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.scroll}>
            <HeaderCard delivery={delivery} />
            <Countdowns delivery={delivery} now={now} />
            <RecipientCard delivery={delivery} />
            <ItemsCard delivery={delivery} />
          </ScrollView>
          <ActionBar
            delivery={delivery}
            busy={busy}
            onAccept={() => run(() => acceptDelivery(deliveryId), 'Accept')}
            onReject={() => setRejectOpen(true)}
            onStart={() => run(() => startDelivery(deliveryId), 'Start trip')}
            onDelivered={() => run(() => markDelivered(deliveryId), 'Mark delivered')}
          />
        </>
      )}

      <RejectModal
        visible={rejectOpen}
        onClose={() => {
          setRejectOpen(false);
          setRejectReason('');
        }}
        reason={rejectReason}
        onReasonChange={setRejectReason}
        onConfirm={onReject}
      />
    </SafeAreaView>
  );
}

function HeaderCard({ delivery }: { delivery: Delivery }) {
  const c = DELIVERY_STATUS_COLOR[delivery.status];
  const label = DELIVERY_STATUS_LABEL[delivery.status];
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.orderNumber}>{delivery.orderNumber}</Text>
        <View style={[styles.chip, { backgroundColor: c.bg }]}>
          <Text style={[styles.chipText, { color: c.fg }]}>{label}</Text>
        </View>
      </View>
      <Text style={styles.total}>{formatCurrency(delivery.orderTotal)}</Text>
    </View>
  );
}

function Countdowns({ delivery, now }: { delivery: Delivery; now: number }) {
  const acceptMs = acceptMsLeft(delivery, now);
  const showAccept = delivery.status === 4 && !delivery.acceptedAt;
  const etaMs = delivery.estimatedDeliveryAt ? new Date(delivery.estimatedDeliveryAt).getTime() - now : 0;
  const showEta = delivery.status === 6 && etaMs > 0;

  if (showAccept) {
    const expired = acceptMs <= 0;
    return (
      <View style={[styles.countdownBox, expired ? styles.countdownExpired : styles.countdownAmber]}>
        <Text style={[styles.countdownLabel, { color: expired ? '#991b1b' : '#92400e' }]}>Accept window</Text>
        <Text style={[styles.countdownValue, { color: expired ? '#991b1b' : '#92400e' }]}>
          {expired ? 'Expired' : formatCountdown(acceptMs)}
        </Text>
      </View>
    );
  }
  if (showEta) {
    return (
      <View style={[styles.countdownBox, styles.countdownBlue]}>
        <Text style={[styles.countdownLabel, { color: '#bfdbfe' }]}>Customer ETA</Text>
        <Text style={[styles.countdownValue, { color: colors.white }]}>{formatCountdown(etaMs)}</Text>
      </View>
    );
  }
  return null;
}

function RecipientCard({ delivery }: { delivery: Delivery }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Recipient</Text>
      <Text style={styles.metaStrong}>{delivery.recipientName}</Text>
      <Pressable onPress={() => Linking.openURL(`tel:${delivery.phone}`)} style={styles.linkRow}>
        <Phone size={14} color={colors.brand[600]} />
        <Text style={styles.linkText}>{delivery.phone}</Text>
      </Pressable>
      <View style={styles.linkRow}>
        <MapPin size={14} color={colors.muted} />
        <Text style={styles.meta}>
          {delivery.addressLine}
          {delivery.city ? `, ${delivery.city}` : ''}
        </Text>
      </View>
      {delivery.deliveryNotes ? <Text style={styles.meta}>Note: {delivery.deliveryNotes}</Text> : null}
    </View>
  );
}

function ItemsCard({ delivery }: { delivery: Delivery }) {
  const items = delivery.items ?? [];
  if (items.length === 0) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Items</Text>
      {items.map((it) => (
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

function ActionBar({
  delivery,
  busy,
  onAccept,
  onReject,
  onStart,
  onDelivered,
}: {
  delivery: Delivery;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
  onStart: () => void;
  onDelivered: () => void;
}) {
  const assignedNotAccepted = delivery.status === 4 && !delivery.acceptedAt;
  const acceptedNotOnTrip = delivery.status === 4 && !!delivery.acceptedAt;
  const onTrip = delivery.status === 6;
  const terminal = delivery.status >= 7;

  if (terminal) {
    return (
      <View style={styles.actionBar}>
        <Text style={styles.terminalMsg}>
          {delivery.status === 9 ? 'This delivery was cancelled.' : 'This delivery is complete.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.actionBar}>
      {assignedNotAccepted ? (
        <>
          <BrandButton label="Accept delivery" onPress={onAccept} loading={busy} />
          <Pressable onPress={onReject} disabled={busy} style={[styles.rejectBtn, busy && styles.btnDisabled]}>
            <Text style={styles.rejectBtnText}>Reject</Text>
          </Pressable>
        </>
      ) : null}
      {acceptedNotOnTrip ? (
        <BrandButton label="Start trip · 20-min ETA" onPress={onStart} loading={busy} />
      ) : null}
      {onTrip ? <BrandButton label="Mark delivered" onPress={onDelivered} loading={busy} /> : null}
    </View>
  );
}

function RejectModal({
  visible,
  onClose,
  reason,
  onReasonChange,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  reason: string;
  onReasonChange: (v: string) => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.rowBetween}>
            <Text style={styles.modalTitle}>Reject delivery</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={colors.text} />
            </Pressable>
          </View>
          <Text style={styles.meta}>Let the manager know why.</Text>
          <TextInput
            value={reason}
            onChangeText={onReasonChange}
            placeholder="Reason (required)"
            placeholderTextColor={colors.muted}
            multiline
            style={styles.reasonInput}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <BrandButton label="Go back" onPress={onClose} variant="outline" />
            </View>
            <View style={{ flex: 1 }}>
              <BrandButton label="Reject" onPress={onConfirm} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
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
  orderNumber: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  chipText: { fontFamily: fonts.bodySemibold, fontSize: 11 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, flex: 1 },
  metaStrong: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  total: { fontFamily: fonts.displayBlack, fontSize: 22, color: colors.text },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.text, marginBottom: 2 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.brand[700] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  itemName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  itemSku: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: 2 },
  itemQty: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, minWidth: 32, textAlign: 'right' },
  itemTotal: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text, minWidth: 70, textAlign: 'right' },
  countdownBox: { borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center' },
  countdownAmber: { backgroundColor: '#fef3c7' },
  countdownExpired: { backgroundColor: '#fee2e2' },
  countdownBlue: { backgroundColor: '#1e40af' },
  countdownLabel: { fontFamily: fonts.bodyMedium, fontSize: 12 },
  countdownValue: { fontFamily: fonts.displayBlack, fontSize: 28, marginTop: 2 },
  actionBar: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: spacing.sm,
  },
  rejectBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.error,
  },
  rejectBtnText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.error },
  btnDisabled: { opacity: 0.5 },
  terminalMsg: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    gap: spacing.md,
  },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  reasonInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  errorText: { fontFamily: fonts.body, fontSize: 14, color: colors.error, textAlign: 'center' },
});
