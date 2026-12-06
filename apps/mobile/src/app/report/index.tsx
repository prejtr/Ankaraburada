import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { REPORT_REASONS, sendReport, type ReportReason } from '@/data/community';

// Yorumlar için yalnızca içerikle ilgili nedenler anlamlıdır
const REVIEW_REASONS: readonly ReportReason[] = ['offensive', 'spam', 'copyright', 'other'];
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Button, Chip, Text, TextField } from '@/ui';

export default function ReportScreen() {
  const params = useLocalSearchParams<{ type?: string; id?: string; name?: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(
    null,
  );
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const type = params.type === 'review' || params.type === 'event' ? params.type : 'place';
  const targetId = params.id ?? '';
  const reasons = type === 'review' ? REVIEW_REASONS : REPORT_REASONS;
  const [reason, setReason] = useState<ReportReason>(reasons[0]!);
  const title = type === 'review' ? t('report.reviewTitle') : t('report.title');
  const here = `/report?type=${type}&id=${targetId}&name=${encodeURIComponent(params.name ?? '')}`;

  if (!user) {
    return (
      <FormScreen title={title} onBack={back}>
        <FormNotice tone="error">{t('auth.requiredForAction')}</FormNotice>
        <Button
          label={t('auth.signIn')}
          fullWidth
          onPress={() => router.push({ pathname: '/auth/sign-in', params: { next: here } })}
        />
      </FormScreen>
    );
  }

  const submit = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await sendReport({
        reporterId: user.id,
        targetType: type,
        targetId,
        reason,
        details,
      });
      setNotice(
        result === 'duplicate'
          ? { tone: 'info', text: t('report.duplicate') }
          : { tone: 'success', text: t('report.sent') },
      );
    } catch (e) {
      setNotice({ tone: 'error', text: t(errorMessageKey(e)) });
    } finally {
      setBusy(false);
    }
  };

  const done = notice?.tone === 'success' || notice?.tone === 'info';
  return (
    <FormScreen title={title} subtitle={params.name || t('report.subtitle')} onBack={back}>
      {notice ? <FormNotice tone={notice.tone}>{notice.text}</FormNotice> : null}
      {done ? (
        <Button label={t('common.back')} fullWidth variant="secondary" onPress={back} />
      ) : (
        <>
          <Text variant="label">{t('report.reason')}</Text>
          <View style={styles.reasons}>
            {reasons.map((r) => (
              <Chip
                key={r}
                label={t(`report.${r}`)}
                selected={reason === r}
                onPress={() => setReason(r)}
              />
            ))}
          </View>
          <TextField
            label={t('report.details')}
            value={details}
            onChangeText={setDetails}
            multiline
            maxLength={1000}
          />
          <Button
            label={t('report.send')}
            fullWidth
            loading={busy}
            disabled={!targetId}
            onPress={() => void submit()}
          />
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
});
