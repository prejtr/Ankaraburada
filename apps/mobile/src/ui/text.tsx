import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { typography, useAppTheme, type SemanticColorName, type TypographyVariant } from '@/theme';

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  tone?: Extract<
    SemanticColorName,
    'text' | 'textMuted' | 'textInverse' | 'primary' | 'danger' | 'success' | 'onPrimary'
  >;
  align?: 'left' | 'center' | 'right';
}

export function Text({ variant = 'body', tone = 'text', align, style, ...rest }: TextProps) {
  const { colors } = useAppTheme();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[typography[variant], { color: colors[tone], textAlign: align }, style]}
    />
  );
}
