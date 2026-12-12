import { describe, expect, it } from '@jest/globals';

import { allowedRoute } from './allowed-route';

describe('routes an external link may open', () => {
  it('opens Home, on a tab or a Settings panel when asked', () => {
    expect(allowedRoute('/')).toEqual({ route: '/', tab: null, panel: null });
    expect(allowedRoute('/?tab=diary')).toEqual({
      route: '/?tab=diary',
      tab: 'diary',
      panel: null,
    });
    expect(allowedRoute('/?tab=settings&panel=widget')).toEqual({
      route: '/?tab=settings&panel=widget',
      tab: 'settings',
      panel: 'widget',
    });
  });

  it('drops unknown tabs, panels and other parameters', () => {
    expect(allowedRoute('/?tab=admin&panel=widget&next=/backup')).toEqual({
      route: '/',
      tab: null,
      panel: null,
    });
    expect(allowedRoute('/?tab=today&panel=widget')).toEqual({
      route: '/?tab=today',
      tab: 'today',
      panel: null,
    });
  });

  it('opens scan and quick-add, keeping only a well-formed day', () => {
    expect(allowedRoute('/scan?qr=1').route).toBe('/scan');
    expect(allowedRoute('/quick-add').route).toBe('/quick-add');
    expect(allowedRoute('/quick-add?day=2026-12-12').route).toBe(
      '/quick-add?day=2026-12-12',
    );
    expect(allowedRoute('/quick-add?day=tomorrow&face=in').route).toBe(
      '/quick-add',
    );
  });

  it('opens a shared-pot invite with a sane code only', () => {
    expect(allowedRoute('/together/AbC-123_x').route).toBe(
      '/together/AbC-123_x',
    );
    expect(allowedRoute('/together/..%2Fsettings').route).toBe('/');
    expect(allowedRoute('/together/').route).toBe('/');
  });

  it('sends every other route Home', () => {
    for (const path of [
      '/settings',
      '/backup',
      '/import?uri=file:///etc/passwd',
      '/owed',
      '/close',
      '/spend/abc',
      '/max?code=FREE',
      '/(dev)/tools',
      '/settings-security',
      'https://example.com/app/settings',
      '',
    ]) {
      const allowed = allowedRoute(path);
      expect(allowed.route).toBe(path === '' ? '/' : '/');
      expect(allowed.tab).toBeNull();
      expect(allowed.panel).toBeNull();
    }
  });
});
