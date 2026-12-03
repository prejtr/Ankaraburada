import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useI18n } from '@/i18n';
import { radius as r, spacing, useAppTheme } from '@/theme';

export function Skeleton({
  width = '100%',
  height = 16,
  radius = r.sm,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.55);
  useEffect(() => {
    if (!reduced) opacity.set(withRepeat(withTiming(1, { duration: 800 }), -1, true));
  }, [opacity, reduced]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius, backgroundColor: colors.border },
        animated,
        style,
      ]}
    />
  );
}

/** Kutucuk kart yüklenirken */
export function PlaceCardSkeleton() {
  const { t } = useI18n();
  return (
    <View style={{ width: 220, gap: spacing[2] }} accessibilityLabel={t('common.loading')}>
      <Skeleton height={150} radius={r.lg} />
      <Skeleton width="70%" height={16} />
      <Skeleton width="45%" height={12} />
    </View>
  );
}
