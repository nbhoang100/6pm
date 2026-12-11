import type { CategoryRow, SpendRow } from '@6pm/domain';
import { localeOf, t, type Language, type StringKey } from '@6pm/i18n';

import { symbolCodepoints, type SymbolName } from '../../ui/icons/symbols.generated';

/** The i18n keys of the eight sketch category labels (none take parameters). */
export type V2CategoryLabelKey =
  | 'v2.today.category.food'
  | 'v2.today.category.home'
  | 'v2.today.category.transport'
  | 'v2.today.category.shopping'
  | 'v2.today.category.fun'
  | 'v2.today.category.health'
  | 'v2.today.category.bills'
  | 'v2.today.category.other';

export interface V2CategorySpec {
  readonly key: string;
  readonly ids: readonly string[];
  readonly aliases: readonly string[];
  readonly label: string;
  /** The i18n key for the sketch label; user-added extras have none. */
  readonly labelKey?: V2CategoryLabelKey;
  readonly icon: SymbolName;
  readonly lightBg: string;
  readonly lightFg: string;
  readonly darkBg: string;
  readonly darkFg: string;
  readonly hue: number;
}

/** The eight expense categories of the approved item 1 sketch, in sketch order. */
export const V2_CATEGORIES: readonly V2CategorySpec[] = [
  {
    key: 'food',
    ids: ['food'],
    aliases: ['ăn uống'],
    label: 'Ăn uống',
    labelKey: 'v2.today.category.food',
    icon: 'restaurant',
    lightBg: '#FDE8D7',
    lightFg: '#C75B12',
    darkBg: '#3D2712',
    darkFg: '#F2A65A',
    hue: 45,
  },
  {
    key: 'home',
    ids: ['home'],
    aliases: ['nhà cửa'],
    label: 'Nhà cửa',
    labelKey: 'v2.today.category.home',
    icon: 'home',
    lightBg: '#E3EFD9',
    lightFg: '#4E7A3A',
    darkBg: '#22331A',
    darkFg: '#A9D18E',
    hue: 140,
  },
  {
    key: 'transport',
    ids: ['transport'],
    aliases: ['di chuyển', 'đi lại'],
    label: 'Di chuyển',
    labelKey: 'v2.today.category.transport',
    icon: 'directions_car',
    lightBg: '#DDEBF7',
    lightFg: '#2F6FA3',
    darkBg: '#1B2E40',
    darkFg: '#8FC3E8',
    hue: 245,
  },
  {
    key: 'shopping',
    ids: ['shopping'],
    aliases: ['mua sắm'],
    label: 'Mua sắm',
    labelKey: 'v2.today.category.shopping',
    icon: 'shopping_bag',
    lightBg: '#FBE0E6',
    lightFg: '#B83A5E',
    darkBg: '#3A1E28',
    darkFg: '#F19AB4',
    hue: 300,
  },
  {
    key: 'fun',
    ids: ['fun'],
    aliases: ['giải trí'],
    label: 'Giải trí',
    labelKey: 'v2.today.category.fun',
    icon: 'music_note',
    lightBg: '#E9E2F7',
    lightFg: '#6D4FA1',
    darkBg: '#2B2140',
    darkFg: '#C0AEE8',
    hue: 85,
  },
  {
    key: 'health',
    ids: ['health'],
    aliases: ['sức khỏe'],
    label: 'Sức khỏe',
    labelKey: 'v2.today.category.health',
    icon: 'favorite',
    lightBg: '#DDF0EA',
    lightFg: '#1F7A6D',
    darkBg: '#17332E',
    darkFg: '#7FD1BE',
    hue: 175,
  },
  {
    key: 'bills',
    ids: ['bills', 'bill'],
    aliases: ['hóa đơn', 'hoá đơn'],
    label: 'Hóa đơn',
    labelKey: 'v2.today.category.bills',
    icon: 'receipt_long',
    lightBg: '#FBF0C8',
    lightFg: '#9A7200',
    darkBg: '#38300F',
    darkFg: '#E8C95A',
    hue: 50,
  },
  {
    key: 'other',
    ids: ['other'],
    aliases: ['khác'],
    label: 'Khác',
    labelKey: 'v2.today.category.other',
    icon: 'grid_view',
    lightBg: '#EDE6DA',
    lightFg: '#7A6748',
    darkBg: '#322A1C',
    darkFg: '#C4A97A',
    hue: 200,
  },
];

export interface ResolvedV2Category {
  readonly spec: V2CategorySpec;
  readonly row: CategoryRow;
  /** Set when the row does not exist yet and saving must create it first. */
  readonly makeCategory?: CategoryRow;
}

const fold = (value: string) => value.trim().toLocaleLowerCase('vi-VN');

/**
 * Maps each sketch category onto the person's real categories without renaming or deleting
 * anything they already have. Hóa đơn / Khác are created on first save when missing.
 */
export function resolveV2Categories(categories: readonly CategoryRow[]): ResolvedV2Category[] {
  const live = categories.filter((category) => category.archivedAt === null);
  const nextSort = categories.reduce((max, category) => Math.max(max, category.sort + 1), 0);
  return V2_CATEGORIES.map((spec, index) => {
    const found =
      live.find((category) => spec.ids.includes(category.id)) ??
      live.find((category) => spec.aliases.includes(fold(category.name)));
    if (found) return { spec, row: found };
    const row: CategoryRow = {
      id: spec.key,
      name: spec.label,
      icon: spec.icon,
      hue: spec.hue,
      countsDaily: true,
      sort: nextSort + index,
      archivedAt: null,
    };
    return { spec, row, makeCategory: row };
  });
}

export function specForCategory(category: CategoryRow | undefined): V2CategorySpec | undefined {
  if (!category) return undefined;
  return V2_CATEGORIES.find(
    (spec) => spec.ids.includes(category.id) || spec.aliases.includes(fold(category.name)),
  );
}

/**
 * The eight sketch categories, then the person's own extra ones (seeded or added in
 * Settings), each with the row it saves to. The extras wear the "Khác" pastel and their
 * own icon, so the list Add Expense shows is the list Settings shows: one shared list,
 * never two. With no arranged order, the eight keep their sketch order and extras follow
 * in the person's order; an arranged order (long-press drag in Add Expense) puts the
 * named keys first, in that order, and the rest keep their relative order after them.
 */
export function resolveV2CategoriesWithExtras(
  categories: readonly CategoryRow[],
  order: readonly string[] = [],
): ResolvedV2Category[] {
  const resolved = resolveV2Categories(categories);
  const resolvedIds = new Set(resolved.map(({ row }) => row.id));
  const other = V2_CATEGORIES.find((spec) => spec.key === 'other');
  const extras = categories
    .filter(
      (category) =>
        category.archivedAt === null && category.countsDaily && !resolvedIds.has(category.id),
    )
    .sort((a, b) => a.sort - b.sort);
  for (const row of extras) {
    resolved.push({
      spec: {
        key: row.id,
        ids: [row.id],
        aliases: [fold(row.name)],
        label: row.name,
        icon: row.icon in symbolCodepoints ? (row.icon as SymbolName) : 'grid_view',
        lightBg: other?.lightBg ?? '#EDE6DA',
        lightFg: other?.lightFg ?? '#7A6748',
        darkBg: other?.darkBg ?? '#322A1C',
        darkFg: other?.darkFg ?? '#C4A97A',
        hue: row.hue,
      },
      row,
    });
  }
  if (order.length === 0) return resolved;
  const rank = new Map(order.map((key, index) => [key, index] as const));
  return [...resolved].sort((a, b) => {
    const ra = rank.get(a.spec.key) ?? rank.get(a.row.id) ?? Number.POSITIVE_INFINITY;
    const rb = rank.get(b.spec.key) ?? rank.get(b.row.id) ?? Number.POSITIVE_INFINITY;
    return ra - rb;
  });
}

/**
 * Sketch label for the eight known categories, in the interface language; a person's own
 * renamed category keeps its name, and a missing row reads as the Other category.
 */
export function displayCategoryName(
  category: CategoryRow | undefined,
  language: Language = 'vi',
): string {
  if (!category) return t(language, 'v2.today.otherCategory');
  const spec = specForCategory(category);
  if (!spec) return category.name;
  if (!spec.aliases.includes(fold(category.name))) return category.name;
  return spec.labelKey ? t(language, spec.labelKey) : spec.label;
}

/**
 * A spend's row title: the person's words first, then the shop — except a merchant that is
 * only the sketch category label saved at add time, which reads in the interface language.
 */
export function spendTitle(
  spend: SpendRow,
  category: CategoryRow | undefined,
  language: Language = 'vi',
): string {
  const note = spend.note?.trim();
  if (note) return note;
  const merchant = spend.merchant?.trim();
  if (merchant) {
    if (category && fold(merchant) === fold(displayCategoryName(category))) {
      return displayCategoryName(category, language);
    }
    return merchant;
  }
  return displayCategoryName(category, language);
}

export const isExpense = (spend: SpendRow) => spend.direction !== 'in';
export const isKeptExpense = (spend: SpendRow) => isExpense(spend) && spend.status === 'kept';

export function monthExpenseTotal(spends: readonly SpendRow[], monthKey: string): number {
  return spends.reduce(
    (sum, spend) =>
      isKeptExpense(spend) && spend.day.startsWith(monthKey) ? sum + Math.abs(spend.amount) : sum,
    0,
  );
}

/** The compact chip under the analysis card: 1.367.444 -> "1,4M tháng này". */
export function shortTotalChip(total: number, language: Language = 'vi'): string {
  // The decimal mark follows the interface language ("1,4M" in Vietnamese, "1.4M" in English).
  const decimal = new Intl.NumberFormat(localeOf(language)).format(1.5).charAt(1);
  let amount: string;
  if (total >= 1_000_000) {
    const millions = total / 1_000_000;
    amount = `${millions
      .toFixed(millions >= 10 ? 0 : 1)
      .replace(/\.0$/, '')
      .replace('.', decimal)}M`;
  } else if (total >= 1_000) {
    amount = `${Math.round(total / 1_000)}k`;
  } else {
    amount = `${total}đ`;
  }
  return t(language, 'v2.today.totalChip', { amount });
}

export type AmountKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | 'back';

/** The sketch keypad: digits, 000 and backspace only. Amounts stay whole đồng. */
export function pressAmountKey(digits: string, key: AmountKey): string {
  if (key === 'back') return digits.slice(0, -1);
  const next = (digits === '0' ? '' : digits) + key;
  const trimmed = next.replace(/^0+(?=\d)/, '');
  return trimmed.slice(0, 12);
}

export function amountOfDigits(digits: string): number {
  const amount = Number(digits || '0');
  return Number.isSafeInteger(amount) ? amount : 0;
}

export function digitsOfAmount(amount: number): string {
  return amount > 0 ? String(Math.trunc(amount)) : '';
}

export function shortDayTotal(total: number): string {
  if (total >= 1000000) {
    const value = Math.round((total / 1000000) * 10) / 10;
    return `${String(value).replace('.', ',')}M`;
  }
  if (total >= 1000) return `${Math.round(total / 1000)}k`;
  return `${total}đ`;
}
