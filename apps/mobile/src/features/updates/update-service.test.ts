import { describe, expect, it } from '@jest/globals';

import {
  isNewerVersion,
  parseRelease,
  parseUpdateState,
  resolveInstalledVersion,
  shouldCheckForUpdate,
  updateRequirement,
  CHECK_INTERVAL,
  UPDATE_GRACE_PERIOD,
  type AppRelease,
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

describe('SpendMate update requirement', () => {
  const release: AppRelease = {
    version: '6.1.0',
    localizedDescription: 'Improvements',
    downloadURL:
      'https://github.com/nbhoang100/SpendMate/releases/download/spendmate-v6.1.0/SpendMate-6.1.0.ipa',
    size: 68000000,
  };
  const seen = 1_000_000_000_000;

  it('requires nothing when already current', () => {
    expect(updateRequirement(release, '6.1.0', seen, seen)).toBe('none');
    expect(updateRequirement(release, '6.2.0', seen, seen)).toBe('none');
  });

  it('stays optional during the grace period', () => {
    expect(updateRequirement(release, '6.0.6', seen, seen)).toBe('optional');
    expect(
      updateRequirement(release, '6.0.6', seen + UPDATE_GRACE_PERIOD - 1, seen),
    ).toBe('optional');
  });

  it('requires the update once the grace period passes', () => {
    expect(
      updateRequirement(release, '6.0.6', seen + UPDATE_GRACE_PERIOD, seen),
    ).toBe('required');
  });

  it('never blocks on an unknown or future first sight', () => {
    expect(updateRequirement(release, '6.0.6', seen, 0)).toBe('optional');
    expect(updateRequirement(release, '6.0.6', seen, NaN)).toBe('optional');
    expect(
      updateRequirement(release, '6.0.6', seen, seen + UPDATE_GRACE_PERIOD),
    ).toBe('optional');
  });

  it('only requires phones below a declared minVersion', () => {
    const floored = { ...release, minVersion: '6.0.0' };
    const afterGrace = seen + UPDATE_GRACE_PERIOD;
    expect(updateRequirement(floored, '6.0.6', afterGrace, seen)).toBe('optional');
    expect(updateRequirement(floored, '6.0.0', afterGrace, seen)).toBe('optional');
    expect(updateRequirement(floored, '5.0.5', afterGrace, seen)).toBe('required');
    expect(updateRequirement(floored, '5.0.5', seen, seen)).toBe('optional');
  });
});

describe('SpendMate release minVersion', () => {
  const release = {
    version: '6.1.0',
    localizedDescription: 'Improvements',
    downloadURL:
      'https://github.com/nbhoang100/SpendMate/releases/download/spendmate-v6.1.0/SpendMate-6.1.0.ipa',
    size: 68000000,
  };
  const source = (item: object) => ({
    apps: [{ bundleIdentifier: 'com.nbhoang.spendmate', versions: [item] }],
  });

  it('accepts a valid minVersion', () => {
    expect(parseRelease(source({ ...release, minVersion: '6.0.0' }))).toEqual({
      ...release,
      minVersion: '6.0.0',
    });
  });

  it('rejects a malformed minVersion', () => {
    expect(() =>
      parseRelease(source({ ...release, minVersion: 'latest' })),
    ).toThrow();
  });

  it('rejects a minVersion above the release itself', () => {
    expect(() =>
      parseRelease(source({ ...release, minVersion: '6.2.0' })),
    ).toThrow();
  });
});

describe('SpendMate stored update state', () => {
  it('round-trips a stored state', () => {
    const state = { lastCheckAt: 123, seenVersion: '6.1.0', firstSeenAt: 456 };
    expect(parseUpdateState(JSON.stringify(state))).toEqual(state);
  });

  it('treats unreadable state as no state', () => {
    const empty = { lastCheckAt: 0, seenVersion: '', firstSeenAt: 0 };
    expect(parseUpdateState(null)).toEqual(empty);
    expect(parseUpdateState('not json')).toEqual(empty);
    expect(parseUpdateState('[1,2]')).toEqual(empty);
  });

  it('drops invalid fields instead of trusting them', () => {
    expect(
      parseUpdateState(
        JSON.stringify({ lastCheckAt: -5, seenVersion: 'x', firstSeenAt: 'now' }),
      ),
    ).toEqual({ lastCheckAt: 0, seenVersion: '', firstSeenAt: 0 });
  });
});
