import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { palette, spacing } from '@/theme';
import { LogoMark, SearchField, Skyline, Text } from '@/ui';
import type { MessageKey } from '@ab/i18n';

const TZ = 'Europe/Istanbul';

function greetingKey(now: Date): MessageKey {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: TZ }).format(now),
  );
  if (hour >= 5 && hour < 12) return 'home.morning';
  if (hour >= 12 && hour < 18) return 'home.afternoon';
  if (hour >= 18 && hour < 23) return 'home.evening';
  return 'home.night';
}

/** Ana sayfanın kırmızı üst bandı: logo, selamlama, Ankara silüeti ve arama. */
export function HomeHero({ onSearch }: { onSearch: () => void }) {
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: TZ,
  }).format(now);

  return (
    <View>
      <LinearGradient
        colors={[palette.kirmizi[500], palette.kirmizi[700]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.band,
          // Web önizlemesinde sekme çubuğu üstte yüzer
          { paddingTop: insets.top + (Platform.OS === 'web' ? spacing[16] : spacing[3]) },
        ]}
      >
        {/* iOS'ta yukarı çekince beyaz görünmesin */}
        <View style={styles.overscroll} />
        <Skyline color="rgba(255,255,255,0.13)" height={96} style={styles.skyline} />

        <View style={styles.topRow}>
          <View
            style={styles.brand}
            accessible
            accessibilityRole="header"
            accessibilityLabel="Ankara Burada"
          >
            <LogoMark size={30} inverse />
            <Text variant="title3" style={styles.white}>
              Ankara{' '}
              <Text variant="title3" style={styles.soft}>
                burada
              </Text>
            </Text>
          </View>
          <View style={styles.datePill}>
            <Text variant="caption" style={styles.white} numberOfLines={1}>
              {date}
            </Text>
          </View>
        </View>

        <View style={styles.titles}>
          <Text variant="callout" style={styles.soft}>
            {t(greetingKey(now))} 👋
          </Text>
          <Text variant="display" style={styles.white}>
            {t('home.heroTitle')}
          </Text>
        </View>
      </LinearGradient>
      <View style={styles.search}>
        <SearchField onPressAsButton={onSearch} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[12],
    gap: spacing[5],
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  overscroll: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -600,
    height: 600,
    backgroundColor: palette.kirmizi[500],
  },
  skyline: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  datePill: {
    flexShrink: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  titles: { gap: spacing[1], paddingRight: spacing[8] },
  white: { color: palette.white },
  soft: { color: 'rgba(255,255,255,0.82)' },
  search: { marginTop: -28, paddingHorizontal: spacing[4] },
});
