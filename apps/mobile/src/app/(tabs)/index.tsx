import { ScreenPlaceholder } from '@/components/screen-placeholder';
import { useI18n } from '@/i18n';

export default function ExploreScreen() {
  const { t } = useI18n();
  return <ScreenPlaceholder title={t('tabs.explore')} phase={4} />;
}
