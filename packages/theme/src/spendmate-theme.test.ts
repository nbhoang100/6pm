import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_IDS,
  isThemeId,
  migrateThemeId,
  themeTokens,
} from './spendmate-theme';

describe('SpendMate themes', () => {
  it('offers exactly three themes', () => {
    expect(THEME_IDS).toEqual([
      'emerald', 'midnight', 'sand',
    ]);
  });

  it('keeps valid saved themes', () => {
    for (const id of THEME_IDS) {
      expect(isThemeId(id)).toBe(true);
      expect(migrateThemeId(id)).toBe(id);
    }
  });

  it('migrates all eleven legacy theme IDs', () => {
    const legacy = [
      'basic', 'golden', 'lacquer', 'glaze',
      'riso', 'monsoon', 'cafe', 'neon',
      'expo', 'paper', 'lantern',
    ];

    for (const id of legacy) {
      expect(isThemeId(id)).toBe(false);
      expect(isThemeId(migrateThemeId(id))).toBe(true);
    }
  });

  it('handles invalid settings safely', () => {
    for (const value of [
      null, undefined, '', 'unknown', 42, {},
    ]) {
      expect(migrateThemeId(value)).toBe(DEFAULT_THEME);
    }
  });

  it('uses complete shared colour tokens', () => {
    const keys = Object.keys(themeTokens(DEFAULT_THEME));

    for (const id of THEME_IDS) {
      const tokens = themeTokens(id);
      expect(Object.keys(tokens)).toEqual(keys);

      for (const [key, value] of Object.entries(tokens)) {
        if (key === 'dark') {
          expect(typeof value).toBe('boolean');
        } else {
          expect(value).toMatch(/^#[0-9A-F]{6}$/i);
        }
      }
    }
  });

  it('keeps the intended appearance', () => {
    expect(themeTokens('emerald').dark).toBe(true);
    expect(themeTokens('midnight').dark).toBe(true);
    expect(themeTokens('sand').dark).toBe(false);
  });
});
