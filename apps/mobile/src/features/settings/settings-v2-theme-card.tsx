import { Text, View } from 'react-native';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { V2Cat, type V2Pal } from '../today/spendmate-v2-ui';
import type { V2ThemePreview } from './settings-v2-model';

/**
 * One theme preview: a mini home screen in the theme's colours — brand and month pill,
 * a hero with the cat, two list rows and the tab bar — with its name and chip below.
 */
export function ThemePreviewCard({
  pal,
  theme,
  onPress,
}: {
  readonly pal: V2Pal;
  readonly theme: V2ThemePreview;
  readonly onPress: () => void;
}) {
  const { t } = useI18n();
  const themeName = t(theme.nameKey);
  return (
    <PressScale
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={t('v2.settings.themeComing', { name: themeName })}
      onPress={onPress}
      style={{
        borderWidth: 1,
        borderColor: pal.line,
        backgroundColor: pal.surface,
        borderRadius: 22,
        padding: 8,
        boxShadow: '0 4px 16px rgba(120,80,10,.05)',
      }}
    >
      <View
        style={{
          height: 192,
          borderRadius: 16,
          overflow: 'hidden',
          padding: 9,
          gap: 6,
          experimental_backgroundImage: theme.bg,
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ ...body(10, 800), color: theme.ink }}>
            Spend
            <Text style={{ color: theme.accent }}>Mate</Text>
          </Text>
          <View
            style={{
              backgroundColor: theme.surface,
              opacity: 0.85,
              paddingHorizontal: 6,
              paddingVertical: 4,
              borderRadius: 999,
            }}
          >
            <Text style={{ ...body(7.5, 800), color: theme.ink }}>Thg 12</Text>
          </View>
        </View>
        <View
          style={{
            height: 58,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 9,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            overflow: 'hidden',
            experimental_backgroundImage: theme.hero,
            boxShadow: '0 7px 16px rgba(0,0,0,.18)',
          }}
        >
          <View>
            <Text style={{ ...body(11, 800), color: '#ffffff', lineHeight: 14 }}>Đồng hành</Text>
            <Text style={{ ...body(11, 800), color: '#ffffff', lineHeight: 14 }}>chi tiêu</Text>
            <View
              style={{
                marginTop: 5,
                alignSelf: 'flex-start',
                backgroundColor: 'rgba(255,255,255,.28)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,.45)',
                paddingHorizontal: 6,
                paddingVertical: 3.5,
                borderRadius: 999,
              }}
            >
              <Text style={{ ...body(7, 800), color: '#ffffff' }}>cùng bạn</Text>
            </View>
          </View>
          <V2Cat width={38} />
        </View>
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: 13,
            paddingHorizontal: 9,
            paddingVertical: 6,
            gap: 5,
            boxShadow: '0 4px 12px rgba(0,0,0,.06)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 15,
                height: 15,
                borderRadius: 6,
                backgroundColor: theme.accent,
                opacity: 0.22,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="restaurant" size={10} color={theme.accent} />
            </View>
            <View
              style={{
                width: 42,
                height: 5,
                borderRadius: 99,
                backgroundColor: theme.ink,
                opacity: 0.5,
              }}
            />
            <Text style={{ ...body(7.5, 800), color: theme.accent, marginLeft: 'auto' }}>45k</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 15,
                height: 15,
                borderRadius: 6,
                backgroundColor: theme.accent2,
                opacity: 0.22,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="shopping_bag" size={10} color={theme.accent2} />
            </View>
            <View
              style={{
                width: 30,
                height: 5,
                borderRadius: 99,
                backgroundColor: theme.ink,
                opacity: 0.5,
              }}
            />
            <Text style={{ ...body(7.5, 800), color: theme.accent, marginLeft: 'auto' }}>120k</Text>
          </View>
        </View>
        <View
          style={{
            marginTop: 'auto',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            backgroundColor: theme.surface,
            opacity: 0.94,
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 4,
            boxShadow: '0 6px 16px rgba(0,0,0,.1)',
          }}
        >
          <Symbol name="calendar_month" size={13} color={theme.accent} />
          <Symbol name="trending_up" size={13} color={theme.ink} />
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              experimental_backgroundImage: theme.hero,
            }}
          >
            <Symbol name="add" size={11} color="#ffffff" />
          </View>
          <Symbol name="menu_book" size={13} color={theme.ink} />
          <Symbol name="settings" size={13} color={theme.ink} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 4, paddingTop: 9, paddingBottom: 3 }}>
        <Text numberOfLines={1} style={{ ...body(14.5, 800), color: pal.ink }}>
          {themeName}
        </Text>
        <View
          style={{
            marginTop: 6,
            alignSelf: 'flex-start',
            backgroundColor: pal.amberSoft,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 999,
          }}
        >
          <Text style={{ ...body(10.5, 800), color: pal.amberDeep }}>
            {t('v2.settings.comingSoon')}
          </Text>
        </View>
      </View>
    </PressScale>
  );
}
