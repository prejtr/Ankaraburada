import { NativeTabs } from 'expo-router/native-tabs';
import { useI18n } from '@/i18n';
import { palette } from '@ab/design-tokens';
import { useAppTheme } from '@/theme';

export default function TabsLayout() {
  const { t } = useI18n();
  const { colors, scheme } = useAppTheme();
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      tintColor={colors.primary}
      // Android ve web'de seçili sekmenin arkasındaki gösterge: açık kırmızı zemin
      indicatorColor={scheme === 'dark' ? palette.kirmizi[900] : palette.kirmizi[50]}
      labelStyle={{ selected: { color: scheme === 'dark' ? palette.white : colors.primary } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('tabs.explore')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="safari" md="explore" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="map">
        <NativeTabs.Trigger.Label>{t('tabs.map')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map" md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="events">
        <NativeTabs.Trigger.Label>{t('tabs.events')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="event" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="favorites">
        <NativeTabs.Trigger.Label>{t('tabs.favorites')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="heart" md="favorite" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{t('tabs.profile')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.crop.circle" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
