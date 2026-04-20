import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { Bike, Check, ChevronLeft, MapPin, Phone, UserCheck, X } from 'lucide-react-native';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import {
  assignRider,
  cancelDelivery,
  completeDelivery,
  DELIVERY_STATUS_COLOR,
  DELIVERY_STATUS_LABEL,
  fetchDelivery,
  markDeliveryConfirmed,
  markDeliveryReceived,
  type Delivery,
} from '@/lib/deliveries';
import { fetchActiveRiders, VEHICLE_LABEL, type Rider } from '@/lib/riders';
import { ApiError } from '@/lib/api';

function formatDateTime(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ManageDeliveryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliveryId = Number(id);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const load = useCallback(async () => {
    if (!Number.isFinite(deliveryId) || deliveryId <= 0) {
      setError('Invalid delivery.');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      setDelivery(await fetchDelivery(deliveryId));
    } catch {
      setError('Could not load this delivery.');
    } finally {
      setLoading(false);
    }
  }, [deliveryId]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<Delivery>, label: string) {
    setBusy(true);
    try {
      setDelivery(await fn());
    } catch (e) {
      const msg = e instanceof ApiError && e.body && typeof e.body === 'object' && 'message' in (e.body as object)
        ? String((e.body as { message: unknown }).message)
        : `Could not ${label.toLowerCase()}.`;
      Alert.alert(label + ' failed', msg);
    } finally {
      setBusy(false);
    }
  }

  async function onAssign(rider: Rider) {
    setPickerOpen(false);
    await run(() => assignRider(deliveryId, rider.id), 'Assign rider');
  }

  async function onCancel() {
    const reason = cancelReason.trim();
    if (!reason) {
      Alert.alert('Reason required', 'Add a short reason for cancelling.');
      return;
    }
    setCancelOpen(false);
    setCancelReason('');
    await run(() => cancelDelivery(deliveryId, reason), 'Cancel delivery');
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
            <RecipientCard delivery={delivery} />
            <RiderCard delivery={delivery} onAssignPress={() => setPickerOpen(true)} busy={busy} />
            <TimestampsCard delivery={delivery} />
          </ScrollView>
          <ActionBar
            delivery={delivery}
            busy={busy}
            onAssign={() => setPickerOpen(true)}
            onReceived={() => run(() => markDeliveryReceived(deliveryId), 'Mark received')}
            onConfirmed={() => run(() => markDeliveryConfirmed(deliveryId), 'Confirm')}
            onComplete={() => run(() => completeDelivery(deliveryId), 'Complete')}
            onCancelPress={() => setCancelOpen(true)}
          />
        </>
      )}

      <RiderPicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onPick={onAssign} currentRiderId={delivery?.riderId ?? null} />
      <CancelModal
        visible={cancelOpen}
        onClose={() => {
          setCancelOpen(false);
          setCancelReason('');
        }}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        onConfirm={onCancel}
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
      <Text style={styles.meta}>Placed {formatDateTime(delivery.createdAt)}</Text>
      <Text style={styles.total}>{formatCurrency(delivery.orderTotal)}</Text>
    </View>
  );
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

function RiderCard({ delivery, onAssignPress, busy }: { delivery: Delivery; onAssignPress: () => void; busy: boolean }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Rider</Text>
      {delivery.riderId ? (
        <>
          <Text style={styles.metaStrong}>{delivery.riderName}</Text>
          {delivery.riderPhone ? (
            <Pressable onPress={() => Linking.openURL(`tel:${delivery.riderPhone}`)} style={styles.linkRow}>
              <Phone size={14} color={colors.brand[600]} />
              <Text style={styles.linkText}>{delivery.riderPhone}</Text>
            </Pressable>
          ) : null}
        </>
      ) : (
        <Text style={styles.meta}>No rider assigned.</Text>
      )}
      {canAssign(delivery.status) ? (
        <Pressable onPress={onAssignPress} disabled={busy} style={[styles.secondaryBtn, busy && styles.btnDisabled]}>
          <UserCheck size={16} color={colors.brand[700]} />
          <Text style={styles.secondaryBtnText}>{delivery.riderId ? 'Reassign rider' : 'Assign rider'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function TimestampsCard({ delivery }: { delivery: Delivery }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Timeline</Text>
      <TimeRow label="Placed" value={delivery.createdAt} />
      <TimeRow label="Assigned" value={delivery.assignedAt} />
      <TimeRow label="Accepted" value={delivery.acceptedAt} />
      <TimeRow label="Out for delivery" value={delivery.outForDeliveryAt} />
      <TimeRow label="ETA" value={delivery.estimatedDeliveryAt} />
      <TimeRow label="Delivered" value={delivery.deliveredAt} />
      <TimeRow label="Completed" value={delivery.completedAt} />
      {delivery.cancelledAt ? <TimeRow label="Cancelled" value={delivery.cancelledAt} /> : null}
      {delivery.cancelReason ? <Text style={styles.meta}>Reason: {delivery.cancelReason}</Text> : null}
    </View>
  );
}

function TimeRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.rowBetween}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={styles.metaStrong}>{formatDateTime(value)}</Text>
    </View>
  );
}

function ActionBar({
  delivery,
  busy,
  onAssign,
  onReceived,
  onConfirmed,
  onComplete,
  onCancelPress,
}: {
  delivery: Delivery;
  busy: boolean;
  onAssign: () => void;
  onReceived: () => void;
  onConfirmed: () => void;
  onComplete: () => void;
  onCancelPress: () => void;
}) {
  const s = delivery.status;
  const terminal = s >= 7;
  if (terminal) return null;
  return (
    <View style={styles.actionBar}>
      {s === 1 ? <BrandButton label="Mark received" onPress={onReceived} loading={busy} /> : null}
      {s === 2 ? <BrandButton label="Confirm ready" onPress={onConfirmed} loading={busy} /> : null}
      {canAssign(s) ? (
        <BrandButton
          label={delivery.riderId ? 'Reassign rider' : 'Assign rider'}
          onPress={onAssign}
          loading={busy}
        />
      ) : null}
      <View style={styles.actionRow}>
        <Pressable
          onPress={onComplete}
          disabled={busy}
          style={[styles.smallBtn, styles.smallBtnSuccess, busy && styles.btnDisabled]}
        >
          <Check size={14} color={colors.white} />
          <Text style={styles.smallBtnText}>Complete</Text>
        </Pressable>
        <Pressable
          onPress={onCancelPress}
          disabled={busy}
          style={[styles.smallBtn, styles.smallBtnDanger, busy && styles.btnDisabled]}
        >
          <X size={14} color={colors.white} />
          <Text style={styles.smallBtnText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

function canAssign(status: number) {
  return status === 2 || status === 3 || status === 4 || status === 5;
}

function RiderPicker({
  visible,
  onClose,
  onPick,
  currentRiderId,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (r: Rider) => void;
  currentRiderId: number | null;
}) {
  const [riders, setRiders] = useState<Rider[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    (async () => {
      try {
        setLoadError(null);
        const r = await fetchActiveRiders();
        if (!cancelled) setRiders(r);
      } catch {
        if (!cancelled) setLoadError('Could not load riders.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalSafe} edges={['top']}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Pick a rider</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.iconBtn}>
            <X size={22} color={colors.text} />
          </Pressable>
        </View>
        {loadError ? (
          <Text style={styles.errorText}>{loadError}</Text>
        ) : !riders ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <FlatList
            data={riders}
            keyExtractor={(r) => String(r.id)}
            contentContainerStyle={{ padding: spacing.lg }}
            ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
            ListEmptyComponent={<Text style={styles.meta}>No active riders.</Text>}
            renderItem={({ item }) => (
              <Pressable onPress={() => onPick(item)} style={styles.riderRow}>
                <View style={styles.riderIcon}>
                  <Bike size={18} color={colors.brand[700]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.metaStrong}>{item.fullName}</Text>
                  <Text style={styles.meta}>
                    {VEHICLE_LABEL[item.vehicleType] ?? '—'}
                    {item.vehicleNumber ? ` · ${item.vehicleNumber}` : ''}
                    {' · '}
                    {item.phone}
                  </Text>
                </View>
                <View
                  style={[
                    styles.riderBadge,
                    item.id === currentRiderId
                      ? styles.riderBadgeCurrent
                      : item.isAvailable
                        ? styles.riderBadgeOk
                        : styles.riderBadgeOff,
                  ]}
                >
                  <Text style={styles.riderBadgeText}>
                    {item.id === currentRiderId
                      ? 'Current'
                      : item.isAvailable
                        ? 'Available'
                        : 'Off duty'}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

function CancelModal({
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
          <Text style={styles.modalTitle}>Cancel delivery</Text>
          <Text style={styles.meta}>Tell the customer why you&apos;re cancelling.</Text>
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
              <BrandButton label="Cancel order" onPress={onConfirm} />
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
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.brand[50],
    marginTop: 6,
  },
  secondaryBtnText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.brand[700] },
  btnDisabled: { opacity: 0.6 },
  actionBar: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: spacing.sm,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  smallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  smallBtnSuccess: { backgroundColor: '#059669' },
  smallBtnDanger: { backgroundColor: colors.error },
  smallBtnText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.white },
  modalSafe: { flex: 1, backgroundColor: colors.altBg },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  riderRow: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  riderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  riderBadgeOk: { backgroundColor: '#d1fae5' },
  riderBadgeOff: { backgroundColor: '#e2e8f0' },
  riderBadgeCurrent: { backgroundColor: colors.brand[100] },
  riderBadgeText: { fontFamily: fonts.bodySemibold, fontSize: 11, color: colors.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    gap: spacing.md,
  },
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
  errorText: { fontFamily: fonts.body, fontSize: 14, color: colors.error, textAlign: 'center', padding: spacing.lg },
});
