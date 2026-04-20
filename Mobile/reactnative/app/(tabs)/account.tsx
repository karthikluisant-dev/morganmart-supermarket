import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LogIn, LogOut, Mail, Shield, UserPlus } from 'lucide-react-native';
import { AppHeader } from '@/components/branded/app-header';
import { BrandButton } from '@/components/branded/button';
import { colors, fonts, radius, spacing } from '@/constants/brand';
import { useAuth } from '@/lib/auth-context';

export default function AccountScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <View style={styles.screen}>
        <AppHeader subtitle="Your account" />
        <View style={styles.body}>
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}>
              <LogIn size={32} color={colors.brand[600]} />
            </View>
            <Text style={styles.guestTitle}>You&apos;re browsing as a guest</Text>
            <Text style={styles.guestBody}>
              Sign in to place orders and track them.
            </Text>
            <BrandButton label="Sign in" onPress={() => router.push('/login')} />
            <BrandButton
              variant="outline"
              label="Create an account"
              onPress={() => router.push('/register')}
            />
          </View>
        </View>
        <View style={styles.footer}>
          <UserPlus size={12} color={colors.muted} />
          <Text style={styles.footerText}>Morgan Smart Mart · v1.0.0</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader subtitle="Your account" />
      <View style={styles.body}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Mail size={18} color={colors.muted} />
            <Text style={styles.value}>{user.email}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Shield size={18} color={colors.muted} />
            <Text style={styles.value}>{user.roles?.join(', ') || 'Customer'}</Text>
          </View>
        </View>

        <BrandButton variant="outline" label="Sign out" onPress={logout} />
      </View>
      <View style={styles.footer}>
        <LogOut size={12} color={colors.muted} />
        <Text style={styles.footerText}>Morgan Smart Mart · v1.0.0</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.altBg },
  body: { padding: spacing.lg, gap: spacing.lg, flex: 1 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  value: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text, flex: 1 },
  divider: { height: 1, backgroundColor: colors.divider },
  guestCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  guestIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brand[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text, textAlign: 'center' },
  guestBody: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginBottom: spacing.sm },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', padding: spacing.lg },
  footerText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
});
