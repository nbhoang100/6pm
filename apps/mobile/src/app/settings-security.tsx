import { useRouter } from 'expo-router';

import { ExportRow } from '../features/export/export-row';
import { ImportSettingsRow } from '../features/import/import-row';
import { SettingRow, SettingsSection } from '../features/settings/setting-rows';
import { SettingsPage } from '../features/settings/settings-page';
import { useI18n } from '../i18n/i18n';

export default function SettingsSecurity() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <SettingsPage title={t('settings.group.privacySecurity')} gap={18}>
      <SettingsSection title={t('settings.group.data')}>
        <SettingRow
          first
          icon="backup"
          label={t('backup.title')}
          sub={t('backup.local.rowSub')}
          onPress={() => router.push('/backup')}
        />
        <ImportSettingsRow />
        <ExportRow />
      </SettingsSection>

      <SettingsSection title={t('settings.group.privacy')}>
        <SettingRow
          first
          icon="lock"
          label={t('settings.privacy')}
          onPress={() => router.push('/privacy')}
        />
      </SettingsSection>
    </SettingsPage>
  );
}
