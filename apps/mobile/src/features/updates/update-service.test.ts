import { describe, expect, it } from '@jest/globals';

import {
  isNewerVersion,
  parseRelease,
  resolveInstalledVersion,
  shouldCheckForUpdate,
  CHECK_INTERVAL,
} from './update-service';

describe('SpendMate update versions', () => {
  it('detects a major update', () => {
    expect(isNewerVersion('3.0.0', '2.3.0')).toBe(true);
  });

  it('compares numbers rather than strings', () => {
    expect(isNewerVersion('3.10.0', '3.9.0')).toBe(true);
  });

  it('detects a patch update', () => {
    expect(isNewerVersion('3.0.1', '3.0.0')).toBe(true);
  });

  it('ignores the installed version', () => {
    expect(isNewerVersion('3.0.0', '3.0.0')).toBe(false);
  });

  it('rejects older versions', () => {
    expect(isNewerVersion('2.3.0', '3.0.0')).toBe(false);
  });

  it('rejects malformed versions', () => {
    expect(isNewerVersion('latest', '3.0.0')).toBe(false);
    expect(isNewerVersion('4.0.0-beta', '3.0.0')).toBe(false);
  });
});

describe('SpendMate release source', () => {
  const release = {
    version: '3.1.0',
    localizedDescription: 'Improvements',
    downloadURL:
      'https://github.com/nbhoang100/SpendMate/releases/download/spendmate-v3.1.0/SpendMate-3.1.0.ipa',
    size: 68000000,
  };

  const source = (bundleIdentifier: string, item = release) => ({
    apps: [{ bundleIdentifier, versions: [item] }],
  });

  it('accepts the official SpendMate release', () => {
    expect(
      parseRelease(source('com.nbhoang.spendmate')),
    ).toEqual(release);
  });

  it('rejects a different bundle identifier', () => {
    expect(() => parseRelease(source('other.app'))).toThrow();
  });

  it('rejects an unrelated download URL', () => {
    expect(() =>
      parseRelease(source('com.nbhoang.spendmate', {
        ...release,
        downloadURL: 'https://example.com/app.ipa',
      })),
    ).toThrow();
  });

  it('rejects invalid file sizes', () => {
    expect(() =>
      parseRelease(source('com.nbhoang.spendmate', {
        ...release,
        size: -1,
      })),
    ).toThrow();
  });

  it('rejects an empty source', () => {
    expect(() => parseRelease({})).toThrow();
  });
});


describe('SpendMate installed version', () => {
  it('prefers the bundled application version', () => {
    expect(resolveInstalledVersion('3.1.1', '9.0.0')).toBe('3.1.1');
  });

  it('falls back to the native version', () => {
    expect(resolveInstalledVersion(undefined, '3.1.0')).toBe('3.1.0');
  });

  it('rejects malformed bundled versions', () => {
    expect(resolveInstalledVersion('invalid', '3.1.0')).toBe('3.1.0');
  });

  it('rejects missing versions', () => {
    expect(resolveInstalledVersion(null, undefined)).toBe('');
  });

  it('rejects unsafe version numbers', () => {
    expect(resolveInstalledVersion(
      '999999999999999999999.0.0', '3.1.0',
    )).toBe('3.1.0');
  });
});

describe('SpendMate update interval', () => {
  const now = 2 * CHECK_INTERVAL;

  it('checks when no successful check is recorded', () => {
    expect(shouldCheckForUpdate(now, 0)).toBe(true);
  });

  it('waits for the successful check interval', () => {
    expect(shouldCheckForUpdate(now, now - 1000)).toBe(false);
  });

  it('checks after 24 hours', () => {
    expect(shouldCheckForUpdate(now, now - CHECK_INTERVAL)).toBe(true);
  });

  it('handles a clock change', () => {
    expect(shouldCheckForUpdate(now, now + 1000)).toBe(true);
  });

  it('handles invalid stored timestamps', () => {
    expect(shouldCheckForUpdate(now, NaN)).toBe(true);
  });
});
