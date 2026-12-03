import { ScreenPlaceholder } from '@/components/screen-placeholder';
import { useI18n } from '@/i18n';

export default function MapScreen() {
  const { t } = useI18n();
  return <ScreenPlaceholder title={t('tabs.map')} phase={5} />;
}
