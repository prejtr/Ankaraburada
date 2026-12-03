import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { palette, spacing } from '@/theme';
import { Icon } from '@/ui';

export function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { t } = useI18n();
  return (
    <View style={styles.row} accessibilityRole="adjustable" accessibilityLabel={t('review.rating')}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={t('review.ratingLabel', { count: n })}
          accessibilityState={{ selected: n <= value }}
          testID={`star-${n}`}
          style={styles.star}
        >
          <Icon
            name="star"
            size={36}
            color={palette.bozkir[400]}
            fill={n <= value ? palette.bozkir[400] : 'none'}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[2] },
  star: { padding: spacing[1] },
});
