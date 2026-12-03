import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { palette, useAppTheme } from '@/theme';
import { Icon } from './icon';

export interface PlaceMediaProps {
  uri?: string | null;
  blurhash?: string | null;
  /** Fotoğraf yoksa gösterilecek kategori ikonu */
  fallbackIcon?: string;
  /** Alt kısma metin okunabilirliği için koyu geçiş */
  scrim?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Mekan görseli. Fotoğraf yoksa stok fotoğraf yerine markalı bir desen + kategori
 * ikonu gösterilir (gerçek olmayan görsel kullanmamak için).
 */
export function PlaceMedia({
  uri,
  blurhash,
  fallbackIcon = 'map-pin',
  scrim,
  style,
  accessibilityLabel,
}: PlaceMediaProps) {
  const { scheme } = useAppTheme();
  return (
    <View
      style={[styles.root, style]}
      accessibilityLabel={accessibilityLabel}
      accessible={!!accessibilityLabel}
    >
      {uri ? (
        <Image
          source={{ uri }}
          placeholder={blurhash ? { blurhash } : undefined}
          contentFit="cover"
          transition={250}
          cachePolicy="memory-disk"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <LinearGradient
          colors={
            scrim || scheme === 'dark'
              ? [palette.gece[500], palette.gece[800]]
              : [palette.andezit[100], palette.travertin[200]]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          <Icon
            name={fallbackIcon}
            strokeWidth={1.5}
            color={scrim || scheme === 'dark' ? palette.gece[300] : palette.andezit[300]}
            size={scrim ? 56 : 36}
          />
        </LinearGradient>
      )}
      {scrim ? (
        <LinearGradient
          colors={['rgba(11,19,38,0)', 'rgba(11,19,38,0.72)']}
          locations={[0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', backgroundColor: palette.travertin[200] },
  center: { alignItems: 'center', justifyContent: 'center' },
});
