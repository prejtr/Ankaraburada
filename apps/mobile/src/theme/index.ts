import { useColorScheme } from 'react-native';
import { semanticColors, type ColorScheme } from '@ab/design-tokens';

export * from '@ab/design-tokens';

export function useAppTheme() {
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: semanticColors[scheme] };
}
