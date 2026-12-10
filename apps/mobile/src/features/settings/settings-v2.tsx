import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { useContext, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Platform, Text, View } from 'react-native';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { newYearJarOf } from '@6pm/domain';
import { pickLanguage, t as translate, type Language } from '@6pm/i18n';

import { deviceAlertReadsWaiting } from '../../data/device-alert-read-waiting';
import { deviceCaptureLog } from '../../data/device-capture-log';
import { useCategoryActions, type CategoryInput } from '../../data/category-actions';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import { devicePhotoFiles } from '../../data/device-photo-files';
import { normalizeProfileName, saveProfileName } from '../../data/profile-name';
import { settingsActions } from '../../data/settings-actions';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { useDeleteBackup } from '../../features/backup/use-backup';
import { useCompanionSettingsStore } from '../../features/companion/companion-settings-provider';
import { useExportSpends } from '../../features/export/use-export-spends';
import { useLookSettingsStore } from '../../features/looks/look-settings-provider';
import { askForReminders, cancelCloseReminder } from '../../features/onboarding/close-reminder';
import { planJarsOf } from '../../features/plan/plan-view';
import { deviceMaxChannel } from '../../features/purchases/max-codes/device-max-channel';
import {
  reloadNotificationSettings,
  useNotificationSettings,
} from '../../features/reminders/notification-prefs';
import { refreshReminderPermission, useReminderPermission } from '../../features/reminders/reminder-permission';
import { installedVersion, UpdateContext } from '../../features/updates/update-host';
import { useI18n } from '../../i18n/i18n';
import { useMoneyFormat } from '../../money/use-money-format';
import { haptics } from '../../ui/haptics';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { Switch } from '../../ui/primitives/switch';
import { useToast } from '../../ui/toast/toast-host';
import { body } from '../../ui/type/fonts';
import { v2Pal } from '../today/spendmate-v2-ui';
import {
  headerDateLine,
  languageChipLabel,
  settingsCategoryCells,
  type SettingsCategoryCell,
  type V2LanguageChoice,
} from './settings-v2-model';
import { ProBanner, SettingsFooter, V2Group, V2Row } from './settings-v2-parts';
import {
  CategoriesPanel,
  LanguagePanel,
  PrivacyPanel,
  ThemesPanel,
} from './settings-v2-panels';
import { CategorySheet, type CategorySheetMode } from './settings-v2-category-sheet';
import {
  CurrencySheet,
  DeleteSheet,
  ExportSheet,
  NameSheet,
  ThemeSheet,
} from './settings-v2-sheets';

type SettingsPanel = 'categories' | 'language' | 'privacy' | 'themes' | null;
type SettingsSheet = 'name' | 'currency' | 'theme' | 'delete' | 'export' | null;

/**
 * Settings, Big Update V2: the six numbered groups of the item 5 sketch on the warm
 * cream / dark brown palette, with the Pro banner on top and the cat footer below.
 * The screens inside (categories, language, privacy, themes) slide in as panels;
 * the small choices (name, currency, theme, delete, export, add/edit category)
 * open as bottom sheets. Everything is Vietnamese, as the sketch is.
 */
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
  const { bottom } = useDesignInsets();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  /** The props every V2 row and sheet carries. */
  const rowProps = { pal, dark };
  const sheetProps = { pal, dark, bottomPadding: bottom(16) };
  const { t, language, chosen, setLanguage } = useI18n();
  const toast = useToast();
  const snap = useMoney();
  const store = useMoneyStore();
  const money = useMoneyFormat();
  const actions = useMemo(() => settingsActions(store, devicePhotoFiles), [store]);
  const catActions = useCategoryActions();
  const lookStore = useLookSettingsStore();
  const companionStore = useCompanionSettingsStore();
  const deleteBackup = useDeleteBackup();
  const exportSpends = useExportSpends();
  const update = useContext(UpdateContext);

  const [panel, setPanel] = useState<SettingsPanel>(null);
  const [sheet, setSheet] = useState<SettingsSheet>(null);
  const [catMode, setCatMode] = useState<CategorySheetMode | null>(null);
  const [langDraft, setLangDraft] = useState<V2LanguageChoice>(chosen);
  const [deleting, setDeleting] = useState(false);
  const reminders = useReminderPermission();
  const notif = useNotificationSettings();
  const notifRequesting = useRef(false);

  const version = installedVersion();
  const dateLine = headerDateLine(snap.today);
  const ownName = (value: Language) => translate(value, 'settings.languageName');
  const phoneLanguage = useMemo(
    () => pickLanguage(getLocales().map((locale) => locale.languageTag)),
    [],
  );
  const phoneOwnName = ownName(phoneLanguage);
  const langChip = languageChipLabel(chosen, ownName);

  const liveCategories = useMemo(
    () => snap.categories.filter((category) => category.archivedAt === null),
    [snap.categories],
  );
  const cells = useMemo(() => settingsCategoryCells(snap.categories), [snap.categories]);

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
        toast('Đã bật thông báo');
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
      toast('Đã tắt thông báo');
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

  const soon = (label: string) => toast(`${label} đang cập nhật — phiên bản sau nhé`);

  const saveName = (name: string) => {
    setSheet(null);
    void saveProfileName(store, snap.today, name)
      .then(() => toast(`Đã lưu tên “${normalizeProfileName(name)}”`))
      .catch(() => toast('Không lưu được tên'));
  };

  const saveLanguage = () => {
    setLanguage(langDraft);
    toast(
      langDraft === null
        ? `Đã lưu ngôn ngữ: Theo điện thoại (${phoneOwnName})`
        : `Đã lưu ngôn ngữ: ${ownName(langDraft)}`,
    );
    setPanel(null);
  };

  const saveCategory = async (input: CategoryInput, id?: string): Promise<boolean> => {
    const saved = await catActions.saveCategory(input, id);
    if (!saved) {
      toast('Tên danh mục không được để trống');
      return false;
    }
    toast(id ? `Đã lưu danh mục “${saved.name}”` : `Đã thêm danh mục “${saved.name}”`);
    return true;
  };

  const deleteCategory = async (cell: SettingsCategoryCell): Promise<boolean> => {
    const deleted = await catActions.deleteCategory(cell.row.id, language);
    if (!deleted) {
      toast('Không xóa được danh mục này');
      return false;
    }
    toast(`Đã xóa danh mục “${deleted.category.name}”`);
    return true;
  };

  const confirmDeleteAll = () => {
    if (deleting) return;
    haptics.tap();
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

  const openCategories = () => setPanel('categories');
  const openLanguage = () => {
    setLangDraft(chosen);
    setPanel('language');
  };

  return (
    <View style={{ flex: 1, paddingTop: safe.top, backgroundColor: pal.bg }}>
      {!embedded ? (
        <View
          style={{
            height: 56,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottomWidth: 0.5,
            borderBottomColor: pal.line,
          }}
        >
          <Text numberOfLines={1} style={{ ...body(18, 650), color: pal.ink }}>
            Cài đặt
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
            <Text style={{ ...body(16, 650), color: pal.ink }}>Xong</Text>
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
          paddingHorizontal: 18,
          paddingTop: 12,
          paddingBottom: embedded ? bottom(144) : bottom(58),
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          {embedded ? (
            <Text numberOfLines={1} style={{ ...body(21, 800), color: pal.ink, flex: 1 }}>
              Cài đặt
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <Text numberOfLines={1} style={{ ...body(21, 800), color: pal.ink2 }}>
            {dateLine}
          </Text>
        </View>

        <ProBanner onPress={() => soon('SpendMate Pro')} />

        <V2Group pal={pal} number="01" title="Quản lý tài chính" countLabel="3 mục">
          <V2Row
            {...rowProps}
            tone="peach"
            icon="receipt_long"
            label="Hóa đơn cố định"
            sub="Sẽ có ở phiên bản sau"
            chip="Đang cập nhật"
            chipUpdate
            chevron={false}
            first
            onPress={() => soon('Hóa đơn cố định')}
          />
          <V2Row
            {...rowProps}
            tone="amber"
            icon="target"
            label="Ngân sách"
            sub="Sẽ có ở phiên bản sau"
            chip="Đang cập nhật"
            chipUpdate
            chevron={false}
            onPress={() => soon('Ngân sách')}
          />
          <V2Row
            {...rowProps}
            tone="mint"
            icon="currency_exchange"
            label="Đơn vị tiền"
            chip="VND (đ)"
            onPress={() => setSheet('currency')}
          />
        </V2Group>

        <V2Group pal={pal} number="02" title="Tiết kiệm" countLabel="2 hũ">
          <V2Row
            {...rowProps}
            tone="mint"
            icon="savings"
            label="Hũ tiết kiệm"
            {...(savingsGoal > 0
              ? {
                  sub: `${money.full(savingsSaved)} / ${money.full(savingsGoal)}`,
                  chip: `${Math.round(savingsRatio * 100)}%`,
                  progress: { ratio: savingsRatio, color: '#1A9E54' },
                }
              : {})}
            first
            onPress={() => router.push('/pots')}
          />
          <V2Row
            {...rowProps}
            tone="pink"
            icon="celebration"
            label="Hũ Tết"
            {...(tetJar !== null && tetJar.pot.goal > 0
              ? {
                  sub: `${money.full(tetJar.saved)} / ${money.full(tetJar.pot.goal)}`,
                  chip: `${Math.round(tetRatio * 100)}%`,
                  progress: { ratio: tetRatio, color: '#D93A3A' },
                }
              : {})}
            onPress={() => router.push('/new-year-jar')}
          />
        </V2Group>

        <V2Group pal={pal} number="03" title="Cài đặt chung" countLabel="5 mục">
          <V2Row
            {...rowProps}
            tone="amber"
            icon="category"
            label="Danh mục"
            sub="Danh mục chi tiêu đang dùng"
            chip={String(liveCategories.length)}
            first
            onPress={openCategories}
          />
          <V2Row
            {...rowProps}
            tone="purple"
            icon={dark ? 'bedtime' : 'flare'}
            label="Giao diện"
            sub="Chế độ sáng / tối"
            chip={dark ? 'Tối' : 'Sáng'}
            onPress={() => setSheet('theme')}
          />
          <V2Row
            {...rowProps}
            tone="blue"
            icon="translate"
            label="Ngôn ngữ"
            chip={langChip}
            onPress={openLanguage}
          />
          <V2Row
            {...rowProps}
            tone="tan"
            icon="person"
            label="Tên của bạn"
            sub="Hiện trên trang chính"
            chip={snap.plan?.displayName ?? 'Chưa đặt'}
            onPress={() => setSheet('name')}
          />
          <V2Row
            {...rowProps}
            tone="peach"
            icon="calendar_month"
            label="Cài đặt lịch"
            sub="Sẽ có ở phiên bản sau"
            chip="Đang cập nhật"
            chipUpdate
            chevron={false}
            onPress={() => soon('Cài đặt lịch')}
          />
        </V2Group>

        <V2Group pal={pal} number="04" title="Tiện ích" countLabel="2 mục">
          <V2Row
            {...rowProps}
            tone="pink"
            icon={reminders === null || reminders === 'granted' ? 'notifications' : 'notifications_off'}
            label="Thông báo"
            chevron={false}
            first
            trailing={
              <Switch
                value={masterNotifOn}
                accessibilityLabel="Thông báo"
                onChange={(next) => void toggleNotifications(next)}
              />
            }
          />
          <V2Row
            {...rowProps}
            tone="blue"
            icon="widgets"
            label="Tiện ích SpendMate"
            sub="Sẽ có ở phiên bản sau"
            chip="Đang cập nhật"
            chipUpdate
            chevron={false}
            onPress={() => soon('Tiện ích SpendMate')}
          />
        </V2Group>

        <V2Group pal={pal} number="05" title="Dữ liệu và bảo mật" countLabel="1 mục">
          <V2Row
            {...rowProps}
            tone="purple"
            icon="lock"
            label="Quyền riêng tư và bảo mật"
            first
            onPress={() => setPanel('privacy')}
          />
        </V2Group>

        {Platform.OS === 'ios' && update !== null ? (
          <V2Group pal={pal} number="06" title="Cập nhật ứng dụng" countLabel="1 mục">
            <V2Row
              {...rowProps}
              tone="blue"
              icon="download"
              label="Kiểm tra cập nhật"
              chip={update.checking ? 'Đang kiểm tra…' : version}
              chevron={!update.checking}
              first
              onPress={update.checking ? undefined : update.check}
            />
          </V2Group>
        ) : null}

        <PressScale
          accessibilityRole="button"
          accessibilityState={{ busy: deleting }}
          onPress={() => setSheet('delete')}
          style={{
            marginTop: 22,
            height: 56,
            borderRadius: 20,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          <Text style={{ ...body(15.5, 800), color: pal.red }}>Xoá toàn bộ dữ liệu</Text>
        </PressScale>

        <SettingsFooter pal={pal} version={version} />
      </Animated.ScrollView>

      {panel === 'categories' ? (
        <CategoriesPanel
          {...rowProps}
          cells={cells}
          onBack={() => setPanel(null)}
          onEdit={(cell) => setCatMode({ kind: 'edit', cell })}
          onAdd={() => setCatMode({ kind: 'add' })}
        />
      ) : null}
      {panel === 'language' ? (
        <LanguagePanel
          pal={pal}
          draft={langDraft}
          phoneOwnName={phoneOwnName}
          ownName={ownName}
          onPick={setLangDraft}
          onBack={() => setPanel(null)}
          onSave={saveLanguage}
        />
      ) : null}
      {panel === 'privacy' ? (
        <PrivacyPanel
          {...rowProps}
          onBack={() => setPanel(null)}
          onBackup={() => soon('Sao lưu')}
          onHistory={() => soon('Mang lịch sử theo')}
          onExport={() => setSheet('export')}
        />
      ) : null}
      {panel === 'themes' ? (
        <ThemesPanel pal={pal} onBack={() => { setPanel(null); setSheet('theme'); }} onPick={(name) => soon(`Theme ${name}`)} />
      ) : null}

      {sheet === 'name' ? (
        <NameSheet
          {...sheetProps}
          initialName={snap.plan?.displayName ?? ''}
          onClose={() => setSheet(null)}
          onSave={saveName}
        />
      ) : null}
      {sheet === 'currency' ? (
        <CurrencySheet
          {...sheetProps}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === 'theme' ? (
        <ThemeSheet
          {...sheetProps}
          onClose={() => setSheet(null)}
          onPickDark={(next) => setHomeDark(next)}
          onOpenThemes={() => {
            setSheet(null);
            setPanel('themes');
          }}
        />
      ) : null}
      {sheet === 'delete' ? (
        <DeleteSheet
          {...sheetProps}
          deleting={deleting}
          onClose={() => setSheet(null)}
          onConfirm={() => {
            setSheet(null);
            confirmDeleteAll();
          }}
        />
      ) : null}
      {sheet === 'export' ? (
        <ExportSheet
          {...sheetProps}
          busy={exportSpends.busy}
          onClose={() => setSheet(null)}
          onCsv={() => {
            setSheet(null);
            void exportSpends.run();
          }}
          onSheets={() => {
            toast('Đang xuất file CSV — chọn Google Sheets trong bảng chia sẻ để mở');
            setSheet(null);
            void exportSpends.run();
          }}
        />
      ) : null}
      {catMode !== null ? (
        <CategorySheet
          {...sheetProps}
          mode={catMode}
          liveCategories={liveCategories}
          onClose={() => setCatMode(null)}
          onSave={saveCategory}
          onDelete={
            catMode.kind === 'edit'
              ? () => deleteCategory(catMode.cell)
              : () => Promise.resolve(false)
          }
        />
      ) : null}
    </View>
  );
}
