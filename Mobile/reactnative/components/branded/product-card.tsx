import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { colors, fonts, radius } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/lib/cart-store';
import type { Product } from '@/lib/products';

type Props = {
  product: Product;
};

export function ProductCard({ product }: Props) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const discounted = product.mrp > product.sellingPrice;

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/product/${product.id}`)}
    >
      <View style={styles.imageWrap}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imageFallback]}>
            <Text style={styles.fallbackText}>{product.name.slice(0, 1)}</Text>
          </View>
        )}
        {discounted ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>SALE</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        {product.brandName ? <Text style={styles.brand}>{product.brandName}</Text> : null}
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.unit}>{product.unit}</Text>
        <View style={styles.priceRow}>
          <View style={styles.priceCol}>
            <Text style={styles.price}>{formatCurrency(product.sellingPrice)}</Text>
            {discounted ? <Text style={styles.mrp}>{formatCurrency(product.mrp)}</Text> : null}
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={(e) => {
              e.stopPropagation();
              add(product);
            }}
            hitSlop={8}
          >
            <Plus size={18} color={colors.brand[600]} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.divider,
    overflow: 'hidden',
  },
  imageWrap: { aspectRatio: 1, backgroundColor: colors.altBg },
  image: { width: '100%', height: '100%' },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackText: { fontFamily: fonts.displayBold, fontSize: 36, color: colors.brand[500] },
  tag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  tagText: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.white, letterSpacing: 0.5 },
  body: { padding: 10, gap: 4 },
  brand: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  name: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.text, lineHeight: 17, minHeight: 34 },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  priceCol: { flex: 1 },
  price: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.brand[600] },
  mrp: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textDecorationLine: 'line-through' },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
