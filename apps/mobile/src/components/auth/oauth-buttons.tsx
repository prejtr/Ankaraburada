import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { enabledOAuthProviders, signInWithProvider, type OAuthProvider } from '@/auth/actions';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Button, Text } from '@/ui';

/** Yalnızca yapılandırılmış sağlayıcılar gösterilir (EXPO_PUBLIC_AUTH_PROVIDERS). */
export function OAuthButtons({
  onDone,
  onError,
}: {
  onDone: () => void;
  onError: (e: unknown) => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  if (enabledOAuthProviders.length === 0) return null;

  const run = async (p: OAuthProvider) => {
    setBusy(p);
    try {
      if (await signInWithProvider(p)) onDone();
    } catch (e) {
      onError(e);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.root}>
      <Text variant="caption" tone="textMuted" align="center">
        {t('auth.orContinueWith')}
      </Text>
      {enabledOAuthProviders.includes('apple') ? (
        <Button
          label={t('auth.continueWithApple')}
          variant="secondary"
          fullWidth
          loading={busy === 'apple'}
          onPress={() => void run('apple')}
        />
      ) : null}
      {enabledOAuthProviders.includes('google') ? (
        <Button
          label={t('auth.continueWithGoogle')}
          variant="secondary"
          fullWidth
          loading={busy === 'google'}
          onPress={() => void run('google')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ root: { gap: spacing[3], marginTop: spacing[2] } });
