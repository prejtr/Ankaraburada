import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useMyProfile, useUpdateDisplayName } from '@/data/account';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { Button, TextField } from '@/ui';

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  const profile = useMyProfile();
  const update = useUpdateDisplayName();
  const [name, setName] = useState<string | null>(null);
  const value = name ?? profile.data?.displayName ?? '';
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  if (!user) {
    return (
      <FormScreen title={t('profile.editProfile')} onBack={back}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
      </FormScreen>
    );
  }

  const submit = () => {
    if (value.trim().length < 1 || value.trim().length > 60) {
      setNotice({ tone: 'error', text: t('auth.nameRequired') });
      return;
    }
    update.mutate(value, {
      onSuccess: () => setNotice({ tone: 'success', text: t('profile.saved') }),
      onError: (e) => setNotice({ tone: 'error', text: t(errorMessageKey(e)) }),
    });
  };

  return (
    <FormScreen title={t('profile.editProfile')} onBack={back}>
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      <TextField
        label={t('auth.displayName')}
        hint={t('auth.displayNameHint')}
        value={value}
        onChangeText={setName}
        maxLength={60}
        autoComplete="name"
      />
      <Button label={t('common.save')} fullWidth loading={update.isPending} onPress={submit} />
    </FormScreen>
  );
}
