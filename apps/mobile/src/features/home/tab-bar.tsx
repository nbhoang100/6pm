import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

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

  return (
    <View style={styles.shadow}>
      <View style={styles.glass}>
        <BlurView
          intensity={70}
          tint="light"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tint} />
        <View style={styles.tabs}>
          {HOME_TABS.map((tab) => {
            const selected = tab === active;
            const color = selected ? '#007AFF' : '#636366';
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
                  selected && styles.selected,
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
