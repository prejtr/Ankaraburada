import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing, useAppTheme } from '@/theme';
import { Text, TopBar } from '@/ui';

/** Form ekranları: üst çubuk, başlık, klavyeye göre kayan içerik */
export function FormScreen({
  title,
  subtitle,
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.flex, { backgroundColor: colors.background }]}
    >
      <TopBar onBack={onBack} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.head}>
            <Text variant="title1" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="body" tone="textMuted">
                {subtitle}
              </Text>
            ) : null}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Form içi bilgi/hata kutusu */
export function FormNotice({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info';
  children: string;
}) {
  const { colors } = useAppTheme();
  const color =
    tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.textMuted;
  return (
    <View
      style={[styles.notice, { borderColor: color, backgroundColor: colors.surface }]}
      accessibilityLiveRegion="polite"
      role={tone === 'error' ? 'alert' : undefined}
    >
      <Text variant="callout" style={{ color }}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing[5], gap: spacing[4], paddingBottom: spacing[10] },
  head: { gap: spacing[2], marginBottom: spacing[2] },
  notice: { borderWidth: 1, borderRadius: 12, padding: spacing[3] },
});
