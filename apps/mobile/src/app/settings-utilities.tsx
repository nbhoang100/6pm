import { useRouter } from 'expo-router';

import { CaptureSettingsSection } from '../features/capture-guide/capture-settings-section';
import { ReceivingAccountRow } from '../features/owed/receiving-account-row';
import { SettingRow, SettingsSection } from '../features/settings/setting-rows';
import { SettingsPage } from '../features/settings/settings-page';
import { SettingsBanksRow } from '../features/settings/settings-banks-row';
import { nativeReach } from '../features/surfaces/native-reach';
import { TravelSettingsRow } from '../features/travel/travel-row';
import { useI18n } from '../i18n/i18n';
import { haptics } from '../ui/haptics';

export default function SettingsUtilities() {
  const router = useRouter();
  const { t } = useI18n();
  const title = t('settings.group.spendmateUtilities');

  return (
    <SettingsPage title={title} gap={18}>
      <SettingsSection title={title}>
        {nativeReach.homeWidgets ? (
          <SettingRow
            icon="widgets"
            label={t('capture.settings.widgets')}
            value={t('capture.settings.widgetsValue')}
            onPress={() => router.push({
              pathname: '/capture-guide',
              params: { source: 'widgets' },
            })}
          />
        ) : null}
        {nativeReach.backTap ? (
          <SettingRow
            icon="touch_app"
            label={t('capture.backTap.name')}
            value={t('capture.status.on')}
            onPress={() => router.push({
              pathname: '/capture-guide',
              params: { source: 'backTap' },
            })}
          />
        ) : null}
        <SettingsBanksRow />
        <ReceivingAccountRow />
        <TravelSettingsRow />
      </SettingsSection>

      <CaptureSettingsSection
        onOpen={(source) => {
          haptics.tick();
          router.push({ pathname: '/capture-guide', params: { source } });
        }}
      />

    </SettingsPage>
  );
}
