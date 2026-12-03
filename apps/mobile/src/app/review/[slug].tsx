import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { StarRating } from '@/components/star-rating';
import {
  useDeleteReview,
  useMyReview,
  useSaveReview,
  validateReview,
  REVIEW_MAX,
} from '@/data/community';
import { usePlaceDetail } from '@/data/detail';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { Button, Skeleton, TextField } from '@/ui';

export default function ReviewScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const place = usePlaceDetail(slug);
  const mine = useMyReview(place.data?.id);
  const back = () => (router.canGoBack() ? router.back() : router.replace(`/place/${slug}`));

  if (!user) {
    return (
      <FormScreen title={t('review.write')} onBack={back}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
        <Button
          label={t('auth.signIn')}
          fullWidth
          onPress={() =>
            router.push({ pathname: '/auth/sign-in', params: { next: `/review/${slug}` } })
          }
        />
      </FormScreen>
    );
  }
  if (!place.data || mine.isPending) {
    return (
      <FormScreen title={t('review.write')} onBack={back}>
        <Skeleton height={240} radius={16} />
      </FormScreen>
    );
  }
  return (
    <ReviewForm
      placeId={place.data.id}
      placeName={place.data.name}
      existing={mine.data ?? null}
      locale={locale}
      onBack={back}
    />
  );
}

function ReviewForm({
  placeId,
  placeName,
  existing,
  locale,
  onBack,
}: {
  placeId: string;
  placeName: string;
  existing: { id: string; rating: number; body: string; status: string } | null;
  locale: 'tr' | 'en';
  onBack: () => void;
}) {
  const { t } = useI18n();
  const save = useSaveReview(placeId);
  const remove = useDeleteReview();
  const [savedId, setSavedId] = useState(existing?.id);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? '');
  const [notice, setNotice] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(
    existing?.status === 'pending'
      ? { tone: 'info', text: t('review.pending') }
      : existing?.status === 'hidden' || existing?.status === 'removed'
        ? { tone: 'info', text: t('review.hidden') }
        : null,
  );

  const submit = () => {
    const problem = validateReview(rating, body);
    if (problem) {
      setNotice({
        tone: 'error',
        text: t(problem === 'ratingRequired' ? 'review.ratingRequired' : 'review.bodyLength'),
      });
      return;
    }
    save.mutate(
      { existingId: savedId, rating, body, locale },
      {
        onSuccess: (r) => {
          setSavedId(r.id);
          setNotice({
            tone: r.status === 'pending' ? 'info' : 'success',
            text: t(r.status === 'pending' ? 'review.pending' : 'review.published'),
          });
        },
        onError: (e) => {
          // RLS reddi: büyük olasılıkla işletme sahibinin kendi mekanı
          const code = (e as { code?: string }).code;
          setNotice({
            tone: 'error',
            text: code === '42501' ? t('review.ownPlace') : t(errorMessageKey(e)),
          });
        },
      },
    );
  };

  const del = () => {
    if (!savedId) return;
    remove.mutate(savedId, {
      onSuccess: () => {
        setNotice({ tone: 'success', text: t('review.deleted') });
        setTimeout(onBack, 800);
      },
      onError: (e) => setNotice({ tone: 'error', text: t(errorMessageKey(e)) }),
    });
  };

  return (
    <FormScreen
      title={savedId ? t('review.edit') : t('review.write')}
      subtitle={placeName}
      onBack={onBack}
    >
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      <StarRating value={rating} onChange={setRating} />
      <TextField
        label={t('review.body')}
        hint={`${t('review.bodyHint')} (${body.trim().length}/${REVIEW_MAX})`}
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={REVIEW_MAX}
        testID="review-body"
      />
      <Button label={t('review.submit')} fullWidth loading={save.isPending} onPress={submit} />
      {savedId ? (
        <Button
          label={t('review.delete')}
          variant="ghost"
          fullWidth
          loading={remove.isPending}
          onPress={del}
        />
      ) : null}
    </FormScreen>
  );
}
