import { ScrollView, StyleSheet } from 'react-native';
import type { Category } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Chip } from '@/ui';

/** Harita ve listelerde tek kategori seçimi */
export function CategoryFilterRow({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}) {
  const { t } = useI18n();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Chip label={t('map.allCategories')} selected={!value} onPress={() => onChange(undefined)} />
      {categories.map((c) => (
        <Chip
          key={c.id}
          label={c.name}
          icon={undefined}
          selected={value === c.id}
          onPress={() => onChange(value === c.id ? undefined : c.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing[4], gap: spacing[2] },
});
