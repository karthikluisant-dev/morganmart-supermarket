import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { AppHeader } from '@/components/branded/app-header';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useCart, type CartLine } from '@/lib/cart-store';

export default function CartScreen() {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const subtotal = useCart((s) => s.subtotal());
  const totalQty = useCart((s) => s.totalQty());

  return (
    <View style={styles.screen}>
      <AppHeader subtitle={`${totalQty} item${totalQty === 1 ? '' : 's'}`} />
      {lines.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyBody}>Add some fresh groceries from the Shop tab.</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(l) => String(l.productId)}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => <LineRow line={item} />}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
            </View>
            <BrandButton
              label={`Checkout · ${formatCurrency(subtotal)}`}
              onPress={() => router.push('/checkout')}
            />
          </View>
        </>
      )}
    </View>
  );
}

function LineRow({ line }: { line: CartLine }) {
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  return (
    <View style={styles.row}>
      {line.imageUrl ? (
        <Image source={{ uri: line.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imageFallback]}>
          <Text style={styles.fallbackText}>{line.name.slice(0, 1)}</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{line.name}</Text>
        <Text style={styles.unit}>{line.unit}</Text>
        <Text style={styles.price}>{formatCurrency(line.unitPrice)}</Text>
      </View>
      <View style={styles.qtyCol}>
        <View style={styles.qtyBox}>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => setQuantity(line.productId, line.quantity - 1)}
            hitSlop={6}
          >
            <Minus size={14} color={colors.brand[600]} />
          </Pressable>
          <Text style={styles.qtyText}>{line.quantity}</Text>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => setQuantity(line.productId, line.quantity + 1)}
            hitSlop={6}
          >
            <Plus size={14} color={colors.brand[600]} />
          </Pressable>
        </View>
        <Pressable onPress={() => remove(line.productId)} hitSlop={8} style={styles.removeBtn}>
          <Trash2 size={14} color={colors.error} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.altBg },
  list: { padding: spacing.lg },
  separator: { height: spacing.md },
  row: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, alignItems: 'center' },
  image: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.altBg },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackText: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.brand[500] },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  price: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.brand[600], marginTop: 2 },
  qtyCol: { alignItems: 'center', gap: 8 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.divider, borderRadius: radius.pill },
  qtyBtn: { padding: 8 },
  qtyText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.text, minWidth: 18, textAlign: 'center' },
  removeBtn: { padding: 4 },
  footer: { backgroundColor: colors.white, padding: spacing.lg, gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.divider },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  totalValue: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: 6 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center' },
});
