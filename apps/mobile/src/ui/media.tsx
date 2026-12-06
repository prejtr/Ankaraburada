import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { palette, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { Skyline } from './skyline';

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
            scrim
              ? [palette.kirmizi[400], palette.kirmizi[700]]
              : scheme === 'dark'
                ? [palette.gri[700], palette.gri[800]]
                : [palette.kirmizi[50], palette.kirmizi[200]]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          <Skyline
            color={
              scrim
                ? 'rgba(255,255,255,0.16)'
                : scheme === 'dark'
                  ? 'rgba(255,255,255,0.07)'
                  : 'rgba(227,10,23,0.12)'
            }
            height={scrim ? 120 : 56}
            style={styles.skyline}
          />
          <View
            style={[
              styles.iconBadge,
              scrim ? styles.iconBadgeScrim : null,
              {
                backgroundColor: scrim
                  ? 'rgba(255,255,255,0.18)'
                  : scheme === 'dark'
                    ? 'rgba(255,255,255,0.08)'
                    : palette.white,
              },
            ]}
          >
            <Icon
              name={fallbackIcon}
              strokeWidth={1.75}
              color={
                scrim ? palette.white : scheme === 'dark' ? palette.gri[300] : palette.kirmizi[500]
              }
              size={scrim ? 34 : 24}
            />
          </View>
        </LinearGradient>
      )}
      {scrim ? (
        <LinearGradient
          colors={['rgba(20,8,10,0)', 'rgba(20,8,10,0.72)']}
          locations={[0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', backgroundColor: palette.gri[100] },
  center: { alignItems: 'center', justifyContent: 'center' },
  skyline: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  // Öne çıkan kartta ikon üstte kalır; alt kısım metne ayrılır
  iconBadgeScrim: { width: 72, height: 72, borderRadius: 36, marginBottom: 96 },
});
