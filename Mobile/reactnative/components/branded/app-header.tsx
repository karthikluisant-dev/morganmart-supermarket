import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Logo } from './logo';
import { colors, fonts } from '@/constants/brand';

type Props = {
  title?: string;
  subtitle?: string;
};

export function AppHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarText}>Fresh · Daily · Delivered</Text>
      </View>
      <SafeAreaView edges={['top']} style={styles.safeWrap}>
        <View style={styles.row}>
          <Logo size={36} />
          <View style={styles.titleCol}>
            <Text style={styles.brand}>{title ?? 'Morgan Smart Mart'}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider },
  topBar: { backgroundColor: colors.brand[600], paddingVertical: 4, alignItems: 'center' },
  topBarText: { fontFamily: fonts.bodyMedium, color: colors.white, fontSize: 11, letterSpacing: 0.5 },
  safeWrap: { backgroundColor: colors.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  titleCol: { flex: 1 },
  brand: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
