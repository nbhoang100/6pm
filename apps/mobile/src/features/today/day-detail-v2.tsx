import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import { photoUri } from '../../data/device-photo-files';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { displayCategoryName } from './home-v2-model';
import { CategoryBadge, V2Cat, v2Pal } from './spendmate-v2-ui';

const pad = (value: number) => String(value).padStart(2, '0');
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);
const moneyText = (amount: number) => `${Math.abs(amount).toLocaleString('vi-VN')}đ`;
const timeText = (iso: string) => {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const spendTitle = (spend: SpendRow, category: CategoryRow | undefined) =>
  spend.note?.trim() || spend.merchant?.trim() || displayCategoryName(category);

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
  const { bottom, insets } = useDesignInsets();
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
        paddingBottom: bottom(112),
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng ảnh"
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <PressScale
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel="Đóng ảnh"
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
  const pal = v2Pal(dark);
  const { bottom } = useDesignInsets();
  const [tab, setTab] = useState<'list' | 'timeline'>('list');
  const [viewing, setViewing] = useState<{
    uri: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const date = dateOfDay(day);
  const total = spends.reduce((sum, spend) => sum + Math.abs(spend.amount), 0);
  const weekday = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][
    date.getDay()
  ];

  return (
    <View
      accessibilityViewIsModal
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
        accessibilityLabel="Đóng chi tiết ngày"
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View
        style={{
          backgroundColor: pal.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderWidth: 1,
          borderColor: pal.line,
          paddingHorizontal: 18,
          paddingTop: 14,
          paddingBottom: bottom(112),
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ ...body(18, 800), fontWeight: '900', color: pal.ink }}>
              {weekday} · {date.getDate()} tháng {date.getMonth() + 1}
            </Text>
            <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
              {spends.length} khoản chi · {moneyText(total)}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: pal.amberSoft,
              borderRadius: 999,
              paddingHorizontal: 11,
              paddingVertical: 6,
            }}
          >
            <Text style={{ ...body(12, 800), color: pal.amberDeep }}>−{moneyText(total)}</Text>
          </View>
          <PressScale
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            onPress={onClose}
            style={{
              width: 33,
              height: 33,
              borderRadius: 17,
              backgroundColor: pal.surface3,
              borderWidth: 1,
              borderColor: pal.line,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="close" size={18} color={pal.ink} />
          </PressScale>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: pal.surface3,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 16,
            padding: 4,
            gap: 4,
          }}
        >
          {(
            [
              ['list', 'Danh sách'],
              ['timeline', 'Timeline'],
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
                  height: 38,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...(selected
                    ? { experimental_backgroundImage: pal.gradient }
                    : { backgroundColor: 'transparent' }),
                }}
              >
                <Text
                  style={{
                    ...body(14, 800),
                    color: selected ? '#FFFFFF' : pal.ink2,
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
              <Text style={{ ...body(14.5, 700), color: pal.ink2 }}>Ngày này chưa có chi tiêu</Text>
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
                      {spendTitle(spend, category)}
                    </Text>
                    <Text numberOfLines={1} style={{ ...body(12, 600), color: pal.ink2 }}>
                      {displayCategoryName(category)} · {timeText(spend.at)}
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
              const title = spendTitle(spend, category);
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
                          {displayCategoryName(category)} · {timeText(spend.at)}
                        </Text>
                      </View>
                      <Text style={{ ...body(14.5, 800), color: pal.red }}>
                        −{moneyText(spend.amount)}
                      </Text>
                    </View>
                    {photos.length > 0 ? (
                      <View style={{ flexDirection: 'row', gap: 7 }}>
                        {photos.slice(0, 3).map((name, photoIndex) => (
                          <PressScale
                            key={name}
                            scaleTo={0.96}
                            accessibilityRole="imagebutton"
                            accessibilityLabel={`Xem ảnh ${title}`}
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
                            {photoIndex === 2 && photos.length > 3 ? (
                              <View
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  backgroundColor: 'rgba(23,17,6,.58)',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Text style={{ ...body(14, 800), color: '#FFFFFF' }}>
                                  +{photos.length - 3}
                                </Text>
                              </View>
                            ) : null}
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
            accessibilityLabel="Chụp ảnh cho ngày này"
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
            <Text style={{ ...body(15, 800), color: '#FFFFFF' }}>Thêm chi tiêu ngày này</Text>
          </PressScale>
        </View>
      </View>
      {viewing ? <PhotoViewer {...viewing} onClose={() => setViewing(null)} /> : null}
    </View>
  );
}
