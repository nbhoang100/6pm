import { View } from 'react-native';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';
import type { DailyNumber } from '@6pm/domain';
import { NamePromptHost } from '../profile/name-prompt';
import { useFirstCatchRating } from '../rating/use-first-catch-rating';
import { HomeV2 } from './home-v2';

export function TodayPage({
  onOpenDiary: _onOpenDiary,
}: {
  readonly day: DailyNumber;
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly onQuickAdd: () => void;
  readonly onOpenDiary?: () => void;
}) {
  useFirstCatchRating();
  return (
    <View style={{ flex: 1 }}>
      <HomeV2 />
      <NamePromptHost />
    </View>
  );
}
