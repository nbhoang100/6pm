import { useRouter } from 'expo-router';

import { BackupRow } from '../features/backup/backup-row';
import { ExportRow } from '../features/export/export-row';
import { ImportSettingsRow } from '../features/import/import-row';
import { useAiMode } from '../features/privacy/use-ai-mode';
import { SettingRow, SettingsSection } from '../features/settings/setting-rows';
import { SettingsPage } from '../features/settings/settings-page';
import { useI18n } from '../i18n/i18n';

export default function SettingsSecurity() {
  const router = useRouter();
  const { t } = useI18n();
  const aiMode = useAiMode();

  return (
    <SettingsPage
      title={t('settings.group.privacySecurity')}
      gap={18}
    >
      <SettingsSection title={t('settings.group.data')}>
        <BackupRow />
        <ImportSettingsRow />
        <ExportRow />
      </SettingsSection>

      <SettingsSection title={t('settings.group.privacy')}>
        <SettingRow
          first
          icon="lock"
          label={t('settings.privacy')}
          value={aiMode === 'device'
            ? t('settings.privacy.all')
            : t('settings.privacy.mostly')}
          onPress={() => router.push('/privacy')}
        />

      </SettingsSection>

    </SettingsPage>
  );
}
