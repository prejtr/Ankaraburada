import { getLegalDoc, isLegalDocKey, OPERATOR } from '@ab/legal';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { EmptyState, Text, TopBar } from '@/ui';

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const content = isLegalDocKey(doc) ? getLegalDoc(doc, locale) : null;

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={content?.title}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      {content ? (
        <ScrollView contentContainerStyle={styles.content}>
          {OPERATOR.isDraft ? (
            <View
              style={[
                styles.banner,
                { borderColor: colors.warning, backgroundColor: colors.surface },
              ]}
            >
              <Text variant="callout" style={{ color: colors.warning }}>
                {t('legal.draftBanner')}
              </Text>
            </View>
          ) : null}
          {content.sections.map((s) => (
            <View key={s.heading} style={styles.section}>
              <Text variant="title3">{s.heading}</Text>
              <Text variant="body">{s.body}</Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <EmptyState icon="file-text" title={t('errors.notFound')} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing[5], gap: spacing[5], paddingBottom: spacing[10] },
  banner: { borderWidth: 1, borderRadius: radius.md, padding: spacing[3] },
  section: { gap: spacing[2] },
});
