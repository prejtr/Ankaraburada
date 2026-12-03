import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';

function StateView({
  icon,
  title,
  message,
  action,
}: {
  icon: IconName;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
        <Icon name={icon} size={28} tone="textMuted" />
      </View>
      <Text variant="title3" align="center">
        {title}
      </Text>
      {message ? (
        <Text tone="textMuted" align="center">
          {message}
        </Text>
      ) : null}
      {action ? (
        <Button label={action.label} onPress={action.onPress} variant="secondary" size="sm" />
      ) : null}
    </View>
  );
}

export function EmptyState(props: {
  title: string;
  message?: string;
  icon?: IconName;
  action?: { label: string; onPress: () => void };
}) {
  return <StateView icon={props.icon ?? 'inbox'} {...props} />;
}

/** Hata ekranı: kullanıcıya anlaşılır mesaj + tekrar dene */
export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <StateView
      icon="triangle-alert"
      title={t('errors.generic')}
      message={message}
      action={onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined}
    />
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: spacing[3], padding: spacing[8] },
  icon: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
