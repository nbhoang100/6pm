import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type AnimatedRef,
} from 'react-native-reanimated';
import type { DailyNumber } from '@6pm/domain';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { body } from '../../ui/type/fonts';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { useTheme } from '../../ui/theme/theme';
import { useHomePageShown } from '../home/home-page';
import { useHomePageScroll } from '../home/home-scroll';
import { PullDetector, useOverscrollPull } from '../home/overscroll-pull';
import { AlertsPausedCard } from './alerts-paused-card';
import { FirstCatchCard } from './first-catch-card';
import { PullToAdd, usePullToAdd } from './pull-to-add';
import { TodayHero } from './today-hero';
import { useOpenAsk } from '../duo/spread-pane';
import { useTryingOn } from '../looks/look-settings-provider';
import { AskEntry } from '../diary/ask-entry';
import { HoaMai } from './hoa-mai';
import { AskReachCard, useAskReach } from './ask-reach-card';
import { useFirstCatchRating } from '../rating/use-first-catch-rating';

export function TodayPage({
  day,
  scrollRef,
  onQuickAdd,
  onOpenDiary,
}: {
  readonly day: DailyNumber;
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly onQuickAdd: () => void;
  readonly onOpenDiary?: () => void;
}) {
  const { palette } = useTheme();
  const { height } = useWindowDimensions();
  const { top, bottom } = useDesignInsets();
  const available = Math.max(0, height - top(50) - bottom(90));
  const half = available / 2;
  const router = useRouter();
  const openAsk = useOpenAsk();
  const snap = useMoney();
  const { t } = useI18n();
  const { pulling, leave } = usePullToAdd(onQuickAdd);
  const onScroll = useHomePageScroll('today', pulling);
  const overscroll = useOverscrollPull('today', pulling);
  const shown = useHomePageShown();
  const ask = useAskReach();

  useFirstCatchRating();

  const trying = useTryingOn();
  const sheetShown = useSharedValue(trying ? 0 : 1);

  useEffect(() => {
    sheetShown.set(
      withTiming(trying ? 0 : 1, {
        duration: trying ? 150 : 300,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [trying, sheetShown]);

  const sheetFade = useAnimatedStyle(() => ({
    opacity: sheetShown.get(),
  }));

  return (
    <View style={{ flex: 1 }}>
      <PullDetector gesture={overscroll.gesture}>
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          scrollsToTop={shown}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          style={overscroll.style}
        >
          <TodayHero targetHeight={half} />

          <Animated.View
            style={[
              {
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                backgroundColor: palette.sheet,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.06)',
                paddingTop: 12,
                paddingHorizontal: 16,
                minHeight: half + bottom(90),
                paddingBottom: bottom(90),
                gap: 10,
              },
              sheetFade,
            ]}
          >
            <HoaMai />


            <View
              style={{
                flexDirection: 'row',
                gap: 10,
              }}
            >
              {([
                {
                  label: t('home.quick.income'),
                  icon: '+',
                  color: '#22a06b',
                  route: '/quick-add?face=in',
                },
                {
                  label: t('home.quick.expense'),
                  icon: '−',
                  color: '#e05a5a',
                  route: '/quick-add?face=out',
                },
                {
                  label: t('home.quick.photo'),
                  icon: 'camera',
                  color: '#528bd5',
                  route: '/scan',
                },
              ] as const).map((item) => (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => {
      if (item.icon !== 'camera') {
        router.push(item.route);
        return;
      }
      router.push('/photo-menu');
    }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 80,
                    backgroundColor: palette.cell,
                    borderRadius: 16,
                    paddingVertical: 12,
                    paddingHorizontal: 4,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <View
                    style={{
                      height: 30,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Symbol
                      name={
                        item.icon === 'camera'
                          ? 'photo_camera'
                          : item.icon === '+'
                            ? 'add'
                            : 'remove'
                      }
                      size={28}
                      color={item.color}
                    />
                  </View>

                  <Text
                    style={{
                      ...body(13, 600),
                      color: palette.ink,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <AlertsPausedCard />
            <FirstCatchCard />

            {ask.shown ? (
              <AskReachCard onPutAway={ask.putAway} />
            ) : null}

            <AskEntry onAsk={openAsk} />
          </Animated.View>
        </Animated.ScrollView>
      </PullDetector>

      <PullToAdd
        pull={pulling.pull}
        leave={leave}
        heading={t('quick.ticket', {
          no: String(snap.cycleSpends.length + 1).padStart(3, '0'),
        })}
        pullLabel={t('today.pull.add')}
        releaseLabel={t('today.pull.release')}
      />
    </View>
  );
}
