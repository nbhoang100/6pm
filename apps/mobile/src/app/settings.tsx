import type { Href } from 'expo-router';
import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { oklchSrgbHex } from '@6pm/theme';

import { deviceAlertReadsWaiting } from '../data/device-alert-read-waiting';
import { deviceCaptureLog } from '../data/device-capture-log';
import { useMoney, useMoneyStore } from '../data/money-provider';
import { DEFAULT_PLAN } from '../data/plan-settings';
import { devicePhotoFiles } from '../data/device-photo-files';
import { settingsActions } from '../data/settings-actions';
import { cancelCloseReminder } from '../features/onboarding/close-reminder';
import { reloadNotificationSettings } from '../features/reminders/notification-prefs';
import { useReminderPermission } from '../features/reminders/reminder-permission';
import { UpdateSettingsRow } from '../features/updates/update-host';
import { currencyName } from '../features/currency/currency-choices';
import { AiSettingsRow } from '../features/privacy/ai-settings-row';
import { useDeleteBackup } from '../features/backup/use-backup';
import { deviceMaxChannel } from '../features/purchases/max-codes/device-max-channel';
import { MaxCodesSection } from '../features/purchases/max-codes/max-codes-section';
import { useCompanionSettingsStore } from '../features/companion/companion-settings-provider';
import { useLookSettingsStore } from '../features/looks/look-settings-provider';
import { CompanionCard } from '../features/settings/companion-card';
import { SettingsLookCard } from '../features/settings/settings-look-card';
import { SettingsMaxCard } from '../features/settings/settings-max-card';
import { SettingRow, SettingsSection } from '../features/settings/setting-rows';
import { useI18n } from '../i18n/i18n';
import { homeCurrencyOf } from '../money/use-money-format';
import { haptics } from '../ui/haptics';
import { PressScale } from '../ui/primitives/press-scale';
import { useToast } from '../ui/toast/toast-host';
import { useTheme } from '../ui/theme/theme';
import { body, display } from '../ui/type/fonts';

const DELETE_RED = oklchSrgbHex(0.66, 0.19, 25);
/** How long "Tap again to delete everything" stays armed. */
const ARM_MS = 3000;

export function SettingsContent({
  embedded = false,
  scrollRef,
  onScroll,
}: {
  readonly embedded?: boolean;
  readonly scrollRef?: AnimatedRef<Animated.ScrollView>;
  readonly onScroll?: React.ComponentProps<typeof Animated.ScrollView>['onScroll'];
}) {
  const router = useRouter();
  const safe = useSafeAreaInsets();
  const { palette } = useTheme();
  const { t, language, setLanguage } = useI18n();
  const toast = useToast();
  const snap = useMoney();
  const store = useMoneyStore();
  const actions = useMemo(() => settingsActions(store, devicePhotoFiles), [store]);
  const lookStore = useLookSettingsStore();
  const companionStore = useCompanionSettingsStore();
  const deleteBackup = useDeleteBackup();
  const plan = snap.plan ?? DEFAULT_PLAN;
  const [armed, setArmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const reminders = useReminderPermission();
  // The wheels move the time at once; the plan (and the reminder that follows it) is saved when they rest.
  const disarm = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(disarm.current), []);

  const deleteAll = () => {
    if (deleting) return;
    haptics.tap();
    if (!armed) {
      setArmed(true);
      disarm.current = setTimeout(() => setArmed(false), ARM_MS);
      return;
    }
    clearTimeout(disarm.current);
    setArmed(false);
    setDeleting(true);
    // The server copy goes first, while the key that names it is still on the phone.
    deleteBackup()
      .then(() => actions.deleteAll())
      .then(() => {
        // The data is gone: what follows must not turn a finished delete into an error.
        setLanguage(null);
        void cancelCloseReminder().catch(() => undefined);
        // The capture log holds the words every catch was read from: it goes with the rest.
        void deviceCaptureLog.turnOff().catch(() => undefined);
        // So do the alerts still waiting for their second reading, with their words.
        void deviceAlertReadsWaiting.clear().catch(() => undefined);
        // And where a Max code link brought the phone from.
        void deviceMaxChannel.forget().catch(() => undefined);
        return Promise.all([
          lookStore.reload(),
          companionStore.reload(),
          reloadNotificationSettings(store.db),
        ]).catch(() => undefined);
      })
      .then(() => router.dismissTo('/'))
      .catch(() => toast(t('settings.deleteFailed')))
      .finally(() => setDeleting(false));
  };
  const openMax = () => router.push({ pathname: '/max', params: { from: 'looks' } });

  return (
    <View style={{
      flex: 1,
      paddingTop: safe.top,
      backgroundColor: palette.sheetSolid,
    }}>
      <View style={{
        height: 56,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderBottomWidth: 0.5,
        borderBottomColor: palette.hair,
      }}>
        <Text
          numberOfLines={1}
          style={{ ...body(18, 650), color: palette.ink }}
        >
          {t('home.settings')}
        </Text>

        {!embedded ? <PressScale
          accessibilityRole="button"
          onPress={() => {
            haptics.tap();
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          style={{
            position: 'absolute',
            right: 16,
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: 6,
          }}
        >
          <Text style={{ ...body(16, 650), color: palette.ink }}>
            {t('common.done')}
          </Text>
        </PressScale> : null}
      </View>

      <Animated.ScrollView
        {...(scrollRef ? { ref: scrollRef } : {})}
        {...(onScroll ? { onScroll } : {})}
        scrollEventThrottle={16}
        scrollsToTop={!embedded}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: safe.bottom + (embedded ? 110 : 24),
          gap: 20,
        }}
      >
      <SettingsMaxCard onPress={openMax} />

      <SettingsSection title={t('settings.group.money')}>
        <SettingRow
          first
          icon="payments"
          label={t('settings.group.income')}
          onPress={() => router.push('/reach?from=plan')}
        />
        <SettingRow
          icon="payments"
          label={t('settings.group.budget')}
          onPress={() => router.push('/budget-plan')}
        />
        <SettingRow
          icon="receipt_long"
          label={t('plan.fixedBills.title')}
          onPress={() => router.push('/fixed-bills' as Href)}
        />
        <SettingRow
          icon="payments"
          label={t('settings.currency')}
          value={currencyName(homeCurrencyOf(snap.plan))}
          onPress={() => router.push('/currency')}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.savings')}>
        <SettingRow
          first
          icon="payments"
          label={t('settings.group.jars')}
          onPress={() => router.push('/pots')}
        />
        <SettingRow
          icon="payments"
          label={t('settings.group.newYear')}
          onPress={() => router.push('/new-year-jar')}
        />
      </SettingsSection>

      <Text style={{ ...body(17, 700), color: palette.ink }}>
        {t('settings.group.personalization')}
      </Text>

      <SettingsLookCard onPress={() => router.push('/looks')} />

      <CompanionCard
        persona={plan.persona}
        serious={plan.serious}
        onPersona={(persona) => void actions.updatePlan({ persona })}
        onSerious={(serious) => void actions.updatePlan({ serious })}
      />

      <SettingsSection title={t('settings.group.appearance')}>
        <SettingRow
          first
          icon="category"
          label={t('settings.categories')}
          value={String(snap.categories.length)}
          onPress={() => router.push('/categories')}
        />
        <SettingRow
          icon="translate"
          label={t('settings.language')}
          value={t('settings.languageName')}
          onPress={() => router.push('/language')}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.utilities')}>
        <AiSettingsRow />
        <SettingRow
          icon={
            reminders === null || reminders === 'granted'
              ? 'notifications'
              : 'notifications_off'
          }
          label={t('settings.notifications')}
          value={
            reminders === null || reminders === 'granted'
              ? t('settings.notificationsOn')
              : t('settings.remindersOff')
          }
          onPress={() => router.push('/notifications')}
        />
        <SettingRow
          icon="widgets"
          label={t('settings.group.spendmateUtilities')}
          onPress={() => router.push('/settings-utilities' as Href)}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.security')}>
        <SettingRow
          first
          icon="lock"
          label={t('settings.group.privacySecurity')}
          onPress={() => router.push('/settings-security' as Href)}
        />
      </SettingsSection>

      {Platform.OS === 'ios' ? (
        <SettingsSection title={t('update.section')}>
          <UpdateSettingsRow />
        </SettingsSection>
      ) : null}

      <MaxCodesSection />

      <View style={{ gap: 8 }}>
        <PressScale
          accessibilityRole="button"
          accessibilityState={{ busy: deleting }}
          onPress={deleteAll}
          style={{
            height: 50,
            borderRadius: 18,
            backgroundColor: palette.cell,
            boxShadow: palette.cardShadow,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(16, 600), color: DELETE_RED }}>
            {deleting
              ? t('settings.deleting')
              : armed
                ? t('settings.deleteAllConfirm')
                : t('settings.deleteAll')}
          </Text>
        </PressScale>
      </View>

      <View style={{ alignItems: 'center', gap: 4, paddingTop: 4, paddingHorizontal: 20 }}>
        <Text style={{ ...display(18, 500), color: palette.ink }}>SpendMate</Text>
        <Text style={{ ...body(13), color: palette.inkSoft }}>
          {t('settings.version', {
            version: Application.nativeApplicationVersion ?? '',
          })}
        </Text>
      </View>
    </Animated.ScrollView>
    </View>
  );
}

export default function Settings() {
  return <SettingsContent />;
}
