import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, spacing } from '@/constants/brand';

export default function OrderConfirmationScreen() {
  const router = useRouter();
  const { orderNumber, total } = useLocalSearchParams<{ orderNumber?: string; total?: string }>();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <CheckCircle2 size={56} color={colors.brand[600]} />
        </View>
        <Text style={styles.title}>Order placed!</Text>
        <Text style={styles.subtitle}>
          Your order has been received. We&apos;ll let you know when it ships.
        </Text>
        <View style={styles.detailsCard}>
          <Text style={styles.detailLabel}>Order number</Text>
          <Text style={styles.detailValue}>{orderNumber ?? '—'}</Text>
          {total ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.detailLabel}>Total</Text>
              <Text style={styles.detailValue}>₹{total}</Text>
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.footer}>
        <BrandButton label="Continue shopping" onPress={() => router.replace('/')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.altBg },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  iconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.brand[50], alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.displayBlack, fontSize: 26, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', maxWidth: 280 },
  detailsCard: { width: '100%', backgroundColor: colors.white, borderRadius: 16, padding: spacing.lg, gap: 4 },
  detailLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  detailValue: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.sm },
  footer: { padding: spacing.lg },
});
