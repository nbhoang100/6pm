import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  SlideInDown,
} from 'react-native-reanimated';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import { photoUri } from '../../data/device-photo-files';
import { useI18n } from '../../i18n/i18n';
import { dayLabel } from '../../i18n/month-labels';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { displayCategoryName, spendTitle } from './home-v2-model';
import { CategoryBadge, V2Cat, v2Pal } from './spendmate-v2-ui';

const pad = (value: number) => String(value).padStart(2, '0');
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);
const moneyText = (amount: number) => `${Math.abs(amount).toLocaleString('vi-VN')}đ`;
const timeText = (iso: string) => {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function PhotoViewer({
  uri,
  title,
  subtitle,
  onClose,
}: {
  readonly uri: string;
  readonly title: string;
  readonly subtitle: string;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const { insets, sheetBottom } = useDesignInsets();
  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(10,6,2,.94)',
        paddingHorizontal: 18,
        paddingTop: insets.top + 64,
        paddingBottom: sheetBottom,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.closePhoto')}
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <PressScale
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.closePhoto')}
        onPress={onClose}
        style={{
          position: 'absolute',
          top: insets.top + 12,
          right: 18,
          zIndex: 2,
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: 'rgba(255,253,246,.16)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name="close" size={21} color="#FFFDF6" />
      </PressScale>
      <View pointerEvents="none" style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
        <Image
          source={{ uri }}
          resizeMode="contain"
          style={{ width: '100%', height: '76%', borderRadius: 24 }}
        />
        <View style={{ alignItems: 'center', gap: 3 }}>
          <Text
            numberOfLines={2}
            style={{ ...body(16, 800), color: '#FFFDF6', textAlign: 'center' }}
          >
            {title}
          </Text>
          <Text style={{ ...body(13, 600), color: 'rgba(255,253,246,.72)' }}>{subtitle}</Text>
        </View>
      </View>
    </View>
  );
}

export function DayDetail({
  day,
  spends,
  photosBySpend,
  categories,
  dark,
  gridHeight,
  onClose,
  onCamera,
  onAdd,
}: {
  readonly day: string;
  readonly spends: readonly SpendRow[];
  readonly photosBySpend: ReadonlyMap<string, readonly string[]>;
  readonly categories: ReadonlyMap<string, CategoryRow>;
  readonly dark: boolean;
  readonly gridHeight: number;
  readonly onClose: () => void;
  readonly onCamera: () => void;
  readonly onAdd: () => void;
}) {
  const { t, language } = useI18n();
  const pal = v2Pal(dark);
  // Drawn inside the home page, under the floating tab bar: its foot clears the bar.
  const { sheetBottom } = useDesignInsets();
  const [tab, setTab] = useState<'list' | 'timeline'>('list');
  const [viewing, setViewing] = useState<{
    uri: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const date = dateOfDay(day);
  const total = spends.reduce((sum, spend) => sum + Math.abs(spend.amount), 0);
  const title = dayLabel(date, language);

  return (
    <Animated.View
      accessibilityViewIsModal
      entering={FadeIn.duration(460)
        .easing(Easing.bezier(0.32, 0.72, 0.24, 1))
        .reduceMotion(ReduceMotion.System)}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        backgroundColor: dark ? 'rgba(0,0,0,.58)' : 'rgba(43,29,8,.38)',
        justifyContent: 'flex-end',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.closeDay')}
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <Animated.View
        entering={SlideInDown.duration(460)
          .easing(Easing.bezier(0.32, 0.72, 0.24, 1))
          .reduceMotion(ReduceMotion.System)}
        style={{
          backgroundColor: pal.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderWidth: 1,
          borderColor: pal.line,
          paddingHorizontal: 18,
          paddingTop: 14,
          paddingBottom: sheetBottom,
          gap: 12,
          boxShadow: pal.shadow,
        }}
      >
        <View
          style={{
            alignSelf: 'center',
            width: 42,
            height: 5,
            borderRadius: 3,
            backgroundColor: pal.surface2,
          }}
        />
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Text style={{ ...body(18, 800), color: pal.ink, textAlign: 'center' }}>{title}</Text>
          <Text style={{ ...body(11, 800), letterSpacing: 1.3, color: pal.ink3, marginTop: 6 }}>
            {t('v2.common.dayTotal')}
          </Text>
          <Text style={{ ...body(27, 800), fontWeight: '900', color: pal.red }}>
            {moneyText(total)}
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: pal.surface2,
            borderRadius: 999,
            padding: 4,
            gap: 2,
          }}
        >
          {(
            [
              ['list', t('v2.common.listTab')],
              ['timeline', t('v2.common.timelineTab')],
            ] as const
          ).map(([key, label]) => {
            const selected = tab === key;
            return (
              <PressScale
                key={key}
                scaleTo={0.98}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setTab(key)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 999,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? pal.surface : 'transparent',
                }}
              >
                <Text
                  style={{
                    ...body(13, 700),
                    color: selected ? pal.amberDeep : pal.ink2,
                  }}
                >
                  {label}
                </Text>
              </PressScale>
            );
          })}
        </View>

        <ScrollView
          style={{ height: gridHeight }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
        >
          {spends.length === 0 ? (
            <View
              style={{
                height: gridHeight,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <V2Cat width={76} />
              <Text style={{ ...body(14.5, 700), color: pal.ink2 }}>{t('v2.today.dayEmpty')}</Text>
            </View>
          ) : tab === 'list' ? (
            spends.map((spend) => {
              const category = categories.get(spend.categoryId);
              return (
                <View
                  key={spend.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 11,
                    backgroundColor: pal.surface3,
                    borderWidth: 1,
                    borderColor: pal.line,
                    borderRadius: 18,
                    padding: 11,
                  }}
                >
                  <CategoryBadge category={category} dark={dark} size={42} />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text numberOfLines={1} style={{ ...body(14.5, 800), color: pal.ink }}>
                      {spendTitle(spend, category, language)}
                    </Text>
                    <Text numberOfLines={1} style={{ ...body(12, 600), color: pal.ink2 }}>
                      {displayCategoryName(category, language)} · {timeText(spend.at)}
                    </Text>
                  </View>
                  <Text style={{ ...body(14.5, 800), color: pal.red }}>
                    −{moneyText(spend.amount)}
                  </Text>
                </View>
              );
            })
          ) : (
            spends.map((spend, index) => {
              const category = categories.get(spend.categoryId);
              const photos = photosBySpend.get(spend.id) ?? [];
              const title = spendTitle(spend, category, language);
              return (
                <View key={spend.id} style={{ flexDirection: 'row', gap: 10 }}>
                  <Text
                    style={{
                      ...body(12, 800),
                      color: pal.ink2,
                      width: 42,
                      paddingTop: 14,
                      textAlign: 'right',
                    }}
                  >
                    {timeText(spend.at)}
                  </Text>
                  <View style={{ width: 16, alignItems: 'center' }}>
                    <View
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 6,
                        marginTop: 15,
                        backgroundColor: pal.amber,
                        borderWidth: 2,
                        borderColor: pal.surface,
                        zIndex: 1,
                      }}
                    />
                    {index < spends.length - 1 ? (
                      <View
                        style={{
                          position: 'absolute',
                          top: 28,
                          bottom: -10,
                          width: 2,
                          borderRadius: 1,
                          backgroundColor: pal.line,
                        }}
                      />
                    ) : null}
                  </View>
                  <View
                    style={{
                      flex: 1,
                      minWidth: 0,
                      backgroundColor: pal.surface3,
                      borderWidth: 1,
                      borderColor: pal.line,
                      borderRadius: 18,
                      padding: 11,
                      gap: 9,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      {photos.length === 0 ? (
                        <CategoryBadge category={category} dark={dark} size={42} />
                      ) : null}
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text numberOfLines={1} style={{ ...body(14.5, 800), color: pal.ink }}>
                          {title}
                        </Text>
                        <Text numberOfLines={1} style={{ ...body(12, 600), color: pal.ink2 }}>
                          {displayCategoryName(category, language)} · {timeText(spend.at)}
                        </Text>
                      </View>
                      <Text style={{ ...body(14.5, 800), color: pal.red }}>
                        −{moneyText(spend.amount)}
                      </Text>
                    </View>
                    {photos.length > 0 ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                        {photos.map((name) => (
                          <PressScale
                            key={name}
                            scaleTo={0.96}
                            accessibilityRole="imagebutton"
                            accessibilityLabel={t('v2.today.viewPhoto', { title })}
                            onPress={() =>
                              setViewing({
                                uri: photoUri(name),
                                title,
                                subtitle: `${timeText(spend.at)} · −${moneyText(spend.amount)}`,
                              })
                            }
                            style={{
                              width: 58,
                              height: 58,
                              borderRadius: 14,
                              overflow: 'hidden',
                              borderWidth: 1,
                              borderColor: pal.line,
                              backgroundColor: pal.surface2,
                            }}
                          >
                            <Image
                              source={{ uri: photoUri(name) }}
                              resizeMode="cover"
                              style={{ width: '100%', height: '100%' }}
                            />
                          </PressScale>
                        ))}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <PressScale
            scaleTo={0.96}
            accessibilityRole="button"
            accessibilityLabel={t('v2.today.cameraForThisDay')}
            onPress={onCamera}
            style={{
              width: 54,
              height: 48,
              borderRadius: 16,
              backgroundColor: pal.surface3,
              borderWidth: 1.5,
              borderColor: pal.line,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="photo_camera" size={23} color={pal.ink} />
          </PressScale>
          <PressScale
            scaleTo={0.97}
            accessibilityRole="button"
            onPress={onAdd}
            style={{
              flex: 1,
              height: 48,
              borderRadius: 16,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              justifyContent: 'center',
              experimental_backgroundImage: pal.gradient,
              boxShadow: '0 10px 22px rgba(185,110,4,.32)',
            }}
          >
            <Symbol name="add" size={20} color="#FFFFFF" />
            <Text style={{ ...body(15, 800), color: '#FFFFFF' }}>
              {t('v2.today.addForThisDay')}
            </Text>
          </PressScale>
        </View>
      </Animated.View>
      {viewing ? <PhotoViewer {...viewing} onClose={() => setViewing(null)} /> : null}
    </Animated.View>
  );
}
