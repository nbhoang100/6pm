import { maxCodeFromRoute } from '@6pm/domain';

import { requestHomeTab } from '../features/home/home-tab-request';
import { requestSettingsPanel } from '../features/settings/settings-panel-request';
import { allowedRoute } from '../features/links/allowed-route';
import { stripAppPrefix } from '../features/links/strip-app-prefix';

/**
 * Maps a link that opened the app onto one of its routes, before the router sees it. A file
 * opened in SpendMate from another app (a CSV or Excel export the system shares in) goes to
 * "Bring your history" — the only way `/import` is reached from outside; a scheme link naming
 * `/import` itself is refused by the allowlist. A Max code link
 * (`/app/r/<channel>?code=<code>`, which the site hands an Android phone) opens the Max
 * sheet with its channel and code. Every other external link goes through the allowlist
 * (`allowed-route`): Home (optionally a tab or Settings panel, as the widgets link), scan,
 * quick-add and a shared-pot invite; anything else lands on Home. A tab/panel link also asks
 * Home/Settings, if already open, to turn to it: the same link twice would otherwise change
 * nothing the router sees.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (/^file:\/\//i.test(path)) return `/import?uri=${encodeURIComponent(path)}`;
  const route = stripAppPrefix(path);
  const code = maxCodeFromRoute(route);
  if (code) {
    return code.code === null
      ? `/max?via=${code.channel}`
      : `/max?via=${code.channel}&code=${code.code}`;
  }
  const allowed = allowedRoute(route);
  if (allowed.tab !== null) requestHomeTab(allowed.tab);
  if (allowed.panel !== null) requestSettingsPanel(allowed.panel);
  return allowed.route;
}
