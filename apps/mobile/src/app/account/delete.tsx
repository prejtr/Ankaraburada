import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { deleteMyAccount } from '@/data/account';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { Button, TextField } from '@/ui';

/** Uygulama içinden kalıcı hesap silme (App Store 5.1.1(v) / Google Play gereği) */
export default function DeleteAccountScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const word = t('profile.deleteConfirmWord');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  if (!user && notice?.tone !== 'success') {
    return (
      <FormScreen title={t('profile.deleteTitle')} onBack={back}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
      </FormScreen>
    );
  }

  const submit = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await deleteMyAccount(reason);
      setNotice({ tone: 'success', text: t('profile.deleted') });
      setTimeout(() => router.replace('/'), 1500);
    } catch (e) {
      const message = (e as { message?: string })?.message ?? '';
      setNotice({
        tone: 'error',
        text: message.includes('ERR_BUSINESS_OWNER')
          ? t('profile.businessOwner')
          : t(errorMessageKey(e)),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen
      title={t('profile.deleteTitle')}
      subtitle={t('profile.deleteWarning')}
      onBack={back}
    >
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      {notice?.tone === 'success' ? null : (
        <>
          <TextField
            label={t('profile.deleteReason')}
            value={reason}
            onChangeText={setReason}
            maxLength={500}
            multiline
          />
          <TextField
            label={t('profile.deleteConfirm')}
            value={confirm}
            onChangeText={setConfirm}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Button
            label={t('profile.deleteButton')}
            fullWidth
            loading={busy}
            disabled={confirm.trim().toLocaleUpperCase() !== word.toLocaleUpperCase()}
            onPress={() => void submit()}
          />
        </>
      )}
    </FormScreen>
  );
}
