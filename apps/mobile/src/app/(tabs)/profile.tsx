import type { Locale } from '@ab/i18n';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useRouter } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut } from '@/auth/actions';
import { useAuth } from '@/auth/auth-provider';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { saveLocalePreference, useMyProfile } from '@/data/account';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Button, Chip, LogoMark, Skeleton, Text } from '@/ui';

export default function ProfileScreen() {
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const { colors } = useAppTheme();
  const { user, ready } = useAuth();
  const profile = useMyProfile();

  const changeLocale = (next: Locale) => {
    setLocale(next);
    void saveLocalePreference(user?.id, next);
  };
  // Destek taleplerinde hangi OTA güncellemesinin çalıştığı görülebilsin
  const updateId = Updates.isEnabled && !Updates.isEmbeddedLaunch ? Updates.updateId : null;
  const version = [
    Constants.expoConfig?.version ?? '0.0.0',
    updateId ? `(${updateId.slice(0, 8)})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title1" accessibilityRole="header">
          {t('tabs.profile')}
        </Text>

        {!ready ? (
          <Skeleton height={120} radius={radius.lg} />
        ) : user ? (
          <View
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text variant="title2" tone="onPrimary">
                {(profile.data?.displayName ?? user.email ?? '?')
                  .charAt(0)
                  .toLocaleUpperCase(locale)}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text variant="title3">{profile.data?.displayName ?? ' '}</Text>
              <Text variant="callout" tone="textMuted">
                {user.email}
              </Text>
              {profile.data ? (
                <Text variant="caption" tone="textMuted">
                  {t('profile.memberSince', {
                    date: new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                      month: 'long',
                      year: 'numeric',
                    }).format(new Date(profile.data.createdAt)),
                  })}
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <View
            style={[styles.guest, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <LogoMark size={48} />
            <Text variant="title3" align="center">
              {t('profile.guestTitle')}
            </Text>
            <Text variant="callout" tone="textMuted" align="center">
              {t('profile.guestMessage')}
            </Text>
            <View style={styles.guestButtons}>
              <Button
                label={t('auth.signIn')}
                fullWidth
                onPress={() => router.push('/auth/sign-in')}
              />
              <Button
                label={t('auth.signUp')}
                variant="secondary"
                fullWidth
                onPress={() => router.push('/auth/sign-up')}
              />
            </View>
          </View>
        )}

        <SettingsGroup title={t('profile.language')}>
          <View style={styles.langRow}>
            <Chip label="Türkçe" selected={locale === 'tr'} onPress={() => changeLocale('tr')} />
            <Chip label="English" selected={locale === 'en'} onPress={() => changeLocale('en')} />
          </View>
        </SettingsGroup>

        {user ? (
          <SettingsGroup>
            <SettingsRow
              icon="pencil"
              label={t('profile.editProfile')}
              onPress={() => router.push('/account/edit')}
            />
            <SettingsRow
              icon="ban"
              label={t('profile.blocked')}
              onPress={() => router.push('/account/blocked')}
            />
            <SettingsRow icon="log-out" label={t('auth.signOut')} onPress={() => void signOut()} />
          </SettingsGroup>
        ) : null}

        <SettingsGroup title={t('profile.legal')}>
          <SettingsRow
            icon="file-text"
            label={t('profile.terms')}
            onPress={() => router.push('/legal/terms')}
          />
          <SettingsRow
            icon="file-text"
            label={t('profile.privacy')}
            onPress={() => router.push('/legal/privacy')}
          />
        </SettingsGroup>

        {user ? (
          <SettingsGroup>
            <SettingsRow
              icon="trash-2"
              label={t('profile.deleteAccount')}
              danger
              onPress={() => router.push('/account/delete')}
            />
          </SettingsGroup>
        ) : null}

        <Text variant="caption" tone="textMuted" align="center">
          {t('profile.version', { version })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: spacing[4],
    paddingTop: Platform.OS === 'web' ? spacing[16] : spacing[2],
    gap: spacing[5],
    paddingBottom: spacing[10],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    padding: spacing[4],
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guest: {
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[5],
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  guestButtons: { alignSelf: 'stretch', gap: spacing[2], marginTop: spacing[2] },
  langRow: { flexDirection: 'row', gap: spacing[2], padding: spacing[3] },
});
