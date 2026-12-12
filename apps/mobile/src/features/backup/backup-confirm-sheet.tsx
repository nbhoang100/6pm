import { ActivityIndicator, Text, View } from 'react-native';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { body } from '../../ui/type/fonts';
import { SheetHead, SheetShell } from '../settings/settings-v2-sheets';
import { CancelSaveRow, V2Cat, type V2Pal } from '../today/spendmate-v2-ui';
import { backupDateTime, backupFileSize } from './backup-format';
import type { LocalRestoreOffer } from './local-backup-service';

function InfoRow({
  pal,
  label,
  value,
  first = false,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly value: string;
  readonly first?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        paddingVertical: 11,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: pal.line,
      }}
    >
      <Text style={{ ...body(13.5, 700), color: pal.ink2 }}>{label}</Text>
      <Text
        numberOfLines={1}
        style={{ ...body(14.5, 800), color: pal.ink, flex: 1, textAlign: 'right' }}
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * The confirm-restore sheet: the same SheetShell, cat, cream card and
 * Hủy / Khôi phục row as the rest of Settings v2. Nothing is restored until
 * the amber button is tapped.
 */
export function BackupConfirmSheet({
  pal,
  dark,
  bottomPadding,
  offer,
  busy,
  onCancel,
  onConfirm,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly offer: LocalRestoreOffer;
  readonly busy: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const { t, language } = useI18n();
  return (
    <SheetShell
      pal={pal}
      dark={dark}
      bottomPadding={bottomPadding}
      onClose={busy ? () => undefined : onCancel}
    >
      <SheetHead
        pal={pal}
        title={t('backup.local.confirmTitle')}
        onClose={busy ? () => undefined : onCancel}
      />
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <V2Cat width={76} openEyes smile />
      </View>
      <View
        style={{
          marginTop: 12,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: pal.line,
          backgroundColor: pal.surface3,
          paddingHorizontal: 16,
          paddingVertical: 4,
        }}
      >
        <InfoRow
          pal={pal}
          first
          label={t('backup.local.fileCreatedLabel')}
          value={backupDateTime(offer.takenAt, language)}
        />
        <InfoRow
          pal={pal}
          label={t('backup.local.fileExpensesLabel')}
          value={t('backup.local.fileExpenses', { count: offer.expenses })}
        />
        <InfoRow
          pal={pal}
          label={t('backup.local.fileSizeLabel')}
          value={backupFileSize(offer.bytes, language)}
        />
        <InfoRow pal={pal} label={t('backup.local.fileNameLabel')} value={offer.fileName} />
      </View>
      <View
        style={{
          marginTop: 12,
          borderRadius: 18,
          backgroundColor: pal.amberSoft,
          paddingHorizontal: 14,
          paddingVertical: 12,
          flexDirection: 'row',
          gap: 10,
          alignItems: 'flex-start',
        }}
      >
        <Symbol name="verified" size={19} color={pal.amberDeep} />
        <Text style={{ ...body(13, 600), color: pal.ink, lineHeight: 19, flex: 1 }}>
          {t('backup.local.confirmBody')}
        </Text>
      </View>
      <View style={{ marginTop: 16 }}>
        {busy ? (
          <View
            style={{
              height: 48,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 10,
              experimental_backgroundImage: pal.gradient,
            }}
          >
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={{ ...body(15.5, 800), color: '#FFFFFF' }}>
              {t('backup.restore.working')}
            </Text>
          </View>
        ) : (
          <CancelSaveRow
            pal={pal}
            saveLabel={t('backup.local.restoreButton')}
            onCancel={onCancel}
            onSave={onConfirm}
          />
        )}
      </View>
    </SheetShell>
  );
}
