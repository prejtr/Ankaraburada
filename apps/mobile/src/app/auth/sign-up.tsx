import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { emailSchemaRegex, isStrongEnough, signUpWithEmail } from '@/auth/actions';
import { authErrorKey } from '@/auth/errors';
import { safeNext } from '@/auth/navigation';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Button, Checkbox, Text, TextField } from '@/ui';

export default function SignUpScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { t, locale } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [kvkk, setKvkk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const done = () => {
    const target = safeNext(next);
    if (target) router.replace(target);
    else router.replace('/profile');
  };

  const submit = async () => {
    const nextErrors = {
      name: name.trim().length < 1 || name.trim().length > 60 ? t('auth.nameRequired') : null,
      email: emailSchemaRegex.test(email.trim()) ? null : t('auth.invalidEmail'),
      password: isStrongEnough(password) ? null : t('auth.weakPassword'),
      terms: terms && kvkk ? null : t('auth.termsRequired'),
    };
    setErrors(nextErrors);
    setNotice(null);
    if (Object.values(nextErrors).some(Boolean)) return;
    setBusy(true);
    try {
      const { needsConfirmation } = await signUpWithEmail({
        email,
        password,
        displayName: name,
        locale,
      });
      if (needsConfirmation) setNotice({ tone: 'success', text: t('auth.checkEmail') });
      else done();
    } catch (e) {
      setNotice({ tone: 'error', text: t(authErrorKey(e)) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title={t('auth.signUpTitle')}
      subtitle={t('auth.signUpSubtitle')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      <TextField
        label={t('auth.displayName')}
        hint={t('auth.displayNameHint')}
        value={name}
        onChangeText={setName}
        error={errors.name}
        autoComplete="name"
        textContentType="name"
        maxLength={60}
      />
      <TextField
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label={t('auth.password')}
        hint={t('auth.passwordHint')}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Checkbox checked={terms} onChange={setTerms} label={t('auth.acceptTerms')}>
        <Text variant="callout">
          {t('auth.acceptTerms')}{' '}
          <Text variant="callout" tone="primary" onPress={() => router.push('/legal/terms')}>
            ({t('profile.terms')})
          </Text>
        </Text>
      </Checkbox>
      <Checkbox checked={kvkk} onChange={setKvkk} label={t('auth.acceptKvkk')}>
        <Text variant="callout">
          {t('auth.acceptKvkk')}{' '}
          <Text variant="callout" tone="primary" onPress={() => router.push('/legal/privacy')}>
            ({t('profile.privacy')})
          </Text>
        </Text>
      </Checkbox>
      {errors.terms ? (
        <Text variant="caption" tone="danger" role="alert">
          {errors.terms}
        </Text>
      ) : null}
      <Button label={t('auth.signUp')} fullWidth loading={busy} onPress={() => void submit()} />
      <OAuthButtons
        onDone={done}
        onError={() => setNotice({ tone: 'error', text: t('auth.oauthFailed') })}
      />
      <View style={styles.footer}>
        <Text variant="callout" tone="textMuted">
          {t('auth.haveAccount')}
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.replace({ pathname: '/auth/sign-in', params: next ? { next } : {} })
          }
        >
          <Text variant="callout" tone="primary">
            {t('auth.signIn')}
          </Text>
        </Pressable>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[2],
    marginTop: spacing[4],
  },
});
