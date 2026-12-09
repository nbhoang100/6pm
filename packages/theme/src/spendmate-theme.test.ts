import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_IDS,
  isThemeId,
  migrateThemeId,
  themeTokens,
} from './spendmate-theme';

describe('SpendMate Clean White', () => {
  it('has exactly one appearance', () => {
    expect(THEME_IDS).toEqual(['white']);
    expect(DEFAULT_THEME).toBe('white');
    expect(isThemeId('white')).toBe(true);
  });

  it('migrates every legacy appearance', () => {
    for (const id of [
      'basic', 'golden', 'lacquer', 'glaze',
      'riso', 'monsoon', 'cafe', 'neon',
      'expo', 'paper', 'lantern',
      'emerald', 'midnight', 'sand',
    ]) {
      expect(isThemeId(id)).toBe(false);
      expect(migrateThemeId(id)).toBe('white');
    }
  });

  it('handles missing or invalid settings', () => {
    for (const value of [
      null, undefined, '', 'unknown', 42, {},
    ]) {
      expect(migrateThemeId(value)).toBe('white');
    }
  });

  it('always uses a light appearance', () => {
    const t = themeTokens(DEFAULT_THEME);
    expect(t.dark).toBe(false);
    expect(t.background).toBe('#FFFFFF');
    expect(t.text).toBe('#171717');
  });

  it('provides valid colour tokens', () => {
    for (const [key, value] of Object.entries(themeTokens())) {
      if (key !== 'dark') {
        expect(value).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });
});
