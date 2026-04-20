import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { AuthLayout } from '@/components/branded/auth-layout';
import { BrandButton } from '@/components/branded/button';
import { BrandInput } from '@/components/branded/input';
import { colors, fonts } from '@/constants/brand';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

export default function LoginScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (!email || !password) {
      setError('Enter your email and password');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace((next ?? '/') as never);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? 'Wrong email or password' : 'Sign-in failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue shopping with SmartMart.">
      <BrandInput
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <BrandInput
        label="Password"
        icon={Lock}
        placeholder="Your password"
        secureTextEntry
        togglePassword
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
      />
      <Pressable style={styles.forgot}>
        <Text style={styles.forgotText}>Forgot password?</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <BrandButton label="Sign in" onPress={onSubmit} loading={submitting} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>New here? </Text>
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} replace>
          <Text style={styles.footerLink}>Create an account</Text>
        </Link>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end' },
  forgotText: { fontFamily: fonts.bodySemibold, color: colors.brand[600], fontSize: 13 },
  error: { fontFamily: fonts.body, color: colors.error, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  footerText: { fontFamily: fonts.body, color: colors.muted, fontSize: 14 },
  footerLink: { fontFamily: fonts.bodySemibold, color: colors.brand[600], fontSize: 14 },
});
