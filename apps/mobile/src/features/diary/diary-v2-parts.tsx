import { Image, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import { photoUri } from '../../data/device-photo-files';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { displayCategoryName } from '../today/home-v2-model';
import { CategoryBadge, type V2Pal } from '../today/spendmate-v2-ui';
import { useI18n } from '../../i18n/i18n';
import {
  diaryMoneyText,
  diarySourceLabel,
  diarySpendTitle,
  diaryTimeText,
  type DiaryPhotoSelection,
} from './diary-v2-model';

export function DiarySpendRow({
  spend,
  category,
  photo,
  pal,
  dark,
  showPhoto = true,
  last = false,
  onPress,
}: {
  readonly spend: SpendRow;
  readonly category: CategoryRow | undefined;
  readonly photo: string | undefined;
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly showPhoto?: boolean;
  readonly last?: boolean;
  readonly onPress: () => void;
}) {
  const { t, language } = useI18n();
  const title = diarySpendTitle(spend, category, language);
  return (
    <PressScale
      scaleTo={0.99}
      accessibilityRole="button"
      accessibilityLabel={t('v2.diary.rowA11y', {
        title,
        time: diaryTimeText(spend.at),
        category: displayCategoryName(category, language),
        amount: diaryMoneyText(spend.amount),
      })}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
      }}
    >
      {photo && showPhoto ? (
        <Image
          source={{ uri: photoUri(photo) }}
          resizeMode="cover"
          accessibilityLabel={t('v2.diary.photoA11y', { title })}
          style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: pal.amberSoft }}
        />
      ) : (
        <CategoryBadge category={category} dark={dark} size={44} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ ...body(15, 700), color: pal.ink }}>
          {title}
        </Text>
        <Text numberOfLines={1} style={{ ...body(12, 500), color: pal.ink2, marginTop: 2 }}>
          {diaryTimeText(spend.at)} · {displayCategoryName(category, language)} ·{' '}
          {diarySourceLabel(spend, language)}
        </Text>
      </View>
      <Text numberOfLines={1} style={{ ...body(15, 800), color: pal.red }}>
        −{diaryMoneyText(spend.amount)}
      </Text>
      {!last ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 70,
            right: 14,
            bottom: 0,
            height: 1,
            backgroundColor: pal.line,
          }}
        />
      ) : null}
    </PressScale>
  );
}

export function DiaryPhotoViewer({
  selection,
  category,
  onClose,
}: {
  readonly selection: DiaryPhotoSelection;
  readonly category: CategoryRow | undefined;
  readonly onClose: () => void;
}) {
  const { t, language } = useI18n();
  const { bottom, insets } = useDesignInsets();
  const { spend, name } = selection;
  const title = diarySpendTitle(spend, category, language);
  return (
    <Animated.View
      entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'rgba(18,11,2,.82)',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.closePhoto')}
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View
        pointerEvents="box-none"
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          paddingHorizontal: 18,
          paddingTop: insets.top + 76,
          paddingBottom: bottom(30),
        }}
      >
        <Pressable
          accessibilityRole="image"
          accessibilityLabel={t('v2.diary.photoSpendA11y', { title })}
          onPress={() => undefined}
          style={{ width: '100%', flex: 1, minHeight: 0 }}
        >
          <Image
            source={{ uri: photoUri(name) }}
            resizeMode="contain"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 20,
              boxShadow: '0 24px 54px rgba(0,0,0,.5)',
            }}
          />
        </Pressable>
        <Pressable
          accessibilityRole="text"
          onPress={() => undefined}
          style={{
            maxWidth: '100%',
            alignItems: 'center',
            backgroundColor: 'rgba(255,248,232,.1)',
            borderWidth: 1,
            borderColor: 'rgba(255,248,232,.16)',
            borderRadius: 16,
            paddingHorizontal: 18,
            paddingTop: 10,
            paddingBottom: 11,
          }}
        >
          <Text
            numberOfLines={2}
            style={{ ...body(15.5, 800), color: '#FFF7E6', textAlign: 'center' }}
          >
            {title}
          </Text>
          <Text style={{ ...body(13, 600), color: '#E8D9B8', marginTop: 3 }}>
            {diaryTimeText(spend.at)} ·{' '}
            <Text style={{ color: '#FF9D9F', fontWeight: '800' }}>
              −{diaryMoneyText(spend.amount).replace('đ', ' đ')}
            </Text>
          </Text>
        </Pressable>
      </View>
      <PressScale
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.closePhoto')}
        onPress={onClose}
        style={{
          position: 'absolute',
          top: insets.top + 52,
          right: 16,
          width: 40,
          height: 40,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: 'rgba(255,248,232,.22)',
          backgroundColor: 'rgba(255,248,232,.14)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name="close" size={19} color="#FFF7E6" />
      </PressScale>
    </Animated.View>
  );
}

export function DiaryDetailRow({
  icon,
  label,
  value,
  muted,
  pal,
  dark,
  category,
}: {
  readonly icon: 'category' | 'schedule' | 'note';
  readonly label: string;
  readonly value: string;
  readonly muted?: boolean;
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly category?: CategoryRow | undefined;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
        paddingVertical: 12,
        paddingHorizontal: 2,
        borderBottomWidth: 1,
        borderBottomColor: pal.line,
      }}
    >
      {icon === 'category' ? (
        <CategoryBadge category={category} dark={dark} size={34} />
      ) : (
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor:
              icon === 'schedule' ? (dark ? '#38300F' : '#FBF0C8') : dark ? '#2B2140' : '#E9E2F7',
          }}
        >
          <Symbol
            name={icon}
            size={17}
            color={
              icon === 'schedule' ? (dark ? '#E8C95A' : '#9A7200') : dark ? '#C0AEE8' : '#6D4FA1'
            }
          />
        </View>
      )}
      <Text style={{ ...body(13, 600), color: pal.ink2, width: 82 }}>{label}</Text>
      <Text
        style={{
          ...body(14, muted ? 500 : 700),
          color: muted ? pal.ink3 : pal.ink,
          flex: 1,
          minWidth: 0,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
