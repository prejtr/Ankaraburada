import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FormNotice, FormScreen } from '@/components/form-screen';
import { useMyBlocks, useUnblockUser } from '@/data/community';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Button, Skeleton, Text } from '@/ui';

export default function BlockedUsersScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const blocks = useMyBlocks();
  const unblock = useUnblockUser();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  return (
    <FormScreen title={t('profile.blocked')} onBack={back}>
      {blocks.isPending ? (
        <Skeleton height={64} radius={16} />
      ) : blocks.error ? (
        <FormNotice tone="error">{t(errorMessageKey(blocks.error))}</FormNotice>
      ) : blocks.data?.length ? (
        blocks.data.map((b) => (
          <View
            key={b.userId}
            style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
              {b.displayName || t('blocked.unnamed')}
            </Text>
            <Button
              label={t('blocked.unblock')}
              variant="secondary"
              size="sm"
              loading={unblock.isPending && unblock.variables === b.userId}
              onPress={() => unblock.mutate(b.userId)}
            />
          </View>
        ))
      ) : (
        <Text tone="textMuted">{t('blocked.empty')}</Text>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[3],
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  flex: { flex: 1 },
});
