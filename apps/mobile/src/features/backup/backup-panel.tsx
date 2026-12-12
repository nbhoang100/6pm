import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { PanelContainer, PanelFade, PanelHeader } from '../settings/settings-v2-panels';
import { V2IconBadge } from '../settings/settings-v2-parts';
import { V2Cat, type V2Pal } from '../today/spendmate-v2-ui';
import { BackupConfirmSheet } from './backup-confirm-sheet';
import { backupDateTime, backupFileSize } from './backup-format';
import { useBackupFileActions } from './use-backup-file-actions';
import { useBackupStatus } from './use-backup-status';

function BackupActionButton({
  pal,
  primary = false,
  icon,
  label,
  busy,
  disabled,
  onPress,
}: {
  readonly pal: V2Pal;
  readonly primary?: boolean;
  readonly icon: SymbolName;
  readonly label: string;
  readonly busy: boolean;
  readonly disabled: boolean;
  readonly onPress: () => void;
}) {
  return (
    <PressScale
      scaleTo={0.98}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      onPress={onPress}
      style={{
        height: 56,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 10,
        opacity: disabled && !busy ? 0.45 : 1,
        ...(primary
          ? {
              experimental_backgroundImage: pal.gradient,
              boxShadow: '0 12px 26px rgba(185,110,4,.35)',
            }
          : {
              backgroundColor: pal.surface,
              borderWidth: 1.5,
              borderColor: pal.line,
              boxShadow: '0 4px 16px rgba(120,80,10,.05)',
            }),
      }}
    >
      {busy ? (
        <ActivityIndicator size="small" color={primary ? '#FFFFFF' : pal.amberDeep} />
      ) : (
        <Symbol name={icon} size={21} color={primary ? '#FFFFFF' : pal.amberDeep} />
      )}
      <Text style={{ ...body(16, 800), color: primary ? '#FFFFFF' : pal.ink }}>{label}</Text>
    </PressScale>
  );
}

/**
 * "Sao lưu": the local-file backup screen inside Settings v2. It reuses the
 * panel container/header, cream cards, amber gradient, cat and sheet of the
 * current app, so it reads as part of 6.0.6 rather than a new style.
 */
export function BackupPanel({
  pal,
  dark,
  onBack,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly onBack: () => void;
}) {
  const { t, language } = useI18n();
  const { sheetBottom } = useDesignInsets();
  const { status, refresh } = useBackupStatus();
  const actions = useBackupFileActions({ onChanged: refresh });
  const busy = actions.busy !== null;
  const last =
    status?.kind === 'on' && status.lastAt !== null
      ? {
          at: status.lastAt,
          expenses: status.expenses,
          bytes: status.bytes,
        }
      : null;

  return (
    <PanelContainer pal={pal}>
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('backup.title')}
          sub={t('backup.local.subtitle')}
          chip={t('backup.local.chip')}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
      >
        <PanelFade delay={160}>
          <View
            style={{
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              borderRadius: 28,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              boxShadow: '0 4px 16px rgba(120,80,10,.05)',
            }}
          >
            <V2Cat width={64} openEyes smile />
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text style={{ ...body(12, 800), letterSpacing: 1.2, color: pal.ink3 }}>
                {t('backup.local.lastTitle').toLocaleUpperCase(language)}
              </Text>
              {last === null ? (
                <>
                  <Text style={{ ...body(17, 800), color: pal.ink }}>
                    {t('backup.local.lastNone')}
                  </Text>
                  <Text style={{ ...body(13), color: pal.ink2, lineHeight: 19 }}>
                    {t('backup.local.lastNoneSub')}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={{ ...body(17, 800), color: pal.ink }}>
                    {backupDateTime(last.at, language)}
                  </Text>
                  <Text style={{ ...body(13), color: pal.ink2, lineHeight: 19 }}>
                    {[
                      last.expenses === null
                        ? null
                        : t('backup.local.fileExpenses', { count: last.expenses }),
                      last.bytes === null ? null : backupFileSize(last.bytes, language),
                    ]
                      .filter((part) => part !== null)
                      .join(' · ')}
                  </Text>
                </>
              )}
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: pal.amberSoft,
                  borderRadius: 999,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  marginTop: 2,
                }}
              >
                <Text style={{ ...body(11.5, 800), color: pal.amberDeep }}>
                  {t('backup.local.encryptedChip')}
                </Text>
              </View>
            </View>
          </View>
        </PanelFade>

        <PanelFade delay={200}>
          <View style={{ gap: 12, marginTop: 16 }}>
            <BackupActionButton
              pal={pal}
              primary
              icon="ios_share"
              label={
                actions.busy === 'export' ? t('backup.local.exporting') : t('backup.local.export')
              }
              busy={actions.busy === 'export'}
              disabled={busy}
              onPress={() => void actions.exportFile()}
            />
            <BackupActionButton
              pal={pal}
              icon="folder_open"
              label={
                actions.busy === 'pick' ? t('backup.local.opening') : t('backup.local.restore')
              }
              busy={actions.busy === 'pick'}
              disabled={busy}
              onPress={() => void actions.pickRestore()}
            />
            <Text
              style={{
                ...body(12.5),
                color: pal.ink2,
                lineHeight: 19,
                textAlign: 'center',
                marginHorizontal: 6,
              }}
            >
              {t('backup.local.restoreNote')}
            </Text>
          </View>
        </PanelFade>

        {actions.error !== null ? (
          <View
            style={{
              marginTop: 16,
              borderRadius: 24,
              padding: 14,
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 4px 16px rgba(120,80,10,.05)',
            }}
          >
            <V2IconBadge tone="pink" dark={dark} icon="block" />
            <Text style={{ ...body(13.5, 600), color: pal.ink, lineHeight: 20, flex: 1 }}>
              {t(actions.error.key)}
            </Text>
            <PressScale
              scaleTo={0.97}
              accessibilityRole="button"
              onPress={actions.retry}
              style={{
                borderRadius: 999,
                backgroundColor: pal.amberSoft,
                paddingHorizontal: 13,
                paddingVertical: 8,
              }}
            >
              <Text style={{ ...body(13, 800), color: pal.amberDeep }}>{t('backup.retry')}</Text>
            </PressScale>
          </View>
        ) : null}

        {actions.success !== null ? (
          <View
            style={{
              marginTop: 16,
              borderRadius: 24,
              padding: 14,
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 4px 16px rgba(120,80,10,.05)',
            }}
          >
            <V2IconBadge tone="mint" dark={dark} icon="verified" />
            <Text style={{ ...body(13.5, 700), color: pal.ink, lineHeight: 20, flex: 1 }}>
              {actions.success === 'export'
                ? t('backup.local.exportDone')
                : t('backup.local.restoreDone')}
            </Text>
          </View>
        ) : null}

        <View
          style={{
            marginTop: 16,
            borderRadius: 24,
            paddingHorizontal: 14,
            paddingVertical: 12,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          <V2IconBadge tone="mint" dark={dark} icon="verified" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ ...body(15, 700), color: pal.ink }}>{t('backup.local.noteTitle')}</Text>
            <Text style={{ ...body(12), color: pal.ink2, marginTop: 2, lineHeight: 17 }}>
              {t('backup.local.noteBody')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {actions.offer !== null ? (
        <BackupConfirmSheet
          pal={pal}
          dark={dark}
          bottomPadding={sheetBottom}
          offer={actions.offer}
          busy={actions.busy === 'restore'}
          onCancel={actions.dismissOffer}
          onConfirm={() => void actions.confirmRestore()}
        />
      ) : null}
    </PanelContainer>
  );
}
