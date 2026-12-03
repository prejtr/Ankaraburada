import { useRouter } from 'expo-router';
import { useState } from 'react';
import { isStrongEnough, updatePassword } from '@/auth/actions';
import { useAuth } from '@/auth/auth-provider';
import { authErrorKey } from '@/auth/errors';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useI18n } from '@/i18n';
import { Button, TextField } from '@/ui';

/** Sıfırlama bağlantısıyla gelen (oturum açılmış) kullanıcı yeni şifresini belirler. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const submit = async () => {
    if (!isStrongEnough(password)) {
      setNotice({ tone: 'error', text: t('auth.weakPassword') });
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      setNotice({ tone: 'success', text: t('auth.passwordUpdated') });
      setTimeout(() => router.replace('/profile'), 1200);
    } catch (e) {
      setNotice({ tone: 'error', text: t(authErrorKey(e)) });
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <FormScreen title={t('auth.forgotTitle')} onBack={() => router.replace('/auth/sign-in')}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
      </FormScreen>
    );
  }

  return (
    <FormScreen title={t('auth.setNewPassword')} onBack={() => router.replace('/profile')}>
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      <TextField
        label={t('auth.newPassword')}
        hint={t('auth.passwordHint')}
        value={password}
        onChangeText={setPassword}
        secure
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Button
        label={t('auth.setNewPassword')}
        fullWidth
        loading={busy}
        onPress={() => void submit()}
      />
    </FormScreen>
  );
}
