import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { useHomeDark } from '../../data/home-theme';
import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { haptics } from '../../ui/haptics';
import { HOME_TABS, TAB_META, type HomeTab } from './home-tabs';

export const TabBar = memo(function TabBar({
  active,
  onSelect,
  onReselect,
}: {
  readonly active: HomeTab;
  readonly onSelect: (tab: HomeTab) => void;
  readonly onReselect: () => void;
}) {
  const { t } = useI18n();
  const dark = useHomeDark();

  return (
    <View
      style={[
        styles.shadow,
        {
          backgroundColor: dark ? 'rgba(36,26,13,0.92)' : 'rgba(255,253,246,0.92)',
          shadowColor: dark ? '#000000' : '#5A4614',
        },
      ]}
    >
      <View style={[styles.glass, { borderColor: dark ? '#3A2C15' : '#EADFC6' }]}>
        <BlurView intensity={70} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <View
          style={[
            styles.tint,
            { backgroundColor: dark ? 'rgba(36,26,13,0.72)' : 'rgba(255,253,246,0.72)' },
          ]}
        />
        <View style={styles.tabs}>
          {HOME_TABS.map((tab) => {
            const selected = tab === active;
            const color = selected ? (dark ? '#f6bd60' : '#b96e04') : dark ? '#C4A97A' : '#7A6748';
            const label = tab === 'plan'
              ? t('tabs.report')
              : t(TAB_META[tab].label);

            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={label}
                onPress={() => {
                  if (selected) {
                    onReselect();
                    return;
                  }
                  haptics.tick();
                  onSelect(tab);
                }}
                style={({ pressed }) => [
                  styles.tab,
                  selected && { backgroundColor: dark ? '#3A2A10' : '#FCEFD2' },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Symbol
                  name={TAB_META[tab].icon}
                  size={24}
                  fill={selected ? 1 : 0}
                  weight={selected ? 500 : 400}
                  color={color}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.label, { color }]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
});

export function TabBarRow({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <View
      pointerEvents="box-none"
      style={styles.row}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  shadow: {
    flex: 1,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.8)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.10,
    shadowRadius: 16,
    elevation: 5,
  },
  glass: {
    flex: 1,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  tint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.58)',
  },
  tabs: {
    flex: 1,
    flexDirection: 'row',
    padding: 4,
  },
  tab: {
    flex: 1,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  selected: {
    backgroundColor: 'rgba(120,120,128,0.12)',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
