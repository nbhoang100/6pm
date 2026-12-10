import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Platform, Text, View } from 'react-native';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { oklchSrgbHex } from '@6pm/theme';
import { newYearJarOf } from '@6pm/domain';

import { deviceAlertReadsWaiting } from '../data/device-alert-read-waiting';
import { deviceCaptureLog } from '../data/device-capture-log';
import { useMoney, useMoneyStore } from '../data/money-provider';
import { devicePhotoFiles } from '../data/device-photo-files';
import { settingsActions } from '../data/settings-actions';
import { askForReminders, cancelCloseReminder } from '../features/onboarding/close-reminder';
import {
  reloadNotificationSettings,
  useNotificationSettings,
} from '../features/reminders/notification-prefs';
import { refreshReminderPermission, useReminderPermission } from '../features/reminders/reminder-permission';
import { planJarsOf } from '../features/plan/plan-view';
import { UpdateSettingsRow, installedVersion } from '../features/updates/update-host';
import { currencyName } from '../features/currency/currency-choices';
import { useDeleteBackup } from '../features/backup/use-backup';
import { deviceMaxChannel } from '../features/purchases/max-codes/device-max-channel';
import { useCompanionSettingsStore } from '../features/companion/companion-settings-provider';
import { useLookSettingsStore } from '../features/looks/look-settings-provider';
import { SettingRow, SettingsSection } from '../features/settings/setting-rows';
import { NamePrompt } from '../features/profile/name-prompt';
import { useI18n } from '../i18n/i18n';
import { homeCurrencyOf, useMoneyFormat } from '../money/use-money-format';
import { haptics } from '../ui/haptics';
import { PaperEdge } from '../ui/paper-edge';
import { PressScale } from '../ui/primitives/press-scale';
import { Switch } from '../ui/primitives/switch';
import { useToast } from '../ui/toast/toast-host';
import { useTheme } from '../ui/theme/theme';
import { body, mono } from '../ui/type/fonts';

const DELETE_RED = oklchSrgbHex(0.66, 0.19, 25);
/** How long "Tap again to delete everything" stays armed. */
const ARM_MS = 3000;

/** A receipt barcode: black bars of the given widths, with its mono caption underneath. */
function Barcode({
  widths,
  height,
  gap = 2,
  caption,
  captionSize = 9.5,
}: {
  readonly widths: readonly number[];
  readonly height: number;
  readonly gap?: number;
  readonly caption: string;
  readonly captionSize?: number;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <View style={{ flexDirection: 'row', gap, alignItems: 'flex-end' }}>
        {widths.map((w, i) => (
          <View key={i} style={{ width: w, height, backgroundColor: '#16150F' }} />
        ))}
      </View>
      <Text
        style={{ ...mono(captionSize, 500, 0.08), color: '#8A7F6A' }}
      >
        {caption}
      </Text>
    </View>
  );
}

/** The taped ticket at the top of Settings: date, title, app mark, version, barcode. */
function SettingsHeaderTicket({
  showTitle,
  dateLine,
  title,
  versionLine,
  version,
}: {
  readonly showTitle: boolean;
  readonly dateLine: string;
  readonly title: string;
  readonly versionLine: string;
  readonly version: string;
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <View
        style={{
          backgroundColor: '#FFFDF6',
          borderWidth: 1,
          borderColor: '#EDE4CC',
          borderRadius: 8,
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: 14,
          shadowColor: '#5A4614',
          shadowOpacity: 0.12,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 8 },
          elevation: 3,
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: -9,
            left: '50%',
            marginLeft: -37,
            width: 74,
            height: 17,
            backgroundColor: 'rgba(255,233,168,0.85)',
            borderRadius: 2,
            transform: [{ rotate: '-2deg' }],
          }}
        />
        <Text style={{ ...body(12, 600), color: '#8A7F6A' }}>{dateLine}</Text>
        {showTitle ? (
          <Text style={{ ...body(27, 800), color: '#16150F', marginTop: 4 }}>{title}</Text>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 10,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: '#16150F',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 22 }}>🧾</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ ...body(17, 800), color: '#16150F' }}>SpendMate</Text>
              <Text style={{ ...mono(12, 500), color: '#8A7F6A' }}>
                {versionLine}
              </Text>
            </View>
          </View>
          <Barcode widths={[2, 4, 2, 6, 2, 3, 5, 2]} height={26} caption={`SM · ${version}`} />
        </View>
      </View>
      <PaperEdge color="#FFFDF6" height={8} step={14} />
    </View>
  );
}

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
  const money = useMoneyFormat();
  const actions = useMemo(() => settingsActions(store, devicePhotoFiles), [store]);
  const lookStore = useLookSettingsStore();
  const companionStore = useCompanionSettingsStore();
  const deleteBackup = useDeleteBackup();
  const [armed, setArmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [namePrompt, setNamePrompt] = useState(false);
  const reminders = useReminderPermission();
  const notif = useNotificationSettings();
  const notifRequesting = useRef(false);
  // The wheels move the time at once; the plan (and the reminder that follows it) is saved when they rest.
  const disarm = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(disarm.current), []);

  const vi = language === 'vi';
  const version = installedVersion();
  const todayDate = new Date(`${snap.today}T12:00:00`);
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'long' }).format(todayDate);
  const dateLine = vi
    ? `${weekday} · ${todayDate.getDate()} tháng ${todayDate.getMonth() + 1}`
    : `${weekday} · ${new Intl.DateTimeFormat(language, { month: 'long', day: 'numeric' }).format(todayDate)}`;

  /** The notification master switch: on while the phone allows them and any kind is on. */
  const masterNotifOn =
    reminders === 'granted' &&
    notif.settings !== null &&
    (notif.settings.on.payday || notif.settings.on.capture || notif.settings.on.reminders);

  const toggleNotifications = async (next: boolean) => {
    if (next) {
      if (notifRequesting.current) return;
      notifRequesting.current = true;
      try {
        const current = await refreshReminderPermission();
        if (current === 'denied') {
          await Linking.openSettings().catch(() => undefined);
          return;
        }
        if (current !== 'granted') {
          const granted = await askForReminders();
          const after = await refreshReminderPermission();
          if (!granted && after === 'denied') {
            await Linking.openSettings().catch(() => undefined);
            return;
          }
          if (after !== 'granted') return;
        }
        if (notif.settings !== null) {
          notif.update({ on: { payday: true, capture: true, close: true, reminders: true } });
        }
        toast(vi ? 'Đã bật thông báo' : 'Notifications on');
      } catch {
        Alert.alert(
          t('settings.notifications'),
          t('notify.settings.offSub'),
          [
            { text: t('common.done') },
            {
              text: t('notify.settings.offInSettings'),
              onPress: () => {
                void Linking.openSettings().catch(() => undefined);
              },
            },
          ],
        );
      } finally {
        notifRequesting.current = false;
      }
    } else {
      if (notif.settings !== null) {
        notif.update({ on: { payday: false, capture: false, close: false, reminders: false } });
      }
      toast(vi ? 'Đã tắt thông báo' : 'Notifications off');
    }
  };

  /** The savings pots' fill, for the rows that show it: all own jars, and the Tết jar alone. */
  const jars = useMemo(() => planJarsOf(snap), [snap]);
  const tetPot = newYearJarOf(snap.pots);
  const tetJar = jars.jars.find((j) => tetPot !== null && j.pot.id === tetPot.id) ?? null;
  const savingsJars = jars.jars.filter((j) => tetPot === null || j.pot.id !== tetPot.id);
  const savingsSaved = savingsJars.reduce((sum, j) => sum + j.saved, 0);
  const savingsGoal = savingsJars.reduce((sum, j) => sum + j.pot.goal, 0);
  const savingsRatio = savingsGoal > 0 ? Math.min(1, savingsSaved / savingsGoal) : 0;
  const tetRatio =
    tetJar !== null && tetJar.pot.goal > 0
      ? Math.min(1, tetJar.saved / tetJar.pot.goal)
      : 0;

  const count = (n: number, jarsWord: boolean) =>
    vi
      ? `${n} ${jarsWord ? 'hũ' : 'mục'}`
      : `${n} ${jarsWord ? (n === 1 ? 'jar' : 'jars') : (n === 1 ? 'item' : 'items')}`;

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

  return (
    <View style={{
      flex: 1,
      paddingTop: safe.top,
      backgroundColor: '#FAF5EC',
    }}>
      {!embedded ? (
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

          <PressScale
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
          </PressScale>
        </View>
      ) : null}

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

      <SettingsHeaderTicket
        showTitle={embedded}
        dateLine={dateLine}
        title={t('home.settings')}
        versionLine={vi ? `PHIÊN BẢN ${version}` : `VERSION ${version}`}
        version={version}
      />

      <SettingsSection title={t('settings.group.money')} number="01" note={count(4, false)}>
        <SettingRow
          first
          icon="payments"
          label={t('settings.group.income')}
          sub={vi ? 'Lương, thưởng, thu khác' : 'Salary, bonuses, other income'}
          onPress={() => router.push('/reach?from=plan')}
        />
        <SettingRow
          icon="target"
          label={t('settings.group.budget')}
          sub={vi ? 'Hạn mức chi theo tháng' : 'Monthly spending limit'}
          onPress={() => router.push('/budget-plan')}
        />
        <SettingRow
          icon="receipt_long"
          label={t('plan.fixedBills.title')}
          sub={vi ? 'Điện, nước, thuê nhà…' : 'Electricity, water, rent…'}
          onPress={() => router.push('/fixed-bills' as Href)}
        />
        <SettingRow
          icon="currency_exchange"
          label={t('settings.currency')}
          value={currencyName(homeCurrencyOf(snap.plan))}
          onPress={() => router.push('/currency')}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.savings')} number="02" note={count(2, true)}>
        <SettingRow
          first
          icon="savings"
          label={t('settings.group.jars')}
          {...(savingsGoal > 0
            ? {
                sub: `${money.full(savingsSaved)} / ${money.full(savingsGoal)}`,
                value: `${Math.round(savingsRatio * 100)}%`,
                progress: { ratio: savingsRatio, color: '#1A9E54' },
              }
            : {})}
          subMono={savingsGoal > 0}
          onPress={() => router.push('/pots')}
        />
        <SettingRow
          icon="celebration"
          label={t('settings.group.newYear')}
          {...(tetJar !== null && tetJar.pot.goal > 0
            ? {
                sub: `${money.full(tetJar.saved)} / ${money.full(tetJar.pot.goal)}`,
                value: `${Math.round(tetRatio * 100)}%`,
                progress: { ratio: tetRatio, color: '#D93A3A' },
              }
            : {})}
          subMono={tetJar !== null && tetJar.pot.goal > 0}
          onPress={() => router.push('/new-year-jar')}
        />
      </SettingsSection>

      <SettingsSection title={language === 'vi' ? 'Cài đặt chung' : 'General'} number="03" note={count(3, false)}>
        <SettingRow
          first
          icon="category"
          label={t('settings.categories')}
          sub={vi ? 'Thu / chi đang dùng' : 'Income / expense in use'}
          value={String(snap.categories.length)}
          onPress={() => router.push('/categories')}
        />
        <SettingRow
          icon="translate"
          label={t('settings.language')}
          value={t('settings.languageName')}
          onPress={() => router.push('/language')}
        />
        <SettingRow
          icon="person"
          label={vi ? 'Tên của bạn' : 'Your name'}
          sub={vi ? 'Hiện trên trang chính' : 'Shown on the home screen'}
          value={snap.plan?.displayName ?? (vi ? 'Chưa đặt' : 'Not set')}
          onPress={() => setNamePrompt(true)}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.utilities')} number="04" note={count(2, false)}>
        <SettingRow
          first
          icon={
            reminders === null || reminders === 'granted'
              ? 'notifications'
              : 'notifications_off'
          }
          label={t('settings.notifications')}
          sub={
            masterNotifOn
              ? (vi ? 'Nhắc hóa đơn sắp tới hạn' : 'Reminders for upcoming bills')
              : (vi ? 'Đã tắt — không nhắc nữa' : 'Off — no reminders')
          }
          value={
            masterNotifOn ? t('settings.notificationsOn') : t('settings.remindersOff')
          }
          hideChevron
          trailing={
            <Switch
              value={masterNotifOn}
              accessibilityLabel={t('settings.notifications')}
              onChange={(next) => void toggleNotifications(next)}
            />
          }
          onPress={() => router.push('/notifications')}
        />
        <SettingRow
          icon="widgets"
          label={t('settings.group.spendmateUtilities')}
          onPress={() => router.push('/settings-utilities' as Href)}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.group.security')} number="05" note={count(1, false)}>
        <SettingRow
          first
          icon="lock"
          label={t('settings.group.privacySecurity')}
          onPress={() => router.push('/settings-security' as Href)}
        />
      </SettingsSection>

      {Platform.OS === 'ios' ? (
        <SettingsSection title={t('update.section')} number="06" note={count(1, false)}>
          <UpdateSettingsRow />
        </SettingsSection>
      ) : null}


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

      {/* The receipt roll ends here. */}
      <View>
        <View
          style={{
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#EDE4CC',
            borderRadius: 8,
            paddingHorizontal: 14,
            paddingTop: 12,
            paddingBottom: 14,
            alignItems: 'center',
            gap: 10,
            shadowColor: '#5A4614',
            shadowOpacity: 0.12,
            shadowRadius: 22,
            shadowOffset: { width: 0, height: 8 },
            elevation: 3,
          }}
        >
          <Text
            style={{ ...mono(12, 600, 0.08), color: '#16150F' }}
          >
            {vi ? '— HẾT PHIẾU CÀI ĐẶT —' : '— END OF SETTINGS —'}
          </Text>
          <Barcode
            widths={[3, 6, 2, 4, 8, 2, 5, 3, 7, 2, 4, 6, 2, 5]}
            height={30}
            gap={2.5}
            caption={
              vi
                ? 'SPENDMATE · CÀI ĐẶT LƯU NGAY TRÊN MÁY'
                : 'SPENDMATE · SETTINGS SAVED ON THIS DEVICE'
            }
            captionSize={11}
          />
        </View>
        <PaperEdge color="#FFFDF6" height={8} step={14} />
      </View>

    </Animated.ScrollView>
      <NamePrompt
        visible={namePrompt}
        initialName={snap.plan?.displayName ?? ''}
        allowSkip={false}
        onClose={() => setNamePrompt(false)}
      />
    </View>
  );
}

export default function Settings() {
  return <SettingsContent />;
}
