import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import { colors, fonts, radius } from '@/constants/brand';

type Variant = 'primary' | 'outline' | 'ghost';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
};

export function BrandButton({ label, variant = 'primary', loading, fullWidth = true, disabled, ...rest }: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        variantStyles[variant].container,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.brand[600]} />
      ) : (
        <Text style={[styles.label, variantStyles[variant].label]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  label: { fontFamily: fonts.bodySemibold, fontSize: 16 },
});

const variantStyles: Record<Variant, { container: object; label: object }> = {
  primary: {
    container: { backgroundColor: colors.brand[500] },
    label: { color: colors.white },
  },
  outline: {
    container: { borderWidth: 1, borderColor: colors.brand[500], backgroundColor: colors.white },
    label: { color: colors.brand[600] },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    label: { color: colors.brand[600] },
  },
};
