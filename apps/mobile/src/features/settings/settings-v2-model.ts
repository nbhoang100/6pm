import type { CategoryRow } from '@6pm/domain';
import type { Language } from '@6pm/i18n';

import { symbolCodepoints, type SymbolName } from '../../ui/icons/symbols.generated';
import {
  displayCategoryName,
  resolveV2Categories,
  specForCategory,
  type V2CategorySpec,
} from '../today/home-v2-model';

/** The seven pastel badge tones of the item 5 sketch, light and dark. */
export type V2BadgeTone = 'amber' | 'peach' | 'mint' | 'pink' | 'blue' | 'purple' | 'tan';

export interface BadgePair {
  readonly bg: string;
  readonly fg: string;
}

const BADGE_PAIRS: Readonly<Record<V2BadgeTone, { readonly light: BadgePair; readonly dark: BadgePair }>> = {
  amber: {
    light: { bg: '#FCEFD2', fg: '#B96E04' },
    dark: { bg: '#3A2A10', fg: '#F6BD60' },
  },
  peach: {
    light: { bg: '#FDE8D7', fg: '#C75B12' },
    dark: { bg: '#3D2712', fg: '#F2A65A' },
  },
  mint: {
    light: { bg: '#DDF0EA', fg: '#1F7A6D' },
    dark: { bg: '#17332E', fg: '#7FD1BE' },
  },
  pink: {
    light: { bg: '#FBE0E6', fg: '#B83A5E' },
    dark: { bg: '#3A1E28', fg: '#F19AB4' },
  },
  blue: {
    light: { bg: '#DDEBF7', fg: '#2F6FA3' },
    dark: { bg: '#1B2E40', fg: '#8FC3E8' },
  },
  purple: {
    light: { bg: '#E9E2F7', fg: '#6D4FA1' },
    dark: { bg: '#2B2140', fg: '#C0AEE8' },
  },
  tan: {
    light: { bg: '#EDE6DA', fg: '#7A6748' },
    dark: { bg: '#322A1C', fg: '#C4A97A' },
  },
};

export function badgePair(tone: V2BadgeTone, dark: boolean): BadgePair {
  const pair = BADGE_PAIRS[tone];
  return dark ? pair.dark : pair.light;
}

/** The pastel pair of one of the eight sketch categories, light and dark. */
export interface CategoryPastel {
  readonly lightBg: string;
  readonly lightFg: string;
  readonly darkBg: string;
  readonly darkFg: string;
  readonly hue: number;
}

/** The neutral "Khác" pastel, also the fallback for an unknown pastel key. */
export const OTHER_PASTEL: CategoryPastel = {
  lightBg: '#EDE6DA',
  lightFg: '#7A6748',
  darkBg: '#322A1C',
  darkFg: '#C4A97A',
  hue: 200,
};

export const CATEGORY_PASTELS: Readonly<Record<string, CategoryPastel>> = {
  food: { lightBg: '#FDE8D7', lightFg: '#C75B12', darkBg: '#3D2712', darkFg: '#F2A65A', hue: 45 },
  home: { lightBg: '#E3EFD9', lightFg: '#4E7A3A', darkBg: '#22331A', darkFg: '#A9D18E', hue: 140 },
  transport: { lightBg: '#DDEBF7', lightFg: '#2F6FA3', darkBg: '#1B2E40', darkFg: '#8FC3E8', hue: 245 },
  shopping: { lightBg: '#FBE0E6', lightFg: '#B83A5E', darkBg: '#3A1E28', darkFg: '#F19AB4', hue: 300 },
  fun: { lightBg: '#E9E2F7', lightFg: '#6D4FA1', darkBg: '#2B2140', darkFg: '#C0AEE8', hue: 85 },
  health: { lightBg: '#DDF0EA', lightFg: '#1F7A6D', darkBg: '#17332E', darkFg: '#7FD1BE', hue: 175 },
  bills: { lightBg: '#FBF0C8', lightFg: '#9A7200', darkBg: '#38300F', darkFg: '#E8C95A', hue: 50 },
  other: OTHER_PASTEL,
};

export function pastelForKey(key: string): CategoryPastel {
  return CATEGORY_PASTELS[key] ?? OTHER_PASTEL;
}

export function pastelOfSpec(spec: V2CategorySpec): CategoryPastel {
  return pastelForKey(spec.key);
}

/** The header's date, always Vietnamese: "Thứ Sáu · 11 tháng 12". */
export function headerDateLine(today: string): string {
  const date = new Date(`${today}T12:00:00`);
  const weekday = new Intl.DateTimeFormat('vi', { weekday: 'long' }).format(date);
  const capitalised = weekday.charAt(0).toLocaleUpperCase('vi-VN') + weekday.slice(1);
  return `${capitalised} · ${date.getDate()} tháng ${date.getMonth() + 1}`;
}

/* ------------------------------------------------------------------ */
/* Đơn vị tiền: only VND is real; the rest are "Đang cập nhật".        */
/* ------------------------------------------------------------------ */

export interface V2CurrencyOption {
  readonly code: string;
  readonly symbol: string;
  readonly name: string;
  readonly tone: V2BadgeTone;
  /** False only for VND: the one currency SpendMate really uses. */
  readonly comingSoon: boolean;
}

export const V2_CURRENCIES: readonly V2CurrencyOption[] = [
  { code: 'VND', symbol: 'đ', name: 'Đồng Việt Nam', tone: 'mint', comingSoon: false },
  { code: 'USD', symbol: '$', name: 'Đô la Mỹ', tone: 'blue', comingSoon: true },
  { code: 'EUR', symbol: '€', name: 'Euro', tone: 'purple', comingSoon: true },
  { code: 'JPY', symbol: '¥', name: 'Yên Nhật', tone: 'pink', comingSoon: true },
  { code: 'KRW', symbol: '₩', name: 'Won Hàn Quốc', tone: 'peach', comingSoon: true },
  { code: 'CNY', symbol: '¥', name: 'Nhân dân tệ', tone: 'amber', comingSoon: true },
  { code: 'THB', symbol: '฿', name: 'Baht Thái', tone: 'tan', comingSoon: true },
];

/* ------------------------------------------------------------------ */
/* Ngôn ngữ: follow the phone, or one of the ten languages 6pm speaks. */
/* ------------------------------------------------------------------ */

/** A language choice: null follows the phone, the sketch's first row. */
export type V2LanguageChoice = Language | null;

export const V2_LANGUAGE_CHOICES: readonly V2LanguageChoice[] = [
  null,
  'en',
  'vi',
  'zh-Hans',
  'ja',
  'ko',
  'th',
  'id',
  'es',
  'fr',
  'de',
];

/** The chip on the Ngôn ngữ row: "Theo điện thoại" or the language's own name. */
export function languageChipLabel(
  choice: V2LanguageChoice,
  ownName: (language: Language) => string,
): string {
  return choice === null ? 'Theo điện thoại' : ownName(choice);
}

/* ------------------------------------------------------------------ */
/* Tuỳ chọn theme: ten previews, all "Đang cập nhật".                   */
/* ------------------------------------------------------------------ */

export interface V2ThemePreview {
  readonly name: string;
  readonly bg: string;
  readonly hero: string;
  readonly surface: string;
  readonly ink: string;
  readonly accent: string;
  readonly accent2: string;
  readonly cat: string;
  readonly cat2: string;
}

export const V2_THEME_PREVIEWS: readonly V2ThemePreview[] = [
  { name: 'Nắng mật ong', bg: 'linear-gradient(160deg,#FFF6DE,#FFE3A3)', hero: 'linear-gradient(125deg,#D97706,#F59E0B 55%,#FBBF24)', surface: '#FFFDF6', ink: '#7C4A03', accent: '#D97706', accent2: '#EA580C', cat: '#FFD166', cat2: '#F2A93B' },
  { name: 'Hồng đào', bg: 'linear-gradient(160deg,#FFF3F5,#FFD9E2)', hero: 'linear-gradient(125deg,#E11D63,#FB7185 55%,#F9A8D4)', surface: '#FFF9FA', ink: '#831843', accent: '#DB2777', accent2: '#F97316', cat: '#FFC2D1', cat2: '#FB8FAB' },
  { name: 'Tím mộng', bg: 'linear-gradient(160deg,#F4EFFF,#DED1FF)', hero: 'linear-gradient(125deg,#6D28D9,#9333EA 55%,#C084FC)', surface: '#FBF8FF', ink: '#4C1D95', accent: '#7C3AED', accent2: '#DB2777', cat: '#D8B4FE', cat2: '#B07FE8' },
  { name: 'Xanh biển', bg: 'linear-gradient(160deg,#EAF7FF,#BEE7FD)', hero: 'linear-gradient(125deg,#0369A1,#0284C7 55%,#38BDF8)', surface: '#F8FCFF', ink: '#0C4A6E', accent: '#0284C7', accent2: '#0D9488', cat: '#A5D8FF', cat2: '#5FB2E8' },
  { name: 'Xanh lá', bg: 'linear-gradient(160deg,#EFF9E4,#CDEBC0)', hero: 'linear-gradient(125deg,#15803D,#22C55E 55%,#86EFAC)', surface: '#FAFFF7', ink: '#14532D', accent: '#16A34A', accent2: '#CA8A04', cat: '#BDE8A8', cat2: '#7CC463' },
  { name: 'Đêm sao', bg: 'linear-gradient(165deg,#0B1026,#1E1B4B 60%,#312E81)', hero: 'linear-gradient(125deg,#3730A3,#6D28D9 60%,#9333EA)', surface: '#232946', ink: '#E0E7FF', accent: '#FBBF24', accent2: '#38BDF8', cat: '#FFD166', cat2: '#F2A93B' },
  { name: 'Cam hoàng hôn', bg: 'linear-gradient(160deg,#FFF4E8,#FFD9B8)', hero: 'linear-gradient(125deg,#C2410C,#F97316 55%,#FBBF24)', surface: '#FFFAF5', ink: '#7C2D12', accent: '#EA580C', accent2: '#DB2777', cat: '#FFBE8A', cat2: '#F28C4B' },
  { name: 'Trà sữa', bg: 'linear-gradient(160deg,#FAF0E1,#EBD5B8)', hero: 'linear-gradient(125deg,#96613A,#B07D4F 55%,#D2A679)', surface: '#FFF9F1', ink: '#5C3D21', accent: '#96613A', accent2: '#B45309', cat: '#EAC79C', cat2: '#C99A63' },
  { name: 'Kẹo ngọt', bg: 'linear-gradient(150deg,#FFE4F1,#E4E9FF 55%,#D9F6FF)', hero: 'linear-gradient(125deg,#EC4899,#8B5CF6 55%,#06B6D4)', surface: '#FFFFFF', ink: '#701A4D', accent: '#DB2777', accent2: '#0891B2', cat: '#FFC2E0', cat2: '#F78FBF' },
  { name: 'Đen vàng', bg: 'linear-gradient(165deg,#0A0A0A,#262626)', hero: 'linear-gradient(125deg,#B45309,#F59E0B 55%,#FDE68A)', surface: '#1F1F1F', ink: '#FDE68A', accent: '#F59E0B', accent2: '#FDE68A', cat: '#FFD166', cat2: '#E8A33D' },
];

/* ------------------------------------------------------------------ */
/* Danh mục: the 24 icons of the add/edit sheet, in sketch order.      */
/* ------------------------------------------------------------------ */

export interface V2CategoryIconOption {
  readonly id: string;
  readonly label: string;
  readonly symbol: SymbolName;
  /** Which of the eight sketch pastels this icon wears. */
  readonly pastelKey: string;
  readonly hue: number;
}

/** The default icon of the add sheet: "Nhãn", the last of the 24. */
export const TAG_ICON_OPTION: V2CategoryIconOption = {
  id: 'tag',
  label: 'Nhãn',
  symbol: 'label',
  pastelKey: 'bills',
  hue: 50,
};

export const V2_CATEGORY_ICONS: readonly V2CategoryIconOption[] = [
  { id: 'food', label: 'Ăn uống', symbol: 'restaurant', pastelKey: 'food', hue: 45 },
  { id: 'home', label: 'Nhà cửa', symbol: 'home', pastelKey: 'home', hue: 140 },
  { id: 'move', label: 'Di chuyển', symbol: 'directions_car', pastelKey: 'transport', hue: 245 },
  { id: 'shop', label: 'Mua sắm', symbol: 'shopping_bag', pastelKey: 'shopping', hue: 300 },
  { id: 'fun', label: 'Giải trí', symbol: 'music_note', pastelKey: 'fun', hue: 85 },
  { id: 'health', label: 'Sức khỏe', symbol: 'favorite', pastelKey: 'health', hue: 175 },
  { id: 'bill', label: 'Hóa đơn', symbol: 'receipt_long', pastelKey: 'bills', hue: 50 },
  { id: 'other', label: 'Khác', symbol: 'grid_view', pastelKey: 'other', hue: 200 },
  { id: 'coffee', label: 'Cà phê', symbol: 'local_cafe', pastelKey: 'food', hue: 45 },
  { id: 'gift', label: 'Quà tặng', symbol: 'card_giftcard', pastelKey: 'shopping', hue: 300 },
  { id: 'paw', label: 'Thú cưng', symbol: 'pets', pastelKey: 'other', hue: 200 },
  { id: 'book', label: 'Học tập', symbol: 'menu_book', pastelKey: 'fun', hue: 85 },
  { id: 'plane', label: 'Du lịch', symbol: 'flight', pastelKey: 'transport', hue: 245 },
  { id: 'phone', label: 'Điện thoại', symbol: 'smartphone', pastelKey: 'other', hue: 200 },
  { id: 'shirt', label: 'Quần áo', symbol: 'checkroom', pastelKey: 'shopping', hue: 300 },
  { id: 'sport', label: 'Thể thao', symbol: 'fitness_center', pastelKey: 'health', hue: 175 },
  { id: 'leaf', label: 'Cây xanh', symbol: 'eco', pastelKey: 'home', hue: 140 },
  { id: 'wallet', label: 'Ví tiền', symbol: 'account_balance_wallet', pastelKey: 'bills', hue: 50 },
  { id: 'star', label: 'Ngôi sao', symbol: 'star', pastelKey: 'bills', hue: 50 },
  { id: 'cake', label: 'Bánh ngọt', symbol: 'cake', pastelKey: 'shopping', hue: 300 },
  { id: 'work', label: 'Công việc', symbol: 'work', pastelKey: 'other', hue: 200 },
  { id: 'game', label: 'Trò chơi', symbol: 'sports_esports', pastelKey: 'fun', hue: 85 },
  { id: 'beauty', label: 'Làm đẹp', symbol: 'spa', pastelKey: 'fun', hue: 85 },
  TAG_ICON_OPTION,
];

export function iconOptionById(id: string): V2CategoryIconOption {
  return V2_CATEGORY_ICONS.find((option) => option.id === id) ?? TAG_ICON_OPTION;
}

export function iconOptionBySymbol(symbol: string): V2CategoryIconOption | undefined {
  return V2_CATEGORY_ICONS.find((option) => option.symbol === symbol);
}

/** The pastel pair an icon wears: its picker's pair, or amber for an unknown icon. */
export function pastelForIcon(symbol: string, dark: boolean): BadgePair {
  const option = iconOptionBySymbol(symbol);
  const pastel = option ? CATEGORY_PASTELS[option.pastelKey] : undefined;
  if (!pastel) return badgePair('amber', dark);
  return dark ? { bg: pastel.darkBg, fg: pastel.darkFg } : { bg: pastel.lightBg, fg: pastel.lightFg };
}

/** A category name, as typed: whitespace collapsed, trimmed, at most 30. */
export function normalizeCategoryName(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, 30);
}

export type CategoryNameError = 'empty' | 'duplicate';

/**
 * Why a category name cannot be saved: blank, or already used by another live
 * category (case-insensitive, "Khác" and "khác" are the same name).
 */
export function validateCategoryName(
  name: string,
  others: readonly Pick<CategoryRow, 'id' | 'name'>[],
  selfId?: string,
): CategoryNameError | null {
  if (name === '') return 'empty';
  const folded = name.toLocaleLowerCase('vi-VN');
  const clash = others.some(
    (other) =>
      other.id !== selfId && other.name.trim().toLocaleLowerCase('vi-VN') === folded,
  );
  return clash ? 'duplicate' : null;
}

/* ------------------------------------------------------------------ */
/* The category grid: the eight sketch categories, then the person's    */
/* own extra ones, each with the row it edits and the icon it shows.   */
/* ------------------------------------------------------------------ */

export interface SettingsCategoryCell {
  readonly row: CategoryRow;
  /** The name the grid shows: the sketch label for a known category, else its own name. */
  readonly name: string;
  readonly symbol: SymbolName;
  readonly pastel: CategoryPastel;
  /** False when the row does not exist yet and saving must create it first. */
  readonly exists: boolean;
}

export function settingsCategoryCells(
  categories: readonly CategoryRow[],
): SettingsCategoryCell[] {
  const live = categories.filter((category) => category.archivedAt === null);
  const resolved = resolveV2Categories(categories);
  const resolvedIds = new Set(resolved.map(({ row }) => row.id));
  const symbolOf = (row: CategoryRow, fallback: SymbolName): SymbolName =>
    row.icon in symbolCodepoints ? (row.icon as SymbolName) : fallback;
  const cells: SettingsCategoryCell[] = resolved.map(({ spec, row, makeCategory }) => {
    const known = specForCategory(row);
    const pastel = known ? pastelOfSpec(known) : pastelForKey(spec.key);
    return {
      row,
      name: displayCategoryName(row),
      symbol: symbolOf(row, spec.icon),
      pastel,
      exists: makeCategory === undefined,
    };
  });
  const extras = live
    .filter((category) => category.countsDaily && !resolvedIds.has(category.id))
    .sort((a, b) => a.sort - b.sort);
  for (const row of extras) {
    const spec = specForCategory(row);
    cells.push({
      row,
      name: row.name,
      symbol: symbolOf(row, spec?.icon ?? 'grid_view'),
      pastel: spec ? pastelOfSpec(spec) : OTHER_PASTEL,
      exists: true,
    });
  }
  return cells;
}
