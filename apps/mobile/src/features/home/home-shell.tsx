import { useRouter } from 'expo-router';
import { memo, startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { scrollTo, useAnimatedRef } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import type { DailyNumber } from '@6pm/domain';

import { useHomeDark } from '../../data/home-theme';
import { haptics } from '../../ui/haptics';
import { TAB_BAR_BOTTOM, useDesignInsets } from '../../ui/layout/design-insets';
import { useTheme } from '../../ui/theme/theme';
import { DiaryV2 } from '../diary/diary-v2';
import { PlanPage } from '../plan/plan-page';
import { SettingsContent } from '../../app/settings';
import { TodayPage } from '../today/today-page';
import { v2Pal } from '../today/spendmate-v2-ui';
import { onDiaryTabRequest } from '../today/diary-request';
import { onHomeTabRequest } from './home-tab-request';
import { HeaderMeasureProvider } from './header-measure';
import { HomeNavProvider, type HomeNav } from './home-nav';
import { HomePage } from './home-page';
import { HomeScrollProvider, useHomePageScroll } from './home-scroll';
import { HOME_TABS, type HomeTab } from './home-tabs';
import { HomeTopNav } from './home-top-nav';
import { useHomeVisible } from './home-visible';
import { SideRail } from './side-rail';
import { OpenSpendProvider, SpreadPane } from '../duo/spread-pane';
import { StandCounter } from '../duo/market-mode';
import { BankDrop } from '../duo/bank-drop';
import { DiaryBridgeProvider } from '../duo/diary-bridge';
import { useSpreadPage } from '../duo/use-spread-page';
import { DayPane } from '../duo/day-pane';
import { useFoldForm } from '../../ui/layout/fold';
import { TabBar, TabBarRow } from './tab-bar';
import { useHomePager } from './use-home-pager';

/** Plan and Diary are built after Today has been on screen for a while, one after the other. */
const PREMOUNT_PLAN_MS = 600;
const PREMOUNT_DIARY_MS = 1400;

const Today = memo(TodayPage);
const Plan = memo(PlanPage);
const Diary = memo(DiaryV2);

/** What the right page of two keeps from the screen's edges. */
const PANE_EDGE = 14;

type Mounted = readonly [boolean, boolean, boolean, boolean];

function Shell({ day, initialTab }: { readonly day: DailyNumber; readonly initialTab: HomeTab }) {
  const router = useRouter();
  const { palette } = useTheme();
  const { bottom, rail, insets } = useDesignInsets();
  // On the iPhone Duo the pages stop at the side rail; the sky still runs under it. A folding
  // phone opened into two pages gives them the left one and the month fills the right one.
  // The pages share one background (`v2Pal().bg`): the strip under the tab bar is painted
  // with it, so scrolling content never shows below the bar on any tab.
  const pageBg = v2Pal(useHomeDark()).bg;
  const form = useFoldForm();
  const spread = form.kind === 'spread' ? form : null;
  const windowWidth = useWindowDimensions().width;
  const width = spread ? spread.left.width : windowWidth - rail;
  // The right page keeps 14 pt from the screen's edges, as the Duo's is drawn, whose status bar
  // runs down the rail; a folding Android phone has its bars above and below, so it starts
  // inside them.
  const paneTop = rail > 0 ? PANE_EDGE : insets.top + PANE_EDGE;
  const paneBottom = rail > 0 ? PANE_EDGE : insets.bottom + PANE_EDGE;
  const page = useSpreadPage(spread !== null);
  const { pane, diaryDay } = page;
  const [tab, setTab] = useState<HomeTab>(initialTab);
  const startIndex = HOME_TABS.indexOf(initialTab);
  const [mounted, setMounted] = useState<Mounted>(() => [true, startIndex === 1, startIndex === 2, startIndex === 3]);
  const todayRef = useAnimatedRef<Animated.ScrollView>();
  const planRef = useAnimatedRef<Animated.ScrollView>();
  const diaryRef = useAnimatedRef<Animated.ScrollView>();
  const settingsRef = useAnimatedRef<Animated.ScrollView>();
  const refs = useMemo(
    () => [todayRef, planRef, diaryRef, settingsRef] as const,
    [todayRef, planRef, diaryRef, settingsRef],
  );
  const homeVisible = useHomeVisible();

  const build = useCallback((index: number) => {
    setMounted((current) =>
      current[index] ? current : (current.map((on, i) => on || i === index) as unknown as Mounted),
    );
  }, []);

  const commitTab = useCallback(
    (index: number, swiped: boolean) => {
      const next = HOME_TABS[index];
      if (!next) return;
      if (swiped) haptics.tick();
      setTab(next);
      build(index);
    },
    [build],
  );

  const { tabIndex, position, goTo } = useHomePager({
    startIndex,
    refs,
    mounted,
    width,
    build,
    onCommit: commitTab,
  });

  const goToTab = useCallback((next: HomeTab) => goTo(HOME_TABS.indexOf(next)), [goTo]);
  const homeNav = useMemo<HomeNav>(() => ({ tabIndex, goToTab }), [tabIndex, goToTab]);
  const openDiary = useCallback(() => goToTab('diary'), [goToTab]);
  useEffect(() => onDiaryTabRequest(openDiary), [openDiary]);
  useEffect(() => onHomeTabRequest(goToTab), [goToTab]);

  // Plan and Diary are built when Today has settled, so the first frame holds only what is shown.
  useEffect(() => {
    const timers = [
      setTimeout(() => startTransition(() => build(1)), PREMOUNT_PLAN_MS),
      setTimeout(() => startTransition(() => build(2)), PREMOUNT_DIARY_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [build]);

  useEffect(() => {
    if (tab === 'diary') build(3);
  }, [tab, build]);

  const scrollTop = useCallback(() => {
    scheduleOnUI(() => {
      'worklet';
      const i = tabIndex.get();
      scrollTo(i === 0 ? todayRef : i === 1 ? planRef : i === 2 ? diaryRef : settingsRef, 0, 0, true);
    });
  }, [tabIndex, todayRef, planRef, diaryRef, settingsRef]);

  const openQuickAdd = useCallback(() => router.push('/quick-add'), [router]);
  const openScan = useCallback(() => router.push('/scan'), [router]);

  return (
    <HomeNavProvider value={homeNav}>
      <BankDrop>
        <OpenSpendProvider value={spread ? page.openSpend : null}>
            <DiaryBridgeProvider value={spread ? page.setDiaryDay : null}>
              <View style={{ flex: 1, backgroundColor: palette.st[2] }}>


                  <View
                    collapsable={false}
                    style={[
                      StyleSheet.absoluteFill,
                      spread ? { right: windowWidth - width, overflow: 'hidden' } : { right: rail },
                    ]}
                  >
                    <HomePage
                      index={0}
                      tabIndex={tabIndex}
                      position={position}
                      width={width}
                      homeVisible={homeVisible}
                      shown={tab === 'today'}
                    >
                      <Today
                        day={day}
                        scrollRef={todayRef}
                        onQuickAdd={openQuickAdd}
                        onOpenDiary={openDiary}
                      />
                    </HomePage>
                    <HomePage
                      index={1}
                      tabIndex={tabIndex}
                      position={position}
                      width={width}
                      homeVisible={homeVisible}
                      shown={tab === 'plan'}
                    >
                      {mounted[1] ? <Plan active={tab === 'plan'} scrollRef={planRef} /> : null}
                    </HomePage>
                    <HomePage
                      index={2}
                      tabIndex={tabIndex}
                      position={position}
                      width={width}
                      homeVisible={homeVisible}
                      shown={tab === 'diary'}
                    >
                      {mounted[2] ? <Diary active={tab === 'diary'} scrollRef={diaryRef} /> : null}
                    </HomePage>
                    <HomePage
                      index={3}
                      tabIndex={tabIndex}
                      position={position}
                      width={width}
                      homeVisible={homeVisible}
                      shown={tab === 'settings'}
                    >
                      {mounted[3] ? <SettingsTab scrollRef={settingsRef} /> : null}
                    </HomePage>
                  </View>

                {spread ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: spread.right.x,
                      right: rail > 0 ? rail : PANE_EDGE,
                      top: paneTop,
                      bottom: paneBottom,
                    }}
                  >
                    {tab === 'diary' && diaryDay ? (
                      <DayPane view={diaryDay} />
                    ) : (
                      <SpreadPane
                        day={day}
                        view={pane}
                        onBack={page.back}
                        onAfford={page.setAffording}
                      />
                    )}
                  </View>
                ) : null}

                <HomeTopNav
                  edge={spread ? windowWidth - width : rail}
                  tab={tab}
                  day={day}
                  onPressTop={scrollTop}
                />
                {rail > 0 ? (
                  <SideRail
                    tab={tab}
                    onSelect={goToTab}
                    onReselect={scrollTop}
                    onQuickAdd={openQuickAdd}
                    onScan={openScan}
                  />
                ) : (
                  // Without a rail the tabs and Scan stay under the pages they turn: the whole
                  // screen, or the left page of two. The pages scroll full-screen behind the
                  // floating bar, so the strip under it is painted with the page background:
                  // nothing scrolling may show below the bar on any tab.
                  <>
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: 0,
                        width,
                        bottom: 0,
                        height: bottom(TAB_BAR_BOTTOM),
                        backgroundColor: pageBg,
                      }}
                    />
                    <View
                      pointerEvents="box-none"
                      style={{ position: 'absolute', left: 0, width, bottom: bottom(TAB_BAR_BOTTOM) }}
                    >
                      <TabBarRow>
                        <TabBar active={tab} onSelect={goToTab} onReselect={scrollTop} />
                      </TabBarRow>
                    </View>
                  </>
                )}
                <StandCounter day={day} />
              </View>
            </DiaryBridgeProvider>
        </OpenSpendProvider>
      </BankDrop>
    </HomeNavProvider>
  );
}

/** Home: Today, Plan and Diary as one tap-controlled surface under the glass tab bar and scan button. */
export function HomeShell({
  day,
  initialTab = 'today',
}: {
  readonly day: DailyNumber;
  readonly initialTab?: HomeTab;
}) {
  return (
    <HomeScrollProvider>
      <HeaderMeasureProvider>
        <Shell day={day} initialTab={initialTab} />
      </HeaderMeasureProvider>
    </HomeScrollProvider>
  );
}

function SettingsTab({
  scrollRef,
}: {
  readonly scrollRef: ReturnType<typeof useAnimatedRef<Animated.ScrollView>>;
}) {
  const onScroll = useHomePageScroll('settings');
  return <SettingsContent embedded scrollRef={scrollRef} onScroll={onScroll} />;
}
