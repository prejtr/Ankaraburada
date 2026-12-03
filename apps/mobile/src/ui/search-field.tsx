import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useI18n } from '@/i18n';
import { elevation, minTouchTarget, radius, spacing, typography, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { Text } from './text';

export interface SearchFieldProps {
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  /** Verilirse alan düzenlenemez; dokununca arama ekranını açar (ana sayfa). */
  onPressAsButton?: () => void;
  onPressFilter?: () => void;
  autoFocus?: boolean;
}

export function SearchField({
  value,
  onChangeText,
  onSubmit,
  onPressAsButton,
  onPressFilter,
  autoFocus,
}: SearchFieldProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const placeholder = t('common.searchPlaceholder');

  return (
    <View
      style={[
        styles.root,
        elevation.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Icon name="search" size={20} tone="textMuted" />
      {onPressAsButton ? (
        <Pressable
          style={styles.flex}
          onPress={onPressAsButton}
          accessibilityRole="search"
          accessibilityLabel={placeholder}
        >
          <Text tone="textMuted" numberOfLines={1}>
            {placeholder}
          </Text>
        </Pressable>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          autoCorrect={false}
          autoFocus={autoFocus}
          accessibilityRole="search"
          style={[styles.flex, styles.input, typography.body, { color: colors.text }]}
        />
      )}
      {onPressFilter ? (
        <Pressable
          onPress={onPressFilter}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.filter')}
          style={[styles.filter, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="sliders-horizontal" size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: minTouchTarget + 8,
    paddingLeft: spacing[4],
    paddingRight: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  flex: { flex: 1, justifyContent: 'center', minHeight: minTouchTarget },
  // Web: tarayıcının odak çerçevesi yerine kapsayıcı çerçeve kullanılır
  input: Platform.select({ web: { outlineWidth: 0, outlineStyle: 'none' } as object, default: {} }),

  filter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
