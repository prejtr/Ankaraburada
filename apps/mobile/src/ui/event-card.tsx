import { formatPrice } from '@ab/utils';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Badge } from './badge';
import { PlaceMedia } from './media';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface EventCardData {
  id: string;
  title: string;
  startsAt: string;
  venueName?: string | null;
  imageUri?: string | null;
  isFree: boolean;
  priceFrom?: number | null;
  isDemo: boolean;
}

const TZ = 'Europe/Istanbul';

export function EventCard({
  event,
  onPress,
  fullWidth,
}: {
  event: EventCardData;
  onPress?: () => void;
  fullWidth?: boolean;
}) {
  const { colors } = useAppTheme();
  const { t, locale } = useI18n();
  const tag = locale === 'tr' ? 'tr-TR' : 'en-US';
  const start = new Date(event.startsAt);
  const day = new Intl.DateTimeFormat(tag, { day: 'numeric', timeZone: TZ }).format(start);
  const month = new Intl.DateTimeFormat(tag, { month: 'short', timeZone: TZ }).format(start);
  const when = new Intl.DateTimeFormat(tag, {
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TZ,
  }).format(start);
  const price = event.isFree
    ? t('events.free')
    : event.priceFrom != null
      ? t('events.fromPrice', { price: formatPrice(event.priceFrom, locale) })
      : null;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[event.title, `${day} ${month}`, when, event.venueName, price]
        .filter(Boolean)
        .join(', ')}
      style={[styles.root, fullWidth && styles.full]}
    >
      <View>
        <PlaceMedia
          uri={event.imageUri}
          fallbackIcon="calendar-days"
          style={[styles.media, fullWidth && styles.mediaFull]}
        />
        <View style={[styles.date, { backgroundColor: colors.surface }]}>
          <Text variant="title3" style={styles.center}>
            {day}
          </Text>
          <Text variant="label" tone="primary" style={styles.center}>
            {month.toLocaleUpperCase(tag)}
          </Text>
        </View>
        {event.isDemo ? (
          <View style={styles.badge}>
            <Badge label={t('common.demoContent')} tone="demo" onImage />
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {event.title}
        </Text>
        <Text variant="caption" tone="textMuted" numberOfLines={1}>
          {[when, event.venueName].filter(Boolean).join(' · ')}
        </Text>
        {price ? (
          <Text variant="caption" tone={event.isFree ? 'success' : 'text'}>
            {price}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { width: 240, gap: spacing[2] },
  full: { width: '100%' },
  media: { height: 130, borderRadius: radius.lg },
  mediaFull: { height: 170 },
  date: {
    position: 'absolute',
    left: spacing[2],
    bottom: spacing[2],
    minWidth: 48,
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
    borderRadius: radius.md,
  },
  center: { textAlign: 'center' },
  badge: { position: 'absolute', top: spacing[2], left: spacing[2] },
  body: { gap: 2, paddingHorizontal: 2 },
});
