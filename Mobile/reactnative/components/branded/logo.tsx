import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/constants/brand';

type Props = {
  size?: number;
  showWordmark?: boolean;
};

export function Logo({ size = 48, showWordmark = false }: Props) {
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Text style={[styles.letter, { fontSize: size * 0.5, lineHeight: size }]}>M</Text>
      </View>
      {showWordmark ? (
        <View style={styles.wordmark}>
          <Text style={styles.brandName}>Morgan Smart Mart</Text>
          <Text style={styles.tagline}>Fresh · Daily · Delivered</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: {
    backgroundColor: colors.brand[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: colors.white,
    fontFamily: fonts.displayBlack,
    textAlign: 'center',
  },
  wordmark: { gap: 2 },
  brandName: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    color: colors.text,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
});
