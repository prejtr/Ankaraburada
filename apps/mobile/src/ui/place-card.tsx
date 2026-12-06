import { formatDistance, formatRating } from '@ab/utils';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { elevation, palette, radius, spacing, useAppTheme } from '@/theme';
import { Badge } from './badge';
import { Icon } from './icon';
import { PlaceMedia } from './media';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface PlaceCardData {
  id: string;
  name: string;
  /** "Müze · Altındağ" */
  subtitle?: string;
  imageUri?: string | null;
  blurhash?: string | null;
  categoryIcon?: string;
  ratingAvg?: number;
  ratingCount?: number;
  distanceM?: number | null;
  isFree?: boolean;
  /** null = saat bilgisi yok */
  isOpen?: boolean | null;
  isDemo?: boolean;
  isSponsored?: boolean;
}

export interface PlaceCardProps {
  place: PlaceCardData;
  variant?: 'feature' | 'tile' | 'row';
  onPress?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

export function PlaceCard({
  place,
  variant = 'tile',
  onPress,
  isFavorite,
  onToggleFavorite,
}: PlaceCardProps) {
  const { colors } = useAppTheme();
  const { t, locale } = useI18n();
  const rating = formatRating(place.ratingAvg ?? 0, place.ratingCount ?? 0, locale);
  const distance = place.distanceM != null ? formatDistance(place.distanceM, locale) : '';

  const badges = (onImage: boolean) => (
    <View style={styles.badges}>
      {place.isSponsored ? (
        <Badge label={t('common.sponsored')} tone="sponsored" onImage={onImage} />
      ) : null}
      {place.isDemo ? (
        <Badge label={t('common.demoContent')} tone="demo" onImage={onImage} />
      ) : null}
      {place.isFree ? <Badge label={t('common.free')} tone="free" onImage={onImage} /> : null}
    </View>
  );

  const meta = (inverse: boolean) => {
    const parts: React.ReactNode[] = [];
    if (rating) {
      parts.push(
        <View key="r" style={styles.metaItem}>
          <Icon name="star" size={13} color={palette.bozkir[400]} fill={palette.bozkir[400]} />
          <Text
            variant="caption"
            tone={inverse ? 'textInverse' : 'text'}
            style={inverse && { color: palette.white }}
          >
            {rating}{' '}
            <Text
              variant="caption"
              style={{ color: inverse ? 'rgba(255,255,255,0.75)' : colors.textMuted }}
            >
              ({place.ratingCount})
            </Text>
          </Text>
        </View>,
      );
    }
    if (place.isOpen != null) {
      parts.push(
        <Text
          key="o"
          variant="caption"
          style={{ color: inverse ? palette.white : place.isOpen ? colors.success : colors.danger }}
        >
          {place.isOpen ? t('common.openNow') : t('common.closed')}
        </Text>,
      );
    }
    if (distance) {
      parts.push(
        <Text
          key="d"
          variant="caption"
          style={{ color: inverse ? 'rgba(255,255,255,0.85)' : colors.textMuted }}
        >
          {distance}
        </Text>,
      );
    }
    return <View style={styles.meta}>{parts}</View>;
  };

  const favorite = onToggleFavorite ? (
    <PressableScale
      onPress={onToggleFavorite}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={isFavorite ? t('favorites.remove') : t('favorites.add')}
      accessibilityState={{ selected: !!isFavorite }}
      style={styles.fav}
    >
      <Icon
        name="heart"
        size={18}
        color={isFavorite ? palette.kirmizi[400] : palette.white}
        fill={isFavorite ? palette.kirmizi[400] : 'none'}
      />
    </PressableScale>
  ) : null;

  const a11y = [place.name, place.subtitle, rating && `${rating} ★`, distance]
    .filter(Boolean)
    .join(', ');

  if (variant === 'feature') {
    return (
      <View>
        <PressableScale
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={a11y}
          style={[styles.feature, elevation.card]}
        >
          <PlaceMedia
            uri={place.imageUri}
            blurhash={place.blurhash}
            fallbackIcon={place.categoryIcon}
            scrim
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.featureTop}>{badges(true)}</View>
          <View style={styles.featureBottom}>
            <Text variant="title1" numberOfLines={2} style={{ color: palette.white }}>
              {place.name}
            </Text>
            {place.subtitle ? (
              <Text variant="callout" numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)' }}>
                {place.subtitle}
              </Text>
            ) : null}
            {meta(true)}
          </View>
        </PressableScale>
        {favorite ? <View style={styles.favSlot}>{favorite}</View> : null}
      </View>
    );
  }

  if (variant === 'row') {
    const rowFavorite = onToggleFavorite ? (
      <PressableScale
        onPress={onToggleFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={isFavorite ? t('favorites.remove') : t('favorites.add')}
        accessibilityState={{ selected: !!isFavorite }}
        style={styles.rowFav}
      >
        <Icon
          name="heart"
          size={20}
          color={isFavorite ? palette.kirmizi[400] : colors.textMuted}
          fill={isFavorite ? palette.kirmizi[400] : 'none'}
        />
      </PressableScale>
    ) : null;
    return (
      <View>
        <PressableScale
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={a11y}
          scaleTo={0.985}
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <PlaceMedia
            uri={place.imageUri}
            blurhash={place.blurhash}
            fallbackIcon={place.categoryIcon}
            style={styles.rowMedia}
          />
          <View style={styles.rowBody}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {place.name}
            </Text>
            {place.subtitle ? (
              <Text variant="caption" tone="textMuted" numberOfLines={1}>
                {place.subtitle}
              </Text>
            ) : null}
            {meta(false)}
            {badges(false)}
          </View>
        </PressableScale>
        {rowFavorite}
      </View>
    );
  }

  return (
    <View style={styles.tile}>
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        style={styles.tileInner}
      >
        <View style={[styles.tileMediaWrap, elevation.card]}>
          <PlaceMedia
            uri={place.imageUri}
            blurhash={place.blurhash}
            fallbackIcon={place.categoryIcon}
            style={styles.tileMedia}
          />
          <View style={styles.tileOverlay}>{badges(true)}</View>
        </View>
        <View style={styles.tileBody}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {place.name}
          </Text>
          {place.subtitle ? (
            <Text variant="caption" tone="textMuted" numberOfLines={1}>
              {place.subtitle}
            </Text>
          ) : null}
          {meta(false)}
        </View>
      </PressableScale>
      {favorite ? <View style={styles.tileFavSlot}>{favorite}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1], flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  fav: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,19,38,0.45)',
  },

  feature: {
    height: 360,
    borderRadius: radius.xl,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  featureTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing[4],
    paddingRight: 64,
  },
  favSlot: { position: 'absolute', top: spacing[4], right: spacing[4] },
  featureBottom: { padding: spacing[5], gap: spacing[1] },

  tile: { width: 220 },
  tileInner: { gap: spacing[2] },
  tileFavSlot: { position: 'absolute', top: spacing[2], right: spacing[2] },
  tileMediaWrap: { borderRadius: radius.lg },
  tileMedia: { height: 150, borderRadius: radius.lg },
  tileOverlay: {
    position: 'absolute',
    top: spacing[2],
    left: spacing[2],
    right: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tileBody: { gap: 2, paddingHorizontal: 2 },

  row: {
    flexDirection: 'row',
    gap: spacing[3],
    padding: spacing[2],
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  rowMedia: { width: 88, height: 88, borderRadius: radius.md },
  rowBody: { flex: 1, gap: 3, justifyContent: 'center', paddingRight: 36 },
  rowFav: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
