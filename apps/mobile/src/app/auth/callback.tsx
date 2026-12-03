import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { ErrorState } from '@/ui';

/**
 * E-posta doğrulama, şifre sıfırlama ve OAuth dönüş bağlantıları buraya gelir
 * (ankaraburada://auth/callback?code=…). Kod oturuma çevrilir.
 */
export default function AuthCallbackScreen() {
  const { code, type } = useLocalSearchParams<{ code?: string; type?: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!code) {
      router.replace('/');
      return;
    }
    supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => {
        if (error) throw error;
        router.replace(type === 'recovery' ? '/auth/reset' : '/profile');
      })
      .catch(() => setFailed(true));
  }, [code, type, router]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {failed ? (
        <ErrorState
          message={t('auth.oauthFailed')}
          onRetry={() => router.replace('/auth/sign-in')}
        />
      ) : (
        <ActivityIndicator color={colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[6] },
});
