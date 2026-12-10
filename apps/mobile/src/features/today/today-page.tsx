import { View } from 'react-native';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';
import type { DailyNumber } from '@6pm/domain';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { HomeCalendar } from './home-calendar';
import { NamePromptHost } from '../profile/name-prompt';
import { useFirstCatchRating } from '../rating/use-first-catch-rating';

export function TodayPage({
  onOpenDiary,
}: {
  readonly day: DailyNumber;
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly onQuickAdd: () => void;
  readonly onOpenDiary?: () => void;
}) {
  const { top, bottom } = useDesignInsets();
  useFirstCatchRating();

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#FAF5EC',
      paddingTop: top(68),
      paddingBottom: bottom(110),
      paddingHorizontal: 16,
    }}>
      <HomeCalendar targetHeight={0} {...(onOpenDiary ? { onOpenDiary } : {})} />
      <NamePromptHost />
    </View>
  );
}
