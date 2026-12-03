import { StyleSheet } from 'react-native';
import { radius, spacing, useAppTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  icon?: IconName;
  onPress?: () => void;
}

/** Filtre çipi (ilçe, ücretsiz, şu an açık...) */
export function Chip({ label, selected, icon, onPress }: ChipProps) {
  const { colors } = useAppTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text variant="callout" style={{ color: fg }}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1] + 2,
    minHeight: 36,
    paddingHorizontal: spacing[3] + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
