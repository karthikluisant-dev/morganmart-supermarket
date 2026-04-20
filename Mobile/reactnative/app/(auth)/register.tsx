import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Mail, Phone, User } from 'lucide-react-native';
import { AuthLayout } from '@/components/branded/auth-layout';
import { BrandButton } from '@/components/branded/button';
import { BrandInput } from '@/components/branded/input';
import { colors, fonts } from '@/constants/brand';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

export default function RegisterScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Name, email and password are required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      router.replace((next ?? '/') as never);
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? typeof e.body === 'object' && e.body && 'message' in (e.body as object)
            ? String((e.body as { message: unknown }).message)
            : `Registration failed (${e.status})`
          : 'Registration failed. Try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Just the basics. You can add more details later.">
      <BrandInput label="Full name" icon={User} placeholder="Your name" value={fullName} onChangeText={setFullName} autoComplete="name" />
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
        label="Phone (optional)"
        icon={Phone}
        placeholder="+91 9XXXXXXXXX"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={phone}
        onChangeText={setPhone}
      />
      <BrandInput
        label="Password"
        icon={Lock}
        placeholder="At least 6 characters"
        secureTextEntry
        togglePassword
        autoComplete="password-new"
        value={password}
        onChangeText={setPassword}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <BrandButton label="Create account" onPress={onSubmit} loading={submitting} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} replace>
          <Text style={styles.footerLink}>Sign in</Text>
        </Link>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.body, color: colors.error, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  footerText: { fontFamily: fonts.body, color: colors.muted, fontSize: 14 },
  footerLink: { fontFamily: fonts.bodySemibold, color: colors.brand[600], fontSize: 14 },
});
