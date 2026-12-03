import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { EmptyState, TopBar } from '@/ui';

/** Etkinlik detayı Aşama 5'te yapılacak; şimdilik açıkça "yapım aşamasında" gösterilir. */
export default function EventDetailScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.center}>
        <EmptyState
          icon="sparkles"
          title={t('dev.comingSoonTitle')}
          message={t('dev.comingSoonPhase', { phase: 5 })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', paddingBottom: spacing[16] },
});
