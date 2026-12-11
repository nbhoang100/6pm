/** The panels a link can open Settings on: the widget's link asks for Cài đặt widget. */
export type SettingsPanelRequest =
  | 'categories'
  | 'language'
  | 'privacy'
  | 'themes'
  | 'analysis'
  | 'qrBanks'
  | 'utilities'
  | 'widget';

const PANELS: readonly string[] = [
  'categories',
  'language',
  'privacy',
  'themes',
  'analysis',
  'qrBanks',
  'utilities',
  'widget',
];

export function isSettingsPanelRequest(value: string | undefined): value is SettingsPanelRequest {
  return value !== undefined && PANELS.includes(value);
}

const listeners = new Set<(panel: SettingsPanelRequest) => void>();
/**
 * A panel asked for before Settings mounted waits here: Settings takes it when it mounts,
 * so a widget's link lands on the panel even when the app was on another tab.
 */
let pending: SettingsPanelRequest | null = null;

/**
 * Asks Settings, already open, to show a panel: a widget's link (`/app?tab=settings&panel=widget`)
 * reaches the route it is on as a new parameter, not as a new screen.
 */
export function requestSettingsPanel(panel: SettingsPanelRequest): void {
  pending = panel;
  for (const listener of listeners) listener(panel);
}

/** Settings takes the panel asked for while it was away; nothing after the first take. */
export function takePendingSettingsPanel(): SettingsPanelRequest | null {
  const panel = pending;
  pending = null;
  return panel;
}

/** Settings listens for a panel being asked for; returns the way to stop. */
export function onSettingsPanelRequest(
  listener: (panel: SettingsPanelRequest) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
