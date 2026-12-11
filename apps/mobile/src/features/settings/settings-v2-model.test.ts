import { describe, expect, it } from '@jest/globals';
import type { CategoryRow } from '@6pm/domain';
import { languages, t } from '@6pm/i18n';

import { isSymbolName } from '../../ui/icons/symbol';
import { V2_CATEGORIES } from '../today/home-v2-model';
import {
  V2_CATEGORY_ICONS,
  V2_CURRENCIES,
  V2_LANGUAGE_CHOICES,
  V2_THEME_PREVIEWS,
  headerDateLine,
  languageChipLabel,
  normalizeCategoryName,
  settingsCategoryCells,
  validateCategoryName,
} from './settings-v2-model';

function category(partial: Partial<CategoryRow> & { readonly id: string }): CategoryRow {
  return {
    name: 'Khác',
    icon: 'grid_view',
    hue: 200,
    countsDaily: true,
    sort: 0,
    archivedAt: null,
    ...partial,
  };
}

describe('headerDateLine', () => {
  it('writes the date in Vietnamese, weekday capitalised', () => {
    expect(headerDateLine('2026-12-11')).toBe('Thứ Sáu · 11 tháng 12');
    expect(headerDateLine('2026-12-11', 'vi')).toBe('Thứ Sáu · 11 tháng 12');
    expect(headerDateLine('2026-12-12', 'vi')).toBe('Thứ Bảy · 12 tháng 12');
    expect(headerDateLine('2027-01-01', 'vi')).toBe('Thứ Sáu · 1 tháng 1');
  });

  it('writes the date in the app’s language, not always Vietnamese', () => {
    expect(headerDateLine('2026-12-11', 'en')).toBe('Friday · 11 December');
    expect(headerDateLine('2026-12-11', 'fr')).toBe('Vendredi · 11 décembre');
    expect(headerDateLine('2026-12-11', 'de')).toBe('Freitag · 11. Dezember');
  });
});

describe('V2_CURRENCIES', () => {
  it('lists seven currencies in sketch order, only VND selectable', () => {
    expect(V2_CURRENCIES.map((option) => option.code)).toEqual([
      'VND',
      'USD',
      'EUR',
      'JPY',
      'KRW',
      'CNY',
      'THB',
    ]);
    expect(V2_CURRENCIES.filter((option) => !option.comingSoon)).toEqual([
      expect.objectContaining({ code: 'VND', symbol: 'đ', nameKey: 'v2.settings.currency.vnd' }),
    ]);
    expect(V2_CURRENCIES.map((option) => t('vi', option.nameKey))).toEqual([
      'Đồng Việt Nam',
      'Đô la Mỹ',
      'Euro',
      'Yên Nhật',
      'Won Hàn Quốc',
      'Nhân dân tệ',
      'Baht Thái',
    ]);
  });
});

describe('V2_THEME_PREVIEWS', () => {
  it('lists the ten sketch themes in order, all coming soon', () => {
    expect(V2_THEME_PREVIEWS.map((theme) => theme.id)).toEqual([
      'honey',
      'peach',
      'dream',
      'sea',
      'leaf',
      'night',
      'sunset',
      'milkTea',
      'candy',
      'blackGold',
    ]);
    expect(V2_THEME_PREVIEWS.map((theme) => t('vi', theme.nameKey))).toEqual([
      'Nắng mật ong',
      'Hồng đào',
      'Tím mộng',
      'Xanh biển',
      'Xanh lá',
      'Đêm sao',
      'Cam hoàng hôn',
      'Trà sữa',
      'Kẹo ngọt',
      'Đen vàng',
    ]);
    for (const theme of V2_THEME_PREVIEWS) {
      expect(theme.bg).toContain('linear-gradient');
      expect(theme.hero).toContain('linear-gradient');
    }
  });
});

describe('V2_LANGUAGE_CHOICES', () => {
  it('is the phone first, then the ten languages 6pm speaks, in order', () => {
    expect(V2_LANGUAGE_CHOICES).toEqual([null, ...languages]);
    expect(V2_LANGUAGE_CHOICES).toHaveLength(11);
  });
});

describe('languageChipLabel', () => {
  it('follows the phone by default, else the language’s own name', () => {
    expect(languageChipLabel(null, () => 'English', 'Theo điện thoại')).toBe('Theo điện thoại');
    expect(
      languageChipLabel(
        'en',
        (language) => (language === 'en' ? 'English' : '?'),
        'Theo điện thoại',
      ),
    ).toBe('English');
  });
});

describe('V2_CATEGORY_ICONS', () => {
  it('offers 24 icons, the eight sketch ones first, every symbol shipped', () => {
    expect(V2_CATEGORY_ICONS).toHaveLength(24);
    expect(V2_CATEGORY_ICONS.slice(0, 8).map((option) => option.symbol)).toEqual(
      V2_CATEGORIES.map((spec) => spec.icon),
    );
    expect(new Set(V2_CATEGORY_ICONS.map((option) => option.id)).size).toBe(24);
    for (const option of V2_CATEGORY_ICONS) {
      expect(isSymbolName(option.symbol)).toBe(true);
      expect(t('vi', option.labelKey)).not.toBe('');
      expect(option.hue).toBeGreaterThanOrEqual(0);
    }
  });

  it('maps the sixteen extra icons to the symbols the task names', () => {
    const byId = new Map(V2_CATEGORY_ICONS.map((option) => [option.id, option.symbol]));
    expect(byId.get('coffee')).toBe('local_cafe');
    expect(byId.get('gift')).toBe('card_giftcard');
    expect(byId.get('paw')).toBe('pets');
    expect(byId.get('book')).toBe('menu_book');
    expect(byId.get('plane')).toBe('flight');
    expect(byId.get('phone')).toBe('smartphone');
    expect(byId.get('shirt')).toBe('checkroom');
    expect(byId.get('sport')).toBe('fitness_center');
    expect(byId.get('leaf')).toBe('eco');
    expect(byId.get('wallet')).toBe('account_balance_wallet');
    expect(byId.get('star')).toBe('star');
    expect(byId.get('cake')).toBe('cake');
    expect(byId.get('work')).toBe('work');
    expect(byId.get('game')).toBe('sports_esports');
    expect(byId.get('beauty')).toBe('spa');
    expect(byId.get('tag')).toBe('label');
  });
});

describe('validateCategoryName', () => {
  const others = [
    category({ id: 'food', name: 'Ăn uống' }),
    category({ id: 'other', name: 'Khác' }),
  ];

  it('rejects a blank name', () => {
    expect(validateCategoryName('', others)).toBe('empty');
    expect(validateCategoryName(normalizeCategoryName('   '), others)).toBe('empty');
  });

  it('rejects a duplicate ignoring case and accents of case', () => {
    expect(validateCategoryName('ăn uống', others)).toBe('duplicate');
    expect(validateCategoryName('KHÁC', others)).toBe('duplicate');
  });

  it('allows the category’s own name when editing it', () => {
    expect(validateCategoryName('Ăn uống', others, 'food')).toBeNull();
  });

  it('allows a fresh name', () => {
    expect(validateCategoryName('Cà phê', others)).toBeNull();
  });

  it('collapses whitespace before comparing', () => {
    expect(normalizeCategoryName('  Cà   phê ')).toBe('Cà phê');
  });
});

describe('settingsCategoryCells', () => {
  it('shows the eight sketch categories in order, then the person’s extras', () => {
    const rows = [
      category({ id: 'food', name: 'Ăn uống', icon: 'restaurant', sort: 0 }),
      category({ id: 'home', name: 'Nhà cửa', icon: 'home', sort: 1 }),
      category({ id: 'transport', name: 'Di chuyển', icon: 'directions_car', sort: 2 }),
      category({ id: 'shopping', name: 'Mua sắm', icon: 'shopping_bag', sort: 3 }),
      category({ id: 'fun', name: 'Giải trí', icon: 'music_note', sort: 4 }),
      category({ id: 'health', name: 'Sức khỏe', icon: 'favorite', sort: 5 }),
      category({ id: 'bills', name: 'Hóa đơn', icon: 'receipt_long', sort: 6 }),
      category({ id: 'other', name: 'Khác', icon: 'grid_view', sort: 7 }),
      category({ id: 'custom-1', name: 'Cà phê', icon: 'local_cafe', sort: 8 }),
    ];
    const cells = settingsCategoryCells(rows);
    expect(cells.map((cell) => cell.name)).toEqual([
      'Ăn uống',
      'Nhà cửa',
      'Di chuyển',
      'Mua sắm',
      'Giải trí',
      'Sức khỏe',
      'Hóa đơn',
      'Khác',
      'Cà phê',
    ]);
    expect(cells[8]?.symbol).toBe('local_cafe');
    expect(cells.every((cell) => cell.exists)).toBe(true);
  });

  it('marks a missing sketch category as not yet created', () => {
    const rows = [category({ id: 'food', name: 'Ăn uống', icon: 'restaurant', sort: 0 })];
    const cells = settingsCategoryCells(rows);
    expect(cells).toHaveLength(8);
    expect(cells[0]?.exists).toBe(true);
    expect(cells[1]?.name).toBe('Nhà cửa');
    expect(cells[1]?.exists).toBe(false);
  });

  it('leaves archived categories out of the grid', () => {
    const rows = [
      category({ id: 'food', name: 'Ăn uống', icon: 'restaurant', sort: 0 }),
      category({ id: 'gone', name: 'Cũ', icon: 'star', sort: 1, archivedAt: '2026-01-01' }),
    ];
    expect(settingsCategoryCells(rows).map((cell) => cell.name)).not.toContain('Cũ');
  });
});
