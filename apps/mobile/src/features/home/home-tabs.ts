import type { SymbolName } from '../../ui/icons/symbols.generated';

export const HOME_TABS = ['today', 'plan', 'diary', 'settings'] as const;
export type HomeTab = (typeof HOME_TABS)[number];

export function isHomeTab(value: unknown): value is HomeTab {
  return typeof value === 'string' && (HOME_TABS as readonly string[]).includes(value);
}

export const TAB_META: Record<
  HomeTab,
  { readonly icon: SymbolName; readonly label: 'tabs.today' | 'tabs.plan' | 'tabs.diary' | 'home.settings' }
> = {
  today: { icon: 'wb_twilight', label: 'tabs.today' },
  plan: { icon: 'donut_large', label: 'tabs.plan' },
  diary: { icon: 'auto_stories', label: 'tabs.diary' },
  settings: { icon: 'tune', label: 'home.settings' },
};

/** Scroll offset after which the compact top bar fades in (Today has its tall hero to clear). */
export const NAV_AFTER: Record<HomeTab, number> = { today: 250, plan: 40, diary: 40, settings: 40 };
