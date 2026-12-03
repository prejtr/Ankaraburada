import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { palette, useAppTheme } from '@/theme';
import { Text } from './text';

// Kaynak: packages/brand/marks.mjs (tek doğruluk kaynağı)
const PIN = 'M32 6C20.95 6 12 14.95 12 26c0 14.5 20 32 20 32s20-17.5 20-32C52 14.95 43.05 6 32 6z';
const CASTLE = 'M22 34V18h4.5v3.5h3V18h5v3.5h3V18h4.5v16z';
const DOOR = 'M29 34v-4a3 3 0 0 1 6 0v4z';

export function LogoMark({ size = 32, inverse = false }: { size?: number; inverse?: boolean }) {
  const pin = inverse ? palette.travertin[100] : palette.andezit[500];
  const castle = inverse ? palette.andezit[500] : palette.travertin[100];
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d={PIN} fill={pin} />
        <Path d={CASTLE} fill={castle} />
        <Path d={DOOR} fill={pin} />
      </Svg>
    </View>
  );
}

/** İşaret + "Ankara Burada" yazısı */
export function Logo({ size = 28 }: { size?: number }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Ankara Burada"
    >
      <LogoMark size={size} />
      <Text variant="title3" style={{ fontSize: size * 0.72, lineHeight: size }}>
        <Text
          variant="title1"
          style={{ fontSize: size * 0.78, lineHeight: size, color: colors.text }}
        >
          Ankara
        </Text>
        <Text
          variant="title3"
          style={{ fontSize: size * 0.72, lineHeight: size, color: colors.primary }}
        >
          {' '}
          burada
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 6 } });
