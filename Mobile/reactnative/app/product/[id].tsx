import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, ShoppingCart } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { formatCurrency } from '@/lib/format';
import { getProduct, type Product } from '@/lib/products';
import { useCart } from '@/lib/cart-store';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const add = useCart((s) => s.add);
  const totalQty = useCart((s) => s.totalQty());

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const numericId = Number(id);
        if (Number.isNaN(numericId)) throw new Error('Invalid product id');
        const data = await getProduct(numericId);
        setProduct(data);
      } catch {
        setError('Could not load this product.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => router.push('/cart')} hitSlop={10} style={styles.iconBtn}>
          <ShoppingCart size={20} color={colors.text} />
          {totalQty > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalQty > 99 ? '99+' : totalQty}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : error || !product ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Product not found.'}</Text>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.imageWrap}>
              {product.imageUrl ? (
                <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" />
              ) : (
                <View style={[styles.image, styles.imageFallback]}>
                  <Text style={styles.fallbackText}>{product.name.slice(0, 1)}</Text>
                </View>
              )}
            </View>
            <View style={styles.body}>
              {product.brandName ? <Text style={styles.brand}>{product.brandName}</Text> : null}
              <Text style={styles.name}>{product.name}</Text>
              <Text style={styles.unit}>{product.unit}</Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatCurrency(product.sellingPrice)}</Text>
                {product.mrp > product.sellingPrice ? (
                  <Text style={styles.mrp}>{formatCurrency(product.mrp)}</Text>
                ) : null}
              </View>
              {product.description ? (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Description</Text>
                  <Text style={styles.description}>{product.description}</Text>
                </View>
              ) : null}
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <BrandButton
              label="Add to cart"
              onPress={() => {
                add(product);
                router.back();
              }}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  iconBtn: { padding: 6 },
  badge: { position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.brand[500], paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.white, fontFamily: fonts.bodyBold, fontSize: 9 },
  scroll: { paddingBottom: spacing.xl },
  imageWrap: { aspectRatio: 1, backgroundColor: colors.altBg },
  image: { width: '100%', height: '100%' },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackText: { fontFamily: fonts.displayBold, fontSize: 80, color: colors.brand[500] },
  body: { padding: spacing.lg, gap: spacing.sm },
  brand: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted, textTransform: 'uppercase' },
  name: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: spacing.sm },
  price: { fontFamily: fonts.displayBlack, fontSize: 26, color: colors.brand[600] },
  mrp: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textDecorationLine: 'line-through' },
  section: { marginTop: spacing.lg, gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  description: { fontFamily: fonts.body, fontSize: 14, color: colors.text, lineHeight: 20 },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.divider, backgroundColor: colors.white },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  errorText: { fontFamily: fonts.body, color: colors.error, textAlign: 'center' },
});
