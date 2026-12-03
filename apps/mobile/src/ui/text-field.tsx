import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useI18n } from '@/i18n';
import { minTouchTarget, radius, spacing, typography, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { Text } from './text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  error?: string | null;
  secure?: boolean;
}

/** Etiketli metin alanı; hata mesajı ekran okuyucuya da bildirilir. */
export function TextField({ label, hint, error, secure, multiline, ...rest }: TextFieldProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.root}>
      <Text variant="callout">{label}</Text>
      <View
        style={[
          styles.box,
          multiline && styles.multiline,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
          },
        ]}
      >
        <TextInput
          {...rest}
          multiline={multiline}
          accessibilityLabel={label}
          accessibilityHint={hint}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            typography.body,
            { color: colors.text },
            multiline && styles.inputMultiline,
            Platform.select({
              web: { outlineWidth: 0, outlineStyle: 'none' } as object,
              default: {},
            }),
          ]}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
            hitSlop={8}
            style={styles.eye}
          >
            <Icon name={hidden ? 'eye' : 'eye-off'} size={20} tone="textMuted" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite" role="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing[1] },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: minTouchTarget + 6,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing[3],
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing[2] },
  input: { flex: 1, minHeight: minTouchTarget },
  inputMultiline: { minHeight: 120, textAlignVertical: 'top' },
  eye: { padding: spacing[1] },
});
