import { useRouter } from 'expo-router';
import { useState } from 'react';
import { emailSchemaRegex, sendPasswordReset } from '@/auth/actions';
import { authErrorKey } from '@/auth/errors';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useI18n } from '@/i18n';
import { Button, TextField } from '@/ui';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const submit = async () => {
    if (!emailSchemaRegex.test(email.trim())) {
      setNotice({ tone: 'error', text: t('auth.invalidEmail') });
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      // Hesap olup olmadığını açığa vurmamak için her durumda aynı mesaj
      setNotice({ tone: 'success', text: t('auth.resetSent') });
    } catch (e) {
      const key = authErrorKey(e);
      setNotice(
        key === 'auth.rateLimited' || key === 'errors.network'
          ? { tone: 'error', text: t(key) }
          : { tone: 'success', text: t('auth.resetSent') },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title={t('auth.forgotTitle')}
      subtitle={t('auth.forgotSubtitle')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/auth/sign-in'))}
    >
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      <TextField
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Button
        label={t('auth.sendResetLink')}
        fullWidth
        loading={busy}
        onPress={() => void submit()}
      />
    </FormScreen>
  );
}
