import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useBlockReviewAuthor } from '@/data/community';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { Button, Text } from '@/ui';

/** Yorum sahibini engelleme onayı (App Store 1.2: kötüye kullanan kullanıcıyı engelleme). */
export default function BlockUserScreen() {
  const params = useLocalSearchParams<{ review?: string; name?: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  const block = useBlockReviewAuthor();
  const [notice, setNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const name = params.name || t('blocked.unnamed');
  const reviewId = params.review ?? '';

  if (!user) {
    return (
      <FormScreen title={t('block.title')} onBack={back}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
        <Button label={t('auth.signIn')} fullWidth onPress={() => router.push('/auth/sign-in')} />
      </FormScreen>
    );
  }

  const done = notice?.tone === 'success';
  return (
    <FormScreen title={t('block.title')} subtitle={name} onBack={back}>
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      {done ? (
        <Button label={t('common.back')} fullWidth variant="secondary" onPress={back} />
      ) : (
        <>
          <Text>{t('block.message', { name })}</Text>
          <Text variant="callout" tone="textMuted">
            {t('block.reportHint')}
          </Text>
          <Button
            label={t('block.confirm')}
            fullWidth
            loading={block.isPending}
            disabled={!reviewId}
            onPress={() =>
              block.mutate(reviewId, {
                onSuccess: () => setNotice({ tone: 'success', text: t('block.done') }),
                onError: (e) => setNotice({ tone: 'error', text: t(errorMessageKey(e)) }),
              })
            }
          />
        </>
      )}
    </FormScreen>
  );
}
