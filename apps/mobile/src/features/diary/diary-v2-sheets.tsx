import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import { photoUri } from '../../data/device-photo-files';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { displayCategoryName } from '../today/home-v2-model';
import { CategoryBadge, type V2Pal } from '../today/spendmate-v2-ui';
import { useI18n } from '../../i18n/i18n';
import {
  diaryDayLabel,
  diaryMoneyText,
  diarySourceLabel,
  diarySpendNote,
  diarySpendTitle,
  diaryTimeText,
  type DiaryPhotoSelection,
} from './diary-v2-model';
import { DiaryDetailRow, DiaryPhotoViewer, DiarySpendRow } from './diary-v2-parts';

interface SheetProps {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly categories: ReadonlyMap<string, CategoryRow>;
  readonly photosBySpend: ReadonlyMap<string, readonly string[]>;
  readonly onOpenSpend: (spend: SpendRow) => void;
  readonly onOpenPhoto: (selection: DiaryPhotoSelection) => void;
}

function SheetFrame({
  pal,
  dark,
  title,
  onClose,
  children,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}) {
  const { t } = useI18n();
  // Drawn inside the diary page, under the floating tab bar: its foot clears the bar.
  const { sheetBottom } = useDesignInsets();
  return (
    <View style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end' }}>
      <Animated.View
        entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: dark ? 'rgba(0,0,0,.58)' : 'rgba(43,27,2,.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('v2.common.close')}
          onPress={onClose}
          style={{ flex: 1 }}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(360).reduceMotion(ReduceMotion.System)}
        accessibilityViewIsModal
        style={{
          maxHeight: '93%',
          backgroundColor: pal.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: sheetBottom,
          boxShadow: '0 -18px 44px rgba(0,0,0,.25)',
        }}
      >
        <View
          style={{
            width: 42,
            height: 5,
            borderRadius: 99,
            backgroundColor: pal.line,
            alignSelf: 'center',
            marginBottom: 12,
          }}
        />
        <View style={{ minHeight: 34, justifyContent: 'center' }}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{ ...body(18, 800), color: pal.ink, textAlign: 'center', paddingHorizontal: 40 }}
          >
            {title}
          </Text>
          <PressScale
            scaleTo={0.88}
            accessibilityRole="button"
            accessibilityLabel={t('v2.common.close')}
            onPress={onClose}
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1.5,
              borderColor: pal.line,
              backgroundColor: pal.surface3,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="close" size={15} color={pal.ink2} />
          </PressScale>
        </View>
        {children}
      </Animated.View>
    </View>
  );
}

function DaySheet({
  day,
  spends,
  pal,
  dark,
  categories,
  photosBySpend,
  onClose,
  onOpenSpend,
  onOpenPhoto,
}: SheetProps & {
  readonly day: string;
  readonly spends: readonly SpendRow[];
  readonly onClose: () => void;
}) {
  const { t, language } = useI18n();
  const [mode, setMode] = useState<'list' | 'timeline'>('list');
  const total = spends.reduce((sum, spend) => sum + Math.abs(spend.amount), 0);
  const timeline = [...spends].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  return (
    <SheetFrame pal={pal} dark={dark} title={diaryDayLabel(day, language)} onClose={onClose}>
      <View style={{ alignItems: 'center', marginTop: 2, marginBottom: 12 }}>
        <Text style={{ ...body(11, 800), letterSpacing: 1.3, color: pal.ink3 }}>
          {t('v2.common.dayTotal')}
        </Text>
        <Text style={{ ...body(27, 800), fontWeight: '900', color: pal.red, marginTop: 2 }}>
          −{diaryMoneyText(total)}
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: pal.surface2,
          borderRadius: 999,
          padding: 4,
          gap: 2,
          marginBottom: 12,
        }}
      >
        {(
          [
            ['list', t('v2.common.listTab')],
            ['timeline', t('v2.common.timelineTab')],
          ] as const
        ).map(([value, label]) => {
          const selected = mode === value;
          return (
            <PressScale
              key={value}
              scaleTo={0.98}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                haptics.tick();
                setMode(value);
              }}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 999,
                alignItems: 'center',
                backgroundColor: selected ? pal.surface : 'transparent',
                boxShadow: selected ? '0 3px 10px rgba(90,55,0,.14)' : 'none',
              }}
            >
              <Text style={{ ...body(13, 700), color: selected ? pal.amberDeep : pal.ink2 }}>
                {label}
              </Text>
            </PressScale>
          );
        })}
      </View>
      <ScrollView
        style={{ maxHeight: 380 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 2 }}
      >
        <Animated.View key={mode} entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}>
          {mode === 'list'
            ? spends.map((spend, index) => (
                <DiarySpendRow
                  key={spend.id}
                  spend={spend}
                  category={categories.get(spend.categoryId)}
                  photo={undefined}
                  showPhoto={false}
                  pal={pal}
                  dark={dark}
                  last={index === spends.length - 1}
                  onPress={() => onOpenSpend(spend)}
                />
              ))
            : timeline.map((spend, index) => {
                const category = categories.get(spend.categoryId);
                const photos = photosBySpend.get(spend.id) ?? [];
                const title = diarySpendTitle(spend, category, language);
                return (
                  <View
                    key={spend.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingVertical: 9,
                      paddingLeft: 20,
                    }}
                  >
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: 5,
                        top: index === 0 ? '50%' : 0,
                        bottom: index === timeline.length - 1 ? '50%' : 0,
                        width: 2,
                        borderRadius: 1,
                        backgroundColor: pal.line,
                      }}
                    />
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: 1,
                        top: '50%',
                        marginTop: -4,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: pal.amber,
                        borderWidth: 2,
                        borderColor: pal.amberSoft,
                      }}
                    />
                    <Text style={{ ...body(12, 800), color: pal.amberDeep, width: 44 }}>
                      {diaryTimeText(spend.at)}
                    </Text>
                    {photos[0] ? (
                      <PressScale
                        scaleTo={0.93}
                        accessibilityRole="imagebutton"
                        accessibilityLabel={t('v2.diary.viewLargePhotoAt', {
                          time: diaryTimeText(spend.at),
                        })}
                        onPress={() => onOpenPhoto({ spend, name: photos[0] as string })}
                        style={{ width: 46, height: 46, borderRadius: 13 }}
                      >
                        <Image
                          source={{ uri: photoUri(photos[0]) }}
                          resizeMode="cover"
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 13,
                            borderWidth: 1,
                            borderColor: pal.line,
                            backgroundColor: pal.amberSoft,
                          }}
                        />
                        {photos.length > 1 ? (
                          <View
                            style={{
                              position: 'absolute',
                              right: -5,
                              bottom: -5,
                              minWidth: 22,
                              height: 22,
                              borderRadius: 11,
                              paddingHorizontal: 5,
                              backgroundColor: pal.amber,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 2,
                              borderColor: pal.surface,
                            }}
                          >
                            <Text style={{ ...body(10, 800), color: '#FFFFFF' }}>
                              +{photos.length - 1}
                            </Text>
                          </View>
                        ) : null}
                      </PressScale>
                    ) : (
                      <CategoryBadge category={category} dark={dark} size={46} />
                    )}
                    <PressScale
                      scaleTo={0.99}
                      accessibilityRole="button"
                      accessibilityLabel={t('v2.diary.rowA11yShort', {
                        title,
                        amount: diaryMoneyText(spend.amount),
                      })}
                      onPress={() => onOpenSpend(spend)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        paddingVertical: 4,
                        paddingHorizontal: 2,
                        borderRadius: 12,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={{ ...body(15, 700), color: pal.ink }}>
                          {title}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{ ...body(12, 500), color: pal.ink2, marginTop: 2 }}
                        >
                          {displayCategoryName(category, language)} ·{' '}
                          {diarySourceLabel(spend, language)}
                        </Text>
                      </View>
                      <Text style={{ ...body(15, 800), color: pal.red }}>
                        −{diaryMoneyText(spend.amount)}
                      </Text>
                    </PressScale>
                  </View>
                );
              })}
        </Animated.View>
      </ScrollView>
    </SheetFrame>
  );
}

function TransactionSheet({
  spend,
  pal,
  dark,
  categories,
  photosBySpend,
  onClose,
  onOpenPhoto,
}: Omit<SheetProps, 'onOpenSpend'> & {
  readonly spend: SpendRow;
  readonly onClose: () => void;
}) {
  const { t, language } = useI18n();
  const category = categories.get(spend.categoryId);
  const photos = photosBySpend.get(spend.id) ?? [];
  const title = diarySpendTitle(spend, category, language);
  const note = diarySpendNote(spend, category);
  return (
    <SheetFrame pal={pal} dark={dark} title={t('v2.diary.detailTitle')} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {photos[0] ? (
          <>
            <PressScale
              scaleTo={0.985}
              accessibilityRole="imagebutton"
              accessibilityLabel={t('v2.diary.viewLargePhoto')}
              onPress={() => onOpenPhoto({ spend, name: photos[0] as string })}
              style={{ borderRadius: 20, marginBottom: photos.length > 1 ? 10 : 16 }}
            >
              <Image
                source={{ uri: photoUri(photos[0]) }}
                resizeMode="cover"
                accessibilityLabel={t('v2.diary.photoA11y', { title })}
                style={{
                  width: '100%',
                  height: 212,
                  borderRadius: 20,
                  backgroundColor: pal.amberSoft,
                }}
              />
            </PressScale>
            {photos.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
              >
                {photos.map((name, index) => (
                  <PressScale
                    key={name}
                    scaleTo={0.94}
                    accessibilityRole="imagebutton"
                    accessibilityLabel={t('v2.diary.viewLargePhotoN', { n: index + 1 })}
                    onPress={() => onOpenPhoto({ spend, name })}
                    style={{ width: 58, height: 58, borderRadius: 14 }}
                  >
                    <Image
                      source={{ uri: photoUri(name) }}
                      resizeMode="cover"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 14,
                        backgroundColor: pal.amberSoft,
                      }}
                    />
                  </PressScale>
                ))}
              </ScrollView>
            ) : null}
          </>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 4, marginBottom: 14 }}>
            <CategoryBadge category={category} dark={dark} size={76} />
          </View>
        )}
        <Text
          accessibilityRole="header"
          style={{ ...body(19, 800), color: pal.ink, textAlign: 'center' }}
        >
          {title}
        </Text>
        <Text
          style={{
            ...body(30, 800),
            fontWeight: '900',
            color: pal.red,
            textAlign: 'center',
            marginTop: 4,
            marginBottom: 14,
          }}
        >
          −{diaryMoneyText(spend.amount)}
        </Text>
        <View style={{ borderTopWidth: 1, borderTopColor: pal.line }}>
          <DiaryDetailRow
            icon="category"
            label={t('v2.diary.rowCategory')}
            value={displayCategoryName(category, language)}
            pal={pal}
            dark={dark}
            category={category}
          />
          <DiaryDetailRow
            icon="schedule"
            label={t('v2.diary.rowDateTime')}
            value={`${diaryDayLabel(spend.day, language)} · ${diaryTimeText(spend.at)}`}
            pal={pal}
            dark={dark}
          />
          <DiaryDetailRow
            icon="note"
            label={t('v2.diary.rowNote')}
            value={note ?? t('v2.diary.noNote')}
            muted={!note}
            pal={pal}
            dark={dark}
          />
        </View>
        <PressScale
          scaleTo={0.975}
          accessibilityRole="button"
          onPress={onClose}
          style={{
            height: 48,
            marginTop: 16,
            borderRadius: 15,
            borderWidth: 1.5,
            borderColor: pal.line,
            backgroundColor: pal.surface3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(15, 700), color: pal.ink }}>{t('v2.common.close')}</Text>
        </PressScale>
      </ScrollView>
    </SheetFrame>
  );
}

export function DiaryOverlay({
  day,
  daySpends,
  spend,
  photo,
  pal,
  dark,
  categories,
  photosBySpend,
  onCloseDay,
  onCloseSpend,
  onClosePhoto,
  onOpenSpend,
  onOpenPhoto,
}: SheetProps & {
  readonly day: string | null;
  readonly daySpends: readonly SpendRow[];
  readonly spend: SpendRow | null;
  readonly photo: DiaryPhotoSelection | null;
  readonly onCloseDay: () => void;
  readonly onCloseSpend: () => void;
  readonly onClosePhoto: () => void;
}) {
  const visible = day !== null || spend !== null || photo !== null;
  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={photo ? onClosePhoto : spend ? onCloseSpend : onCloseDay}
    >
      <View style={{ flex: 1 }}>
        {day ? (
          <DaySheet
            day={day}
            spends={daySpends}
            pal={pal}
            dark={dark}
            categories={categories}
            photosBySpend={photosBySpend}
            onClose={onCloseDay}
            onOpenSpend={onOpenSpend}
            onOpenPhoto={onOpenPhoto}
          />
        ) : null}
        {spend ? (
          <TransactionSheet
            spend={spend}
            pal={pal}
            dark={dark}
            categories={categories}
            photosBySpend={photosBySpend}
            onClose={onCloseSpend}
            onOpenPhoto={onOpenPhoto}
          />
        ) : null}
        {photo ? (
          <DiaryPhotoViewer
            selection={photo}
            category={categories.get(photo.spend.categoryId)}
            onClose={onClosePhoto}
          />
        ) : null}
      </View>
    </Modal>
  );
}
