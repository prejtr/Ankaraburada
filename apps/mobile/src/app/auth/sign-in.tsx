import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { emailSchemaRegex, signInWithEmail } from '@/auth/actions';
import { authErrorKey } from '@/auth/errors';
import { safeNext } from '@/auth/navigation';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Button, Text, TextField } from '@/ui';

export default function SignInScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const done = () => {
    const target = safeNext(next);
    if (target) router.replace(target);
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const submit = async () => {
    setError(null);
    if (!emailSchemaRegex.test(email.trim())) {
      setEmailError(t('auth.invalidEmail'));
      return;
    }
    setEmailError(null);
    setBusy(true);
    try {
      await signInWithEmail(email, password);
      done();
    } catch (e) {
      setError(t(authErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title={t('auth.signInTitle')}
      subtitle={t('auth.signInSubtitle')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      {error ? <FormNotice tone="error">{error}</FormNotice> : null}
      <TextField
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <TextField
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secure
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />
      <Link href="/auth/forgot" asChild>
        <Pressable accessibilityRole="link" style={styles.link}>
          <Text variant="callout" tone="primary">
            {t('auth.forgotPassword')}
          </Text>
        </Pressable>
      </Link>
      <Button
        label={t('auth.signIn')}
        fullWidth
        loading={busy}
        disabled={!email || !password}
        onPress={() => void submit()}
      />
      <OAuthButtons onDone={done} onError={() => setError(t('auth.oauthFailed'))} />
      <View style={styles.footer}>
        <Text variant="callout" tone="textMuted">
          {t('auth.noAccount')}
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.replace({ pathname: '/auth/sign-up', params: next ? { next } : {} })
          }
        >
          <Text variant="callout" tone="primary">
            {t('auth.signUp')}
          </Text>
        </Pressable>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'flex-end', paddingVertical: spacing[1] },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[2],
    marginTop: spacing[4],
  },
});
