import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Text, View } from 'react-native';
import Animated, { type AnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { newYearJarOf } from '@6pm/domain';
import { pickLanguage, t as translate, type Language } from '@6pm/i18n';

import { deviceAlertReadsWaiting } from '../../data/device-alert-read-waiting';
import {
  ANALYSIS_DEFAULT_T1,
  ANALYSIS_DEFAULT_T2,
  shortThreshold,
  useAnalysisSettings,
} from '../../data/analysis-settings';
import { useCategoryOrder } from '../../data/category-order';
import { deviceCaptureLog } from '../../data/device-capture-log';
import { useCategoryActions, type CategoryInput } from '../../data/category-actions';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import { devicePhotoFiles } from '../../data/device-photo-files';
import { readOpeningState } from '../../data/opening-state';
import { normalizeProfileName, saveProfileName } from '../../data/profile-name';
import { settingsActions } from '../../data/settings-actions';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { BackupPanel } from '../../features/backup/backup-panel';
import { useCompanionSettingsStore } from '../../features/companion/companion-settings-provider';
import { useExportSpends } from '../../features/export/use-export-spends';
import { useLookSettingsStore } from '../../features/looks/look-settings-provider';
import { useHomePageShown } from '../../features/home/home-page';
import { askForReminders, cancelCloseReminder } from '../../features/onboarding/close-reminder';
import { planJarsOf } from '../../features/plan/plan-view';
import { deviceMaxChannel } from '../../features/purchases/max-codes/device-max-channel';
import {
  reloadNotificationSettings,
  useNotificationSettings,
} from '../../features/reminders/notification-prefs';
import {
  refreshReminderPermission,
  useReminderPermission,
} from '../../features/reminders/reminder-permission';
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
  isSettingsPanelRequest,
  onSettingsPanelRequest,
  requestSettingsPanel,
  takePendingSettingsPanel,
  type SettingsPanelRequest,
} from './settings-panel-request';
import {
  AnalysisPanel,
  CategoriesPanel,
  LanguagePanel,
  PrivacyPanel,
  QrBanksPanel,
  ThemesPanel,
  UtilitiesPanel,
  WidgetPanel,
} from './settings-v2-panels';
import { CategorySheet, type CategorySheetMode } from './settings-v2-category-sheet';
import {
  CurrencySheet,
  DeleteSheet,
  ExportSheet,
  NameSheet,
  ThemeSheet,
} from './settings-v2-sheets';

type SettingsSheet = 'name' | 'currency' | 'theme' | 'delete' | 'export' | null;
/** Panels Settings itself can push; only the request type may arrive from a link. */
type InternalSettingsPanel = SettingsPanelRequest | 'backup';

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
  const { bottom, sheetBottom } = useDesignInsets();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  /** The props every V2 row and sheet carries. */
  const rowProps = { pal, dark };
  // The sheets are drawn inside this page, under the floating tab bar: their foot clears it.
  const sheetProps = { pal, dark, bottomPadding: sheetBottom };
  const { t, language, chosen, setLanguage } = useI18n();
  const toast = useToast();
  const snap = useMoney();
  const store = useMoneyStore();
  const shown = useHomePageShown();
  const money = useMoneyFormat();
  const actions = useMemo(() => settingsActions(store, devicePhotoFiles), [store]);
  const catActions = useCategoryActions();
  const lookStore = useLookSettingsStore();
  const companionStore = useCompanionSettingsStore();
  const exportSpends = useExportSpends();
  const update = useContext(UpdateContext);

  // The open panels, as a stack: opening a panel from inside another one (QR thanh
  // toán from inside Tiện ích SpendMate, for example) pushes on top instead of
  // replacing it, so the panel underneath stays mounted and back returns to it.
  const [panels, setPanels] = useState<InternalSettingsPanel[]>([]);
  const pushPanel = useCallback(
    (next: InternalSettingsPanel) =>
      setPanels((current) => (current[current.length - 1] === next ? current : [...current, next])),
    [],
  );
  const replacePanels = useCallback((next: SettingsPanelRequest[]) => setPanels(next), []);
  const popPanel = useCallback(() => setPanels((current) => current.slice(0, -1)), []);
  const [sheet, setSheet] = useState<SettingsSheet>(null);
  // A widget's link to a panel reaches Settings as a request: take the one asked for
  // while this tab was away, and turn to any asked for while it is open.
  useEffect(() => {
    const pendingPanel = takePendingSettingsPanel();
    if (pendingPanel !== null) replacePanels([pendingPanel]);
    return onSettingsPanelRequest((panel) => replacePanels([panel]));
  }, [replacePanels]);
  const [catMode, setCatMode] = useState<CategorySheetMode | null>(null);
  const [langDraft, setLangDraft] = useState<V2LanguageChoice>(chosen);
  const [deleting, setDeleting] = useState(false);
  const reminders = useReminderPermission();
  const notif = useNotificationSettings();
  const notifRequesting = useRef(false);
  const adoptedName = useRef(false);

  const version = installedVersion();
  const dateLine = headerDateLine(snap.today, language);

  /**
   * The notification switch reads the phone's own answer, not a copy kept here: the
   * permission store starts unanswered, so without a fresh read it would show off even
   * after onboarding was granted it. Read it whenever this tab comes on screen.
   */
  useEffect(() => {
    if (shown) void refreshReminderPermission();
  }, [shown]);

  // Leaving the Settings tab closes any open sub-screen: coming back lands on the
  // Settings list, not on the panel left open (Boss's list, item 9).
  useEffect(() => {
    if (!shown) setPanels([]);
  }, [shown]);

  /**
   * A name given in the opening flow belongs on the plan, where this row and Home read
   * it from. If it never landed there — the row would read "Chưa đặt" for a name Boss
   * already gave — adopt the opening flow's own copy once, then never again.
   */
  useEffect(() => {
    if (adoptedName.current || snap.plan === null || snap.plan.displayName) return;
    void readOpeningState().then((state) => {
      // Only mark the adoption done once the read has finished: if the read
      // fails, the flag stays down so a later run can try again.
      adoptedName.current = true;
      const name = normalizeProfileName(state?.name ?? '');
      if (name) void saveProfileName(store, snap.today, name).catch(() => undefined);
    });
  }, [store, snap.plan, snap.today]);
  const ownName = (value: Language) => translate(value, 'settings.languageName');
  const phoneLanguage = useMemo(
    () => pickLanguage(getLocales().map((locale) => locale.languageTag)),
    [],
  );
  const phoneOwnName = ownName(phoneLanguage);
  const langChip = languageChipLabel(chosen, ownName, t('settings.languagePhone'));

  const liveCategories = useMemo(
    () => snap.categories.filter((category) => category.archivedAt === null),
    [snap.categories],
  );
  const categoryOrder = useCategoryOrder();
  const cells = useMemo(
    () => settingsCategoryCells(snap.categories, categoryOrder),
    [snap.categories, categoryOrder],
  );
  const analysisSettings = useAnalysisSettings();
  const analysisChip = `${shortThreshold(analysisSettings?.t1 ?? ANALYSIS_DEFAULT_T1)} · ${shortThreshold(analysisSettings?.t2 ?? ANALYSIS_DEFAULT_T2)}`;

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
        toast(t('v2.settings.notificationsOnToast'));
      } catch {
        Alert.alert(t('settings.notifications'), t('notify.settings.offSub'), [
          { text: t('common.done') },
          {
            text: t('notify.settings.offInSettings'),
            onPress: () => {
              void Linking.openSettings().catch(() => undefined);
            },
          },
        ]);
      } finally {
        notifRequesting.current = false;
      }
    } else {
      if (notif.settings !== null) {
        notif.update({ on: { payday: false, capture: false, close: false, reminders: false } });
      }
      toast(t('v2.settings.notificationsOffToast'));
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
    tetJar !== null && tetJar.pot.goal > 0 ? Math.min(1, tetJar.saved / tetJar.pot.goal) : 0;

  const soon = (label: string) => toast(t('v2.settings.comingSoonToast', { label }));

  const saveName = (name: string) => {
    setSheet(null);
    void saveProfileName(store, snap.today, name)
      .then(() => toast(t('v2.settings.nameSaved', { name: normalizeProfileName(name) })))
      .catch(() => toast(t('v2.settings.nameSaveFailed')));
  };

  const saveLanguage = () => {
    setLanguage(langDraft);
    toast(
      langDraft === null
        ? t('v2.settings.languageSavedPhone', { name: phoneOwnName })
        : t('v2.settings.languageSaved', { name: ownName(langDraft) }),
    );
    popPanel();
  };

  const saveCategory = async (input: CategoryInput, id?: string): Promise<boolean> => {
    const saved = await catActions.saveCategory(input, id);
    if (!saved) {
      toast(t('v2.settings.categoryNameEmpty'));
      return false;
    }
    toast(
      id
        ? t('v2.settings.categorySaved', { name: saved.name })
        : t('v2.settings.categoryAdded', { name: saved.name }),
    );
    return true;
  };

  const deleteCategory = async (cell: SettingsCategoryCell): Promise<boolean> => {
    const deleted = await catActions.deleteCategory(cell.row.id, language);
    if (!deleted) {
      toast(t('v2.settings.categoryDeleteFailed'));
      return false;
    }
    toast(t('v2.settings.categoryDeleted', { name: deleted.category.name }));
    return true;
  };

  const confirmDeleteAll = () => {
    if (deleting) return;
    haptics.tap();
    setDeleting(true);
    // Let the deleting state (spinner on the button) draw before the heavy delete
    // starts, so the tap does not freeze on the confirmation sheet.
    setTimeout(() => {
      // Local backup files the person saved, and the key in iCloud Keychain that
      // opens them, are theirs to keep or delete in Files; delete-all clears the
      // app's own data only, so a saved file can still be restored afterwards.
      actions
        .deleteAll()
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
    }, 80);
  };

  const openCategories = () => pushPanel('categories');
  const openLanguage = () => {
    setLangDraft(chosen);
    pushPanel('language');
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
            // Opaque: the date line scrolling up under this bar must not show through it
            // and ghost over the title.
            backgroundColor: pal.bg,
          }}
        >
          <Text numberOfLines={1} style={{ ...body(18, 650), color: pal.ink }}>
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
            <Text style={{ ...body(16, 650), color: pal.ink }}>{t('common.done')}</Text>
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
            <Text
              numberOfLines={1}
              style={{
                ...body(21, 800),
                fontWeight: '900',
                letterSpacing: -0.3,
                color: pal.ink,
                flex: 1,
              }}
            >
              {t('home.settings')}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <Text
            numberOfLines={1}
            style={{
              ...body(21, 800),
              fontWeight: '900',
              letterSpacing: -0.3,
              color: pal.ink2,
            }}
          >
            {dateLine}
          </Text>
        </View>

        <ProBanner onPress={() => soon('SpendMate Pro')} />

        <V2Group
          pal={pal}
          number="01"
          title={t('settings.group.money')}
          countLabel={t('v2.settings.countItems', { count: 2 })}
        >
          <V2Row
            {...rowProps}
            tone="peach"
            icon="receipt_long"
            label={t('plan.fixedBills.title')}
            chip={t('v2.settings.comingSoon')}
            chipUpdate
            chevron={false}
            first
            onPress={() => soon(t('plan.fixedBills.title'))}
          />
          <V2Row
            {...rowProps}
            tone="amber"
            icon="target"
            label={t('settings.group.budget')}
            chip={t('v2.settings.comingSoon')}
            chipUpdate
            chevron={false}
            onPress={() => soon(t('settings.group.budget'))}
          />
        </V2Group>

        <V2Group
          pal={pal}
          number="02"
          title={t('settings.group.savings')}
          countLabel={t('v2.settings.countPots', { count: 2 })}
        >
          <V2Row
            {...rowProps}
            tone="mint"
            icon="savings"
            label={t('settings.group.jars')}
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
            label={t('settings.group.newYear')}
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

        <V2Group
          pal={pal}
          number="03"
          title={t('v2.settings.group.general')}
          countLabel={t('v2.settings.countItems', { count: 4 })}
        >
          <V2Row
            {...rowProps}
            tone="amber"
            icon="category"
            label={t('settings.categories')}
            sub={t('v2.settings.categoriesSub')}
            chip={String(liveCategories.length)}
            first
            onPress={openCategories}
          />
          <V2Row
            {...rowProps}
            tone="pink"
            icon="trending_up"
            label={t('v2.settings.analysisTitle')}
            sub={t('v2.settings.analysisSubtitle')}
            chip={analysisChip}
            onPress={() => pushPanel('analysis')}
          />
          <V2Row
            {...rowProps}
            tone="blue"
            icon="translate"
            label={t('settings.language')}
            chip={langChip}
            onPress={openLanguage}
          />
          <V2Row
            {...rowProps}
            tone="tan"
            icon="person"
            label={t('v2.settings.yourName')}
            sub={t('v2.settings.yourNameSub')}
            chip={snap.plan?.displayName ?? t('v2.settings.nameNotSet')}
            onPress={() => setSheet('name')}
          />
        </V2Group>

        <V2Group
          pal={pal}
          number="04"
          title={t('settings.group.utilities')}
          countLabel={t('v2.settings.countItems', { count: 2 })}
        >
          <V2Row
            {...rowProps}
            tone="pink"
            icon={
              reminders === null || reminders === 'granted' ? 'notifications' : 'notifications_off'
            }
            label={t('settings.notifications')}
            chevron={false}
            first
            trailing={
              <Switch
                value={masterNotifOn}
                accessibilityLabel={t('settings.notifications')}
                onChange={(next) => void toggleNotifications(next)}
              />
            }
          />
          <V2Row
            {...rowProps}
            tone="blue"
            icon="widgets"
            label={t('settings.group.spendmateUtilities')}
            sub={t('v2.settings.utilitiesRowSub')}
            chip={t('v2.settings.countItems', { count: 6 })}
            onPress={() => pushPanel('utilities')}
          />
        </V2Group>

        <V2Group
          pal={pal}
          number="05"
          title={t('settings.group.security')}
          countLabel={t('v2.settings.countItems', { count: 1 })}
        >
          <V2Row
            {...rowProps}
            tone="purple"
            icon="lock"
            label={t('settings.group.privacySecurity')}
            first
            onPress={() => pushPanel('privacy')}
          />
        </V2Group>

        {Platform.OS === 'ios' && update !== null ? (
          <V2Group
            pal={pal}
            number="06"
            title={t('update.section')}
            countLabel={t('v2.settings.countItems', { count: 1 })}
          >
            <V2Row
              {...rowProps}
              tone="blue"
              icon="download"
              label={t('update.check')}
              chip={update.checking ? t('update.checking') : version}
              chevron={!update.checking}
              first
              onPress={update.checking ? undefined : update.check}
            />
          </V2Group>
        ) : null}

        <PressScale
          accessibilityRole="button"
          accessibilityState={{ busy: deleting }}
          onPress={() => {
            if (!deleting) setSheet('delete');
          }}
          style={{
            marginTop: 22,
            height: 56,
            borderRadius: 20,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          {deleting ? <ActivityIndicator size="small" color={pal.red} /> : null}
          <Text style={{ ...body(15.5, 800), color: pal.red }}>{t('settings.deleteAll')}</Text>
        </PressScale>

        <SettingsFooter pal={pal} version={version} />
      </Animated.ScrollView>

      {panels.map((stackedPanel, index) => {
        const key = `${stackedPanel}-${index}`;
        switch (stackedPanel) {
          case 'categories':
            return (
              <CategoriesPanel
                key={key}
                {...rowProps}
                cells={cells}
                onBack={popPanel}
                onEdit={(cell) => setCatMode({ kind: 'edit', cell })}
                onAdd={() => setCatMode({ kind: 'add' })}
              />
            );
          case 'language':
            return (
              <LanguagePanel
                key={key}
                pal={pal}
                draft={langDraft}
                phoneOwnName={phoneOwnName}
                ownName={ownName}
                onPick={setLangDraft}
                onBack={() => {
                  // Back keeps the saved language: the draft goes back with it, so the
                  // panel sliding out cannot show another language checked than the one
                  // sliding in next.
                  setLangDraft(chosen);
                  popPanel();
                }}
                onSave={saveLanguage}
              />
            );
          case 'privacy':
            return (
              <PrivacyPanel
                key={key}
                {...rowProps}
                onBack={popPanel}
                onBackup={() => pushPanel('backup')}
                onHistory={() => soon(t('v2.settings.carryHistory'))}
                onExport={() => setSheet('export')}
              />
            );
          case 'themes':
            return (
              <ThemesPanel
                key={key}
                pal={pal}
                onBack={() => {
                  popPanel();
                  setSheet('theme');
                }}
                onPick={(theme) => soon(t('v2.settings.themeComing', { name: t(theme.nameKey) }))}
              />
            );
          case 'analysis':
            return <AnalysisPanel key={key} pal={pal} onBack={popPanel} />;
          case 'qrBanks':
            return <QrBanksPanel key={key} pal={pal} onBack={popPanel} />;
          case 'utilities':
            return (
              <UtilitiesPanel
                key={key}
                {...rowProps}
                onBack={popPanel}
                onOpenQrBanks={() => pushPanel('qrBanks')}
                onOpenWidget={() => pushPanel('widget')}
                onOpenTheme={() => setSheet('theme')}
                onOpenCurrency={() => setSheet('currency')}
                onOpenBackup={() => pushPanel('backup')}
                onSoon={soon}
              />
            );
          case 'widget':
            return <WidgetPanel key={key} pal={pal} dark={dark} onBack={popPanel} />;
          case 'backup':
            return <BackupPanel key={key} pal={pal} dark={dark} onBack={popPanel} />;
          default:
            return null;
        }
      })}

      {sheet === 'name' ? (
        <NameSheet
          {...sheetProps}
          initialName={snap.plan?.displayName ?? ''}
          onClose={() => setSheet(null)}
          onSave={saveName}
        />
      ) : null}
      {sheet === 'currency' ? (
        <CurrencySheet {...sheetProps} onClose={() => setSheet(null)} />
      ) : null}
      {sheet === 'theme' ? (
        <ThemeSheet
          {...sheetProps}
          onClose={() => setSheet(null)}
          onPickDark={(next) => setHomeDark(next)}
          onOpenThemes={() => {
            setSheet(null);
            pushPanel('themes');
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
            toast(t('v2.settings.exportSheetsToast'));
            setSheet(null);
            void exportSpends.run();
          }}
        />
      ) : null}
      {catMode !== null ? (
        // A real Modal, so the sheet covers the floating tab bar and its Hủy / Lưu sit
        // low at the foot, as the sketch draws them — an in-page sheet would have to
        // clear the bar by 106 pt. The Modal's own animation is none: SheetShell animates.
        <Modal transparent animationType="none" visible onRequestClose={() => setCatMode(null)}>
          <CategorySheet
            pal={pal}
            dark={dark}
            bottomPadding={12 + safe.bottom}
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
        </Modal>
      ) : null}
    </View>
  );
}
