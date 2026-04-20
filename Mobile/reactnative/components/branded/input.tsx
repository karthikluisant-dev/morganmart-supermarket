import { useState, type ComponentType } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Eye, EyeOff, type LucideProps } from 'lucide-react-native';
import { colors, fonts, radius } from '@/constants/brand';

type Props = TextInputProps & {
  label?: string;
  icon?: ComponentType<LucideProps>;
  error?: string | null;
  togglePassword?: boolean;
};

export function BrandInput({ label, icon: Icon, error, togglePassword, secureTextEntry, style, ...rest }: Props) {
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const isSecure = togglePassword ? hidden : secureTextEntry;

  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, !!error && styles.boxError]}>
        {Icon ? <Icon size={18} color={colors.muted} style={styles.iconLeft} /> : null}
        <TextInput
          {...rest}
          secureTextEntry={isSecure}
          placeholderTextColor={colors.muted}
          style={[styles.input, !!Icon && styles.inputWithIcon, style]}
        />
        {togglePassword ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={8} style={styles.iconRight}>
            {hidden ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: 13,
    color: colors.text,
  },
  box: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  boxError: { borderColor: colors.error },
  iconLeft: { marginRight: 8 },
  iconRight: { paddingLeft: 8 },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 12,
  },
  inputWithIcon: {},
  errorText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.error,
  },
});
