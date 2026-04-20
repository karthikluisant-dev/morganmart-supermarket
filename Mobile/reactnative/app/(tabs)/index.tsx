import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Search } from 'lucide-react-native';
import { AppHeader } from '@/components/branded/app-header';
import { BrandInput } from '@/components/branded/input';
import { ProductCard } from '@/components/branded/product-card';
import { colors, fonts, spacing } from '@/constants/brand';
import { listProducts, type Product } from '@/lib/products';

export default function ShopScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (term: string) => {
    try {
      setError(null);
      const data = await listProducts({ search: term || undefined, pageSize: 50 });
      setProducts(Array.isArray(data) ? data : []);
    } catch {
      setError('Could not load products. Check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => load(search), 250);
    return () => clearTimeout(handle);
  }, [search, load]);

  return (
    <View style={styles.screen}>
      <AppHeader subtitle="Shop fresh groceries" />
      <View style={styles.searchWrap}>
        <BrandInput
          icon={Search}
          placeholder="Search for milk, bread, fruits..."
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No products found.</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => String(p.id)}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <ProductCard product={item} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(search);
              }}
              tintColor={colors.brand[500]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.altBg },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  list: { padding: spacing.md, gap: spacing.md },
  row: { gap: spacing.md, marginBottom: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  errorText: { fontFamily: fonts.body, color: colors.error, textAlign: 'center' },
  emptyText: { fontFamily: fonts.body, color: colors.muted },
});
