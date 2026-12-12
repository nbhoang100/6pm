import { isHomeTab, type HomeTab } from '../home/home-tabs';
import {
  isSettingsPanelRequest,
  type SettingsPanelRequest,
} from '../settings/settings-panel-request';

/**
 * The routes a link from outside the app may open. Everything else lands on Home:
 * a `spendmate://` link (or a universal link under `/app`) must not be able to walk
 * into Settings, backup, owed, dev tools or any other screen just by naming it.
 * Internal navigation never passes through here.
 *
 * Allowed, because something outside the app legitimately links there:
 * - Home, optionally on a tab (`/?tab=diary`) or a Settings panel
 *   (`/?tab=settings&panel=widget`) — the widgets.
 * - `/scan` and `/quick-add` — the widgets and Live Activity. Query strings are
 *   dropped, except a well-formed `day` on quick-add.
 * - `/together/<code>` — a shared-pot invite. Together is being removed (6.0.7
 *   stage 9); delete this entry with it.
 * The Max code link and a shared file are mapped by `+native-intent` itself, which
 * constructs those routes from validated parts rather than passing a path through.
 */
export interface AllowedRoute {
  readonly route: string;
  readonly tab: HomeTab | null;
  readonly panel: SettingsPanelRequest | null;
}

const HOME: AllowedRoute = { route: '/', tab: null, panel: null };

function queryValue(query: string, key: string): string | undefined {
  for (const pair of query.split('&')) {
    const eq = pair.indexOf('=');
    if (eq > 0 && pair.slice(0, eq) === key) {
      try {
        return decodeURIComponent(pair.slice(eq + 1));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/** The allowed route for an already prefix-stripped external path, or Home. */
export function allowedRoute(path: string): AllowedRoute {
  const hashAt = path.indexOf('#');
  const bare = hashAt >= 0 ? path.slice(0, hashAt) : path;
  const queryAt = bare.indexOf('?');
  const pathname = queryAt >= 0 ? bare.slice(0, queryAt) : bare;
  const query = queryAt >= 0 ? bare.slice(queryAt + 1) : '';

  if (pathname === '/' || pathname === '') {
    const tabValue = queryValue(query, 'tab');
    const tab = isHomeTab(tabValue) ? tabValue : null;
    const panelValue = queryValue(query, 'panel');
    const panel =
      tab === 'settings' && isSettingsPanelRequest(panelValue)
        ? panelValue
        : null;
    const params = [
      ...(tab === null ? [] : [`tab=${tab}`]),
      ...(panel === null ? [] : [`panel=${panel}`]),
    ];
    return {
      route: params.length === 0 ? '/' : `/?${params.join('&')}`,
      tab,
      panel,
    };
  }

  if (pathname === '/scan') return { route: '/scan', tab: null, panel: null };

  if (pathname === '/quick-add') {
    const day = queryValue(query, 'day');
    const validDay =
      day !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
    return {
      route: validDay === null ? '/quick-add' : `/quick-add?day=${validDay}`,
      tab: null,
      panel: null,
    };
  }

  const invite = /^\/together\/([A-Za-z0-9_-]{1,64})$/.exec(pathname);
  if (invite) {
    return { route: `/together/${invite[1]}`, tab: null, panel: null };
  }

  return HOME;
}
